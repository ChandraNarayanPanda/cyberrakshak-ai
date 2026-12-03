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
        # Cap the text-detection input at 1280 px on the longest side (default: at least
        # 736 px on the SHORTEST side, which made tall phone screenshots huge). Same text in
        # our tests, faster, and it keeps memory low enough for 512 MB hosting plans.
        # det_model_path must be passed too, because of a bug in rapidocr 1.2.3.
        import rapidocr_onnxruntime
        from pathlib import Path

        det_model = Path(rapidocr_onnxruntime.__file__).parent / "models" / "ch_PP-OCRv3_det_infer.onnx"
        _engine = RapidOCR(det_limit_type="max", det_limit_side_len=1280, det_model_path=str(det_model))
    return _engine


def warm_up() -> None:
    """Load the OCR models ahead of time (in a background thread at startup), so the
    first screenshot check does not also pay the model-loading time."""
    try:
        with _lock:
            _get_engine()
    except OcrUnavailable:
        pass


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
