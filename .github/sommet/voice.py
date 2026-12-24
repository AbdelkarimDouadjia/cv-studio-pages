"""Records every French sentence of the site with an open French voice (Piper "siwis", CC BY 4.0).
The second person of a dialogue is "pierre", from Piper "upmc" (CC BY-SA 4.0), in a folder next to the first voice.

    pip install piper-tts numpy lameenc
    node --experimental-strip-types scripts/voice-list.ts > list.json
    python scripts/voice.py list.json path/to/vits-piper-fr_FR-siwis-medium

Writes public/voice/<pack>.mp3, one file per day, and public/voice/index.json:
{key of the sentence: [pack, first byte, last byte]}. Only packs whose text changed are recorded again.
A third argument is the output folder, for the news of the morning (see deploy/sommet-news.yml). It then writes voice.json.
"""
import json, re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

NEWS = len(sys.argv) > 3
OUT = Path(sys.argv[3]) if NEWS else Path(__file__).resolve().parent.parent / 'public' / 'voice'
SAY = [(r'(?<=\d)[ \u202f\u00a0](?=\d{3}\b)', ''), (r'\b1er\b', 'premier'), (r'\bkm/h\b', 'kilomètres heure'), (r'(\d) h (\d)', r'\1 heures \2'), (r'(\d) h\b', r'\1 heures'),
       (r'\bDELF\b', 'delf'), (r'\bCV\b', 'cévé'), (r'\bB2\b', 'bé deux'), (r'\bB1\b', 'bé un'), (r' ?%', ' pour cent'), (r'[«»“”()]', ' '), (r'^[—–-]\s*', ''), (r'\s[—–]\s', ', ')]
tts = {}

def init(model):
    from piper_tts import PiperVoice
    tts[0] = PiperVoice.load(str(next(Path(model).glob('*.onnx'))))
    second = list((Path(model).parent / 'vits-piper-fr_FR-upmc-medium').glob('*.onnx'))
    if second: tts[1] = PiperVoice.load(str(second[0]))

def pack(job):
    import lameenc, numpy as np
    from piper_tts import SynthesisConfig
    name, items = job
    out, spans, at = b'', {}, 0
    for it in items:
        text = it['t']
        for a, b in SAY: text = re.sub(a, b, text)
        text = re.sub(r'\s+', ' ', text).strip()
        if not re.search(r'[.!?…]$', text): text += '.'
        two = 1 if it.get('v') and 1 in tts else 0
        a = list(tts[two].synthesize(text, SynthesisConfig(length_scale=1.2 if two else 1.05, speaker_id=1 if two else None))); hz = a[0].sample_rate
        x = np.concatenate([y for c in a for y in (c.audio_float_array, np.zeros(int(hz * .12), np.float32))])
        x = np.concatenate([x * (0.85 / max(0.05, float(np.abs(x).max()))), np.zeros(int(hz * .28), np.float32)])
        enc = lameenc.Encoder(); enc.set_bit_rate(40); enc.set_in_sample_rate(hz); enc.set_channels(1); enc.set_quality(2); enc.silence()
        mp3 = bytes(enc.encode((x * 32767).astype(np.int16).tobytes()) + enc.flush())
        spans[it['k']] = [name, at, at + len(mp3)]; at += len(mp3); out += mp3
    (OUT / f'{name}.mp3').write_bytes(out)
    return spans

if __name__ == '__main__':
    packs = json.loads(Path(sys.argv[1]).read_text()); OUT.mkdir(parents=True, exist_ok=True)
    idx = OUT / ('voice.json' if NEWS else 'index.json'); old = json.loads(idx.read_text()) if idx.exists() else {}
    have = {}
    for k, v in old.items(): have.setdefault(v[0], {})[k] = v
    todo = [(n, i) for n, i in packs.items() if set(have.get(n, {})) != {x['k'] for x in i} or not (OUT / f'{n}.mp3').exists()]
    new = {k: v for n in packs if n not in dict(todo) for k, v in have.get(n, {}).items()}
    with ProcessPoolExecutor(3, initializer=init, initargs=(sys.argv[2],)) as ex:
        for i, s in enumerate(ex.map(pack, todo), 1):
            new.update(s); idx.write_text(json.dumps(new, separators=(',', ':'))); print(i, 'of', len(todo), flush=True)
    for f in OUT.glob('*.mp3'):
        if f.stem not in packs: f.unlink()
    idx.write_text(json.dumps(new, separators=(',', ':')))
