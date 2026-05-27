"""
CineGen AI - Screenplay Generation Microservice
Runs on port 8001
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM, pipeline
from shared.auth import verify_api_key
from shared.config import get_settings
from loguru import logger
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI(title="CineGen AI - Screenplay Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

settings = get_settings()
_generator = None  # Lazy loaded


def get_generator():
    global _generator
    if _generator is None:
        logger.info(f"Loading LLM: {settings.llm_model_id}")
        _generator = pipeline(
            "text-generation",
            model=settings.llm_model_id,
            device_map="auto",
            torch_dtype=torch.float16 if settings.fp16_enabled else torch.float32,
            max_new_tokens=4096,
        )
        logger.info("LLM loaded successfully")
    return _generator


# ------------------------------------------------------------------
SYSTEM_PROMPT = """You are CineGen AI, a world-class screenplay writer.
Write professional, emotionally engaging screenplays in proper format.
Include: scene headings, action lines, character names, dialogue, and transitions.
Respect the requested language, genre, and tone.
Ethical guidelines: no explicit violence, hate speech, or real-person defamation."""

LANGUAGE_CODES = {
    "en": "English",
    "hi": "Hindi",
    "kn": "Kannada",
    "ta": "Tamil",
    "te": "Telugu",
}


class ScreenplayRequest(BaseModel):
    prompt: str                     = Field(..., min_length=10, max_length=2000)
    language: str                   = Field("en")
    genre: Optional[str]            = None
    tone: Optional[str]             = None
    duration: int                   = Field(10, ge=1, le=180)  # minutes


class ScreenplayResponse(BaseModel):
    screenplay: str
    word_count: int
    language: str
    estimated_duration_minutes: float


@app.get("/health")
async def health():
    return {"status": "ok", "service": "screenplay"}


@app.post("/generate", response_model=ScreenplayResponse, dependencies=[Depends(verify_api_key)])
async def generate_screenplay(req: ScreenplayRequest):
    lang_name = LANGUAGE_CODES.get(req.language, "English")

    user_prompt = (
        f"Write a {req.duration}-minute {req.genre or 'drama'} screenplay "
        f"in {lang_name} with a {req.tone or 'cinematic'} tone.\n\n"
        f"Story premise: {req.prompt}\n\n"
        f"Format: Proper screenplay format with INT./EXT. scene headings, "
        f"action lines, CHARACTER names, and dialogue.\n\n"
        f"Begin the screenplay now:"
    )

    full_prompt = f"<|system|>\n{SYSTEM_PROMPT}\n<|user|>\n{user_prompt}\n<|assistant|>\n"

    gen = get_generator()
    logger.info(f"Generating screenplay | lang={req.language} | genre={req.genre} | duration={req.duration}m")

    outputs = gen(full_prompt, do_sample=True, temperature=0.8, top_p=0.9)
    generated = outputs[0]["generated_text"].split("<|assistant|>")[-1].strip()

    word_count = len(generated.split())
    # Average screenplay: ~1 page/minute, ~250 words/page
    est_duration = word_count / 250.0

    return ScreenplayResponse(
        screenplay=generated,
        word_count=word_count,
        language=req.language,
        estimated_duration_minutes=round(est_duration, 1)
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=False, workers=1)
