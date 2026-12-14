import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from tools.notify_telegram import send_telegram  # noqa: E402

EPISODE_PATH = ROOT / "remotion-app" / "public" / "data" / "episode.json"
VO_SCRIPT = ROOT / ".agents" / "skills" / "zr-motion" / "scripts" / "make_voiceover.py"
VO_OUTPUT = ROOT / "remotion-app" / "public" / "audio" / "vo.mp3"
FPS = 30


def get_audio_duration(mp3_path: Path) -> float:
    cmd = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(mp3_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return float(res.stdout.strip())


def main():
    parser = argparse.ArgumentParser(description="Generate VO Gemini TTS Charon (strict, no edge-tts fallback).")
    parser.add_argument("--episode", default=str(EPISODE_PATH), help="Path ke episode.json")
    parser.add_argument("--text", help="Teks naskah langsung (opsional, menimpa voiceover_script di episode.json)")
    parser.add_argument("--output", default=str(VO_OUTPUT), help="Path output MP3")
    args = parser.parse_args()

    ep_path = Path(args.episode)
    out_mp3 = Path(args.output)
    episode = json.loads(ep_path.read_text(encoding="utf-8")) if ep_path.exists() else {}

    script_text = (args.text or episode.get("voiceover_script") or "").strip()
    if not script_text:
        print("ERROR: Naskah voiceover kosong. Isi voiceover_script di episode.json atau kirim --text.", file=sys.stderr)
        sys.exit(1)

    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    cmd = [sys.executable, str(VO_SCRIPT), script_text, str(out_mp3)]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.stdout:
        print(proc.stdout)
    if proc.stderr:
        print(proc.stderr, file=sys.stderr)

    # Aturan ketat ZR Motion: exit code 42 = STOP & lapor user (NO edge-tts fallback)
    if proc.returncode == 42:
        send_telegram(
            "<b>⛔ ANTIGRAVITY AUTOMATION BERHENTI (EXIT 42)</b>\n"
            "Semua Gemini API key terkena limit saat membuat VO Charon.\n"
            "Sesuai standar ZR Motion, fallback edge-tts DINONAKTIFKAN."
        )
        sys.exit(42)

    if proc.returncode != 0:
        sys.exit(proc.returncode)

    duration = get_audio_duration(out_mp3)
    total_seconds = min(duration + 1.0, 58.5)
    total_frames = math.ceil(total_seconds * FPS)

    if episode:
        episode["audio_duration_sec"] = round(duration, 2)
        episode["fps"] = FPS
        episode["total_frames"] = total_frames
        episode["has_voiceover"] = True
        ep_path.write_text(json.dumps(episode, indent=2, ensure_ascii=False), encoding="utf-8")

    result = {
        "output_mp3": str(out_mp3),
        "audio_duration_sec": round(duration, 2),
        "fps": FPS,
        "total_frames": total_frames,
        "within_58s_limit": duration <= 57.5,
    }
    print(json.dumps(result, indent=2, ensure_ascii=False))
    if duration > 57.5:
        print(
            f"WARNING: Durasi VO {duration:.2f}s mendekati/melewati batas 58s. Persingkat naskah agar aman untuk semua platform.",
            file=sys.stderr,
        )


if __name__ == "__main__":
    main()
