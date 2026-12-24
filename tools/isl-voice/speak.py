"""Reads one Islamic topic's "Read to me" sections in Mr A's voice (F5-TTS zero-shot copy of tools/isl-voice/ref.wav,
   an 8.8-second clip of his Grade 7 Design recording) and saves one MP3 per section in family-planner/islamic/audio.
   Usage: python speak.py <KID-topic> "<reference transcript>" """
import json, os, sys, subprocess, time
from f5_tts.api import F5TTS
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "../.."))
OUT = os.path.join(ROOT, "family-planner/islamic/audio"); os.makedirs(OUT, exist_ok=True)
group, ref_text = sys.argv[1], sys.argv[2]
secs = [s for s in json.load(open(os.path.join(HERE, "sections.json"))) if s["kid"] + "-" + s["topic"] == group]
t0 = time.time(); tts = F5TTS(); print("model ready in", round(time.time() - t0), "s", flush=True)
for s in secs:
    wav = os.path.join(OUT, s["key"] + ".wav"); mp3 = os.path.join(OUT, s["key"] + ".mp3")
    t1 = time.time()
    tts.infer(ref_file=os.path.join(HERE, "ref.wav"), ref_text=ref_text, gen_text=s["text"], file_wave=wav,
              nfe_step=32, speed=0.9 if s["kid"] == "OA" else 0.97, cross_fade_duration=0.15, seed=7)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-af", "loudnorm=I=-17:TP=-1.5,afade=t=in:d=0.05",
                    "-ac", "1", "-ar", "24000", "-b:a", "56k", mp3], check=True)
    os.remove(wav); print("done", s["key"], len(s["text"]), "chars in", round(time.time() - t1), "s", flush=True)
    if os.environ.get("ONE"): break
