"""
CineGen AI - Character / Avatar Generation Microservice
Runs on port 8003
"""
import sys, os, io
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
import torch
from diffusers import StableDiffusionXLPipeline
from PIL import Image, ImageDraw
from shared.auth import verify_api_key
from shared.config import get_settings
from shared.storage import upload_bytes
from loguru import logger
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI(title="CineGen AI - Character Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

settings = get_settings()
_pipe = None

NEGATIVE_PROMPT = (
    "blurry, deformed, ugly, extra limbs, missing fingers, "
    "watermark, text, logo, nsfw, explicit, real celebrity likeness"
)

EMOTION_MODIFIERS = {
    "happy":    "smiling warmly, bright eyes, joyful expression",
    "sad":      "melancholic expression, downcast eyes",
    "angry":    "intense gaze, furrowed brow, determined expression",
    "neutral":  "calm professional expression",
    "fearful":  "wide eyes, tense expression",
    "surprised": "raised eyebrows, open expression",
}


def get_pipe():
    global _pipe
    if _pipe is None:
        _pipe = StableDiffusionXLPipeline.from_pretrained(
            settings.sdxl_model_id,
            torch_dtype=torch.float16,
            use_safetensors=True,
        ).to(settings.device)
        _pipe.enable_xformers_memory_efficient_attention()
    return _pipe


class CharacterRequest(BaseModel):
    name: str
    role: Optional[str] = "supporting"
    description: Optional[str] = None
    costume_style: Optional[str] = None
    emotion: Optional[str] = "neutral"
    is_real_person: bool = False


class CharacterResponse(BaseModel):
    avatar_url: str
    face_model_url: str
    character_name: str
    prompt_used: str


@app.get("/health")
async def health():
    return {"status": "ok", "service": "character"}


@app.post("/generate", response_model=CharacterResponse, dependencies=[Depends(verify_api_key)])
async def generate_character(req: CharacterRequest):
    if req.is_real_person:
        raise HTTPException(
            status_code=422,
            detail="Real-person character generation must be approved through consent workflow before reaching this service."
        )

    emotion_text = EMOTION_MODIFIERS.get(req.emotion or "neutral", "calm expression")
    desc         = req.description or f"a {req.role} character"
    costume      = req.costume_style or "modern casual clothing"

    portrait_prompt = (
        f"Portrait of a fictional AI character: {desc}, {costume}, "
        f"{emotion_text}, cinematic studio lighting, sharp focus, "
        f"photorealistic, 8k, professional headshot"
    )

    pipe   = get_pipe()
    logger.info(f"Generating character avatar: {req.name}")

    avatar = pipe(
        prompt=portrait_prompt,
        negative_prompt=NEGATIVE_PROMPT,
        width=768, height=1024,
        num_inference_steps=35,
        guidance_scale=7.5,
    ).images[0]

    # Full body shot
    body_prompt = (
        f"Full body of fictional AI character: {desc}, {costume}, "
        f"standing pose, cinematic lighting, concept art style"
    )
    body = pipe(
        prompt=body_prompt,
        negative_prompt=NEGATIVE_PROMPT,
        width=512, height=1024,
        num_inference_steps=30,
        guidance_scale=7.5,
    ).images[0]

    avatar_buf = io.BytesIO()
    avatar.save(avatar_buf, format="PNG")
    avatar_url = await upload_bytes(avatar_buf.getvalue(), "png", "characters/avatars", "image/png")

    body_buf = io.BytesIO()
    body.save(body_buf, format="PNG")
    body_url = await upload_bytes(body_buf.getvalue(), "png", "characters/models", "image/png")

    return CharacterResponse(
        avatar_url=avatar_url,
        face_model_url=body_url,
        character_name=req.name,
        prompt_used=portrait_prompt
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8003, reload=False, workers=1)
