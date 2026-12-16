#!/usr/bin/env python3
"""
Generate natural Indonesian storyteller voiceover for Host ZR (auto-post-cartoon).
Engine: Gemini 2.5 Flash Preview TTS ONLY with automatic Multi-API Key Rotation & Fallback.
Policy: NEVER fall back to edge-tts. If all keys hit limit/fail, exit 42 so agent stops and notifies user.
Usage: python make_voiceover.py "<script text>" "<output.mp3>" [voice="Charon"]
"""
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
import wave


def load_env_file(path):
    vals = {}
    if not os.path.isfile(path):
        return vals
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            vals[k.strip()] = v.strip().strip('"').strip("'")
    return vals


def find_env_vars():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    candidates = [
        os.path.join(os.getcwd(), "api", ".env"),
        os.path.join(os.getcwd(), ".env"),
        os.path.join(script_dir, ".env"),
        os.path.expanduser("~/.gemini/config/voice-references/.env"),
    ]
    for c in candidates:
        if c and os.path.isfile(c):
            return c, load_env_file(c)
    return candidates[1], {}


def collect_keys(env_vars):
    ordered = []
    seen = set()

    def add(k):
        k = (k or "").strip().strip('"').strip("'")
        if k and k not in seen:
            seen.add(k)
            ordered.append(k)

    add(os.environ.get("GEMINI_API_KEY", "") or env_vars.get("GEMINI_API_KEY", ""))
    add(os.environ.get("GEMINI_API_KEY_1", "") or env_vars.get("GEMINI_API_KEY_1", ""))

    merged = dict(env_vars)
    merged.update(os.environ)
    numbered = []
    for name, val in merged.items():
        m = re.fullmatch(r"GEMINI_API_KEY_(\d+)", name)
        if m:
            numbered.append((int(m.group(1)), val))
    for _, val in sorted(numbered):
        add(val)

    for item in (os.environ.get("GEMINI_API_KEYS", "") or env_vars.get("GEMINI_API_KEYS", "")).split(","):
        add(item)

    return ordered


def main():
    if len(sys.argv) < 3:
        print('Usage: python make_voiceover.py "<text>" "<output.mp3>" [voice]', file=sys.stderr)
        sys.exit(1)

    text = sys.argv[1]
    out_mp3 = os.path.abspath(sys.argv[2])
    env_path, env_vars = find_env_vars()
    voice = sys.argv[3] if len(sys.argv) >= 4 else env_vars.get("VO_VOICE", os.environ.get("VO_VOICE", "Charon"))

    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        print(
            "FFMPEG_NOT_FOUND: Install FFmpeg dan pastikan ada di PATH "
            "(contoh Linux: apt-get install ffmpeg, Windows: winget install Gyan.FFmpeg).",
            file=sys.stderr,
        )
        sys.exit(3)

    keys = collect_keys(env_vars)
    if not keys:
        print(
            f"NO_GEMINI_API_KEYS: Tidak ada Gemini API key di {env_path}. "
            "Hentikan proses dan beri tahu user (JANGAN fallback ke edge-tts).",
            file=sys.stderr,
        )
        sys.exit(2)

    out_dir = os.path.dirname(out_mp3)
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    raw_wav = os.path.splitext(out_mp3)[0] + ".raw.wav"

    prompt = (
        "Speak the following Indonesian script in a relaxed, warm, expressive, conversational young Indonesian male storyteller tone — "
        "like a fun host casually telling a relatable money, psychology, or everyday-trick cartoon story to a close friend on TikTok/Reels. "
        "Use natural everyday Indonesian pronunciation, smooth lively pacing (~3 words/sec), short rhythmic pauses (0.3-0.5s), "
        "warm grounded baritone voice, playful curiosity on opening hooks and punchlines — NEVER stiff, robotic, or like a formal TV newsreader. "
        "Read ONLY the script below verbatim without adding extra words:\n\n"
        f"{text}"
    )

    payload = json.dumps({
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice}
                }
            },
        },
    }).encode("utf-8")

    succeeded = False
    for pass_idx in range(1, 3):
        saw_rate_limit = False
        for idx, key in enumerate(keys, start=1):
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key={key}"
            req = urllib.request.Request(
                url,
                data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=90) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                parts = data["candidates"][0]["content"]["parts"]
                inline = next(p["inlineData"] for p in parts if "inlineData" in p)
                pcm = base64.b64decode(inline["data"])
                with wave.open(raw_wav, "wb") as wf:
                    wf.setnchannels(1)
                    wf.setsampwidth(2)
                    wf.setframerate(24000)
                    wf.writeframes(pcm)
                print(f"Gemini TTS ({voice}) succeeded with API key #{idx}/{len(keys)} ({len(pcm)} bytes PCM)")
                succeeded = True
                break
            except urllib.error.HTTPError as e:
                body = e.read().decode("utf-8", errors="ignore")[:180].replace("\n", " ")
                print(f"[Pass {pass_idx}] API key #{idx}/{len(keys)} HTTP {e.code}: {body}", file=sys.stderr)
                if e.code in (429, 500, 502, 503, 504):
                    saw_rate_limit = True
            except Exception as e:
                print(f"[Pass {pass_idx}] API key #{idx}/{len(keys)} error: {e}", file=sys.stderr)
                saw_rate_limit = True

        if succeeded:
            break
        if pass_idx == 1 and saw_rate_limit:
            print("Semua API key kena limit sementara di putaran 1; tunggu 22 detik lalu coba putaran 2...", file=sys.stderr)
            time.sleep(22)
        else:
            break

    if not succeeded:
        print(
            f"ALL_GEMINI_KEYS_LIMITED: Semua {len(keys)} Gemini API key di {env_path} terkena limit/gagal. "
            "Berhenti dan beri tahu user terlebih dahulu (edge-tts fallback DINONAKTIFKAN).",
            file=sys.stderr,
        )
        sys.exit(42)

    cmd = [
        ffmpeg_bin, "-y", "-i", raw_wav,
        "-af", "highpass=f=80,equalizer=f=170:t=q:w=1.2:g=2.0,equalizer=f=3200:t=q:w=1.4:g=1.8,acompressor=threshold=-20dB:ratio=3.2:attack=12:release=120:makeup=2.5,loudnorm=I=-16:TP=-1.5:LRA=4",
        "-ar", "48000", "-c:a", "libmp3lame", "-b:a", "192k", out_mp3,
    ]
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if os.path.exists(raw_wav):
        os.remove(raw_wav)
    if proc.returncode != 0:
        print(f"FFmpeg mastering error: {proc.stderr[-400:]}", file=sys.stderr)
        sys.exit(proc.returncode)

    print(f"Voiceover saved (Gemini TTS {voice}): {out_mp3}")


if __name__ == "__main__":
    main()
