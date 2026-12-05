from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class StoreConfigResponse(BaseModel):
    store_name: str
    store_address: str
    store_phone: str
    store_tax_id: str
    default_tax_rate: float
    currency_symbol: str


class ProductBase(BaseModel):
    barcode: str = Field(..., min_length=1, max_length=64, examples=["8901234567890"])
    sku: str = Field(..., min_length=1, max_length=64, examples=["SKU-001"])
    name: str = Field(..., min_length=1, max_length=200, examples=["Organic Arabica Coffee 250g"])
    category: str = Field(default="General", min_length=1, max_length=100)
    unit_price: Decimal = Field(..., ge=Decimal("0.00"), max_digits=12, decimal_places=2)
    stock_quantity: int = Field(..., ge=0)
    low_stock_threshold: int = Field(default=10, ge=0)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    barcode: str | None = Field(default=None, min_length=1, max_length=64)
    sku: str | None = Field(default=None, min_length=1, max_length=64)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    unit_price: Decimal | None = Field(default=None, ge=Decimal("0.00"), max_digits=12, decimal_places=2)
    stock_quantity: int | None = Field(default=None, ge=0)
    low_stock_threshold: int | None = Field(default=None, ge=0)


class StockAdjustmentRequest(BaseModel):
    delta: int = Field(..., description="Positive to restock, negative to deduct")


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    barcode: str
    sku: str
    name: str
    category: str
    unit_price: Decimal
    stock_quantity: int
    low_stock_threshold: int
    is_low_stock: bool
    created_at: datetime
    updated_at: datetime


class CheckoutCartItemInput(BaseModel):
    product_id: int = Field(..., gt=0)
    quantity: int = Field(..., gt=0)


class CheckoutCreateRequest(BaseModel):
    items: list[CheckoutCartItemInput] = Field(..., min_length=1)
    discount_percent: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"), le=Decimal("100.00"))
    tax_rate: Decimal | None = Field(default=None, ge=Decimal("0.00"), le=Decimal("1.00"))
    payment_method: Literal["CASH", "CARD", "MOBILE_PAY"] = "CASH"
    amount_tendered: Decimal | None = Field(default=None, ge=Decimal("0.00"))
    cashier_name: str = Field(default="Register 01", min_length=1, max_length=120)


class SaleItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    barcode: str
    sku: str
    product_name: str
    quantity: int
    unit_price: Decimal
    line_total: Decimal


class SaleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    receipt_number: str
    cashier_name: str
    payment_method: str
    subtotal: Decimal
    discount_rate: Decimal
    discount_amount: Decimal
    tax_rate: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    amount_tendered: Decimal
    change_due: Decimal
    created_at: datetime
    items: list[SaleItemResponse]


class PaymentBreakdown(BaseModel):
    payment_method: str
    transaction_count: int
    total_amount: Decimal


class DailySalesSummaryResponse(BaseModel):
    date: str
    total_transactions: int
    total_items_sold: int
    gross_subtotal: Decimal
    total_discounts: Decimal
    total_tax: Decimal
    net_revenue: Decimal
    payment_breakdown: list[PaymentBreakdown]
    sales: list[SaleResponse]