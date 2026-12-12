"""Local, on-demand transcription for registered video assets."""

import json
import logging
import os
from functools import lru_cache
from html import escape
from pathlib import Path
from threading import Lock

from fastapi import FastAPI, HTTPException
from faster_whisper import WhisperModel
from pydantic import BaseModel

app = FastAPI()
catalog_path = Path(os.getenv("CAPTION_MEDIA_CATALOG", Path(__file__).with_name("media.json")))
media = json.loads(catalog_path.read_text(encoding="utf-8"))
inference = Lock()


class TranscriptionRequest(BaseModel):
    videoId: str
    source: str


@lru_cache(maxsize=1)
def model():
    return WhisperModel(os.getenv("WHISPER_MODEL", "base"), device="cpu", compute_type="int8")


def timestamp(seconds):
    minutes, millis = divmod(round(seconds * 1000), 60000)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02}:{minutes:02}:{millis // 1000:02}.{millis % 1000:03}"


@lru_cache(maxsize=16)
def subtitles(asset):
    segments, info = model().transcribe(asset, vad_filter=True)
    lines = ["WEBVTT", ""]
    for segment in segments:
        text = " ".join(segment.text.split())
        if text and segment.end > segment.start:
            lines.extend([f"{timestamp(segment.start)} --> {timestamp(segment.end)}", escape(text), ""])
    if len(lines) == 2:
        raise HTTPException(422, "没有识别到对白，视频可能为静音或纯音乐。")
    return {"lang": info.language, "vtt": "\n".join(lines) + "\n"}


@app.post("/api/video/transcribe")
def transcribe(body: TranscriptionRequest):
    asset = media.get(body.source)
    if not asset:
        raise HTTPException(404, "此片源尚未登记到转写服务。")
    if not inference.acquire(blocking=False):
        raise HTTPException(429, "转写服务正在处理另一个请求，请稍后重试。")
    try:
        return subtitles(asset)
    except HTTPException:
        raise
    except Exception as exc:
        logging.exception("Video transcription failed")
        raise HTTPException(503, "转写失败，请检查模型、片源可读性以及是否包含音轨。") from exc
    finally:
        inference.release()
