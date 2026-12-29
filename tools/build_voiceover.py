import argparse
import json
import math
import os
import re
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from tools.notify_telegram import (  # noqa: E402
    get_latest_update_id,
    poll_telegram_messages,
    send_telegram,
)

FPS = 30
VO_SCRIPT = ROOT / ".agents" / "skills" / "zr-motion" / "scripts" / "make_voiceover.py"

MODE_DEFAULTS = {
    "motion": {
        "episode": ROOT / "zr_engine" / "public" / "data" / "motion_episode.json",
        "output": ROOT / "zr_engine" / "public" / "audio" / "vo_motion.mp3",
        "vo_rel": "audio/vo_motion.mp3",
        "label": "ZR Motion",
    },
    "animation": {
        "episode": ROOT / "zr_engine" / "public" / "data" / "animation_episode.json",
        "project_dir": ROOT / "out" / "animation" / "project",
        "output": ROOT / "out" / "animation" / "project" / "vo_animation.mp3",
        "label": "ZR Animation",
    },
}


def get_audio_duration(audio_path: Path) -> float:
    cmd = [
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(audio_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return float(res.stdout.strip())


def detect_speech_segments(audio_path: Path, duration: float) -> list[tuple[float, float]]:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", str(audio_path),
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
    # Align punctuation clauses to acoustic speech segments via dynamic programming.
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


def build_animation_words_json(
    beats: list[dict], word_timings: list[tuple[str, float, float]]
) -> list[dict]:
    """Attach exact beat_id tags to word timings for zr-animation plan_and_audit.py."""
    beat_ids_per_word: list[str] = []
    for b in beats:
        bid = str(b.get("id", "B1"))
        nar = str(b.get("narration") or "").strip()
        for w in nar.split():
            if w:
                beat_ids_per_word.append(bid)

    out: list[dict] = []
    last_bid = beat_ids_per_word[-1] if beat_ids_per_word else "B1"
    for idx, (word, t0, t1) in enumerate(word_timings):
        bid = beat_ids_per_word[idx] if idx < len(beat_ids_per_word) else last_bid
        out.append({
            "word": word,
            "start": round(t0, 4),
            "end": round(t1, 4),
            "beat_id": bid,
        })
    return out


def extract_gemini_keys_from_text(text: str) -> list[str]:
    return re.findall(r"(?:AIza[0-9A-Za-z_-]{30,}|AQ\.[0-9A-Za-z._-]{30,})", text or "")


def _env_files_mtime() -> tuple[float, ...]:
    candidates = [
        ROOT / ".env",
        ROOT / "api" / ".env",
        ROOT / ".agents" / "skills" / "zr-motion" / "scripts" / ".env",
        Path.home() / ".gemini" / "config" / "voice-references" / ".env",
    ]
    return tuple(p.stat().st_mtime if p.is_file() else 0.0 for p in candidates)


def synthesize_gemini_vo(
    script_text: str,
    out_mp3: Path,
    mode_label: str,
    wait_seconds: int = 900,
) -> None:
    out_mp3.parent.mkdir(parents=True, exist_ok=True)
    run_env = os.environ.copy()

    while True:
        cmd = [sys.executable, str(VO_SCRIPT), script_text, str(out_mp3)]
        proc = subprocess.run(cmd, capture_output=True, text=True, env=run_env)
        if proc.stdout:
            print(proc.stdout)
        if proc.stderr:
            print(proc.stderr, file=sys.stderr)

        if proc.returncode == 0:
            return

        if proc.returncode != 42:
            sys.exit(proc.returncode)

        # Exit code 42 means all Gemini keys hit quota: notify user and wait for a new key (never fall back to edge-tts).
        if wait_seconds <= 0:
            send_telegram(
                f"<b>[MENUNGGU API KEY BARU] ZR Studio Automation ({mode_label})</b>\n"
                "Semua Gemini API key terkena limit saat membuat VO Charon.\n"
                "Proses dijeda (tanpa fallback edge-tts). Silakan perbarui API key agar proses dilanjutkan."
            )
            sys.exit(42)

        offset = get_latest_update_id() + 1
        start_mtime = _env_files_mtime()
        mins = max(1, round(wait_seconds / 60))
        send_telegram(
            f"<b>[MENUNGGU API KEY BARU] ZR Studio Automation ({mode_label})</b>\n"
            "Semua Gemini API key terkena limit saat membuat VO Charon.\n"
            f"Proses tetap berjalan dan menunggu hingga {mins} menit (tanpa fallback edge-tts).\n\n"
            "Balas pesan ini dengan API key Gemini baru (<code>AIza...</code> atau <code>AQ....</code>) atau ketik <b>lanjut</b> setelah kuota/key diperbarui."
        )
        print(
            f"[VO] Menunggu API key Gemini baru lewat Telegram atau perubahan .env (maks {wait_seconds}s)...",
            file=sys.stderr,
            flush=True,
        )

        deadline = time.monotonic() + wait_seconds
        resumed = False
        while time.monotonic() < deadline:
            offset, texts = poll_telegram_messages(offset)
            for txt in texts:
                new_keys = extract_gemini_keys_from_text(txt)
                if new_keys:
                    existing = [k.strip() for k in run_env.get("GEMINI_API_KEYS", "").split(",") if k.strip()]
                    merged = new_keys + [k for k in existing if k not in new_keys]
                    run_env["GEMINI_API_KEY"] = new_keys[0]
                    run_env["GEMINI_API_KEYS"] = ",".join(merged)
                    masked = f"{new_keys[0][:6]}...{new_keys[0][-4:]}"
                    print(f"[VO] Menerima {len(new_keys)} API key baru dari Telegram ({masked}); melanjutkan sintetis VO...", file=sys.stderr, flush=True)
                    send_telegram(f"API key baru diterima ({masked}). Melanjutkan produksi {mode_label} sekarang.")
                    resumed = True
                    break
                if txt.strip().lower() in ("lanjut", "retry", "go", "ok", "sudah"):
                    print("[VO] Menerima perintah lanjut dari Telegram; mencoba ulang VO...", file=sys.stderr, flush=True)
                    send_telegram(f"Perintah diterima. Mencoba ulang VO Charon untuk {mode_label}...")
                    resumed = True
                    break

            if resumed:
                break

            if _env_files_mtime() != start_mtime:
                print("[VO] Mendeteksi pembaruan file .env lokal; mencoba ulang VO...", file=sys.stderr, flush=True)
                resumed = True
                break

            time.sleep(8)

        if not resumed:
            print(
                f"ERROR (EXIT 42 · {mode_label}): Batas waktu tunggu {wait_seconds}s selesai tanpa API key baru. "
                "Menunggu instruksi user di Antigravity (tanpa fallback edge-tts).",
                file=sys.stderr,
            )
            sys.exit(42)


def main():
    parser = argparse.ArgumentParser(
        description="Generate VO Gemini TTS Charon (tanpa fallback edge-tts) untuk mode motion atau animation."
    )
    parser.add_argument("--mode", choices=["motion", "animation"], default="motion", help="Jalur konten: motion atau animation")
    parser.add_argument("--episode", help="Path ke JSON episode (opsional, otomatis sesuai --mode)")
    parser.add_argument("--project-dir", help="Folder project zr-animation (khusus --mode animation)")
    parser.add_argument("--text", help="Teks naskah langsung (opsional)")
    parser.add_argument("--output", help="Path output MP3 (opsional)")
    parser.add_argument("--align-only", action="store_true", help="Hanya selaraskan timing dari audio yang sudah ada")
    parser.add_argument("--wait-seconds", type=int, default=900, help="Durasi tunggu API key baru via Telegram saat limit (default 900s, 0 untuk nonaktif)")
    args = parser.parse_args()

    cfg = MODE_DEFAULTS[args.mode]

    if args.mode == "animation":
        project_dir = Path(args.project_dir) if args.project_dir else cfg["project_dir"]
        beats_path = project_dir / "beats.json"
        if not beats_path.is_file():
            print(f"ERROR: beats.json tidak ditemukan di {beats_path}", file=sys.stderr)
            sys.exit(1)

        beats_cfg = json.loads(beats_path.read_text(encoding="utf-8"))
        beats = beats_cfg.get("beats") or []
        script_text = (
            args.text.strip()
            if args.text
            else " ".join(str(b.get("narration") or "").strip() for b in beats if str(b.get("narration") or "").strip())
        )
        if not script_text:
            print("ERROR: Narasi di beats.json kosong.", file=sys.stderr)
            sys.exit(1)

        out_mp3 = Path(args.output) if args.output else (project_dir / "vo_animation.mp3")
        voice_wav = project_dir / "voice.wav"

        if not args.align_only:
            synthesize_gemini_vo(script_text, out_mp3, cfg["label"], wait_seconds=args.wait_seconds)
            # zr-animation sfx_studio.py requires 48 kHz mono PCM16 voice.wav
            subprocess.run(
                [
                    "ffmpeg", "-y", "-loglevel", "error",
                    "-i", str(out_mp3),
                    "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le",
                    str(voice_wav),
                ],
                check=True,
            )

        audio_ref = voice_wav if voice_wav.is_file() else out_mp3
        duration = get_audio_duration(audio_ref)
        segments = detect_speech_segments(audio_ref, duration)
        word_timings = compute_word_timings(script_text, segments)
        words_json = build_animation_words_json(beats, word_timings)
        (project_dir / "words.json").write_text(
            json.dumps(words_json, indent=2, ensure_ascii=False), encoding="utf-8"
        )

        ep_path = Path(args.episode) if args.episode else cfg["episode"]
        if ep_path.is_file():
            ep = json.loads(ep_path.read_text(encoding="utf-8"))
            ep["audio_duration_sec"] = round(duration, 2)
            ep["voiceover_script"] = script_text
            ep_path.write_text(json.dumps(ep, indent=2, ensure_ascii=False), encoding="utf-8")

        result = {
            "mode": "animation",
            "project_dir": str(project_dir),
            "voice_wav": str(voice_wav),
            "words_json": str(project_dir / "words.json"),
            "word_count": len(words_json),
            "audio_duration_sec": round(duration, 2),
            "within_15s_to_58s_limit": 15.0 <= duration <= 57.5,
        }
        print(json.dumps(result, indent=2, ensure_ascii=False))
        return

    # Motion mode
    ep_path = Path(args.episode) if args.episode else cfg["episode"]
    out_mp3 = Path(args.output) if args.output else cfg["output"]
    episode = json.loads(ep_path.read_text(encoding="utf-8")) if ep_path.exists() else {}
    script_text = (args.text or episode.get("voiceover_script") or "").strip()
    if not script_text:
        print("ERROR: Naskah voiceover kosong di motion_episode.json.", file=sys.stderr)
        sys.exit(1)

    if not args.align_only:
        synthesize_gemini_vo(script_text, out_mp3, cfg["label"], wait_seconds=args.wait_seconds)

    duration = get_audio_duration(out_mp3)
    cover_intro_frames = max(0, min(15, int(episode.get("cover_intro_frames", 8))))
    total_seconds = max(15.2, min(duration + (cover_intro_frames / FPS) + 1.0, 58.5))
    total_frames = math.ceil(total_seconds * FPS)
    segments = detect_speech_segments(out_mp3, duration)
    word_timings = compute_word_timings(script_text, segments)
    caption_lines = build_caption_lines_from_timings(word_timings, duration, FPS)

    if episode:
        episode["audio_duration_sec"] = round(duration, 2)
        episode["fps"] = FPS
        episode["total_frames"] = total_frames
        episode["has_voiceover"] = True
        episode["voiceover_file"] = cfg["vo_rel"]
        episode["caption_lines"] = caption_lines
        ep_path.write_text(json.dumps(episode, indent=2, ensure_ascii=False), encoding="utf-8")

    result = {
        "mode": "motion",
        "output_mp3": str(out_mp3),
        "audio_duration_sec": round(duration, 2),
        "fps": FPS,
        "total_frames": total_frames,
        "caption_lines_count": len(caption_lines),
        "within_15s_to_58s_limit": (15.0 <= total_seconds <= 58.5 and duration <= 57.5),
    }
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
