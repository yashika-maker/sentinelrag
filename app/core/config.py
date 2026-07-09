from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str
    REDIS_URL: str

    KEYCLOAK_URL: str
    KEYCLOAK_PUBLIC_URL: str
    KEYCLOAK_REALM: str
    KEYCLOAK_CLIENT_ID: str
    KEYCLOAK_CLIENT_SECRET: str

    ANTHROPIC_API_KEY: str
    OPENAI_API_KEY: str

    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "info"


settings = Settings()
