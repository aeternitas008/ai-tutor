from pathlib import Path
from huggingface_hub import snapshot_download
from piper.download_voices import download_voice
import urllib.request
root = Path(__file__).resolve().parent / 'models'
root.mkdir(exist_ok=True)
snapshot_download('Systran/faster-whisper-base.en', local_dir=str(root / 'whisper-base.en'))
import json
voices = json.loads((root.parent.parent / 'src/main/resources/static/voices.json').read_text())
for voice in voices:
    code = voice['id']
    download_voice(code, root)
    language, name, quality = code.split('-')
    family = language.split('_')[0]
    urllib.request.urlretrieve(f'https://huggingface.co/rhasspy/piper-voices/resolve/main/{family}/{language}/{name}/{quality}/MODEL_CARD', root / f'{code}.MODEL_CARD')
    print('Downloaded', code, flush=True)
