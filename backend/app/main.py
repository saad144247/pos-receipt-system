from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401
from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import products, reports, sales
from app.schemas import StoreConfigResponse
from app.seed import seed_products


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_products(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Web-Based POS & Receipt Processing System API",
    version="1.0.0",
    description="Retail checkout operations, barcode lookup, atomic stock transactions, daily ledger, and thermal receipts.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products.router)
app.include_router(sales.router)
app.include_router(reports.router)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "database": settings.DATABASE_URL.split(":", 1)[0]}


@app.get("/api/config/store", response_model=StoreConfigResponse)
def get_store_config() -> StoreConfigResponse:
    return StoreConfigResponse(
        store_name=settings.STORE_NAME,
        store_address=settings.STORE_ADDRESS,
        store_phone=settings.STORE_PHONE,
        store_tax_id=settings.STORE_TAX_ID,
        default_tax_rate=settings.DEFAULT_TAX_RATE,
        currency_symbol=settings.CURRENCY_SYMBOL,
    )