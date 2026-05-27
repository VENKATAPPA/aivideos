from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # API Security
    api_key: str = "REPLACE_WITH_INTERNAL_API_KEY"
    environment: str = "development"

    # Azure Storage
    azure_blob_connection_string: str = ""
    azure_blob_container: str = "cinegen-media"
    azure_cdn_base_url: str = ""

    # Redis (Celery broker)
    redis_url: str = "redis://localhost:6379/0"

    # Model paths / HuggingFace IDs
    llm_model_id: str = "meta-llama/Meta-Llama-3-8B-Instruct"
    sdxl_model_id: str = "stabilityai/stable-diffusion-xl-base-1.0"
    voice_model_id: str = "suno/bark"
    lipsync_model_id: str = "Rudrabha/Wav2Lip"
    video_model_id: str = "ali-vilab/text-to-video-ms-1.7b"
    musicgen_model_id: str = "facebook/musicgen-large"

    # GPU settings
    device: str = "cuda"         # cuda | cpu
    fp16_enabled: bool = True

    # Content moderation
    moderation_threshold: float = 0.85

    # Watermark
    watermark_text: str = "CineGen AI"

    class Config:
        env_file = ".env"


@lru_cache
def get_settings() -> Settings:
    return Settings()
