import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_VIDEO = ROOT / "out" / "final.mp4"
QC_REPORT_PATH = ROOT / "out" / "qc_report.json"


def verify_video(video_path: Path) -> dict:
    if not video_path.exists():
        raise RuntimeError(f"QC GAGAL: File video tidak ditemukan di {video_path}")

    probe = subprocess.run(
        [
            "ffprobe", "-v", "error",
            "-show_streams", "-show_format",
            "-of", "json", str(video_path),
        ],
        capture_output=True, text=True, check=True,
    )
    info = json.loads(probe.stdout)
    streams = info.get("streams", [])
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
    a_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)

    if not v_stream:
        raise RuntimeError("QC GAGAL: Stream video tidak ditemukan.")
    if not a_stream:
        raise RuntimeError("QC GAGAL: Stream audio tidak ditemukan.")

    width = int(v_stream.get("width", 0))
    height = int(v_stream.get("height", 0))
    fps_raw = v_stream.get("avg_frame_rate") or v_stream.get("r_frame_rate") or "0/1"
    try:
        num, den = fps_raw.split("/")
        fps = round(float(num) / float(den), 2) if float(den) else 0.0
    except Exception:
        fps = 0.0
    duration = float(info.get("format", {}).get("duration", 0))
    size_mb = video_path.stat().st_size / 1_048_576

    if (width, height) != (1080, 1920):
        raise RuntimeError(f"QC GAGAL: Resolusi {width}x{height}, wajib 1080x1920 (9:16).")
    if not (24.0 <= fps <= 60.5):
        raise RuntimeError(f"QC GAGAL: Frame rate {fps} fps tidak valid (wajib 24-60 fps).")
    if not (15.0 <= duration <= 59.5):
        raise RuntimeError(f"QC GAGAL: Durasi {duration:.2f}s di luar rentang aman 15-59.5 detik.")
    if size_mb > 150:
        raise RuntimeError(f"QC GAGAL: Ukuran file {size_mb:.1f} MB melebihi batas 150 MB.")

    vol_proc = subprocess.run(
        ["ffmpeg", "-i", str(video_path), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    match = re.search(r"mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", vol_proc.stderr)
    mean_db = float(match.group(1)) if match else -99.0
    if mean_db < -42.0:
        raise RuntimeError(f"QC GAGAL: Audio terlalu pelan/bisu ({mean_db} dB).")

    report = {
        "ok": True,
        "video_path": str(video_path),
        "resolution": f"{width}x{height}",
        "fps": fps,
        "duration_sec": round(duration, 2),
        "size_mb": round(size_mb, 2),
        "mean_volume_db": mean_db,
    }
    QC_REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    QC_REPORT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    return report


def main():
    parser = argparse.ArgumentParser(description="Validasi teknis MP4 sebelum upload ke 4 platform.")
    parser.add_argument("--video", default=str(DEFAULT_VIDEO), help="Path ke file MP4")
    args = parser.parse_args()

    try:
        report = verify_video(Path(args.video))
        print(json.dumps(report, indent=2, ensure_ascii=False))
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
