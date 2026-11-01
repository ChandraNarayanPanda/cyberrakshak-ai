import threading
from dataclasses import dataclass

import cv2
import numpy as np


class OcrUnavailable(Exception):
    pass


@dataclass
class OcrLine:
    text: str
    confidence: float


_lock = threading.Lock()
_engine = None


def _get_engine():
    global _engine
    if _engine is None:
        try:
            from rapidocr_onnxruntime import RapidOCR
        except ImportError as err:
            raise OcrUnavailable("The text-reading engine is not installed on the server.") from err
        _engine = RapidOCR()
    return _engine


def _prepare(rgb: np.ndarray) -> np.ndarray:
    longest = max(rgb.shape[:2])
    if longest > 2200:
        scale = 2000 / longest
        return cv2.resize(rgb, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    if longest < 700:
        scale = min(3.0, 1000 / longest)
        return cv2.resize(rgb, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    return rgb


def read_lines(rgb: np.ndarray) -> list[OcrLine]:
    image = _prepare(rgb)
    with _lock:
        engine = _get_engine()
        try:
            result, _ = engine(image)
        except Exception as err:
            raise OcrUnavailable("The text-reading engine failed on this image.") from err
    if not result:
        return []
    items = sorted(result, key=lambda r: (round(float(r[0][0][1]) / 18), float(r[0][0][0])))
    return [OcrLine(text=str(r[1]).strip(), confidence=float(r[2])) for r in items if str(r[1]).strip()]
