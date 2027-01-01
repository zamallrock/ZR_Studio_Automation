#!/usr/bin/env python3
"""Riset video outlier per channel berdasarkan kelipatan views terhadap median channel.

Tanpa API key dan tanpa login. Mendukung input:
- collected.json (list dict atau {"videos": [...]})
- dump yt-dlp --flat-playlist -J (single dict dengan "entries" atau list dump)
- file .jsonl

Contoh pakai:
    python3 tools/research_outliers.py collected.json --min 2.0
    python3 tools/research_outliers.py collected.json --min 2.0 --max-duration 65 --json
    python3 tools/research_outliers.py --fetch-urls https://www.youtube.com/@zamallrockk/shorts --save-collected out/collected.json
"""
import argparse
import json
import re
import shutil
import statistics
import subprocess
import sys
from pathlib import Path

FORMULA_PATTERNS: list[tuple[str, list[str]]] = [
    ("Kesalahan / Larangan", [r"\b(jangan|stop|hindari|kesalahan|salah|gagal|rugi|bahaya|fatal|don'?t|mistake|avoid|never|wrong)\b"]),
    ("Kontra-Intuitif / Rahasia", [r"\b(ternyata|padahal|rahasia|jarang|nggak banyak|belum tahu|tersembunyi|mitos|fakta|secret|actually|nobody|truth|hidden|myth)\b"]),
    ("Perbandingan / Versus", [r"\b(vs\.?|versus|banding|perbandingan|beda|bedanya|lebih baik|mana yang|choose|compare|better than)\b"]),
    ("Cara / Tutorial Cepat", [r"\b(cara|tutorial|langkah|trik|tips|panduan|otomatis|bikin|tanpa|how to|guide|fix|build|step)\b"]),
    ("Pertanyaan / Mengapa", [r"\?$", r"\b(kenapa|mengapa|apa jadinya|apakah|gimana|bagaimana|why|what if|how does)\b"]),
    ("Eksperimen / Hasil Nyata", [r"\b(coba|uji|eksperimen|tes|hasilnya|selama \d+|sehari|seminggu|sebulan|i tried|tested|days?|hours?|result)\b"]),
    ("Angka & Daftar", [r"\b\d+\s+(cara|trik|tips|alasan|fitur|tools?|alat|kesalahan|langkah|fakta|hal|things?|ways?|tips?|reasons?)\b", r"^\s*\d+\b"]),
]


def classify_title_formula(title: str) -> str:
    t = (title or "").strip()
    best_name = "Umum"
    best_hits = 0
    for name, patterns in FORMULA_PATTERNS:
        hits = sum(1 for pat in patterns if re.search(pat, t, re.I))
        if hits > best_hits:
            best_hits = hits
            best_name = name
    return best_name


def _normalize_video_entry(item: dict, fallback_channel: str = "") -> dict | None:
    if not isinstance(item, dict):
        return None
    title = str(item.get("title") or "").strip()
    if not title or title in ("[Deleted video]", "[Private video]"):
        return None
    channel = str(
        item.get("channel")
        or item.get("uploader")
        or item.get("channel_title")
        or fallback_channel
        or "?"
    ).strip()
    views_raw = item.get("views")
    if views_raw is None:
        views_raw = item.get("view_count")
    try:
        views = int(float(views_raw or 0))
    except (TypeError, ValueError):
        views = 0

    dur_raw = item.get("duration")
    try:
        duration = float(dur_raw) if dur_raw is not None else None
    except (TypeError, ValueError):
        duration = None

    url = str(item.get("url") or item.get("webpage_url") or "").strip()
    if not url and item.get("id"):
        vid_id = str(item["id"]).strip()
        if re.fullmatch(r"[A-Za-z0-9_-]{8,15}", vid_id):
            url = f"https://www.youtube.com/watch?v={vid_id}"

    return {
        "channel": channel,
        "title": title,
        "views": views,
        "duration": duration,
        "url": url,
    }


def _extract_from_obj(obj) -> list[dict]:
    videos: list[dict] = []
    if isinstance(obj, dict):
        if isinstance(obj.get("entries"), list):
            ch_name = str(obj.get("channel") or obj.get("uploader") or obj.get("title") or "").strip()
            for entry in obj["entries"]:
                norm = _normalize_video_entry(entry, fallback_channel=ch_name)
                if norm:
                    videos.append(norm)
        elif isinstance(obj.get("videos"), list):
            for entry in obj["videos"]:
                norm = _normalize_video_entry(entry)
                if norm:
                    videos.append(norm)
        else:
            norm = _normalize_video_entry(obj)
            if norm:
                videos.append(norm)
    elif isinstance(obj, list):
        for item in obj:
            videos.extend(_extract_from_obj(item))
    return videos


def load_collected_videos(path: Path) -> list[dict]:
    if not path.is_file():
        raise FileNotFoundError(f"File collected tidak ditemukan: {path}")
    raw = path.read_text(encoding="utf-8-sig", errors="replace").strip()
    if not raw:
        return []
    if path.suffix.lower() == ".jsonl":
        videos: list[dict] = []
        for line in raw.splitlines():
            line = line.strip()
            if not line:
                continue
            videos.extend(_extract_from_obj(json.loads(line)))
        return videos
    return _extract_from_obj(json.loads(raw))


def _validate_youtube_url(url: str) -> str:
    import urllib.parse
    raw = (url or "").strip()
    if not raw or raw.startswith("-"):
        raise ValueError(f"URL YouTube tidak valid: {url!r}")
    parsed = urllib.parse.urlparse(raw)
    host = (parsed.hostname or "").lower()
    if parsed.scheme != "https" or parsed.username or parsed.password:
        raise ValueError(f"URL YouTube wajib https tanpa kredensial: {url!r}")
    if host not in {"youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"}:
        raise ValueError(f"Host YouTube tidak diizinkan: {host!r}")
    return raw


def fetch_channels_with_ytdlp(urls: list[str], playlist_end: int = 30) -> list[dict]:
    ytdlp = shutil.which("yt-dlp")
    if not ytdlp:
        raise RuntimeError("yt-dlp tidak ditemukan di PATH. Install yt-dlp atau gunakan file collected.json.")
    videos: list[dict] = []
    for url in urls:
        safe_url = _validate_youtube_url(url)
        proc = subprocess.run(
            [ytdlp, "--flat-playlist", "-J", "--playlist-end", str(playlist_end), "--", safe_url],
            capture_output=True,
            text=True,
            timeout=90,
        )
        if proc.returncode != 0:
            err = (proc.stderr or proc.stdout or "").strip()[:300]
            raise RuntimeError(f"yt-dlp gagal untuk {safe_url} ({proc.returncode}): {err}")
        data = json.loads(proc.stdout)
        videos.extend(_extract_from_obj(data))
    return videos


def analyze_outliers(
    videos: list[dict],
    min_multiple: float = 2.0,
    min_videos: int = 4,
    max_duration: float | None = None,
    top_n: int = 25,
) -> dict:
    filtered: list[dict] = []
    for v in videos:
        norm = _normalize_video_entry(v)
        if not norm:
            continue
        if max_duration is not None and norm["duration"] is not None and norm["duration"] > max_duration:
            continue
        filtered.append(norm)

    by_channel: dict[str, list[dict]] = {}
    for v in filtered:
        by_channel.setdefault(v["channel"], []).append(v)

    outliers: list[dict] = []
    skipped_thin: list[dict] = []

    for channel, vids in by_channel.items():
        if len(vids) < min_videos:
            skipped_thin.append({"channel": channel, "count": len(vids)})
            continue
        views_list = [float(v["views"]) for v in vids]
        median_views = statistics.median(views_list)
        if median_views <= 0:
            skipped_thin.append({"channel": channel, "count": len(vids), "reason": "median_zero"})
            continue
        for v in vids:
            multiple = float(v["views"]) / median_views
            if multiple >= min_multiple:
                outliers.append(
                    {
                        "channel": channel,
                        "title": v["title"],
                        "views": v["views"],
                        "median": int(round(median_views)),
                        "multiple": round(multiple, 2),
                        "duration": v["duration"],
                        "formula": classify_title_formula(v["title"]),
                        "url": v["url"],
                    }
                )

    outliers.sort(key=lambda r: (-r["multiple"], -r["views"]))
    outliers = outliers[: max(1, top_n)]

    formula_counts: dict[str, int] = {}
    for row in outliers:
        f = row["formula"]
        formula_counts[f] = formula_counts.get(f, 0) + 1
    top_formulas = [
        {"formula": k, "count": v}
        for k, v in sorted(formula_counts.items(), key=lambda x: (-x[1], x[0]))
    ]

    return {
        "total_videos": len(filtered),
        "total_channels": len(by_channel),
        "min_multiple": min_multiple,
        "min_videos": min_videos,
        "max_duration": max_duration,
        "outliers": outliers,
        "skipped_thin_channels": skipped_thin,
        "top_formulas": top_formulas,
    }


def _format_human(result: dict) -> str:
    lines = [
        f"Riset Outlier: {result['total_videos']} video dari {result['total_channels']} channel (ambang >= {result['min_multiple']:.1f}x median)",
        "",
    ]
    if result["outliers"]:
        for r in result["outliers"]:
            lines.append(
                f"  {r['multiple']:5.2f}x | {r['views']:>9,} views (median {r['median']:>9,}) | {r['channel'][:20]:<20} | {r['title']}"
            )
            lines.append(f"          Pola: {r['formula']}" + (f" | {r['url']}" if r.get("url") else ""))
    else:
        lines.append("  Tidak ada video yang melewati ambang outlier.")

    if result["skipped_thin_channels"]:
        thin_str = ", ".join(f"{c['channel']} ({c['count']})" for c in result["skipped_thin_channels"][:8])
        lines.append("")
        lines.append(f"Channel dilewati (< {result['min_videos']} video): {thin_str}")

    if result["top_formulas"]:
        lines.append("")
        lines.append("Pola judul dominan pada outlier:")
        for f in result["top_formulas"]:
            lines.append(f"  - {f['count']}x {f['formula']}")
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Ranking video outlier per channel terhadap median views sendiri.")
    parser.add_argument("input_file", nargs="?", help="Path collected.json, dump yt-dlp -J, atau .jsonl")
    parser.add_argument("--fetch-urls", nargs="+", help="Ambil daftar video langsung via yt-dlp --flat-playlist -J")
    parser.add_argument("--playlist-end", type=int, default=30, help="Batas video per channel saat --fetch-urls (default: 30)")
    parser.add_argument("--save-collected", help="Simpan hasil fetch ke file JSON")
    parser.add_argument("--min", dest="min_multiple", type=float, default=2.0, help="Kelipatan minimum terhadap median channel (default: 2.0)")
    parser.add_argument("--min-videos", type=int, default=4, help="Jumlah video minimum per channel agar median valid (default: 4)")
    parser.add_argument("--max-duration", type=float, help="Filter durasi maksimal dalam detik (mis. 65 khusus Shorts)")
    parser.add_argument("--top", type=int, default=25, help="Jumlah outlier maksimum yang ditampilkan (default: 25)")
    parser.add_argument("--json", action="store_true", help="Tampilkan output JSON")
    args = parser.parse_args()

    if not args.input_file and not args.fetch_urls:
        parser.error("Berikan input_file (collected.json) atau gunakan --fetch-urls.")

    try:
        videos: list[dict] = []
        if args.input_file:
            videos.extend(load_collected_videos(Path(args.input_file)))
        if args.fetch_urls:
            fetched = fetch_channels_with_ytdlp(args.fetch_urls, playlist_end=args.playlist_end)
            videos.extend(fetched)
            if args.save_collected:
                out_p = Path(args.save_collected)
                out_p.parent.mkdir(parents=True, exist_ok=True)
                out_p.write_text(json.dumps(videos, indent=2, ensure_ascii=False), encoding="utf-8")

        result = analyze_outliers(
            videos,
            min_multiple=args.min_multiple,
            min_videos=args.min_videos,
            max_duration=args.max_duration,
            top_n=args.top,
        )
        if args.json:
            print(json.dumps(result, indent=2, ensure_ascii=False))
        else:
            print(_format_human(result))
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
