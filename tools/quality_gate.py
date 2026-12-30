import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

DEFAULT_MAX_FREEZE_SEC = {
    "motion": 2.5,
    "animation": 1.5,
}


def detect_black_frames(video_path: Path) -> list[str]:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", str(video_path),
            "-vf", "blackdetect=d=0.05:pic_th=0.98",
            "-an", "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"QC GAGAL: ffmpeg blackdetect gagal ({proc.returncode}): {proc.stderr[-300:]}")
    return [line.strip() for line in proc.stderr.splitlines() if "black_start" in line]


def detect_freeze_frames(video_path: Path, max_freeze_sec: float) -> list[str]:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", str(video_path),
            "-vf", f"freezedetect=n=0.001:d={max_freeze_sec}",
            "-an", "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"QC GAGAL: ffmpeg freezedetect gagal ({proc.returncode}): {proc.stderr[-300:]}")
    return [line.strip() for line in proc.stderr.splitlines() if "freeze_start" in line]


def verify_video(video_path: Path, report_path: Path, max_freeze_sec: float = 2.5) -> dict:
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
    v_bitrate_raw = v_stream.get("bit_rate") or info.get("format", {}).get("bit_rate") or 0
    a_bitrate_raw = a_stream.get("bit_rate") or 0
    try:
        video_bitrate_mbps = round(float(v_bitrate_raw) / 1_000_000.0, 2) if v_bitrate_raw else 0.0
    except Exception:
        video_bitrate_mbps = 0.0
    try:
        audio_bitrate_kbps = round(float(a_bitrate_raw) / 1000.0, 1) if a_bitrate_raw else 0.0
    except Exception:
        audio_bitrate_kbps = 0.0
    pix_fmt = str(v_stream.get("pix_fmt") or "")
    color_space = str(v_stream.get("color_space") or v_stream.get("color_primaries") or "")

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
    if vol_proc.returncode != 0:
        raise RuntimeError(f"QC GAGAL: ffmpeg volumedetect gagal ({vol_proc.returncode}): {vol_proc.stderr[-300:]}")
    match = re.search(r"mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", vol_proc.stderr)
    mean_db = float(match.group(1)) if match else -99.0
    if mean_db < -42.0:
        raise RuntimeError(f"QC GAGAL: Audio terlalu pelan atau bisu ({mean_db} dB).")

    black_hits = detect_black_frames(video_path)
    if black_hits:
        raise RuntimeError(f"QC GAGAL: Terdeteksi black flash atau frame hitam: {black_hits[0]}")

    freeze_hits = detect_freeze_frames(video_path, max_freeze_sec=max_freeze_sec)
    if freeze_hits:
        raise RuntimeError(
            f"QC GAGAL: Terdeteksi frame beku >= {max_freeze_sec}s: {freeze_hits[0]}"
        )

    report = {
        "ok": True,
        "video_path": str(video_path),
        "resolution": f"{width}x{height}",
        "fps": fps,
        "duration_sec": round(duration, 2),
        "size_mb": round(size_mb, 2),
        "video_bitrate_mbps": video_bitrate_mbps,
        "audio_bitrate_kbps": audio_bitrate_kbps,
        "pix_fmt": pix_fmt,
        "color_space": color_space,
        "mean_volume_db": mean_db,
        "black_frame_events": 0,
        "freeze_frame_events": 0,
        "max_freeze_sec": max_freeze_sec,
    }
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    return report


def main():
    parser = argparse.ArgumentParser(description="Validasi teknis MP4 (anti-black-frame & anti-freeze) sebelum upload.")
    parser.add_argument("--mode", choices=["motion", "animation"], default="motion", help="Jalur konten: motion atau animation")
    parser.add_argument("--video", help="Path ke file MP4 (opsional, default out/<mode>/final.mp4)")
    parser.add_argument("--report", help="Path output qc_report.json (opsional, default out/<mode>/qc_report.json)")
    parser.add_argument("--max-freeze", type=float, help="Batas maksimum frame beku dalam detik (default motion=2.5, animation=1.5)")
    args = parser.parse_args()

    video_path = Path(args.video) if args.video else ROOT / "out" / args.mode / "final.mp4"
    report_path = Path(args.report) if args.report else ROOT / "out" / args.mode / "qc_report.json"
    max_freeze = args.max_freeze if args.max_freeze is not None else DEFAULT_MAX_FREEZE_SEC[args.mode]

    try:
        report = verify_video(video_path, report_path, max_freeze_sec=max_freeze)
        print(json.dumps(report, indent=2, ensure_ascii=False))
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
