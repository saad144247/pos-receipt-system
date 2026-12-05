from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Product
from app.schemas import ProductCreate, ProductResponse, ProductUpdate, StockAdjustmentRequest

router = APIRouter(prefix="/api/products", tags=["Products & Inventory"])


@router.get("", response_model=list[ProductResponse])
def list_products(
    search: str | None = Query(default=None, description="Search by name, SKU, barcode, or category"),
    low_stock_only: bool = Query(default=False, description="Filter to items at or below low_stock_threshold"),
    db: Session = Depends(get_db),
) -> list[Product]:
    stmt = select(Product).order_by(Product.name.asc())
    if search and search.strip():
        term = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Product.name.ilike(term),
                Product.barcode.ilike(term),
                Product.sku.ilike(term),
                Product.category.ilike(term),
            )
        )
    products = list(db.execute(stmt).scalars().all())
    if low_stock_only:
        return [p for p in products if p.is_low_stock]
    return products


@router.get("/low-stock", response_model=list[ProductResponse])
def get_low_stock_products(db: Session = Depends(get_db)) -> list[Product]:
    stmt = (
        select(Product)
        .where(Product.stock_quantity <= Product.low_stock_threshold)
        .order_by(Product.stock_quantity.asc(), Product.name.asc())
    )
    return list(db.execute(stmt).scalars().all())


@router.get("/barcode/{barcode}", response_model=ProductResponse)
def get_product_by_barcode(barcode: str, db: Session = Depends(get_db)) -> Product:
    normalized = barcode.strip()
    stmt = select(Product).where(Product.barcode == normalized)
    product = db.execute(stmt).scalar_one_or_none()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No product found with barcode '{normalized}'.",
        )
    return product


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)) -> Product:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return product


@router.post("", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(payload: ProductCreate, db: Session = Depends(get_db)) -> Product:
    product = Product(
        barcode=payload.barcode.strip(),
        sku=payload.sku.strip(),
        name=payload.name.strip(),
        category=payload.category.strip(),
        unit_price=payload.unit_price,
        stock_quantity=payload.stock_quantity,
        low_stock_threshold=payload.low_stock_threshold,
    )
    db.add(product)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A product with this barcode or SKU already exists.",
        ) from exc
    db.refresh(product)
    return product


@router.patch("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int, payload: ProductUpdate, db: Session = Depends(get_db)
) -> Product:
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(product, field, value)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Barcode or SKU conflict with another product.",
        ) from exc
    db.refresh(product)
    return product


@router.post("/{product_id}/adjust-stock", response_model=ProductResponse)
def adjust_stock(
    product_id: int, payload: StockAdjustmentRequest, db: Session = Depends(get_db)
) -> Product:
    try:
        product = db.execute(
            select(Product).where(Product.id == product_id).with_for_update()
        ).scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

        new_stock = product.stock_quantity + payload.delta
        if new_stock < 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient stock to deduct {abs(payload.delta)} units (current: {product.stock_quantity}).",
            )

        product.stock_quantity = new_stock
        db.commit()
        db.refresh(product)
        return product
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to adjust product stock.",
        ) from exc