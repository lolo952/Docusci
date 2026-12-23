from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(case_sensitive=False, extra="ignore")

    database_url: str = ""
    jwt_secret_key: str = ""
    jwt_expiry_minutes: int = 10080
    api_base_url: str = "http://localhost:8000"
    frontend_base_url: str = "http://localhost:8501"
    llm_base_url: str = "https://api.openai.com/v1"
    llm_api_key: str = ""
    chat_model: str = ""
    embedding_base_url: str = ""
    embedding_api_key: str = ""
    embedding_model: str = ""
    embedding_dimensions: int = 3072
    document_storage_path: str = "/data/documents"
    maximum_document_bytes: int = 25 * 1024 * 1024
    maximum_document_pages: int = 600
    maximum_document_characters: int = 1_500_000
    maximum_chunk_characters: int = 1000
    chunk_overlap_characters: int = 150
    citation_limit: int = 6
    minimum_similarity: float = 0.2
    cors_allowed_origins: str = "http://localhost:8501"
    mail_mode: str = "console"
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    smtp_starttls: bool = True

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_allowed_origins.split(",") if origin.strip()]


settings = Settings()
