import base64
import os
from typing import Dict, List, Optional, Tuple

import cv2
import numpy as np

try:
    import mediapipe as mp
except ImportError:
    mp = None


def decode_image(content: bytes) -> np.ndarray:
    if not content:
        raise ValueError("The uploaded image is empty.")
    image = cv2.imdecode(np.frombuffer(content, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError("The image could not be decoded.")
    height, width = image.shape[:2]
    if min(height, width) < 128 or max(height, width) > 6000:
        raise ValueError("Image dimensions must be between 128 and 6000 pixels.")
    return image


def _find_hand(image: np.ndarray) -> Tuple[Optional[List[Tuple[float, float]]], Optional[str]]:
    if mp is None:
        return None, None
    rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    with mp.solutions.hands.Hands(
        static_image_mode=True,
        max_num_hands=1,
        min_detection_confidence=0.5,
    ) as detector:
        result = detector.process(rgb)
    if not result.multi_hand_landmarks:
        raise ValueError("No hand was detected. Upload a clear, palm-facing image.")
    points = [(point.x, point.y) for point in result.multi_hand_landmarks[0].landmark]
    handedness = None
    if result.multi_handedness and result.multi_handedness[0].classification:
        label = result.multi_handedness[0].classification[0].label
        handedness = "Right" if label == "Left" else "Left"
    return points, handedness


def _clahe(gray: np.ndarray) -> np.ndarray:
    return cv2.createCLAHE(clipLimit=2.2, tileGridSize=(8, 8)).apply(gray)


def _line_kernel(length: int, angle: float) -> np.ndarray:
    kernel = np.zeros((length, length), dtype=np.uint8)
    center = (length - 1) // 2
    half = (length - 1) / 2
    radians = np.deg2rad(angle)
    dx = int(round(half * np.cos(radians)))
    dy = int(round(half * np.sin(radians)))
    cv2.line(kernel, (center - dx, center - dy), (center + dx, center + dy), 1, 1)
    return kernel


def _ridge_mask(enhanced: np.ndarray) -> np.ndarray:
    responses = []
    for length in (9, 15, 23):
        for angle in (0, 30, 60, 90, 120, 150):
            kernel = _line_kernel(length, angle)
            response = cv2.morphologyEx(enhanced, cv2.MORPH_BLACKHAT, kernel)
            responses.append(response)
    ridge = np.maximum.reduce(responses)
    threshold = max(8, int(np.percentile(ridge, 78)))
    _, mask = cv2.threshold(ridge, threshold, 255, cv2.THRESH_BINARY)
    return cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((2, 2), dtype=np.uint8))


def _model_mask(enhanced: np.ndarray) -> Optional[np.ndarray]:
    model_path = os.getenv("PALM_ONNX_MODEL")
    if not model_path:
        return None
    if not os.path.isfile(model_path):
        raise ValueError("PALM_ONNX_MODEL does not point to a readable ONNX model.")
    network = cv2.dnn.readNetFromONNX(model_path)
    rgb = cv2.cvtColor(enhanced, cv2.COLOR_GRAY2RGB)
    blob = cv2.dnn.blobFromImage(
        rgb,
        scalefactor=1.0 / 255.0,
        size=(384, 384),
        swapRB=False,
        crop=False,
    )
    network.setInput(blob)
    prediction = np.squeeze(network.forward())
    if prediction.ndim != 2 or not np.isfinite(prediction).all():
        raise ValueError("ONNX model output must be a finite single-channel segmentation mask.")
    prediction = cv2.resize(prediction.astype(np.float32), (enhanced.shape[1], enhanced.shape[0]))
    if prediction.max() > 1.0 or prediction.min() < 0.0:
        prediction = 1.0 / (1.0 + np.exp(-np.clip(prediction, -30, 30)))
    return (prediction >= 0.5).astype(np.uint8) * 255


def _extract_segments(mask: np.ndarray) -> List[Dict[str, float]]:
    edges = cv2.Canny(mask, 40, 120)
    detected = cv2.HoughLinesP(
        edges,
        rho=1,
        theta=np.pi / 180,
        threshold=16,
        minLineLength=max(12, min(mask.shape) // 12),
        maxLineGap=12,
    )
    if detected is None:
        return []
    height, width = mask.shape
    segments = []
    for entry in detected[:, 0, :]:
        x1, y1, x2, y2 = [int(value) for value in entry]
        length = float(np.hypot(x2 - x1, y2 - y1))
        segments.append(
            {
                "x1": round(x1 / width, 5),
                "y1": round(y1 / height, 5),
                "x2": round(x2 / width, 5),
                "y2": round(y2 / height, 5),
                "length": round(length / max(width, height), 5),
            }
        )
    return sorted(segments, key=lambda item: item["length"], reverse=True)[:50]


def _png_data_url(image: np.ndarray) -> str:
    success, encoded = cv2.imencode(".png", image)
    if not success:
        raise ValueError("Could not encode the processed preview.")
    return "data:image/png;base64," + base64.b64encode(encoded.tobytes()).decode("ascii")


def analyze_palm(image: np.ndarray) -> Dict[str, object]:
    if image.ndim != 3 or image.shape[2] != 3:
        raise ValueError("Expected a three-channel color image.")
    height, width = image.shape[:2]
    if width != 384 or height != 384:
        image = cv2.resize(image, (384, 384), interpolation=cv2.INTER_AREA)
    landmarks, handedness = _find_hand(image)
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    enhanced = _clahe(gray)
    mask = _model_mask(enhanced)
    detector_name = "onnx-segmentation" if mask is not None else "multiscale-blackhat-ridges"
    if mask is None:
        mask = _ridge_mask(enhanced)
    return {
        "width": 384,
        "height": 384,
        "detector": detector_name,
        "hand_detected": landmarks is not None,
        "handedness": handedness,
        "landmarks": (
            [{"x": round(x, 6), "y": round(y, 6)} for x, y in landmarks]
            if landmarks is not None
            else []
        ),
        "ridge_segments": _extract_segments(mask),
        "enhanced_image": _png_data_url(enhanced),
        "line_mask": _png_data_url(mask),
    }
