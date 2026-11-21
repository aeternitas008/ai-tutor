"""Local-only speech service. Models are loaded once and requests are serialized."""
import io
import json
import gc
import threading
import wave
from pathlib import Path
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import Response
from starlette.concurrency import run_in_threadpool
from faster_whisper import WhisperModel
from piper import PiperVoice

ROOT = Path(__file__).resolve().parent
lock = threading.Lock()
app = FastAPI()
whisper = WhisperModel(str(ROOT / 'models' / 'whisper-base.en'), device='cpu', compute_type='int8')
VOICE_IDS = {v['id'] for v in json.loads((ROOT.parent / 'src/main/resources/static/voices.json').read_text())}
piper = None
loaded_voice = None

def get_voice(code):
    global piper, loaded_voice
    if code not in VOICE_IDS:
        raise HTTPException(400, 'Unknown voice')
    path = ROOT / 'models' / f'{code}.onnx'
    if not path.is_file():
        raise HTTPException(503, 'Voice not downloaded. Run voice/download.py')
    if loaded_voice != code:
        piper = None
        loaded_voice = None
        gc.collect()
        piper = PiperVoice.load(str(path))
        loaded_voice = code
    return piper

@app.get('/health')
def health():
    return {'status': 'healthy', 'recognition': 'whisper-base.en', 'voice': loaded_voice, 'availableVoices': sorted(v for v in VOICE_IDS if (ROOT / 'models' / f'{v}.onnx').exists())}

@app.post('/transcribe')
async def transcribe(request: Request):
    data = await request.body()
    if not data or len(data) > 10 * 1024 * 1024:
        raise HTTPException(400, 'Recording must be between 1 byte and 10 MB')
    # PyAV detects the browser audio container, including WebM and MP4.
    try:
        text = await run_in_threadpool(recognize, data)
        return {'text': text}
    except Exception:
        raise HTTPException(422, 'Could not decode the recording')

@app.post('/synthesize')
def synthesize(body: dict):
    text = body.get('text')
    if not isinstance(text, str) or not text.strip() or len(text) > 4000:
        raise HTTPException(400, 'Text must contain 1–4000 characters')
    code = body.get('voice', 'en_US-lessac-medium')
    if not isinstance(code, str) or code not in VOICE_IDS:
        raise HTTPException(400, 'Unknown voice')
    audio = io.BytesIO()
    with lock:
        voice = get_voice(code)
        with wave.open(audio, 'wb') as wav:
            voice.synthesize_wav(text, wav)
    return Response(audio.getvalue(), media_type='audio/wav')

def recognize(data):
    with lock:
        segments, _ = whisper.transcribe(io.BytesIO(data), language='en', vad_filter=True)
        return ' '.join(segment.text.strip() for segment in segments).strip()
