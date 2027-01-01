import argparse
import base64
import importlib.util
import json
import math
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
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


def detect_silences(
    audio_path: Path, duration: float, noise_db: int = -34, min_dur: float = 0.14
) -> list[tuple[float, float]]:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", str(audio_path),
            "-af", f"silencedetect=noise={noise_db}dB:d={min_dur}",
            "-f", "null", "-",
        ],
        capture_output=True, text=True,
        timeout=120,
    )
    if proc.returncode != 0:
        err = (proc.stderr or "").strip()[-300:]
        raise RuntimeError(f"ffmpeg silencedetect gagal ({proc.returncode}): {err}")
    raw_silences: list[tuple[float, float]] = []
    cur_start: float | None = None
    for line in proc.stderr.splitlines():
        m_start = re.search(r"silence_start:\s*([0-9.]+)", line)
        m_end = re.search(r"silence_end:\s*([0-9.]+)", line)
        if m_start:
            cur_start = float(m_start.group(1))
        elif m_end and cur_start is not None:
            raw_silences.append((cur_start, min(duration, float(m_end.group(1)))))
            cur_start = None
    if cur_start is not None:
        raw_silences.append((cur_start, duration))

    # Merge adjacent silences separated by tiny breath/click blips (< 0.08s).
    merged: list[tuple[float, float]] = []
    for s_start, s_end in raw_silences:
        if merged and s_start - merged[-1][1] < 0.08:
            merged[-1] = (merged[-1][0], max(merged[-1][1], s_end))
        else:
            merged.append((s_start, s_end))
    return merged


def detect_speech_segments(audio_path: Path, duration: float) -> list[tuple[float, float]]:
    silences = detect_silences(audio_path, duration, noise_db=-30, min_dur=0.16)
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


_TECH_SYLLABLE_OVERRIDES = {
    "ai": 2.0,
    "ui": 2.0,
    "ux": 2.0,
    "api": 3.0,
    "cli": 3.0,
    "mcp": 3.0,
    "sdk": 3.0,
    "url": 3.0,
    "vo": 2.0,
    "tts": 3.0,
    "llm": 3.0,
    "gpu": 3.0,
    "cpu": 3.0,
    "prompt": 1.3,
    "skill": 1.1,
    "skills": 1.3,
    "agent": 2.0,
    "agents": 2.2,
    "chat": 1.1,
    "file": 1.4,
    "files": 1.5,
    "script": 1.3,
    "skrip": 1.3,
    "code": 1.2,
    "cloud": 1.2,
    "tools": 1.2,
    "tool": 1.1,
    "workflow": 2.2,
    "folder": 2.0,
    "foldernya": 3.0,
    "modular": 3.0,
}


def _estimate_word_weight(word: str, is_span_end: bool = False) -> float:
    clean = re.sub(r"[^a-zA-Z0-9]", "", word)
    if not clean:
        return 1.0
    low = clean.lower()
    if low in _TECH_SYLLABLE_OVERRIDES:
        syllables = _TECH_SYLLABLE_OVERRIDES[low]
    elif len(clean) <= 3 and clean.isupper() and any(c.isalpha() for c in clean):
        syllables = float(len(clean))
    else:
        groups = re.findall(r"[aiueoAIUEO]+|[0-9]+", clean)
        syllables = float(max(1, len(groups)) if groups else max(1, math.ceil(len(clean) / 3)))
    # Do not inflate the final word of an acoustic span (trailing pause is already outside the span).
    if is_span_end:
        punct_bonus = 0.0
    elif re.search(r"[.!?]$", word):
        punct_bonus = 0.55
    elif re.search(r"[,;:]$", word):
        punct_bonus = 0.30
    else:
        punct_bonus = 0.0
    return syllables + punct_bonus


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


def _clause_ends_sentence(clause: list[str]) -> bool:
    if not clause:
        return False
    w = clause[-1]
    return bool(re.search(r"[.!?]$", w)) and not bool(re.fullmatch(r"\d+\.", w))


def _merge_segments_to_limit(segments: list[tuple[float, float]], max_count: int) -> list[tuple[float, float]]:
    segs = list(segments)
    while len(segs) > max_count >= 1:
        best_i = min(range(len(segs) - 1), key=lambda i: segs[i + 1][0] - segs[i][1])
        segs[best_i] = (segs[best_i][0], segs[best_i + 1][1])
        segs.pop(best_i + 1)
    return segs


def _assign_clauses_to_segments(
    clauses: list[list[str]], segments: list[tuple[float, float]]
) -> list[tuple[list[str], tuple[float, float]]]:
    """Sentence-first dynamic programming aligning clauses to acoustic speech segments."""
    if not clauses or not segments:
        return []
    if len(segments) > len(clauses):
        segments = _merge_segments_to_limit(segments, len(clauses))

    m = len(segments)
    n = len(clauses)
    if m == 1:
        return [([w for c in clauses for w in c], segments[0])]

    clause_w = [
        sum(_estimate_word_weight(w, is_span_end=(idx == len(c) - 1)) for idx, w in enumerate(c))
        for c in clauses
    ]
    total_cw = sum(clause_w) or 1.0
    seg_d = [max(0.05, e - s) for s, e in segments]
    total_sd = sum(seg_d) or 1.0
    clause_is_sent = [_clause_ends_sentence(c) for c in clauses]

    pref_cw = [0.0]
    for w in clause_w:
        pref_cw.append(pref_cw[-1] + w)
    pref_sent = [0]
    for is_s in clause_is_sent:
        pref_sent.append(pref_sent[-1] + (1 if is_s else 0))

    inf = 1e18
    dp = [[inf] * (n + 1) for _ in range(m + 1)]
    back = [[-1] * (n + 1) for _ in range(m + 1)]
    dp[0][0] = 0.0

    for i in range(1, m + 1):
        sd_frac = seg_d[i - 1] / total_sd
        gap_after = (segments[i][0] - segments[i - 1][1]) if i < m else 0.0
        for j in range(i, n - (m - i) + 1):
            # Prefer ending acoustic segments on true sentence boundaries (. ? !) over commas.
            if i < m:
                if clause_is_sent[j - 1]:
                    boundary_pen = 0.0
                else:
                    boundary_pen = 0.032 if gap_after >= 0.25 else 0.015
            else:
                boundary_pen = 0.0

            for k in range(i - 1, j):
                cw_frac = (pref_cw[j] - pref_cw[k]) / total_cw
                # Penalize swallowing a completed sentence end inside an acoustic segment.
                internal_sent_ends = pref_sent[j - 1] - pref_sent[k]
                swallow_pen = 0.055 * internal_sent_ends
                ratio_err = abs(cw_frac - sd_frac)
                # Relative duration mismatch prevents tiny segments (like 0.88s) from getting wrong clauses.
                rel_err = abs((cw_frac / max(0.015, sd_frac)) - 1.0)
                cost = dp[i - 1][k] + (ratio_err ** 2) * 3.0 + (rel_err ** 2) * 0.012 + boundary_pen + swallow_pen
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


def _norm_token(word: str) -> str:
    return re.sub(r"[^a-z0-9]", "", (word or "").lower())


def _tokens_similar(a: str, b: str) -> bool:
    if a == b:
        return True
    if not a or not b:
        return False
    if a in b or b in a:
        return min(len(a), len(b)) >= 3
    if abs(len(a) - len(b)) <= 2 and min(len(a), len(b)) >= 3:
        common = sum(1 for ch in set(a) if ch in b)
        if common / max(len(set(a)), len(set(b))) >= 0.7:
            return True
    return False


def _reconcile_aligned_segments(
    script_words: list[str],
    raw_items: list[dict],
    segments: list[tuple[float, float]],
) -> list[tuple[list[str], tuple[float, float]]] | None:
    """Map Gemini's acoustic segment texts back onto exact original script_words in order."""
    if not script_words or not segments or not raw_items:
        return None

    by_idx: dict[int, str] = {}
    for item in raw_items:
        if not isinstance(item, dict):
            continue
        try:
            idx = int(item.get("index"))
        except Exception:
            continue
        if 0 <= idx < len(segments):
            by_idx[idx] = str(item.get("text") or "").strip()

    if len(by_idx) < max(1, len(segments) - 1):
        return None

    seg_tokens = [[_norm_token(t) for t in by_idx.get(i, "").split() if _norm_token(t)] for i in range(len(segments))]
    total_asr_tokens = sum(len(x) for x in seg_tokens)
    if total_asr_tokens == 0:
        return None

    # Walk original script words sequentially and match against ASR segment counts/anchors.
    n = len(script_words)
    script_norm = [_norm_token(w) for w in script_words]
    cursor = 0
    matched = 0
    assigned: list[tuple[list[str], tuple[float, float]]] = []

    for i, toks in enumerate(seg_tokens):
        if i == len(seg_tokens) - 1:
            chunk = script_words[cursor:]
            matched += sum(
                1
                for sw, tw in zip(script_norm[cursor:], toks)
                if _tokens_similar(sw, tw)
            )
            if chunk:
                assigned.append((chunk, segments[i]))
            cursor = n
            break

        if not toks or cursor >= n:
            continue

        # Target end position guided by token count and next-segment starting word anchor.
        next_anchor = next((t[0] for t in seg_tokens[i + 1 :] if t), "")
        approx_end = min(n, cursor + len(toks))
        best_end = approx_end
        if next_anchor:
            lo = max(cursor + 1, approx_end - 3)
            hi = min(n, approx_end + 4)
            candidates = [pos for pos in range(lo, hi) if pos < n and _tokens_similar(script_norm[pos], next_anchor)]
            if candidates:
                best_end = min(candidates, key=lambda pos: abs(pos - approx_end))

        # Count token similarity inside chosen slice
        seg_slice_norm = script_norm[cursor:best_end]
        for sw, tw in zip(seg_slice_norm, toks):
            if _tokens_similar(sw, tw):
                matched += 1

        chunk = script_words[cursor:best_end]
        if chunk:
            assigned.append((chunk, segments[i]))
        cursor = best_end

    if cursor < n and assigned:
        last_words, last_seg = assigned[-1]
        assigned[-1] = (last_words + script_words[cursor:], last_seg)

    total_out = sum(len(ws) for ws, _ in assigned)
    if total_out != n or (matched / max(1, n)) < 0.72:
        return None
    return assigned


def _write_json_atomic(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.parent / f"{path.name}.tmp.{os.getpid()}"
    try:
        with open(tmp, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(data, indent=2, ensure_ascii=False))
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, path)
    except Exception:
        tmp.unlink(missing_ok=True)
        raise


def _load_gemini_keys_for_align() -> list[str]:
    try:
        spec = importlib.util.spec_from_file_location("_zr_make_vo_keys", VO_SCRIPT)
        if spec and spec.loader:
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            _, env_vars = mod.find_env_vars()
            merged = dict(mod.load_env_file(str(ROOT / ".env")))
            merged.update(env_vars)
            return mod.collect_keys(merged)
    except Exception:
        pass
    out = []
    for name in (
        "GEMINI_API_KEY",
        "GEMINI_API_KEY_1",
        "GEMINI_API_KEY_2",
        "GEMINI_API_KEY_3",
        "GEMINI_API_KEY_4",
        "GEMINI_API_KEY_5",
    ):
        v = os.environ.get(name, "").strip().strip('"').strip("'")
        if v and v not in out:
            out.append(v)
    for item in os.environ.get("GEMINI_API_KEYS", "").split(","):
        v = item.strip().strip('"').strip("'")
        if v and v not in out:
            out.append(v)
    return out


def align_segments_with_gemini(
    audio_path: Path,
    script_text: str,
    segments: list[tuple[float, float]],
    duration: float,
) -> list[tuple[list[str], tuple[float, float]]] | None:
    """Use fast Gemini Flash-Lite audio listening to map script words to exact FFmpeg speech segments."""
    if len(segments) <= 1:
        return None
    if os.environ.get("VO_ALIGN_OFFLINE", "").strip().lower() in ("1", "true", "yes"):
        return None
    keys = _load_gemini_keys_for_align()
    if not keys:
        return None

    script_words = [w for w in script_text.strip().split() if w]
    if not script_words:
        return None

    use_segments = _merge_segments_to_limit(segments, 24) if len(segments) > 24 else segments

    parts: list[dict] = []
    try:
        with tempfile.TemporaryDirectory() as td:
            for i, (s, e) in enumerate(use_segments):
                seg_mp3 = Path(td) / f"seg_{i}.mp3"
                pad_s = max(0.0, s - 0.03)
                pad_e = min(duration, e + 0.03)
                subprocess.run(
                    [
                        "ffmpeg", "-y", "-loglevel", "error",
                        "-ss", f"{pad_s:.3f}", "-to", f"{pad_e:.3f}",
                        "-i", str(audio_path),
                        "-ac", "1", "-ar", "16000", "-b:a", "24k",
                        str(seg_mp3),
                    ],
                    check=True,
                    timeout=15,
                )
                seg_b64 = base64.b64encode(seg_mp3.read_bytes()).decode("ascii")
                parts.append({"text": f"Segment {i} ({s:.2f}s-{e:.2f}s):"})
                parts.append({"inline_data": {"mime_type": "audio/mpeg", "data": seg_b64}})
    except Exception:
        return None

    parts.append({
        "text": (
            f"Above are {len(use_segments)} separate audio clips sliced in chronological order from one narration.\n"
            f"Exact full script:\n{script_text.strip()}\n\n"
            f'Return ONLY a JSON object with key "segments": array of {{"index": int, "text": string}} '
            f"of length {len(use_segments)}, containing the exact words spoken in each corresponding clip. "
            f"Every word from the script must appear once in exact order with exact spelling and punctuation."
        )
    })

    preferred = os.environ.get("VO_ALIGN_MODEL", "").strip()
    models = [m for m in (preferred, "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-3.5-flash") if m]
    seen_models: list[str] = []
    for m in models:
        if m not in seen_models:
            seen_models.append(m)

    for model_name in seen_models:
        payload = json.dumps({
            "contents": [{
                "role": "user",
                "parts": parts,
            }],
            "generationConfig": {
                "temperature": 0.0,
                "responseMimeType": "application/json",
            },
        }).encode("utf-8")

        for key in keys:
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{urllib.parse.quote(model_name, safe='')}:generateContent"
            )
            req = urllib.request.Request(
                url,
                data=payload,
                headers={"Content-Type": "application/json", "x-goog-api-key": key},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=35) as r:
                    resp = json.loads(r.read().decode("utf-8"))
                out_txt = resp["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(out_txt)
                items = parsed if isinstance(parsed, list) else (parsed.get("segments") or [])
                reconciled = _reconcile_aligned_segments(script_words, items, use_segments)
                if reconciled:
                    print(
                        f"[VO-Align] Gemini acoustic segment alignment OK ({model_name}, {len(reconciled)} segments)",
                        file=sys.stderr,
                    )
                    return reconciled
                print(
                    f"[VO-Align] {model_name} reconcile mismatch ({len(items)}/{len(use_segments)} items)",
                    file=sys.stderr,
                )
                break
            except urllib.error.HTTPError as e:
                print(
                    f"[VO-Align] {model_name} HTTP {e.code}",
                    file=sys.stderr,
                )
                if e.code in (429, 500, 502, 503, 504):
                    continue
                break
            except Exception as exc:
                print(
                    f"[VO-Align] {model_name} attempt failed: {type(exc).__name__}",
                    file=sys.stderr,
                )
                break
    return None


def _align_words_within_segment(
    seg_words: list[str],
    s_start: float,
    s_end: float,
    fine_silences: list[tuple[float, float]] | None = None,
) -> list[tuple[str, float, float]]:
    if not seg_words:
        return []
    sub_clauses = _split_clauses(seg_words)
    sub_pairs: list[tuple[list[str], tuple[float, float]]] | None = None

    # Snap internal comma pauses inside longer segments to measured acoustic micro-pauses.
    if fine_silences and len(sub_clauses) >= 2 and (s_end - s_start) >= 1.5:
        inner_pauses = [
            (p0, p1)
            for p0, p1 in fine_silences
            if p0 > s_start + 0.18 and p1 < s_end - 0.18 and (p1 - p0) >= 0.09
        ]
        if inner_pauses:
            sub_weights = [
                sum(_estimate_word_weight(w, is_span_end=(i == len(c) - 1)) for i, w in enumerate(c))
                for c in sub_clauses
            ]
            total_sw = sum(sub_weights) or 1.0
            span = max(0.05, s_end - s_start)
            acc = 0.0
            used_pauses: list[tuple[float, float]] = []
            prev_t = s_start
            matched_splits: list[tuple[int, float, float]] = []
            for c_idx in range(len(sub_clauses) - 1):
                acc += sub_weights[c_idx]
                expected_t = s_start + (acc / total_sw) * span
                cands = [
                    p for p in inner_pauses
                    if p not in used_pauses
                    and p[0] > prev_t + 0.15
                    and abs(((p[0] + p[1]) * 0.5) - expected_t) <= 0.85
                ]
                if cands:
                    # Prefer longer pauses near the expected comma timestamp.
                    chosen = min(
                        cands,
                        key=lambda p: abs(((p[0] + p[1]) * 0.5) - expected_t) - min(0.18, (p[1] - p[0]) * 0.8),
                    )
                    used_pauses.append(chosen)
                    prev_t = chosen[1]
                    matched_splits.append((c_idx + 1, chosen[0], chosen[1]))

            if matched_splits:
                sub_pairs = []
                last_c = 0
                cur_s = s_start
                for split_c, p_start, p_end in matched_splits:
                    words_slice = [w for c in sub_clauses[last_c:split_c] for w in c]
                    if words_slice:
                        sub_pairs.append((words_slice, (cur_s, max(cur_s + 0.05, p_start))))
                    last_c = split_c
                    cur_s = p_end
                tail_words = [w for c in sub_clauses[last_c:] for w in c]
                if tail_words:
                    sub_pairs.append((tail_words, (cur_s, max(cur_s + 0.05, s_end))))

    if not sub_pairs:
        sub_pairs = [(seg_words, (s_start, s_end))]

    out: list[tuple[str, float, float]] = []
    for words_slice, (a, b) in sub_pairs:
        weights = [
            _estimate_word_weight(w, is_span_end=(idx == len(words_slice) - 1))
            for idx, w in enumerate(words_slice)
        ]
        total_w = sum(weights) or 1.0
        span = max(0.05, b - a)
        cur = a
        for w, wt in zip(words_slice, weights):
            nxt = cur + (wt / total_w) * span
            out.append((w, cur, max(cur + 0.04, nxt)))
            cur = nxt
    return out


def compute_word_timings(
    script_text: str,
    segments: list[tuple[float, float]],
    audio_path: Path | None = None,
    duration: float | None = None,
) -> list[tuple[str, float, float]]:
    words = [w for w in script_text.strip().split() if w]
    if not words or not segments:
        return []

    dur = duration if duration is not None else segments[-1][1]
    pairs = None
    if audio_path and audio_path.is_file() and len(segments) >= 2:
        pairs = align_segments_with_gemini(audio_path, script_text, segments, dur)

    if not pairs:
        clauses = _split_clauses(words)
        pairs = _assign_clauses_to_segments(clauses, segments)

    fine_silences = None
    if audio_path and audio_path.is_file():
        fine_silences = detect_silences(audio_path, dur, noise_db=-30, min_dur=0.09)

    word_timings: list[tuple[str, float, float]] = []
    for seg_words, (s_start, s_end) in pairs:
        word_timings.extend(_align_words_within_segment(seg_words, s_start, s_end, fine_silences))
    return word_timings


def _split_balanced_run(run: list[tuple[str, float, float]]) -> list[list[tuple[str, float, float]]]:
    """Split a continuous speech run into readable 2-5 word caption lines without 1-word orphans."""
    if not run:
        return []
    chunks: list[list[tuple[str, float, float]]] = []
    buf: list[tuple[str, float, float]] = []
    for item in run:
        buf.append(item)
        joined = " ".join(x[0] for x in buf)
        has_comma = bool(re.search(r"[,;:]$", item[0]))
        if len(buf) >= 5 or len(joined) >= 28 or (has_comma and len(buf) >= 2):
            chunks.append(buf)
            buf = []
    if buf:
        chunks.append(buf)

    # Rebalance a trailing 1-word orphan by borrowing 1 word from the previous line when safe.
    if len(chunks) >= 2 and len(chunks[-1]) == 1 and len(chunks[-2]) >= 3:
        prev = chunks[-2]
        if not re.search(r"[.!?,;:]$", prev[-1][0]):
            chunks[-1].insert(0, prev.pop())
    return chunks


def build_caption_lines_from_timings(
    word_timings: list[tuple[str, float, float]], duration: float, fps: int = FPS
) -> list[dict]:
    if not word_timings:
        return []

    # Never merge words across sentence boundaries (. ? !) or acoustic silence gaps (>= 0.22s).
    runs: list[list[tuple[str, float, float]]] = []
    cur_run: list[tuple[str, float, float]] = []
    for item in word_timings:
        if cur_run:
            prev_word, _, prev_end = cur_run[-1]
            gap = item[1] - prev_end
            prev_sent_end = bool(re.search(r"[.!?]$", prev_word)) and not bool(re.fullmatch(r"\d+\.", prev_word))
            if prev_sent_end or gap >= 0.22:
                runs.append(cur_run)
                cur_run = []
        cur_run.append(item)
    if cur_run:
        runs.append(cur_run)

    lines_raw: list[list[tuple[str, float, float]]] = []
    for run in runs:
        lines_raw.extend(_split_balanced_run(run))

    caption_lines: list[dict] = []
    dur_frames = max(1, round(duration * fps))
    for idx, group in enumerate(lines_raw):
        prev_end = caption_lines[-1]["endFrame"] if caption_lines else 0
        raw_start = max(0, round(group[0][1] * fps) - 1)
        line_start = max(prev_end, raw_start)

        tokens = []
        tok_floor = line_start
        for w_i, (word, t0, t1) in enumerate(group):
            f0 = max(tok_floor, round(t0 * fps))
            if w_i + 1 < len(group):
                next_t0 = group[w_i + 1][1]
                # Bridge smoothly to next word when continuous; end on word finish before pauses.
                raw_f1 = round(next_t0 * fps) if (next_t0 - t1) < 0.14 else round(t1 * fps)
                f1 = max(f0 + 1, raw_f1)
            else:
                f1 = max(f0 + 1, round(t1 * fps))
            tokens.append({"text": word, "startFrame": f0, "endFrame": f1})
            tok_floor = f1

        if idx + 1 < len(lines_raw):
            next_start = max(tok_floor, round(lines_raw[idx + 1][0][1] * fps) - 1)
            gap_frames = next_start - tok_floor
            # Connect continuously for brief transitions (<= 0.30s), or close cleanly before longer silences.
            line_end = next_start if gap_frames <= 9 else min(next_start, tok_floor + 5)
        else:
            line_end = min(dur_frames + 6, max(tok_floor + 4, round(group[-1][2] * fps) + 4))

        caption_lines.append({
            "startFrame": line_start,
            "endFrame": max(line_start + 2, line_end),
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
        Path.home() / ".config" / "zr-studio" / ".env",
        ROOT / ".env",
        ROOT / "api" / ".env",
        ROOT / ".agents" / "skills" / "zr-motion" / "scripts" / ".env",
        Path.home() / ".gemini" / "config" / "voice-references" / ".env",
    ]
    override = os.environ.get("ZR_STUDIO_ENV_FILE", "").strip()
    if override:
        candidates.insert(0, Path(override))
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


_CTA_PHRASES = (
    "simpan",
    "save",
    "follow",
    "ikuti",
    "komen",
    "komentar",
    "bagikan",
    "share",
    "subscribe",
    "tulis di",
    "ketik",
    "tag teman",
    "kirim ke",
    "coba sekarang",
    "coba langsung",
    "cek link",
    "cek bio",
    "part 2",
    "update berikutnya",
    "trik berikutnya",
    "tips berikutnya",
    "episode berikutnya",
    "@zamallrock",
    "zamallrock",
    "ceritain di",
    "menurut kamu",
)


def _split_word_timings_into_sentences(
    word_timings: list[tuple[str, float, float]],
) -> list[list[tuple[str, float, float]]]:
    sentences: list[list[tuple[str, float, float]]] = []
    cur: list[tuple[str, float, float]] = []
    for item in word_timings:
        cur.append(item)
        word = item[0]
        if re.search(r"[.!?]$", word) and not re.fullmatch(r"\d+\.", word):
            sentences.append(cur)
            cur = []
    if cur:
        sentences.append(cur)
    return sentences


def _is_cta_sentence(sentence_words: list[tuple[str, float, float]]) -> bool:
    if not sentence_words:
        return False
    text = " ".join(w for w, _, _ in sentence_words).lower()
    return any(phrase in text for phrase in _CTA_PHRASES)


def detect_voice_synced_outro(
    word_timings: list[tuple[str, float, float]],
    duration: float,
    outro_cfg: dict | None,
) -> dict:
    cfg = outro_cfg if isinstance(outro_cfg, dict) else {}
    if not bool(cfg.get("enabled", True)):
        return {"mode": "disabled", "cta_start_sec": None, "tail_sec": 0.0}

    vs = cfg.get("voice_synced", "auto")
    if vs is False:
        return {"mode": "trailing", "cta_start_sec": None, "tail_sec": 0.0}

    sentences = _split_word_timings_into_sentences(word_timings)
    if len(sentences) < 2:
        return {"mode": "trailing", "cta_start_sec": None, "tail_sec": 0.0}

    cta_words = sentences[-1]
    if (
        len(sentences) >= 3
        and len(sentences[-2]) <= 7
        and (duration - cta_words[0][1]) < 1.8
        and (duration - sentences[-2][0][1]) <= 6.0
    ):
        prev_sent = sentences[-2]
        if (
            vs is True
            or prev_sent[-1][0].endswith("?")
            or _is_cta_sentence(prev_sent)
        ):
            cta_words = prev_sent + cta_words

    cta_start_sec = float(cta_words[0][1])
    cta_dur = max(0.0, float(duration) - cta_start_sec)
    is_match = False
    if vs is True:
        is_match = 0.5 <= cta_dur <= 7.5 and cta_dur <= duration * 0.38
    else:
        is_match = (
            _is_cta_sentence(cta_words)
            and 0.7 <= cta_dur <= 7.0
            and cta_dur <= duration * 0.35
        )

    if not is_match:
        return {"mode": "trailing", "cta_start_sec": None, "tail_sec": 0.0}

    tail_sec = max(0.5, min(1.5, float(cfg.get("tail_sec", 0.85))))
    return {
        "mode": "voice_synced",
        "cta_start_sec": round(cta_start_sec, 4),
        "tail_sec": tail_sec,
    }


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
        word_timings = compute_word_timings(script_text, segments, audio_path=audio_ref, duration=duration)
        words_json = build_animation_words_json(beats, word_timings)
        words_tmp = project_dir / "words.json.tmp"
        words_tmp.write_text(
            json.dumps(words_json, indent=2, ensure_ascii=False), encoding="utf-8"
        )
        os.replace(words_tmp, project_dir / "words.json")

        ep_path = Path(args.episode) if args.episode else cfg["episode"]
        if ep_path.is_file():
            ep = json.loads(ep_path.read_text(encoding="utf-8"))
            ep["audio_duration_sec"] = round(duration, 2)
            ep["voiceover_script"] = script_text
            _write_json_atomic(ep_path, ep)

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
    cover_intro_frames = max(0, min(24, int(episode.get("cover_intro_frames", 15))))
    outro_cfg = episode.get("outro") if isinstance(episode.get("outro"), dict) else {}
    outro_enabled = bool(outro_cfg.get("enabled", True))
    post_vo_pad_frames = 6  # 0.20s breathing room after last spoken word before outro
    min_total_frames = math.ceil(15.2 * FPS)
    max_total_frames = math.floor(58.5 * FPS)
    vo_frames = math.ceil(duration * FPS)

    segments = detect_speech_segments(out_mp3, duration)
    word_timings = compute_word_timings(script_text, segments, audio_path=out_mp3, duration=duration)
    caption_lines = build_caption_lines_from_timings(word_timings, duration, FPS)

    outro_plan = detect_voice_synced_outro(word_timings, duration, outro_cfg)
    outro_mode = outro_plan["mode"]
    outro_start_frame: int | None = None

    if outro_mode == "disabled":
        outro_frames = 0
        raw_total_frames = cover_intro_frames + vo_frames + post_vo_pad_frames
        total_frames = max(min_total_frames, min(raw_total_frames, max_total_frames))
    elif outro_mode == "voice_synced":
        outro_start_frame = cover_intro_frames + max(30, round(outro_plan["cta_start_sec"] * FPS) - 2)
        cta_frames = max(1, (cover_intro_frames + vo_frames) - outro_start_frame)
        tail_frames = max(round(outro_plan["tail_sec"] * FPS), max(0, 54 - cta_frames))
        raw_total_frames = cover_intro_frames + vo_frames + tail_frames
        total_frames = max(min_total_frames, min(raw_total_frames, max_total_frames))
        outro_start_frame = min(outro_start_frame, max(cover_intro_frames + 30, total_frames - 45))
        outro_frames = max(0, total_frames - outro_start_frame)
    else:
        if outro_enabled:
            max_outro_sec = max(1.2, min(2.8, 58.5 - duration - (cover_intro_frames / FPS) - (post_vo_pad_frames / FPS)))
            default_outro_sec = min(2.5, max_outro_sec)
            requested_outro_sec = float(outro_cfg.get("duration_sec", default_outro_sec))
            outro_sec = max(0.0, min(requested_outro_sec, max_outro_sec))
            outro_frames = (
                int(episode["outro_frames_override"])
                if episode.get("outro_frames_override") is not None
                else round(outro_sec * FPS)
            )
            outro_frames = max(36, min(90, outro_frames))
        else:
            outro_frames = 0

        raw_total_frames = cover_intro_frames + vo_frames + post_vo_pad_frames + outro_frames
        total_frames = max(min_total_frames, min(raw_total_frames, max_total_frames))
        if outro_enabled and total_frames == max_total_frames:
            available_outro = total_frames - (cover_intro_frames + vo_frames + 3)
            outro_frames = max(30, min(outro_frames, available_outro)) if available_outro >= 30 else 0
        outro_start_frame = (total_frames - outro_frames) if outro_frames > 0 else None

    total_seconds = total_frames / FPS

    if episode:
        episode["audio_duration_sec"] = round(duration, 2)
        episode["fps"] = FPS
        episode["cover_intro_frames"] = cover_intro_frames
        episode["outro_frames"] = outro_frames
        episode["outro_start_frame"] = outro_start_frame
        episode["outro_mode"] = outro_mode
        episode["total_frames"] = total_frames
        episode["has_voiceover"] = True
        episode["voiceover_file"] = cfg["vo_rel"]
        episode["caption_lines"] = caption_lines
        _write_json_atomic(ep_path, episode)

    result = {
        "mode": "motion",
        "output_mp3": str(out_mp3),
        "audio_duration_sec": round(duration, 2),
        "fps": FPS,
        "cover_intro_frames": cover_intro_frames,
        "outro_frames": outro_frames,
        "outro_start_frame": outro_start_frame,
        "outro_mode": outro_mode,
        "total_frames": total_frames,
        "caption_lines_count": len(caption_lines),
        "within_15s_to_58s_limit": (15.0 <= total_seconds <= 58.5 and duration <= 57.5),
    }
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
