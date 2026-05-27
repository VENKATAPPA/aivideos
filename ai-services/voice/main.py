"""
CineGen AI - Voice Synthesis & Lip-Sync Microservice
Runs on port 8004
"""
import sys, os, io, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
import torch
import numpy as np
import soundfile as sf
from transformers import AutoProcessor, BarkModel
from shared.auth import verify_api_key
from shared.config import get_settings
from shared.storage import upload_bytes
from loguru import logger
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI(title="CineGen AI - Voice Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

settings = get_settings()
_processor = None
_bark_model = None

# Language-specific Bark voice presets
VOICE_PRESETS = {
    "en": {
        "male":   "v2/en_speaker_6",
        "female": "v2/en_speaker_9",
        "narrator": "v2/en_speaker_0"
    },
    "hi": {
        "male":   "v2/hi_speaker_0",
        "female": "v2/hi_speaker_4"
    },
    "kn": {  # Kannada - use closest available
        "male":   "v2/hi_speaker_0",
        "female": "v2/hi_speaker_4"
    },
    "ta": {
        "male":   "v2/hi_speaker_2",
        "female": "v2/hi_speaker_5"
    },
    "te": {
        "male":   "v2/hi_speaker_1",
        "female": "v2/hi_speaker_3"
    }
}

EMOTION_TAGS = {
    "happy":    "[laughs]",
    "sad":      "[sighs]",
    "angry":    "",
    "whisper":  "[whispers]",
    "neutral":  "",
}


def get_bark():
    global _processor, _bark_model
    if _bark_model is None:
        logger.info(f"Loading Bark: {settings.voice_model_id}")
        _processor  = AutoProcessor.from_pretrained(settings.voice_model_id)
        _bark_model = BarkModel.from_pretrained(
            settings.voice_model_id,
            torch_dtype=torch.float16
        ).to(settings.device)
        logger.info("Bark loaded")
    return _processor, _bark_model


class VoiceSynthRequest(BaseModel):
    text: str             = Field(..., min_length=1, max_length=5000)
    language: str         = "en"
    gender: str           = "male"
    emotion: str          = "neutral"
    is_cloned: bool       = False
    voice_model_url: Optional[str] = None


class VoiceSynthResponse(BaseModel):
    audio_url: str
    duration_seconds: float
    language: str


class LipSyncRequest(BaseModel):
    video_url: str
    audio_url: str
    character_id: str


class LipSyncResponse(BaseModel):
    output_video_url: str
    character_id: str


@app.get("/health")
async def health():
    return {"status": "ok", "service": "voice"}


@app.post("/synthesize", response_model=VoiceSynthResponse, dependencies=[Depends(verify_api_key)])
async def synthesize_voice(req: VoiceSynthRequest):
    if req.is_cloned:
        # Voice cloning requires additional consent verification - handled upstream
        raise HTTPException(
            status_code=422,
            detail="Voice cloning requests must be pre-authorized through the consent workflow."
        )

    processor, model = get_bark()
    presets = VOICE_PRESETS.get(req.language, VOICE_PRESETS["en"])
    preset  = presets.get(req.gender, presets.get("male"))

    emotion_tag = EMOTION_TAGS.get(req.emotion, "")
    prompt_text = f"{emotion_tag} {req.text}".strip()

    logger.info(f"Synthesizing voice | lang={req.language} | gender={req.gender} | chars={len(req.text)}")

    inputs = processor(
        text=[prompt_text],
        voice_preset=preset,
        return_tensors="pt"
    ).to(settings.device)

    with torch.no_grad():
        audio_array = model.generate(**inputs, do_sample=True)

    audio_array = audio_array.cpu().numpy().squeeze()
    sample_rate = model.generation_config.sample_rate
    duration    = len(audio_array) / sample_rate

    buf = io.BytesIO()
    sf.write(buf, audio_array, sample_rate, format="WAV")
    audio_url = await upload_bytes(buf.getvalue(), "wav", "audio/voiceovers", "audio/wav")

    return VoiceSynthResponse(
        audio_url=audio_url,
        duration_seconds=round(duration, 2),
        language=req.language
    )


@app.post("/lipsync", response_model=LipSyncResponse, dependencies=[Depends(verify_api_key)])
async def lipsync(req: LipSyncRequest):
    """
    Wav2Lip lip synchronization pipeline.
    Downloads video+audio, runs Wav2Lip inference, uploads result.
    Full Wav2Lip integration requires model weights and ffmpeg.
    """
    import httpx, subprocess

    logger.info(f"Running lip-sync for character {req.character_id}")

    with tempfile.TemporaryDirectory() as tmpdir:
        # Download inputs
        async with httpx.AsyncClient() as client:
            video_data = (await client.get(req.video_url)).content
            audio_data = (await client.get(req.audio_url)).content

        video_path  = os.path.join(tmpdir, "input.mp4")
        audio_path  = os.path.join(tmpdir, "input.wav")
        output_path = os.path.join(tmpdir, "output.mp4")

        with open(video_path, "wb") as f:
            f.write(video_data)
        with open(audio_path, "wb") as f:
            f.write(audio_data)

        # Run Wav2Lip inference
        result = subprocess.run(
            [
                "python", "Wav2Lip/inference.py",
                "--checkpoint_path", "Wav2Lip/checkpoints/wav2lip_gan.pth",
                "--face",   video_path,
                "--audio",  audio_path,
                "--outfile", output_path,
                "--nosmooth"
            ],
            capture_output=True, text=True, timeout=300
        )

        if result.returncode != 0:
            logger.error(f"Wav2Lip failed: {result.stderr}")
            raise HTTPException(status_code=500, detail="Lip-sync processing failed.")

        with open(output_path, "rb") as f:
            output_bytes = f.read()

    output_url = await upload_bytes(output_bytes, "mp4", "video/lipsync", "video/mp4")

    return LipSyncResponse(output_video_url=output_url, character_id=req.character_id)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8004, reload=False, workers=1)
