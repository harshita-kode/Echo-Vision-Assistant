import os
from dataclasses import dataclass, field


def _list(name: str, default: str) -> list[str]:
    return [item.strip() for item in os.getenv(name, default).split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    caption_model: str = os.getenv("CAPTION_MODEL", "Salesforce/blip-image-captioning-large")
    vqa_model: str = os.getenv("VQA_MODEL", "Salesforce/blip-vqa-base")
    enable_vqa: bool = os.getenv("ENABLE_VQA", "true").lower() == "true"
    num_beams: int = int(os.getenv("NUM_BEAMS", "3"))
    max_upload_mb: int = int(os.getenv("MAX_UPLOAD_MB", "8"))
    allowed_origins: list[str] = field(
        default_factory=lambda: _list("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    )


settings = Settings()
