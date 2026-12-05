from datetime import date, datetime, time, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Sale
from app.schemas import DailySalesSummaryResponse, PaymentBreakdown

router = APIRouter(prefix="/api/reports", tags=["Daily Sales Ledger"])


@router.get("/daily-sales", response_model=DailySalesSummaryResponse)
def get_daily_sales_ledger(
    target_date: str | None = Query(
        default=None,
        description="UTC date in YYYY-MM-DD format (defaults to current UTC date)",
    ),
    db: Session = Depends(get_db),
) -> DailySalesSummaryResponse:
    if target_date:
        try:
            parsed_date = date.fromisoformat(target_date.strip())
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid date format. Expected YYYY-MM-DD.",
            ) from exc
    else:
        parsed_date = datetime.now(timezone.utc).date()

    start_dt = datetime.combine(parsed_date, time.min, tzinfo=timezone.utc)
    end_dt = datetime.combine(parsed_date, time.max, tzinfo=timezone.utc)

    stmt = (
        select(Sale)
        .options(selectinload(Sale.items))
        .where(Sale.created_at >= start_dt, Sale.created_at <= end_dt)
        .order_by(Sale.created_at.desc())
    )
    sales = list(db.execute(stmt).scalars().all())

    total_transactions = len(sales)
    total_items_sold = 0
    gross_subtotal = Decimal("0.00")
    total_discounts = Decimal("0.00")
    total_tax = Decimal("0.00")
    net_revenue = Decimal("0.00")

    breakdown_map: dict[str, PaymentBreakdown] = {}

    for sale in sales:
        gross_subtotal += sale.subtotal
        total_discounts += sale.discount_amount
        total_tax += sale.tax_amount
        net_revenue += sale.total_amount

        sale_item_count = sum(line.quantity for line in sale.items)
        total_items_sold += sale_item_count

        existing = breakdown_map.get(sale.payment_method)
        if existing is None:
            breakdown_map[sale.payment_method] = PaymentBreakdown(
                payment_method=sale.payment_method,
                transaction_count=1,
                total_amount=sale.total_amount,
            )
        else:
            existing.transaction_count += 1
            existing.total_amount += sale.total_amount

    return DailySalesSummaryResponse(
        date=parsed_date.isoformat(),
        total_transactions=total_transactions,
        total_items_sold=total_items_sold,
        gross_subtotal=gross_subtotal,
        total_discounts=total_discounts,
        total_tax=total_tax,
        net_revenue=net_revenue,
        payment_breakdown=list(breakdown_map.values()),
        sales=sales,
    )