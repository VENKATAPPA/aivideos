"""
CineGen AI - Video Generation Microservice
Runs on port 8005
"""
import sys, os, io, tempfile, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from fastapi import FastAPI, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import torch
from diffusers import DiffusionPipeline
from shared.auth import verify_api_key
from shared.config import get_settings
from shared.storage import upload_bytes
from loguru import logger
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI(title="CineGen AI - Video Service", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
Instrumentator().instrument(app).expose(app)

settings = get_settings()
_video_pipe = None


def get_video_pipe():
    global _video_pipe
    if _video_pipe is None:
        logger.info(f"Loading video model: {settings.video_model_id}")
        _video_pipe = DiffusionPipeline.from_pretrained(
            settings.video_model_id,
            torch_dtype=torch.float16
        )
        _video_pipe.to(settings.device)
        logger.info("Video model loaded")
    return _video_pipe


class SceneInput(BaseModel):
    description: Optional[str] = None
    camera_angle: Optional[str] = "medium"
    location: Optional[str] = None
    duration_seconds: int = 5


class VideoGenerationRequest(BaseModel):
    movie_id: str
    scenes: List[SceneInput]
    resolution: str = "1080p"
    fps: int = 24


class SceneVideoResult(BaseModel):
    scene_index: int
    video_url: str
    duration_seconds: int


class VideoGenerationResponse(BaseModel):
    movie_id: str
    scene_videos: List[SceneVideoResult]
    total_duration_seconds: int


CAMERA_PROMPTS = {
    "wide":       "wide establishing shot, sweeping camera movement",
    "medium":     "medium shot, stable camera",
    "close-up":   "extreme close-up, shallow depth of field",
    "aerial":     "aerial drone shot, bird's eye view",
    "pov":        "first person POV shot, handheld camera",
    "tracking":   "tracking shot following subject",
}

CINEMATIC_STYLE = (
    "cinematic, film grain, professional cinematography, "
    "dramatic lighting, high production value, 4K quality"
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "video"}


@app.post("/generate-scenes", response_model=VideoGenerationResponse, dependencies=[Depends(verify_api_key)])
async def generate_scenes(req: VideoGenerationRequest):
    pipe    = get_video_pipe()
    results = []
    total   = 0

    for idx, scene in enumerate(req.scenes):
        camera_mod = CAMERA_PROMPTS.get(scene.camera_angle or "medium", "")
        prompt = (
            f"{scene.description or 'cinematic scene'}, "
            f"{scene.location or ''}, "
            f"{camera_mod}, {CINEMATIC_STYLE}"
        ).strip(", ")

        logger.info(f"Generating video for scene {idx + 1}/{len(req.scenes)}")

        num_frames = scene.duration_seconds * req.fps
        video_frames = pipe(
            prompt,
            num_frames=min(num_frames, 64),
            num_inference_steps=25,
            guidance_scale=9.0,
            output_type="pil"
        ).frames[0]

        # Export frames to MP4 via ffmpeg
        with tempfile.TemporaryDirectory() as tmpdir:
            for i, frame in enumerate(video_frames):
                frame.save(os.path.join(tmpdir, f"frame_{i:04d}.png"))

            output_path = os.path.join(tmpdir, "scene.mp4")
            subprocess.run([
                "ffmpeg", "-y",
                "-framerate", str(req.fps),
                "-i", f"{tmpdir}/frame_%04d.png",
                "-c:v", "libx264",
                "-pix_fmt", "yuv420p",
                "-crf", "18",
                output_path
            ], check=True, capture_output=True)

            with open(output_path, "rb") as f:
                video_bytes = f.read()

        url = await upload_bytes(
            video_bytes, "mp4",
            f"video/scenes/{req.movie_id}",
            "video/mp4"
        )
        results.append(SceneVideoResult(scene_index=idx, video_url=url, duration_seconds=scene.duration_seconds))
        total += scene.duration_seconds

    return VideoGenerationResponse(movie_id=req.movie_id, scene_videos=results, total_duration_seconds=total)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8005, reload=False, workers=1)
