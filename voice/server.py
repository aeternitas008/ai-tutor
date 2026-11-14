"""Local-only speech service. Models are loaded once and requests are serialized."""
import io
import threading
import wave
from pathlib import Path
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import Response
from faster_whisper import WhisperModel
from piper import PiperVoice

ROOT = Path(__file__).resolve().parent
lock = threading.Lock()
app = FastAPI()
whisper = WhisperModel(str(ROOT / 'models' / 'whisper-base.en'), device='cpu', compute_type='int8')
piper = PiperVoice.load(str(ROOT / 'models' / 'en_US-lessac-medium.onnx'))

@app.get('/health')
def health():
    return {'status': 'healthy', 'recognition': 'whisper-base.en', 'voice': 'en_US-lessac-medium'}

@app.post('/transcribe')
async def transcribe(request: Request):
    data = await request.body()
    if not data or len(data) > 10 * 1024 * 1024:
        raise HTTPException(400, 'Recording must be between 1 byte and 10 MB')
    # PyAV detects the browser audio container, including WebM and MP4.
    try:
        with lock:
            segments, _ = whisper.transcribe(io.BytesIO(data), language='en', vad_filter=True)
            text = ' '.join(segment.text.strip() for segment in segments).strip()
        return {'text': text}
    except Exception:
        raise HTTPException(422, 'Could not decode the recording')

@app.post('/synthesize')
def synthesize(body: dict):
    text = body.get('text')
    if not isinstance(text, str) or not text.strip() or len(text) > 4000:
        raise HTTPException(400, 'Text must contain 1–4000 characters')
    audio = io.BytesIO()
    with lock:
        with wave.open(audio, 'wb') as wav:
            piper.synthesize_wav(text, wav)
    return Response(audio.getvalue(), media_type='audio/wav')
