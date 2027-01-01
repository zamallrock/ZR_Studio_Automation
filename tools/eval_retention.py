#!/usr/bin/env python3
"""Evaluasi retensi penonton YouTube Studio khusus Shorts (default hook 5 detik).

Contoh pakai:
    python3 tools/eval_retention.py retention.csv --duration 40 --transcript file.srt
    python3 tools/eval_retention.py retention.csv --transcript out/animation/project/words.json
    python3 tools/eval_retention.py retention.csv --transcript zr_engine/public/data/motion_episode.json --json
"""
import argparse
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def _parse_number(raw: str) -> float | None:
    s = (raw or "").strip().replace("%", "").replace(" ", "")
    if not s:
        return None
    if "," in s and "." in s:
        # Format 1,234.56 atau 1.234,56
        if s.rfind(",") > s.rfind("."):
            s = s.replace(".", "").replace(",", ".")
        else:
            s = s.replace(",", "")
    elif "," in s:
        parts = s.split(",")
        if len(parts) == 2 and len(parts[1]) in (1, 2):
            # Desimal koma lokal Indonesia, mis. 85,5 -> 85.5
            s = f"{parts[0]}.{parts[1]}"
        else:
            # Pemisah ribuan, mis. 1,234 -> 1234
            s = s.replace(",", "")
    try:
        return float(s)
    except ValueError:
        return None


def load_retention_csv(path: Path) -> list[tuple[float, float]]:
    rows, _ = load_retention_csv_with_axis(path)
    return rows


def load_retention_csv_with_axis(path: Path) -> tuple[list[tuple[float, float]], str | None]:
    if not path.is_file():
        raise FileNotFoundError(f"File CSV retensi tidak ditemukan: {path}")
    rows: list[tuple[float, float]] = []
    detected_axis: str | None = None
    with open(path, newline="", encoding="utf-8-sig", errors="replace") as fh:
        sample = fh.read(2048)
        fh.seek(0)
        try:
            dialect = csv.Sniffer().sniff(sample, delimiters=",;\t")
        except csv.Error:
            dialect = csv.excel
        for row in csv.reader(fh, dialect):
            vals: list[float] = []
            for cell in row:
                num = _parse_number(cell)
                if num is not None:
                    vals.append(num)
            if len(vals) >= 2:
                rows.append((vals[0], vals[1]))
            elif row and detected_axis is None:
                first_hdr = (row[0] or "").strip().lower()
                if any(tok in first_hdr for tok in ("%", "percent", "persen", "pct", "progress")):
                    detected_axis = "percent"
                elif any(tok in first_hdr for tok in ("sec", "detik", "second", "time", "waktu")):
                    detected_axis = "seconds"
    rows.sort(key=lambda r: r[0])
    return rows, detected_axis


def _parse_srt_time(ts: str) -> float:
    m = re.match(r"(\d+):(\d+):(\d+)[,.](\d+)", ts.strip())
    if not m:
        return 0.0
    hh, mm, ss, ms = (int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4).ljust(3, "0")[:3]))
    return hh * 3600 + mm * 60 + ss + ms / 1000.0


def _load_srt_cues(text: str) -> list[dict]:
    cues: list[dict] = []
    blocks = re.split(r"\r?\n\r?\n+", text.strip())
    for block in blocks:
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        if not lines:
            continue
        ts_idx = next((i for i, ln in enumerate(lines) if "-->" in ln), None)
        if ts_idx is None:
            continue
        left, right = lines[ts_idx].split("-->", 1)
        start = _parse_srt_time(left)
        end = _parse_srt_time(right.split()[0])
        body = " ".join(lines[ts_idx + 1 :])
        body = re.sub(r"<[^>]+>", "", body).strip()
        if body:
            cues.append({"start": round(start, 3), "end": round(end, 3), "text": body, "beat_id": None})
    return cues


def load_transcript_cues(path: Path) -> list[dict]:
    if not path.is_file():
        raise FileNotFoundError(f"File transkrip tidak ditemukan: {path}")
    suffix = path.suffix.lower()
    raw = path.read_text(encoding="utf-8-sig", errors="replace")

    if suffix == ".srt":
        return _load_srt_cues(raw)

    if suffix == ".json":
        data = json.loads(raw)
        # Format 1: words.json dari jalur animation (list dict word/start/end/beat_id)
        if isinstance(data, list) and data and isinstance(data[0], dict) and "word" in data[0]:
            cues: list[dict] = []
            for item in data:
                word = str(item.get("word") or "").strip()
                if not word:
                    continue
                cues.append(
                    {
                        "start": float(item.get("start") or 0.0),
                        "end": float(item.get("end") or 0.0),
                        "text": word,
                        "beat_id": item.get("beat_id"),
                    }
                )
            return cues

        # Format 2: motion_episode.json / episode JSON dengan caption_lines
        if isinstance(data, dict) and isinstance(data.get("caption_lines"), list):
            fps = float(data.get("fps") or 30.0)
            cues = []
            for line in data["caption_lines"]:
                if not isinstance(line, dict):
                    continue
                sf = float(line.get("startFrame") or 0.0)
                ef = float(line.get("endFrame") or sf)
                tokens = line.get("tokens") or []
                txt = " ".join(str(t.get("text") or "").strip() for t in tokens if isinstance(t, dict)).strip()
                if txt:
                    cues.append(
                        {
                            "start": round(sf / fps, 3),
                            "end": round(ef / fps, 3),
                            "text": txt,
                            "beat_id": None,
                        }
                    )
            return cues

        raise ValueError(f"Format JSON transkrip tidak dikenali: {path}")

    # Fallback: coba parse seperti SRT
    cues = _load_srt_cues(raw)
    if not cues:
        raise ValueError(f"Format transkrip tidak didukung: {path}")
    return cues


def _infer_duration_from_cues(cues: list[dict] | None) -> float | None:
    if not cues:
        return None
    max_end = max((float(c.get("end") or 0.0) for c in cues), default=0.0)
    return round(max_end, 2) if max_end > 0 else None


def _context_at(cues: list[dict] | None, t_sec: float, window_sec: float = 2.5) -> tuple[str, str | None]:
    if not cues:
        return "", None
    hits = [c for c in cues if float(c["start"]) <= t_sec + window_sec and float(c["end"]) >= t_sec - window_sec]
    if not hits:
        return "", None
    said = " ".join(str(c["text"]).strip() for c in hits if c.get("text")).strip()[:160]
    beat_id = next((c.get("beat_id") for c in hits if c.get("beat_id")), None)
    return said, beat_id


def analyze_retention(
    rows: list[tuple[float, float]],
    duration_sec: float | None = None,
    hook_seconds: float = 5.0,
    cues: list[dict] | None = None,
    cliff_threshold: float = 1.5,
    axis: str = "auto",
) -> dict:
    if len(rows) < 4:
        raise ValueError(f"Data retensi terlalu sedikit ({len(rows)} titik, minimal 4 titik).")

    xs = [r[0] for r in rows]
    ys = [r[1] for r in rows]
    inferred_dur = duration_sec if (duration_sec and duration_sec > 0) else _infer_duration_from_cues(cues)

    if axis == "percent":
        pct_axis = True
    elif axis == "seconds":
        pct_axis = False
    else:
        max_x = max(xs)
        matches_dur = bool(inferred_dur and abs(max_x - inferred_dur) <= 2.0)
        pct_axis = (95.0 <= max_x <= 100.5) and not matches_dur

    def to_seconds(x: float) -> float | None:
        if not pct_axis:
            return round(x, 2)
        if inferred_dur:
            return round((x / 100.0) * inferred_dur, 2)
        return None

    def to_x(sec: float) -> float | None:
        if not pct_axis:
            return sec
        if inferred_dur:
            return (sec / inferred_dur) * 100.0
        return None

    start_y = ys[0] if ys[0] > 0 else 100.0
    end_y = ys[-1]

    hook_cutoff_x = to_x(hook_seconds)
    if hook_cutoff_x is None:
        hook_cutoff_x = 12.0  # fallback ~12% saat sumbu persen tanpa durasi

    hook_points = [y for x, y in rows if x <= hook_cutoff_x]
    if not hook_points:
        raise ValueError(
            f"Tidak ada titik retensi pada jendela hook <= {hook_seconds:.1f}s (x={hook_cutoff_x:.2f})."
        )
    hook_end_y = min(hook_points)
    hook_leak_pct = round(max(0.0, start_y - hook_end_y), 2)

    if hook_leak_pct < 20.0:
        hook_verdict = "SEHAT"
    elif hook_leak_pct < 35.0:
        hook_verdict = "BOCOR"
    else:
        hook_verdict = "PARAH"

    hook_3s_leak_pct: float | None = None
    cut_3s_x = to_x(3.0)
    if cut_3s_x is not None:
        pts_3s = [y for x, y in rows if x <= cut_3s_x]
        if pts_3s:
            hook_3s_leak_pct = round(max(0.0, start_y - min(pts_3s)), 2)

    drops: list[tuple[float, float, float, float]] = []
    for i in range(1, len(rows)):
        lost = ys[i - 1] - ys[i]
        span = (xs[i] - xs[i - 1]) or 1.0
        drops.append((lost / span, xs[i - 1], xs[i], lost))

    cliff_candidates = sorted(drops, key=lambda d: d[0], reverse=True)
    cliffs: list[dict] = []
    for _, x0, x1, lost in cliff_candidates:
        if lost < cliff_threshold:
            continue
        at_sec = to_seconds(x0)
        said, beat_id = _context_at(cues, at_sec) if at_sec is not None else ("", None)
        item = {
            "from": round(x0, 2),
            "to": round(x1, 2),
            "lost_pct": round(lost, 2),
            "at_seconds": at_sec,
            "said": said,
        }
        if beat_id:
            item["beat_id"] = beat_id
        cliffs.append(item)
        if len(cliffs) >= 5:
            break

    max_x = max(xs)
    end_mid_x = max_x * 0.90
    mid_rates = [rate for rate, x0, _, _ in drops if x0 > hook_cutoff_x and x0 <= end_mid_x and rate >= 0]
    slide_per_unit = round(sum(mid_rates) / len(mid_rates), 3) if mid_rates else 0.0

    recs: list[str] = []
    if hook_verdict == "PARAH":
        recs.append("Hook bocor parah (>=35%). Ganti kalimat pembuka 3 detik pertama dan visual frame 0.")
    elif hook_verdict == "BOCOR":
        recs.append("Hook mulai bocor (20-35%). Padatkan pembuka ke 8-14 kata dan langsung tampilkan masalah/angka.")
    if cliffs:
        first_c = cliffs[0]
        where = f"{first_c['at_seconds']:.1f}s" if first_c["at_seconds"] is not None else f"{first_c['from']}"
        recs.append(f"Cek titik drop terbesar (-{first_c['lost_pct']:.1f}% di {where}) dan potong bagian lambat di sekitarnya.")
    if slide_per_unit > (0.6 if pct_axis else 1.5):
        recs.append("Penurunan tengah cukup tinggi. Tambah pergantian visual/beat tiap 2-3 detik.")
    if not recs:
        recs.append("Retensi tergolong stabil. Pertahankan struktur hook dan pacing episode ini.")

    return {
        "points": len(rows),
        "axis": "percent" if pct_axis else "seconds",
        "duration_sec": inferred_dur,
        "hook_seconds": hook_seconds,
        "start_pct": round(start_y, 2),
        "end_pct": round(end_y, 2),
        "hook_leak_pct": hook_leak_pct,
        "hook_3s_leak_pct": hook_3s_leak_pct,
        "hook_verdict": hook_verdict,
        "cliffs": cliffs,
        "slide_per_unit": slide_per_unit,
        "slide_unit": "pct_per_pct" if pct_axis else "pct_per_sec",
        "recommendations": recs,
    }


def _format_human(report: dict, csv_path: Path) -> str:
    lines = [
        f"Evaluasi Retensi Shorts: {csv_path.name}",
        f"Titik data : {report['points']} ({report['axis']}) | {report['start_pct']:.1f}% -> {report['end_pct']:.1f}%",
        f"Durasi     : {report['duration_sec']}s" if report["duration_sec"] else "Durasi     : tidak diketahui (isi --duration untuk detik pasti)",
        "",
        f"HOOK LEAK ({report['hook_seconds']:.1f}s): -{report['hook_leak_pct']:.1f}% [{report['hook_verdict']}]",
    ]
    if report["hook_3s_leak_pct"] is not None:
        lines.append(f"  - Drop di 3.0s pertama: -{report['hook_3s_leak_pct']:.1f}%")
    lines.append("")
    lines.append("CLIFFS (titik penonton keluar tajam):")
    if report["cliffs"]:
        for c in report["cliffs"]:
            where = f"{c['at_seconds']:.1f}s" if c["at_seconds"] is not None else f"{c['from']}"
            beat = f" [{c['beat_id']}]" if c.get("beat_id") else ""
            said = f' | "{c["said"]}"' if c.get("said") else ""
            lines.append(f"  - -{c['lost_pct']:5.1f}% di {where:>6}{beat}{said}")
    else:
        lines.append("  - Tidak ada drop tajam di atas ambang.")
    lines.append("")
    lines.append(f"SLIDE (tengah video): {report['slide_per_unit']:.3f} ({report['slide_unit']})")
    lines.append("")
    lines.append("Rekomendasi:")
    for r in report["recommendations"]:
        lines.append(f"  - {r}")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Analisis retention.csv YouTube Studio khusus Shorts (default hook 5 detik).")
    parser.add_argument("csv_file", help="Path file retention.csv ekspor YouTube Studio")
    parser.add_argument("--duration", type=float, help="Durasi video dalam detik (opsional bila ada --transcript)")
    parser.add_argument("--hook-seconds", type=float, default=5.0, help="Jendela hook pembuka dalam detik (default: 5.0)")
    parser.add_argument("--transcript", help="Path transkrip opsional (.srt, words.json, atau motion_episode.json)")
    parser.add_argument("--cliff-threshold", type=float, default=1.5, help="Ambang drop tajam dalam persen (default: 1.5)")
    parser.add_argument("--axis", choices=["auto", "percent", "seconds"], default="auto", help="Mode sumbu X CSV (default: auto)")
    parser.add_argument("--json", action="store_true", help="Tampilkan output JSON")
    args = parser.parse_args()

    try:
        csv_path = Path(args.csv_file)
        rows, header_axis = load_retention_csv_with_axis(csv_path)
        effective_axis = args.axis if args.axis != "auto" else (header_axis or "auto")
        cues = load_transcript_cues(Path(args.transcript)) if args.transcript else None
        report = analyze_retention(
            rows,
            duration_sec=args.duration,
            hook_seconds=args.hook_seconds,
            cues=cues,
            cliff_threshold=args.cliff_threshold,
            axis=effective_axis,
        )
        if args.json:
            print(json.dumps(report, indent=2, ensure_ascii=False))
        else:
            print(_format_human(report, csv_path))
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
