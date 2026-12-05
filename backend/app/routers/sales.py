from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.config import settings
from app.database import get_db
from app.models import Product, Sale, SaleItem
from app.schemas import CheckoutCreateRequest, SaleResponse

router = APIRouter(prefix="/api/sales", tags=["Checkout & Receipts"])

TWO_PLACES = Decimal("0.01")
FOUR_PLACES = Decimal("0.0001")


def _quantize_money(amount: Decimal) -> Decimal:
    return amount.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def _quantize_rate(rate: Decimal) -> Decimal:
    return rate.quantize(FOUR_PLACES, rounding=ROUND_HALF_UP)


def _generate_receipt_number(now: datetime) -> str:
    stamp = now.strftime("%Y%m%d-%H%M%S")
    suffix = uuid4().hex[:6].upper()
    return f"RCP-{stamp}-{suffix}"


@router.post("/checkout", response_model=SaleResponse, status_code=status.HTTP_201_CREATED)
def process_checkout(payload: CheckoutCreateRequest, db: Session = Depends(get_db)) -> Sale:
    # Consolidate duplicate product_ids in the incoming cart
    aggregated_qty: dict[int, int] = {}
    for item in payload.items:
        aggregated_qty[item.product_id] = aggregated_qty.get(item.product_id, 0) + item.quantity

    product_ids = list(aggregated_qty.keys())

    try:
        stmt = select(Product).where(Product.id.in_(product_ids)).with_for_update()
        products_by_id: dict[int, Product] = {
            p.id: p for p in db.execute(stmt).scalars().all()
        }

        missing_ids = [pid for pid in product_ids if pid not in products_by_id]
        if missing_ids:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product IDs not found: {missing_ids}",
            )

        subtotal = Decimal("0.00")
        prepared_lines: list[tuple[Product, int, Decimal, Decimal]] = []

        for pid, requested_qty in aggregated_qty.items():
            product = products_by_id[pid]
            if product.stock_quantity < requested_qty:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        f"Insufficient stock for '{product.name}' ({product.barcode}): "
                        f"requested {requested_qty}, available {product.stock_quantity}."
                    ),
                )

            line_total = _quantize_money(product.unit_price * Decimal(requested_qty))
            subtotal = _quantize_money(subtotal + line_total)
            prepared_lines.append((product, requested_qty, product.unit_price, line_total))

        discount_rate = _quantize_rate(payload.discount_percent / Decimal("100"))
        discount_amount = _quantize_money(subtotal * discount_rate)
        taxable_amount = max(Decimal("0.00"), _quantize_money(subtotal - discount_amount))

        raw_tax_rate = (
            payload.tax_rate
            if payload.tax_rate is not None
            else Decimal(str(settings.DEFAULT_TAX_RATE))
        )
        tax_rate = _quantize_rate(raw_tax_rate)
        tax_amount = _quantize_money(taxable_amount * tax_rate)
        total_amount = _quantize_money(taxable_amount + tax_amount)

        if payload.amount_tendered is None:
            amount_tendered = total_amount
        else:
            amount_tendered = _quantize_money(payload.amount_tendered)

        if amount_tendered < total_amount:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Amount tendered ({amount_tendered}) is less than total due ({total_amount})."
                ),
            )

        change_due = _quantize_money(amount_tendered - total_amount)
        now = datetime.now(timezone.utc)

        sale = Sale(
            receipt_number=_generate_receipt_number(now),
            cashier_name=payload.cashier_name.strip(),
            payment_method=payload.payment_method,
            subtotal=subtotal,
            discount_rate=discount_rate,
            discount_amount=discount_amount,
            tax_rate=tax_rate,
            tax_amount=tax_amount,
            total_amount=total_amount,
            amount_tendered=amount_tendered,
            change_due=change_due,
            created_at=now,
        )
        db.add(sale)
        db.flush()

        for product, qty, unit_price, line_total in prepared_lines:
            product.stock_quantity -= qty
            db.add(
                SaleItem(
                    sale_id=sale.id,
                    product_id=product.id,
                    barcode=product.barcode,
                    sku=product.sku,
                    product_name=product.name,
                    quantity=qty,
                    unit_price=unit_price,
                    line_total=line_total,
                )
            )

        db.commit()

        created_sale = db.execute(
            select(Sale).options(selectinload(Sale.items)).where(Sale.id == sale.id)
        ).scalar_one()
        return created_sale
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Checkout transaction failed: {exc}",
        ) from exc


@router.get("", response_model=list[SaleResponse])
def list_sales(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> list[Sale]:
    stmt = (
        select(Sale)
        .options(selectinload(Sale.items))
        .order_by(Sale.created_at.desc())
        .limit(limit)
    )
    return list(db.execute(stmt).scalars().all())


@router.get("/{sale_id}", response_model=SaleResponse)
def get_sale_by_id(sale_id: int, db: Session = Depends(get_db)) -> Sale:
    stmt = select(Sale).options(selectinload(Sale.items)).where(Sale.id == sale_id)
    sale = db.execute(stmt).scalar_one_or_none()
    if not sale:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sale receipt not found.")
    return sale


@router.get("/receipt/{receipt_number}", response_model=SaleResponse)
def get_sale_by_receipt(receipt_number: str, db: Session = Depends(get_db)) -> Sale:
    stmt = (
        select(Sale)
        .options(selectinload(Sale.items))
        .where(Sale.receipt_number == receipt_number.strip())
    )
    sale = db.execute(stmt).scalar_one_or_none()
    if not sale:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Receipt not found.")
    return sale