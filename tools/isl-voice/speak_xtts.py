"""Reads one Islamic topic's "Read to me" sections in Mr A's voice with XTTS-v2 (voice copy from ref-long.wav, 25 s of his
   Grade 7 Design recording) and saves one MP3 per section in family-planner/islamic/audio.  Usage: python speak_xtts.py <KID-topic>"""
import json, os, sys, subprocess, time
os.environ["COQUI_TOS_AGREED"] = "1"
import torch
from TTS.api import TTS
torch.set_num_threads(os.cpu_count() or 4)
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "../.."))
OUT = os.path.join(ROOT, "family-planner/islamic/audio"); os.makedirs(OUT, exist_ok=True)
group = sys.argv[1]
secs = [s for s in json.load(open(os.path.join(HERE, "sections.json"))) if s["kid"] + "-" + s["topic"] == group]
t0 = time.time(); tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to("cpu"); print("model ready in", round(time.time() - t0), "s", flush=True)
ref = os.path.join(HERE, "ref-long.wav")
for s in secs:
    wav = os.path.join(OUT, s["key"] + ".wav"); mp3 = os.path.join(OUT, s["key"] + ".mp3"); t1 = time.time()
    tts.tts_to_file(text=s["text"], speaker_wav=ref, language="en", file_path=wav, split_sentences=True, speed=0.92 if s["kid"] == "OA" else 1.0)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-af", "loudnorm=I=-17:TP=-1.5", "-ac", "1", "-ar", "24000", "-b:a", "56k", mp3], check=True)
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3], capture_output=True, text=True).stdout or 0)
    os.remove(wav); print("done", s["key"], len(s["text"]), "chars,", round(d), "s of audio in", round(time.time() - t1), "s", flush=True)
    if os.environ.get("ONE"): break
