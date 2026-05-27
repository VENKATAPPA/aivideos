"""
CineGen AI - Trailer & BGM Generation Microservice
Runs on port 8006
"""
import sys, os, io, tempfile, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import torch
from transformers import AutoProcessor, MusicgenForConditionalGeneration
import numpy as np
import soundfile as sf
from shared.auth import verify_api_key
from shared.config import get_settings
from shared.storage import upload_bytes
from loguru import logger
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI(title="CineGen AI - Trailer Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

settings = get_settings()
_musicgen_processor = None
_musicgen_model     = None


def get_musicgen():
    global _musicgen_processor, _musicgen_model
    if _musicgen_model is None:
        logger.info(f"Loading MusicGen: {settings.musicgen_model_id}")
        _musicgen_processor = AutoProcessor.from_pretrained(settings.musicgen_model_id)
        _musicgen_model     = MusicgenForConditionalGeneration.from_pretrained(
            settings.musicgen_model_id,
            torch_dtype=torch.float16
        ).to(settings.device)
        logger.info("MusicGen loaded")
    return _musicgen_processor, _musicgen_model


MUSIC_STYLE_PROMPTS = {
    "epic":       "epic orchestral music, dramatic strings, powerful brass, cinematic trailer score",
    "action":     "fast paced action music, electric guitar, driving drums, adrenaline",
    "romance":    "romantic orchestral, soft piano, gentle strings, emotional",
    "horror":     "dark suspenseful music, dissonant strings, unsettling atmosphere",
    "comedy":     "playful upbeat music, light orchestral, fun and cheerful",
    "sci-fi":     "futuristic electronic music, synths, space ambient, cyberpunk",
    "drama":      "emotional orchestral, swelling strings, poignant piano",
    "adventure":  "adventurous orchestral, french horns, exciting journey music",
}


class TrailerRequest(BaseModel):
    movie_id: str
    duration_seconds: int = Field(120, ge=15, le=300)
    music_style: str      = "epic"
    add_subtitles: bool   = True
    youtube_short: bool   = False
    scene_video_urls: List[str] = []


class TrailerResponse(BaseModel):
    movie_id: str
    trailer_url: str
    bgm_url: str
    duration_seconds: int
    youtube_short_url: Optional[str] = None


@app.get("/health")
async def health():
    return {"status": "ok", "service": "trailer"}


@app.post("/generate-bgm", dependencies=[Depends(verify_api_key)])
async def generate_bgm(movie_id: str, style: str = "epic", duration_seconds: int = 120):
    """Generate background music for a movie/trailer."""
    processor, model = get_musicgen()

    prompt = MUSIC_STYLE_PROMPTS.get(style, MUSIC_STYLE_PROMPTS["epic"])
    logger.info(f"Generating BGM | style={style} | duration={duration_seconds}s")

    inputs = processor(
        text=[prompt],
        padding=True,
        return_tensors="pt"
    ).to(settings.device)

    # MusicGen: max_new_tokens controls length (256 tokens ≈ 5s)
    tokens_needed = int((duration_seconds / 5.0) * 256)
    tokens_needed = min(tokens_needed, 1024)  # cap to avoid OOM

    with torch.no_grad():
        audio_values = model.generate(**inputs, max_new_tokens=tokens_needed)

    audio_array = audio_values[0, 0].cpu().numpy()
    sample_rate = model.config.audio_encoder.frame_rate

    buf = io.BytesIO()
    sf.write(buf, audio_array, sample_rate, format="WAV")
    bgm_url = await upload_bytes(buf.getvalue(), "wav", f"audio/bgm/{movie_id}", "audio/wav")

    return {"bgm_url": bgm_url, "duration_seconds": duration_seconds, "style": style}


@app.post("/generate-trailer", response_model=TrailerResponse, dependencies=[Depends(verify_api_key)])
async def generate_trailer(req: TrailerRequest):
    # 1. Generate BGM
    bgm_data = await generate_bgm(req.movie_id, req.music_style, req.duration_seconds)
    bgm_url  = bgm_data["bgm_url"]

    # 2. Download BGM and scene clips, assemble with ffmpeg
    import httpx
    with tempfile.TemporaryDirectory() as tmpdir:
        # Download BGM
        async with httpx.AsyncClient() as client:
            bgm_bytes = (await client.get(bgm_url)).content
        bgm_path = os.path.join(tmpdir, "bgm.wav")
        with open(bgm_path, "wb") as f:
            f.write(bgm_bytes)

        # Download and concat scene clips
        clip_list_path = os.path.join(tmpdir, "clips.txt")
        clip_paths = []
        async with httpx.AsyncClient() as client:
            for i, url in enumerate(req.scene_video_urls[:20]):  # cap at 20 clips
                clip_data = (await client.get(url)).content
                clip_path = os.path.join(tmpdir, f"clip_{i:03d}.mp4")
                with open(clip_path, "wb") as f:
                    f.write(clip_data)
                clip_paths.append(clip_path)

        with open(clip_list_path, "w") as f:
            for cp in clip_paths:
                f.write(f"file '{cp}'\n")

        # Concat clips
        concat_path = os.path.join(tmpdir, "concat.mp4")
        if clip_paths:
            subprocess.run([
                "ffmpeg", "-y", "-f", "concat", "-safe", "0",
                "-i", clip_list_path, "-c", "copy", concat_path
            ], check=True, capture_output=True)
        else:
            # No clips - create a black video placeholder
            subprocess.run([
                "ffmpeg", "-y", "-f", "lavfi",
                "-i", f"color=c=black:s=1920x1080:d={req.duration_seconds}",
                "-c:v", "libx264", concat_path
            ], check=True, capture_output=True)

        # Trim / pad to target duration, mix BGM
        trailer_path = os.path.join(tmpdir, "trailer.mp4")
        subprocess.run([
            "ffmpeg", "-y",
            "-i", concat_path,
            "-i", bgm_path,
            "-t", str(req.duration_seconds),
            "-c:v", "libx264", "-crf", "18",
            "-c:a", "aac", "-b:a", "192k",
            "-map", "0:v:0", "-map", "1:a:0",
            "-shortest",
            trailer_path
        ], check=True, capture_output=True)

        with open(trailer_path, "rb") as f:
            trailer_bytes = f.read()

        trailer_url = await upload_bytes(
            trailer_bytes, "mp4",
            f"video/trailers/{req.movie_id}",
            "video/mp4"
        )

        # YouTube Short (9:16 portrait crop)
        short_url = None
        if req.youtube_short:
            short_path = os.path.join(tmpdir, "short.mp4")
            subprocess.run([
                "ffmpeg", "-y", "-i", trailer_path,
                "-t", "60",
                "-vf", "crop=ih*9/16:ih,scale=1080:1920",
                "-c:v", "libx264", "-c:a", "aac",
                short_path
            ], check=True, capture_output=True)
            with open(short_path, "rb") as f:
                short_bytes = f.read()
            short_url = await upload_bytes(
                short_bytes, "mp4",
                f"video/shorts/{req.movie_id}",
                "video/mp4"
            )

    return TrailerResponse(
        movie_id=req.movie_id,
        trailer_url=trailer_url,
        bgm_url=bgm_url,
        duration_seconds=req.duration_seconds,
        youtube_short_url=short_url
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8006, reload=False, workers=1)
