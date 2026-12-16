import argparse
import json
import math
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from tools.notify_telegram import send_telegram  # noqa: E402

FPS = 30

MODE_DEFAULTS = {
    "motion": {
        "episode": ROOT / "remotion-app" / "public" / "data" / "motion_episode.json",
        "output": ROOT / "remotion-app" / "public" / "audio" / "vo_motion.mp3",
        "vo_rel": "audio/vo_motion.mp3",
        "vo_script": ROOT / ".agents" / "skills" / "zr-motion" / "scripts" / "make_voiceover.py",
        "label": "ZR Motion",
    },
    "cartoon": {
        "episode": ROOT / "remotion-app" / "public" / "data" / "cartoon_episode.json",
        "output": ROOT / "remotion-app" / "public" / "audio" / "vo_cartoon.mp3",
        "vo_rel": "audio/vo_cartoon.mp3",
        "vo_script": ROOT / ".agents" / "skills" / "zr-cartoon" / "scripts" / "make_voiceover.py",
        "label": "ZR Cartoon",
    },
}


def get_audio_duration(mp3_path: Path) -> float:
    cmd = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(mp3_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return float(res.stdout.strip())


def detect_speech_segments(mp3_path: Path, duration: float) -> list[tuple[float, float]]:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", str(mp3_path),
            "-af", "silencedetect=noise=-34dB:d=0.14",
            "-f", "null", "-",
        ],
        capture_output=True, text=True,
    )
    silences: list[tuple[float, float]] = []
    cur_start: float | None = None
    for line in proc.stderr.splitlines():
        m_start = re.search(r"silence_start:\s*([0-9.]+)", line)
        m_end = re.search(r"silence_end:\s*([0-9.]+)", line)
        if m_start:
            cur_start = float(m_start.group(1))
        elif m_end and cur_start is not None:
            silences.append((cur_start, float(m_end.group(1))))
            cur_start = None
    if cur_start is not None:
        silences.append((cur_start, duration))

    segments: list[tuple[float, float]] = []
    cursor = 0.0
    for s_start, s_end in silences:
        if s_start - cursor >= 0.08:
            segments.append((cursor, min(s_start, duration)))
        cursor = max(cursor, min(s_end, duration))
    if duration - cursor >= 0.08:
        segments.append((cursor, duration))

    if not segments:
        return [(0.0, max(0.2, duration))]
    return segments


def _estimate_word_weight(word: str) -> float:
    clean = re.sub(r"[^a-zA-Z0-9]", "", word)
    if not clean:
        return 1.0
    if len(clean) <= 3 and clean.isupper() and any(c.isalpha() for c in clean):
        syllables = len(clean)
    else:
        groups = re.findall(r"[aiueoAIUEO]+|[0-9]+", clean)
        syllables = max(1, len(groups)) if groups else max(1, math.ceil(len(clean) / 3))
    punct_bonus = 0.75 if re.search(r"[.!?,;:]$", word) else 0.0
    return float(syllables) + punct_bonus


def _split_clauses(words: list[str]) -> list[list[str]]:
    clauses: list[list[str]] = []
    buf: list[str] = []
    for w in words:
        buf.append(w)
        if re.search(r"[.!?,;:]$", w) and not re.fullmatch(r"\d+\.", w):
            clauses.append(buf)
            buf = []
    if buf:
        clauses.append(buf)
    return clauses


def _assign_clauses_to_segments(
    clauses: list[list[str]], segments: list[tuple[float, float]]
) -> list[tuple[list[str], tuple[float, float]]]:
    # Align contiguous punctuation clauses to acoustic speech segments via DP.
    m = len(segments)
    n = len(clauses)
    clause_w = [sum(_estimate_word_weight(w) for w in c) for c in clauses]
    total_cw = sum(clause_w) or 1.0
    seg_d = [max(0.05, e - s) for s, e in segments]
    total_sd = sum(seg_d) or 1.0

    if n >= m >= 2:
        pref_cw = [0.0]
        for w in clause_w:
            pref_cw.append(pref_cw[-1] + w)
        pref_sd = [0.0]
        for d in seg_d:
            pref_sd.append(pref_sd[-1] + d)

        inf = 1e18
        dp = [[inf] * (n + 1) for _ in range(m + 1)]
        back = [[-1] * (n + 1) for _ in range(m + 1)]
        dp[0][0] = 0.0

        for i in range(1, m + 1):
            sd_frac = seg_d[i - 1] / total_sd
            for j in range(i, n - (m - i) + 1):
                for k in range(i - 1, j):
                    cw_frac = (pref_cw[j] - pref_cw[k]) / total_cw
                    cost = dp[i - 1][k] + abs(cw_frac - sd_frac) ** 2
                    if cost < dp[i][j]:
                        dp[i][j] = cost
                        back[i][j] = k

        spans: list[tuple[int, int]] = []
        cur_j = n
        for i in range(m, 0, -1):
            prev_k = back[i][cur_j]
            spans.append((prev_k, cur_j))
            cur_j = prev_k
        spans.reverse()
        return [
            ([w for c in clauses[a:b] for w in c], segments[i])
            for i, (a, b) in enumerate(spans)
        ]

    return [([w for c in clauses for w in c], (0.0, total_sd))]


def _active_time_to_wall(active_t: float, segments: list[tuple[float, float]]) -> float:
    rem = max(0.0, active_t)
    for idx, (s, e) in enumerate(segments):
        span = max(0.01, e - s)
        if rem <= span or idx == len(segments) - 1:
            return min(e, s + rem)
        rem -= span
    return segments[-1][1]


def compute_word_timings(
    script_text: str, segments: list[tuple[float, float]]
) -> list[tuple[str, float, float]]:
    words = [w for w in script_text.strip().split() if w]
    if not words:
        return []

    clauses = _split_clauses(words)
    pairs = _assign_clauses_to_segments(clauses, segments)

    word_timings: list[tuple[str, float, float]] = []
    if len(pairs) == 1:
        all_words = pairs[0][0]
        weights = [_estimate_word_weight(w) for w in all_words]
        total_w = sum(weights) or 1.0
        total_active = sum(max(0.05, e - s) for s, e in segments)
        acc = 0.0
        for w, wt in zip(all_words, weights):
            t0 = _active_time_to_wall(acc, segments)
            acc += (wt / total_w) * total_active
            t1 = _active_time_to_wall(acc, segments)
            word_timings.append((w, t0, max(t0 + 0.04, t1)))
    else:
        for seg_words, (s_start, s_end) in pairs:
            weights = [_estimate_word_weight(w) for w in seg_words]
            total_w = sum(weights) or 1.0
            span = max(0.05, s_end - s_start)
            cur = s_start
            for w, wt in zip(seg_words, weights):
                nxt = cur + (wt / total_w) * span
                word_timings.append((w, cur, max(cur + 0.04, nxt)))
                cur = nxt

    return word_timings


def build_caption_lines_from_timings(
    word_timings: list[tuple[str, float, float]], duration: float, fps: int = FPS
) -> list[dict]:
    if not word_timings:
        return []

    lines_raw: list[list[tuple[str, float, float]]] = []
    buf: list[tuple[str, float, float]] = []
    for item in word_timings:
        buf.append(item)
        joined = " ".join(x[0] for x in buf)
        has_punct = bool(re.search(r"[.!?,;:]$", item[0]))
        if len(buf) >= 5 or len(joined) >= 28 or (has_punct and len(buf) >= 2):
            lines_raw.append(buf)
            buf = []
    if buf:
        lines_raw.append(buf)

    caption_lines: list[dict] = []
    for idx, group in enumerate(lines_raw):
        line_start = 0 if idx == 0 else caption_lines[-1]["endFrame"]
        tokens = []
        tok_floor = line_start
        for w_i, (word, t0, t1) in enumerate(group):
            f0 = max(tok_floor, round(t0 * fps))
            if w_i + 1 < len(group):
                f1 = max(f0 + 2, round(group[w_i + 1][1] * fps))
            else:
                f1 = max(f0 + 2, round(t1 * fps))
            tokens.append({"text": word, "startFrame": f0, "endFrame": f1})
            tok_floor = f1

        next_line_start = (
            max(tok_floor, round(lines_raw[idx + 1][0][1] * fps))
            if idx + 1 < len(lines_raw)
            else max(tok_floor, round(duration * fps))
        )
        caption_lines.append({
            "startFrame": line_start,
            "endFrame": max(line_start + 3, next_line_start),
            "tokens": tokens,
        })

    return caption_lines


def build_caption_lines(script_text: str, mp3_path: Path, duration: float, fps: int = FPS) -> list[dict]:
    segments = detect_speech_segments(mp3_path, duration)
    timings = compute_word_timings(script_text, segments)
    return build_caption_lines_from_timings(timings, duration, fps)


def extract_beat_narrations(episode: dict) -> list[str]:
    keys = ("beat1_intro", "beat2_comparison", "beat3_fact", "beat4_finale")
    parts = []
    for k in keys:
        nar = ((episode.get(k) or {}).get("narration") or "").strip()
        if nar:
            parts.append(nar)
    return parts if len(parts) == 4 else []


def compute_beat_frames(
    beat_narrations: list[str],
    word_timings: list[tuple[str, float, float]],
    total_frames: int,
    fps: int = FPS,
) -> dict[str, int]:
    if len(beat_narrations) != 4 or not word_timings:
        return {
            "b1": 0,
            "b2": round(total_frames * 0.21),
            "b3": round(total_frames * 0.59),
            "b4": round(total_frames * 0.84),
        }

    counts = [len([w for w in nar.split() if w]) for nar in beat_narrations]
    n_words = len(word_timings)
    idx_b2 = min(n_words - 1, max(1, counts[0]))
    idx_b3 = min(n_words - 1, max(idx_b2 + 1, counts[0] + counts[1]))
    idx_b4 = min(n_words - 1, max(idx_b3 + 1, counts[0] + counts[1] + counts[2]))

    b1 = 0
    b2 = max(45, round(word_timings[idx_b2][1] * fps) - 3)
    b3 = max(b2 + 60, round(word_timings[idx_b3][1] * fps) - 3)
    b4 = max(b3 + 60, round(word_timings[idx_b4][1] * fps) - 3)

    max_b4 = max(b3 + 45, total_frames - 45)
    b4 = min(b4, max_b4)
    return {"b1": b1, "b2": b2, "b3": b3, "b4": b4}


def main():
    parser = argparse.ArgumentParser(
        description="Generate VO Gemini TTS Charon (tanpa fallback edge-tts) untuk mode motion atau cartoon."
    )
    parser.add_argument("--mode", choices=["motion", "cartoon"], default="motion", help="Jalur konten: motion atau cartoon")
    parser.add_argument("--episode", help="Path ke JSON episode (opsional, otomatis sesuai --mode)")
    parser.add_argument("--text", help="Teks naskah langsung (opsional, menimpa narasi di JSON episode)")
    parser.add_argument("--output", help="Path output MP3 (opsional, otomatis sesuai --mode)")
    parser.add_argument("--align-only", action="store_true", help="Hanya selaraskan caption_lines dari MP3 yang sudah ada")
    args = parser.parse_args()

    cfg = MODE_DEFAULTS[args.mode]
    ep_path = Path(args.episode) if args.episode else cfg["episode"]
    out_mp3 = Path(args.output) if args.output else cfg["output"]
    vo_script = cfg["vo_script"]
    episode = json.loads(ep_path.read_text(encoding="utf-8")) if ep_path.exists() else {}

    beat_narrations = extract_beat_narrations(episode) if (args.mode == "cartoon" and not args.text) else []
    if args.text:
        script_text = args.text.strip()
    elif beat_narrations:
        script_text = " ".join(beat_narrations).strip()
        episode["voiceover_script"] = script_text
    else:
        script_text = (episode.get("voiceover_script") or "").strip()

    if not script_text:
        print("ERROR: Naskah voiceover kosong. Isi voiceover_script atau narasi beat di episode JSON.", file=sys.stderr)
        sys.exit(1)

    if not args.align_only:
        out_mp3.parent.mkdir(parents=True, exist_ok=True)
        cmd = [sys.executable, str(vo_script), script_text, str(out_mp3)]
        proc = subprocess.run(cmd, capture_output=True, text=True)
        if proc.stdout:
            print(proc.stdout)
        if proc.stderr:
            print(proc.stderr, file=sys.stderr)

        # Exit code 42 means all Gemini keys hit quota: stop immediately, never fall back to edge-tts.
        if proc.returncode == 42:
            send_telegram(
                f"<b>ZR STUDIO AUTOMATION BERHENTI (EXIT 42 · {cfg['label']})</b>\n"
                "Semua Gemini API key terkena limit saat membuat VO Charon.\n"
                "Fallback edge-tts dinonaktifkan sesuai aturan @zamallrock."
            )
            sys.exit(42)

        if proc.returncode != 0:
            sys.exit(proc.returncode)

    duration = get_audio_duration(out_mp3)
    tail_pad = 0.9 if args.mode == "cartoon" else 1.0
    total_seconds = max(15.2, min(duration + tail_pad, 58.5))
    total_frames = math.ceil(total_seconds * FPS)

    segments = detect_speech_segments(out_mp3, duration)
    word_timings = compute_word_timings(script_text, segments)
    caption_lines = build_caption_lines_from_timings(word_timings, duration, FPS)
    beat_frames = (
        compute_beat_frames(beat_narrations, word_timings, total_frames, FPS)
        if args.mode == "cartoon"
        else None
    )

    if episode:
        episode["audio_duration_sec"] = round(duration, 2)
        episode["fps"] = FPS
        episode["total_frames"] = total_frames
        episode["has_voiceover"] = True
        episode["voiceover_file"] = cfg["vo_rel"]
        episode["caption_lines"] = caption_lines
        if beat_frames is not None:
            episode["beat_frames"] = beat_frames
        ep_path.write_text(json.dumps(episode, indent=2, ensure_ascii=False), encoding="utf-8")

    result = {
        "mode": args.mode,
        "output_mp3": str(out_mp3),
        "audio_duration_sec": round(duration, 2),
        "fps": FPS,
        "total_frames": total_frames,
        "caption_lines_count": len(caption_lines),
        "within_15s_to_58s_limit": 14.0 <= duration <= 57.5,
    }
    if beat_frames is not None:
        result["beat_frames"] = beat_frames

    print(json.dumps(result, indent=2, ensure_ascii=False))
    if duration < 14.0:
        print(
            f"WARNING: Durasi VO {duration:.2f}s cukup pendek (<14s). Tambah detail naskah agar video padat.",
            file=sys.stderr,
        )
    if duration > 57.5:
        print(
            f"WARNING: Durasi VO {duration:.2f}s mendekati/melewati 58s. Persingkat naskah agar aman di 4 platform.",
            file=sys.stderr,
        )


if __name__ == "__main__":
    main()
