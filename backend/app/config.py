from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./pos_system.db"
    STORE_NAME: str = "RapidMart Retail POS"
    STORE_ADDRESS: str = "142 Commerce Street, Suite 100"
    STORE_PHONE: str = "+1 (555) 234-8910"
    STORE_TAX_ID: str = "TAX-98-7654321"
    DEFAULT_TAX_RATE: float = 0.08
    CURRENCY_SYMBOL: str = "$"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


settings = Settings()