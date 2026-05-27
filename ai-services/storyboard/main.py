"""
CineGen AI - Storyboard Generation Microservice
Runs on port 8002
"""
import sys, os, io, re, base64
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import torch
from diffusers import StableDiffusionXLPipeline
from PIL import Image, ImageDraw, ImageFont
from shared.auth import verify_api_key
from shared.config import get_settings
from shared.storage import upload_bytes
from loguru import logger
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI(title="CineGen AI - Storyboard Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

settings = get_settings()
_pipe = None


def get_pipe():
    global _pipe
    if _pipe is None:
        logger.info(f"Loading SDXL: {settings.sdxl_model_id}")
        _pipe = StableDiffusionXLPipeline.from_pretrained(
            settings.sdxl_model_id,
            torch_dtype=torch.float16,
            use_safetensors=True,
        )
        _pipe.to(settings.device)
        _pipe.enable_xformers_memory_efficient_attention()
        logger.info("SDXL loaded")
    return _pipe


CINEMATIC_STYLE = (
    "cinematic storyboard frame, professional film production art, "
    "dramatic composition, high contrast lighting, concept art, "
    "movie production design, ultra-detailed, 8k quality"
)

NEGATIVE_PROMPT = (
    "text, watermark, logo, low quality, blurry, deformed, "
    "nsfw, explicit, violence, hate symbols"
)


class StoryboardRequest(BaseModel):
    screenplay_text: str
    movie_id: str
    language: str = "en"
    frames_per_scene: int = Field(3, ge=1, le=6)


class FrameResult(BaseModel):
    frame_number: int
    scene_number: int
    image_url: str
    prompt_used: str
    camera_note: str


class StoryboardResponse(BaseModel):
    movie_id: str
    total_frames: int
    frames: List[FrameResult]


def extract_scene_prompts(screenplay: str, max_scenes: int = 20) -> List[dict]:
    """Parse screenplay text into scene prompts for image generation."""
    scenes = []
    # Match INT./EXT. scene headings
    pattern = r'((?:INT\.|EXT\.)[^\n]+)\n(.*?)(?=(?:INT\.|EXT\.)|\Z)'
    matches = re.findall(pattern, screenplay, re.DOTALL)

    for i, (heading, body) in enumerate(matches[:max_scenes]):
        action = " ".join(body.split()[:50])  # first 50 words of scene action
        scenes.append({
            "number":   i + 1,
            "heading":  heading.strip(),
            "action":   action.strip(),
            "is_indoor": heading.startswith("INT.")
        })
    return scenes


def add_watermark(image: Image.Image, text: str) -> Image.Image:
    draw = ImageDraw.Draw(image)
    draw.text((10, image.height - 30), text, fill=(255, 255, 255, 128))
    return image


@app.get("/health")
async def health():
    return {"status": "ok", "service": "storyboard"}


@app.post("/generate", response_model=StoryboardResponse, dependencies=[Depends(verify_api_key)])
async def generate_storyboard(req: StoryboardRequest):
    scenes = extract_scene_prompts(req.screenplay_text)
    pipe   = get_pipe()
    frames = []

    for scene in scenes:
        setting = "interior studio" if scene["is_indoor"] else "exterior outdoor"
        prompt  = (
            f"{scene['action']}, {setting}, {CINEMATIC_STYLE}"
        )

        camera_notes = ["wide establishing shot", "medium shot", "close-up"]
        for frame_idx, camera in enumerate(camera_notes[:req.frames_per_scene]):
            frame_prompt = f"{prompt}, {camera}"
            logger.info(f"Generating frame {frame_idx + 1} for scene {scene['number']}")

            image = pipe(
                prompt=frame_prompt,
                negative_prompt=NEGATIVE_PROMPT,
                width=1024, height=576,       # 16:9 cinematic ratio
                num_inference_steps=30,
                guidance_scale=7.5,
            ).images[0]

            image = add_watermark(image, settings.watermark_text)

            buf = io.BytesIO()
            image.save(buf, format="PNG")
            url = await upload_bytes(buf.getvalue(), "png", f"storyboards/{req.movie_id}", "image/png")

            frames.append(FrameResult(
                frame_number = len(frames) + 1,
                scene_number = scene["number"],
                image_url    = url,
                prompt_used  = frame_prompt,
                camera_note  = camera
            ))

    return StoryboardResponse(movie_id=req.movie_id, total_frames=len(frames), frames=frames)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8002, reload=False, workers=1)
