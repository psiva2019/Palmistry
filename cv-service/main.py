import os
from typing import Dict, List

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from pipeline import analyze_palm, decode_image

MAX_IMAGE_BYTES = 5 * 1024 * 1024

app = FastAPI(
    title="கைரேகை Palm CV",
    description="Palm image enhancement and crease-ridge feature extraction.",
    version="1.0.0",
)

origins = [
    origin.strip()
    for origin in os.getenv("CV_ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)


@app.get("/health")
def health() -> Dict[str, str]:
    return {"status": "ok"}


@app.post("/analyze")
async def analyze(file: UploadFile = File(...)) -> Dict[str, object]:
    if file.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG, or WebP palm image.")
    content = await file.read(MAX_IMAGE_BYTES + 1)
    if len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image must be 5 MB or smaller.")
    try:
        image = decode_image(content)
        return analyze_palm(image)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
