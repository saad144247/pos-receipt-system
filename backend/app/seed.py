from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Product

INITIAL_PRODUCTS = [
    {
        "barcode": "8901000000011",
        "sku": "GRO-001",
        "name": "Artisan Sourdough Loaf",
        "category": "Bakery",
        "unit_price": Decimal("5.50"),
        "stock_quantity": 24,
        "low_stock_threshold": 8,
    },
    {
        "barcode": "8901000000028",
        "sku": "BEV-002",
        "name": "Cold Brew Espresso 500ml",
        "category": "Beverages",
        "unit_price": Decimal("4.25"),
        "stock_quantity": 6,
        "low_stock_threshold": 10,
    },
    {
        "barcode": "8901000000035",
        "sku": "DRY-003",
        "name": "Organic Rolled Oats 1kg",
        "category": "Pantry",
        "unit_price": Decimal("6.80"),
        "stock_quantity": 30,
        "low_stock_threshold": 10,
    },
    {
        "barcode": "8901000000042",
        "sku": "DAI-004",
        "name": "Farm Fresh Whole Milk 1L",
        "category": "Dairy",
        "unit_price": Decimal("3.40"),
        "stock_quantity": 4,
        "low_stock_threshold": 12,
    },
    {
        "barcode": "8901000000059",
        "sku": "SNK-005",
        "name": "Sea Salt Dark Chocolate Bar",
        "category": "Snacks",
        "unit_price": Decimal("3.95"),
        "stock_quantity": 45,
        "low_stock_threshold": 15,
    },
    {
        "barcode": "8901000000066",
        "sku": "PAN-006",
        "name": "Extra Virgin Olive Oil 750ml",
        "category": "Pantry",
        "unit_price": Decimal("14.90"),
        "stock_quantity": 3,
        "low_stock_threshold": 6,
    },
    {
        "barcode": "8901000000073",
        "sku": "HYG-007",
        "name": "Botanical Hand Wash 300ml",
        "category": "Personal Care",
        "unit_price": Decimal("5.20"),
        "stock_quantity": 18,
        "low_stock_threshold": 8,
    },
    {
        "barcode": "8901000000080",
        "sku": "BEV-008",
        "name": "Sparkling Mineral Water 12-Pack",
        "category": "Beverages",
        "unit_price": Decimal("11.50"),
        "stock_quantity": 15,
        "low_stock_threshold": 6,
    },
]


def seed_products(db: Session) -> None:
    existing_count = db.execute(select(Product.id)).first()
    if existing_count is not None:
        return

    for item in INITIAL_PRODUCTS:
        db.add(Product(**item))
    db.commit()