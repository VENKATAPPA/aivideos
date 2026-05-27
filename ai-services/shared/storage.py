import uuid
from io import BytesIO
from azure.storage.blob import BlobServiceClient, ContentSettings
from .config import get_settings


def get_blob_client():
    settings = get_settings()
    return BlobServiceClient.from_connection_string(settings.azure_blob_connection_string)


async def upload_bytes(data: bytes, extension: str, folder: str, content_type: str) -> str:
    settings = get_settings()
    client    = get_blob_client()
    container = client.get_container_client(settings.azure_blob_container)

    blob_name = f"{folder}/{uuid.uuid4().hex}.{extension}"
    blob_client = container.get_blob_client(blob_name)
    blob_client.upload_blob(
        BytesIO(data),
        overwrite=True,
        content_settings=ContentSettings(content_type=content_type)
    )

    cdn = settings.azure_cdn_base_url.rstrip("/")
    return f"{cdn}/{blob_name}" if cdn else blob_client.url
