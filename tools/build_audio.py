"""Build the sound clips and waveforms for every exhaust in site/assets/data.js.

    python -I tools/build_audio.py            # only what's new or changed
    python -I tools/build_audio.py --all      # rebuild every clip

For each exhaust it:
  1. downloads the video's audio once into audio-src/<id>.* (skipped if it's already there),
  2. cuts the clip [from, to], levels it to the same loudness as the others (two-pass loudnorm,
     -16 LUFS) with a short fade in/out, and saves site/audio/<id>.m4a (AAC 128 kbit/s),
  3. measures its loudness 20 times a second into site/assets/peaks.js (the waveforms and the
     little level bars in the play buttons are drawn from that).

Needs: node, yt-dlp, ffmpeg on PATH.
YouTube etiquette (same rules as VALOLENS2): one download per video, 25 s between downloads,
and if YouTube asks to "confirm you're not a bot", stop and wait a few hours.
"""
import json, subprocess, sys, time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
SRC = ROOT / "audio-src"
OUT = SITE / "audio"
STAMP = SRC / "clips-built.json"      # remembers which clip times each file was built with
RATE = 20                              # loudness values per second of clip
TARGET = "I=-16:TP=-1.5:LRA=11"


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, text=True, **kw)


def exhausts():
    js = (SITE / "assets" / "data.js").as_posix()
    out = run(["node", "-e", f"globalThis.window={{}};require({json.dumps(js)});"
                             "process.stdout.write(JSON.stringify(window.EXHAUSTS))"]).stdout
    return json.loads(out)


def source(x, last_download):
    found = [p for p in SRC.glob(f"{x['id']}.*") if p.suffix not in (".json", ".part")]
    if found:
        return found[0], last_download
    wait = 25 - (time.time() - last_download)
    if wait > 0:
        time.sleep(wait)
    print(f"  downloading audio of {x['video']} ...")
    r = subprocess.run(["yt-dlp", "-q", "--no-warnings", "-f", "ba", "-o", str(SRC / f"{x['id']}.%(ext)s"),
                        f"https://www.youtube.com/watch?v={x['video']}"], capture_output=True, text=True)
    if "confirm you" in (r.stderr + r.stdout).lower():
        sys.exit("YouTube asked for a bot check. Stop here and try again in a few hours.")
    if r.returncode:
        sys.exit(f"Download failed for {x['id']}:\n{r.stderr[-800:]}\n"
                 "If it says 403, update yt-dlp:  python -m pip install -U \"yt-dlp[default]\"")
    return next(p for p in SRC.glob(f"{x['id']}.*") if p.suffix != ".part"), time.time()


def build_clip(src, dst, start, end):
    dur = end - start
    fades = f"afade=t=in:d=0.4,afade=t=out:st={max(0, dur - 0.7):.2f}:d=0.7"
    # pass 1: measure loudness of the cut
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-ss", str(start), "-to", str(end), "-i", str(src),
                        "-af", f"{fades},loudnorm={TARGET}:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    measured = (f"measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
                f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    # pass 2: apply exactly
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-ss", str(start), "-to", str(end), "-i", str(src),
         "-af", f"{fades},loudnorm={TARGET}:{measured}", "-ar", "44100", "-ac", "2",
         "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(dst)])


def envelope(path):
    """Loudness of the clip, RATE values per second, 0..100."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    step = 8000 // RATE
    n = len(x) // step
    rms = np.sqrt(np.mean(x[:n * step].reshape(n, step) ** 2, axis=1))
    rms = np.sqrt(np.clip(rms / (np.percentile(rms, 99) or 1), 0, 1))   # gentle curve so quiet parts stay visible
    return [int(round(100 * v)) for v in rms]


def main():
    SRC.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    stamps = json.loads(STAMP.read_text()) if STAMP.exists() else {}
    rebuild_all = "--all" in sys.argv
    last_download = 0.0
    waves = {}
    for x in exhausts():
        start, end = x["clip"]
        dst = OUT / f"{x['id']}.m4a"
        print(f"{x['id']}: clip {start}-{end} s")
        if rebuild_all or not dst.exists() or stamps.get(x["id"]) != [start, end]:
            src, last_download = source(x, last_download)
            build_clip(src, dst, start, end)
            stamps[x["id"]] = [start, end]
            print(f"  built {dst.relative_to(ROOT)} ({dst.stat().st_size // 1024} KB)")
        waves[x["id"]] = envelope(dst)
    STAMP.write_text(json.dumps(stamps, indent=1))
    (SITE / "assets" / "peaks.js").write_text(
        f"// Generated by tools/build_audio.py: loudness of each sound clip, {RATE} values per second, 0-100.\n"
        f"window.WAVES = {{rate:{RATE},clips:" + json.dumps(waves, separators=(",", ":")) + "};\n", encoding="utf-8")
    print("wrote site/assets/peaks.js")


if __name__ == "__main__":
    main()
