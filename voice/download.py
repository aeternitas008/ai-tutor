from pathlib import Path
from huggingface_hub import snapshot_download
from piper.download_voices import download_voice
import urllib.request
root = Path(__file__).resolve().parent / 'models'
root.mkdir(exist_ok=True)
snapshot_download('Systran/faster-whisper-base.en', local_dir=str(root / 'whisper-base.en'))
download_voice('en_US-lessac-medium', root)
urllib.request.urlretrieve('https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/MODEL_CARD', root / 'en_US-lessac-medium.MODEL_CARD')
