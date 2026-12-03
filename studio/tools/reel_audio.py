#!/usr/bin/env python3
"""Add the house voice-over + music to a silent reel (owner choice, 26 Nov 2026).

Usage: python3 tools/reel_audio.py <silent.mp4> <lines.json> <out.mp4>
lines.json: [{"t": 0.25, "slot": 3.0, "text": "Looking for ..."}, ...]  one line per scene;
  t = start second (scene start + 0.25), slot = scene length. Lines are sped up (175-205 wpm)
  to fit slot-0.45 s; if a line still doesn't fit, it is reported: shorten the text.
Voice ALTERNATES per reel (owner, 26 Nov 2026): woman "Tara", then man "Aman" (both en_IN), tracked in
assets/audio/voice-ledger.json (keyed by output file, so re-running the same reel keeps its voice).
Override with --voice Tara|Aman. Music: original bed from tools/music_bed.py (no copyright).
Write "G S T", "D M" letter by letter; spell numbers out ("Twenty-four karat").
"""
import json, os, shutil, subprocess, sys, tempfile
FF = "/opt/homebrew/bin/ffmpeg" if os.path.exists("/opt/homebrew/bin/ffmpeg") else "ffmpeg"; FP = "/opt/homebrew/bin/ffprobe" if os.path.exists("/opt/homebrew/bin/ffprobe") else "ffprobe"
here = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
force = None
if "--voice" in args:
    i = args.index("--voice"); force = args[i + 1]; del args[i:i + 2]
src, lines_path, out = args[:3]
LEDGER = os.path.join(here, "..", "assets", "audio", "voice-ledger.json")
ledger = json.load(open(LEDGER)) if os.path.exists(LEDGER) else []
key = os.path.basename(out)
prev = [e for e in ledger if e["reel"] == key]
if force:
    VOICE = force
elif prev:
    VOICE = prev[-1]["voice"]
else:
    VOICE = "Aman" if (ledger and ledger[-1]["voice"] == "Tara") else "Tara"

lines = json.load(open(lines_path))
# owner, 2 Dec 2026: the first words were lost on Instagram (reel starts loading / viewer unmutes).
# Give every reel a 1-second music-only lead-in: the first line never starts before 1.0 s.
if lines and lines[0]["t"] < 1.0:
    shift = 1.0 - lines[0]["t"]
    lines[0]["t"] = 1.0
    lines[0]["slot"] = lines[0]["slot"] - shift
    print(f"first line moved to 1.0 s (music lead-in); its slot is now {lines[0]['slot']:.2f} s")
dur = float(subprocess.run([FP, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                           capture_output=True, text=True).stdout)
tmp = tempfile.mkdtemp(prefix="reelaudio-")
dry, bed = os.path.join(tmp, "dry.wav"), os.path.join(tmp, "bed.wav")
subprocess.run([sys.executable, os.path.join(here, "music_bed.py"), dry, f"{dur:.2f}"], check=True)
subprocess.run([FF, "-loglevel", "error", "-y", "-i", dry, "-af",
                "aecho=0.8:0.7:120|260:0.3|0.2,highpass=f=40,lowpass=f=9000,loudnorm=I=-18:TP=-2",
                "-ar", "48000", "-ac", "2", bed], check=True)
files, problems = [], []
if not lines:
    # MUSIC-ONLY reel (owner, 2 Dec 2026: not every reel needs a voice-over). Pass an empty lines file: []
    subprocess.run([FF, "-loglevel", "error", "-y", "-i", src, "-i", bed, "-filter_complex",
                    f"[1]volume=1.0,afade=t=in:st=0:d=0.6,afade=t=out:st={max(0, dur-1.2):.2f}:d=1.2,loudnorm=I=-14:TP=-1.5[out]",
                    "-map", "0:v", "-map", "[out]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-t", f"{dur:.2f}", "-movflags", "+faststart", out], check=True)
    print("music-only reel:", out)
    sys.exit(0)
for i, L in enumerate(lines):
    f = os.path.join(tmp, f"l{i}.aiff"); limit = L["slot"] - 0.45
    for rate in (175, 185, 195, 205):
        if not shutil.which("say"):
            sys.exit("Voice-over needs the Mac voices (say). In the cloud make the reel music-only: pass an empty lines file.")
        subprocess.run(["say", "-v", VOICE, "-r", str(rate), "-o", f, L["text"]], check=True)
        d = float(subprocess.run([FP, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f],
                                 capture_output=True, text=True).stdout)
        if d <= limit: break
    if d > limit + 0.1: problems.append(f"line {i+1} is {d:.2f}s for a {limit:.2f}s slot: shorten it")
    files.append((L["t"], f))
if problems:
    sys.exit("\n".join(problems))
ins = sum([["-i", f] for _, f in files], [])
delays = "".join(f"[{i+2}]adelay={int(t*1000)}|{int(t*1000)}[a{i}];" for i, (t, _) in enumerate(files))
mix = "".join(f"[a{i}]" for i in range(len(files)))
fc = (delays + f"{mix}amix=inputs={len(files)}:normalize=0,aformat=channel_layouts=stereo,aresample=48000,"
      "highpass=f=90,acompressor=threshold=-20dB:ratio=3,volume=1.6,asplit=2[vo][sc];"
      "[1]volume=0.55[mu];[mu][sc]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=400[duck];"
      "[duck][vo]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5[out]")
subprocess.run([FF, "-loglevel", "error", "-y", "-i", src, "-i", bed, *ins, "-filter_complex", fc,
                "-map", "0:v", "-map", "[out]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-t", f"{dur:.2f}", "-movflags", "+faststart", out], check=True)
ledger = [e for e in ledger if e["reel"] != key] + [{"reel": key, "voice": VOICE}]
json.dump(ledger, open(LEDGER, "w"), indent=1)
print(f"voiced reel ({VOICE}):", out)
