import argparse
from datetime import datetime, timezone
import json
import math
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

DEFAULT_MAX_FREEZE_SEC = {
    "motion": 2.5,
    "animation": 1.5,
}
DEFAULT_MAX_TRUE_PEAK_DBTP = -1.0

SECRET_REDACT_PATTERNS = [
    re.compile(r"EAA[A-Za-z0-9_-]{20,}"),
    re.compile(r"AIza[0-9A-Za-z_-]{20,}"),
    re.compile(r"AQ\.[0-9A-Za-z._-]{20,}"),
    re.compile(r"sk[_-][0-9A-Za-z_-]{16,}"),
    re.compile(r"gh[pousr]_[0-9A-Za-z_]{16,}"),
    re.compile(r"github_pat_[0-9A-Za-z_]{20,}"),
    re.compile(r"\b\d{8,12}:[A-Za-z0-9_-]{25,}\b"),
    re.compile(r"(?i)(access_token|key|client_secret|refresh_token)=[^&\s'\"\\)]+"),
]

DEFAULT_EPISODE_PATH = {
    "motion": ROOT / "zr_engine" / "public" / "data" / "motion_episode.json",
    "animation": ROOT / "zr_engine" / "public" / "data" / "animation_episode.json",
}

DEFAULT_BEATS_PATH = {
    "animation": ROOT / "out" / "animation" / "project" / "beats.json",
}

TITLE_HARD_LIMIT = 98
TITLE_DESKTOP_LIMIT = 60
TITLE_MOBILE_LIMIT = 40

TECH_ACRONYMS = {
    "AI", "API", "MCP", "LLM", "GPU", "CPU", "RAM", "USB", "VPN", "SEO",
    "UX", "UI", "CLI", "SDK", "SSH", "URL", "FPS", "HD", "4K", "2D", "3D",
    "ZR", "YT", "IG", "FB", "ID", "WIB", "VO", "CTA", "TTS", "PDF", "CSV",
    "JSON", "HTML", "CSS", "SQL", "APP", "OS", "PC", "HP", "BPJS", "UMKM",
    "ROI", "KPI", "QRIS", "ATM",
}

STOP_WORDS_ID = {
    "yang", "dan", "di", "ke", "dari", "untuk", "dengan", "pada", "ini", "itu",
    "adalah", "akan", "bisa", "jadi", "atau", "kalau", "karena", "agar", "biar",
    "buat", "supaya", "tapi", "namun", "juga", "aja", "saja", "kamu", "kalian",
    "kita", "aku", "saya", "anda", "nya", "nih", "deh", "dong", "kok", "sih",
    "loh", "lagi", "sudah", "udah", "belum", "enggak", "nggak", "gak", "ga",
    "tidak", "tak", "ada", "dalam", "saat", "ketika", "lebih", "paling", "sangat",
    "banget", "cara", "apa", "kenapa", "mengapa", "gimana", "bagaimana", "siapa",
    "the", "a", "an", "of", "for", "to", "in", "on", "and", "or", "is", "are",
    "with", "your", "you", "my", "i", "this", "that", "it", "how", "what", "why",
}

VAGUE_PHRASES_ID = [
    "luar biasa",
    "wajib tahu",
    "bikin kaget",
    "nggak nyangka",
    "gak nyangka",
    "mind blowing",
    "game changer",
]

VAGUE_WORDS_ID = {
    "amazing", "incredible", "insane", "crazy", "huge", "massive", "ultimate",
    "best", "powerful", "secret", "revolutionary", "mindblowing", "epic",
    "perfect", "complete", "everything", "viral", "heboh", "gila", "dahsyat",
    "ajaib", "fantastis", "spektakuler", "mantap", "keren", "parah",
}

HOOK_FILLER_ID = {
    "guys", "halo", "hai", "hey", "teman", "bro", "sis", "semua", "selamat",
    "video", "channel", "konten", "subscribe", "follow", "like", "komen",
    "share", "basically", "actually", "literally", "just", "really", "very",
    "today", "welcome", "sebenarnya", "pokoknya", "intinya",
}

HOOK_CLICHE_PATTERNS: list[tuple[str, str]] = [
    (r"^\s*(halo|hai|hey|assalamu'?alaikum|selamat\s+(pagi|siang|sore|malam))\b.{0,24}\b(guys|semua|teman|temen|bro|sis|sobat)\b", "pembuka sapaan klise"),
    (r"\b(di|pada)\s+video\s+kali\s+ini\b", "frasa 'di video kali ini'"),
    (r"\bkali\s+ini\s+(kita|aku|saya|gue|gw)\s+(akan|bakal|mau)\b", "frasa 'kali ini kita akan/bakal/mau'"),
    (r"\bselamat\s+datang\s+di\s+channel\b", "frasa 'selamat datang di channel'"),
    (r"\btahukah\s+(kamu|anda|kalian)\b", "frasa klise 'tahukah kamu'"),
    (r"\bjangan\s+lupa\s+(like|subscribe|follow|komen|share)\b", "ajakan subscribe/follow di pembuka"),
    (r"\bsubscribe\s+dulu\b", "ajakan 'subscribe dulu' di pembuka"),
]

CONCRETE_PATTERN = re.compile(
    r"(rp\s?\d[\d.,]*|\$\s?\d[\d.,]*|\b\d[\d.,]*\s?(%|rb|ribu|jt|juta|miliar|k|m|x|detik|menit|jam|hari|minggu|bulan|tahun|s|ms|gb|mb|kb|px|fps)?\b)",
    re.I,
)
YOU_ID_PATTERN = re.compile(r"\b(kamu|kalian|kita)\b|\b[a-z]{3,}mu\b", re.I)
STAKE_ID_PATTERN = re.compile(
    r"\b(rugi|bocor|gagal|salah|boros|habis|hilang|bahaya|fatal|buang|lewat|stop|jangan|hindari|malah|jebakan|masalah|capek|ribet|lambat|mahal|terpotong|kena|limit|blokir|tertipu|menyesal|nyesel|telat)\b",
    re.I,
)
CURIOSITY_ID_PATTERN = re.compile(
    r"\b(kenapa|mengapa|ternyata|padahal|bukan|tapi|cuma|hanya|tanpa|rahasia|alasan|beda|bedanya|gimana|bagaimana|siapa|mana|sampai|sebelum|justru|jarang|diam-diam)\b",
    re.I,
)
SELF_RESOLVED_PATTERN = re.compile(r"\b(karena\s+itu|kesimpulannya|oleh\s+sebab\s+itu|yang\s+berarti|sehingga\s+bisa)\b", re.I)

HOOK_FORMULAS_ID: list[tuple[str, list[str]]] = [
    ("Kesalahan / Larangan", [r"\b(jangan|stop|hindari|salah|kesalahan|gagal|rugi|fatal)\b"]),
    ("Kontra-Intuitif", [r"\b(ternyata|padahal|bukan|justru|mitos|jarang)\b"]),
    ("Pertanyaan Penasaran", [r"\?$", r"\b(kenapa|mengapa|gimana|bagaimana|apakah)\b"]),
    ("Angka / Bukti Konkret", [r"\b\d[\d.,]*\s?(%|x|detik|menit|jam|hari|ribu|juta|k|m)?\b"]),
    ("Masalah Langsung", [r"\b(capek|ribet|boros|bocor|habis|lambat|mahal|hilang)\b"]),
]

HOOK_FIX_ID = {
    "SPECIFICITY": "ganti kata umum dengan angka, waktu, nominal, atau nama tool/fakta spesifik",
    "ADDRESS": "sapa langsung penonton ('kamu'/'kita' atau akhiran '-mu') di 6 kata pertama",
    "STAKES": "sebut rugi, kesalahan, atau masalah nyata jika tetap memakai cara lama",
    "CURIOSITY": "hapus bagian kalimat yang langsung menjawab sendiri agar celah penasaran tetap terbuka",
    "BREVITY": "padatkan ke 8-18 kata agar pas di 3-5 detik pertama",
}


def _tokenize_words(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+(?:[-'][a-z0-9]+)*", (text or "").lower())


def _content_words(text: str) -> set[str]:
    return {w for w in _tokenize_words(text) if w not in STOP_WORDS_ID and len(w) >= 2}


def _words_share_stem(a: str, b: str) -> bool:
    if a == b:
        return True
    if len(a) >= 4 and len(b) >= 4 and a[:4] == b[:4]:
        return True
    return False


def _strip_hashtags(title: str) -> str:
    cleaned = re.sub(r"#\S+", "", title or "")
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip()
    return cleaned


def _find_vague_hits(text: str) -> list[str]:
    low = (text or "").lower()
    hits = [p for p in VAGUE_PHRASES_ID if p in low]
    toks = _tokenize_words(text)
    for tok in toks:
        if tok in VAGUE_WORDS_ID and tok not in hits:
            hits.append(tok)
    return sorted(set(hits))


def _is_shouting_word(raw_token: str) -> bool:
    clean = re.sub(r"^[^A-Za-z0-9]+|[^A-Za-z0-9]+$", "", raw_token)
    if len(clean) < 3:
        return False
    if clean.upper() in TECH_ACRONYMS:
        return False
    return clean.isalpha() and clean.isupper()


def lint_title_and_cover(title: str, cover_headline: str | None = None) -> dict:
    raw_title = (title or "").strip()
    core_title = _strip_hashtags(raw_title)
    full_chars = len(raw_title)
    core_chars = len(core_title)
    errors: list[tuple[str, str]] = []
    warnings: list[tuple[str, str]] = []
    good: list[str] = []

    if not core_title:
        errors.append(("title-empty", "judul inti (di luar hashtag) tidak boleh kosong"))
    if full_chars > TITLE_HARD_LIMIT:
        errors.append(("title-hard-limit", f"judul penuh {full_chars} karakter melebihi batas keras {TITLE_HARD_LIMIT}"))
    if core_chars > TITLE_DESKTOP_LIMIT:
        errors.append(("title-desktop-cut", f"judul inti {core_chars} karakter melewati batas tampilan desktop {TITLE_DESKTOP_LIMIT}"))
    elif core_chars > 0:
        good.append(f"panjang judul inti {core_chars} karakter (aman untuk desktop <= {TITLE_DESKTOP_LIMIT})")

    if TITLE_MOBILE_LIMIT < core_chars <= TITLE_DESKTOP_LIMIT:
        preview = core_title[:TITLE_MOBILE_LIMIT].rsplit(" ", 1)[0] or core_title[:TITLE_MOBILE_LIMIT]
        warnings.append(("title-mobile-cut", f'feed HP menampilkan sekitar "{preview}..." (ideal <= {TITLE_MOBILE_LIMIT} karakter)'))
    elif 0 < core_chars <= TITLE_MOBILE_LIMIT:
        good.append(f"judul inti {core_chars} karakter aman di feed HP (<= {TITLE_MOBILE_LIMIT})")

    shouting_words = [tok for tok in core_title.split() if _is_shouting_word(tok)]
    if len(shouting_words) > 2:
        errors.append(("title-shouting", f"{len(shouting_words)} kata ALL CAPS ({', '.join(shouting_words[:4])}) - maksimal 2 kata di luar akronim teknis"))
    elif shouting_words:
        good.append(f"{len(shouting_words)} kata penekanan kapital (<= 2)")

    vague_hits = _find_vague_hits(core_title)
    if vague_hits:
        warnings.append(("title-vague", f"kata samar terdeteksi ({', '.join(vague_hits)}) - ganti dengan angka, nama, atau fakta spesifik"))

    nums = CONCRETE_PATTERN.findall(core_title)
    proper_entities = [
        re.sub(r"^[^A-Za-z0-9]+|[^A-Za-z0-9]+$", "", tok)
        for tok in core_title.split()[1:]
        if tok[:1].isupper() and len(tok) >= 2
    ]
    acronyms = [
        re.sub(r"^[^A-Za-z0-9]+|[^A-Za-z0-9]+$", "", tok)
        for tok in core_title.split()
        if re.sub(r"^[^A-Za-z0-9]+|[^A-Za-z0-9]+$", "", tok).upper() in TECH_ACRONYMS
    ]
    if nums or acronyms or proper_entities:
        good.append("memuat sinyal konkret (angka, entitas, atau akronim teknis)")
    elif core_title:
        warnings.append(("title-no-concrete", "belum ada angka, nama, atau istilah konkret di judul"))

    if core_title.endswith("?"):
        good.append("judul memakai pertanyaan terbuka")

    first_three = _tokenize_words(core_title)[:3]
    if first_three and all(w in STOP_WORDS_ID for w in first_three):
        warnings.append(("title-front-load", "3 kata pertama semuanya kata sambung/filler - majukan subjek utama ke depan"))

    cover_clean = (cover_headline or "").strip() if cover_headline is not None else None
    if cover_headline is not None:
        cover_words = _tokenize_words(cover_clean or "")
        if len(cover_words) == 0:
            errors.append(("cover-empty", "teks cover thumbnail tidak boleh kosong"))
        elif len(cover_words) > 5:
            errors.append(("cover-too-long", f"teks cover {len(cover_words)} kata terlalu panjang (maks 4 kata ideal, batas keras 5 kata)"))
        elif len(cover_words) == 5:
            warnings.append(("cover-word-limit", "teks cover 5 kata - idealnya 2-4 kata agar terbaca cepat di feed kecil"))
        else:
            good.append(f"teks cover ringkas ({len(cover_words)} kata)")

        if cover_words and core_title:
            title_cw = _content_words(core_title)
            cover_cw = _content_words(cover_clean or "")
            shared = sorted(title_cw & cover_cw)
            overlap_ratio = (len(shared) / len(cover_cw)) if cover_cw else 0.0
            if len(shared) >= 2 or (len(shared) >= 1 and overlap_ratio >= 0.5):
                errors.append(("cover-duplicate", f"teks cover mengulang judul pada kata: {', '.join(shared)}"))
            elif len(shared) == 1:
                warnings.append(("cover-partial-repeat", f"teks cover berbagi 1 kata dengan judul ('{shared[0]}') - pertimbangkan sudut pandang berbeda"))
            else:
                good.append("teks cover melengkapi judul tanpa pengulangan kata")

    score = max(0, min(100, 100 - 20 * len(errors) - 8 * len(warnings) + 3 * len(good)))
    return {
        "ok": len(errors) == 0,
        "title": raw_title,
        "core_title": core_title,
        "full_chars": full_chars,
        "core_chars": core_chars,
        "cover_headline": cover_clean,
        "score": score,
        "errors": [{"code": c, "message": m} for c, m in errors],
        "warnings": [{"code": c, "message": m} for c, m in warnings],
        "good": good,
    }


def _classify_hook_formula(text: str) -> str:
    best_name = "Umum"
    best_hits = 0
    for name, pats in HOOK_FORMULAS_ID:
        hits = sum(1 for pat in pats if re.search(pat, text, re.I))
        if hits > best_hits:
            best_hits = hits
            best_name = name
    return best_name


def lint_hook_id(hook_text: str, title: str | None = None) -> dict:
    raw_hook = (hook_text or "").strip()
    tokens = _tokenize_words(raw_hook)
    wc = len(tokens)
    errors: list[tuple[str, str]] = []
    warnings: list[tuple[str, str]] = []

    if wc == 0:
        errors.append(("hook-empty", "hook pembuka tidak boleh kosong"))
        return {
            "ok": False,
            "hook": raw_hook,
            "word_count": 0,
            "properties": {k: 0 for k in ("SPECIFICITY", "ADDRESS", "STAKES", "CURIOSITY", "BREVITY")},
            "verdict": 0,
            "band": "WEAK",
            "formula": "Umum",
            "weakest": "BREVITY",
            "fix": HOOK_FIX_ID["BREVITY"],
            "errors": [{"code": c, "message": m} for c, m in errors],
            "warnings": [],
        }

    for pat, label in HOOK_CLICHE_PATTERNS:
        if re.search(pat, raw_hook, re.I):
            errors.append(("hook-cliche", f"terdeteksi {label} - langsung masuk ke inti masalah atau fakta di 3 detik pertama"))

    if wc < 5:
        errors.append(("hook-too-short", f"hook hanya {wc} kata (minimal 5 kata, ideal 8-18 kata)"))
    elif wc > 24:
        errors.append(("hook-too-long", f"hook {wc} kata terlalu panjang untuk 3-5 detik pertama (batas keras 24 kata, ideal 8-18 kata)"))
    elif wc > 18:
        warnings.append(("hook-long", f"hook {wc} kata agak panjang (ideal 8-18 kata)"))

    # 1. Specificity
    num_hits = len(CONCRETE_PATTERN.findall(raw_hook))
    vague_hits = len(_find_vague_hits(raw_hook))
    filler_hits = sum(1 for tok in tokens if tok in HOOK_FILLER_ID)
    proper_hits = sum(1 for tok in raw_hook.split()[1:] if tok[:1].isupper() and len(tok) >= 2)
    specificity = max(0, min(100, 34 + num_hits * 22 + min(18, proper_hits * 6) - vague_hits * 16 - filler_hits * 6))

    # 2. Address
    addr_hits = len(YOU_ID_PATTERN.findall(raw_hook))
    first_six = " ".join(raw_hook.split()[:6])
    addr_early = 28 if YOU_ID_PATTERN.search(first_six) else 0
    address = max(0, min(100, 28 + addr_hits * 20 + addr_early))

    # 3. Stakes
    stake_hits = len(STAKE_ID_PATTERN.findall(raw_hook))
    stakes = max(0, min(100, 24 + stake_hits * 24 + (14 if num_hits else 0)))

    # 4. Curiosity
    cur_hits = len(CURIOSITY_ID_PATTERN.findall(raw_hook))
    q_bonus = 20 if "?" in raw_hook else 0
    closed_penalty = -18 if SELF_RESOLVED_PATTERN.search(raw_hook) else 0
    curiosity = max(0, min(100, 28 + cur_hits * 20 + q_bonus + closed_penalty))

    # 5. Brevity (ideal 8-18 kata untuk 3-5 detik Shorts Indonesia)
    if 8 <= wc <= 18:
        brevity = 100
    elif wc < 8:
        brevity = max(25, 100 - (8 - wc) * 14)
    else:
        brevity = max(10, 100 - (wc - 18) * 10)

    parts = {
        "SPECIFICITY": specificity,
        "ADDRESS": address,
        "STAKES": stakes,
        "CURIOSITY": curiosity,
        "BREVITY": brevity,
    }
    vals = list(parts.values())
    verdict = round(0.6 * (sum(vals) / len(vals)) + 0.4 * min(vals))
    band = "STRONG" if verdict >= 70 else "WORKABLE" if verdict >= 52 else "WEAK"
    weakest = min(parts, key=parts.get)

    if verdict < 45:
        warnings.append(("hook-weak", f"skor hook rendah ({verdict}/100) - perbaiki aspek {weakest}"))

    if title:
        title_core = _strip_hashtags(title)
        title_cw = _content_words(title_core)
        hook_cw = _content_words(raw_hook)
        if len(title_cw) >= 2 and hook_cw:
            matched = any(_words_share_stem(tw, hw) for tw in title_cw for hw in hook_cw)
            if not matched:
                warnings.append(("hook-title-mismatch", "hook pembuka belum selaras dengan janji kata kunci di judul"))

    return {
        "ok": len(errors) == 0,
        "hook": raw_hook,
        "word_count": wc,
        "properties": parts,
        "verdict": verdict,
        "band": band,
        "formula": _classify_hook_formula(raw_hook),
        "weakest": weakest,
        "fix": HOOK_FIX_ID[weakest],
        "errors": [{"code": c, "message": m} for c, m in errors],
        "warnings": [{"code": c, "message": m} for c, m in warnings],
    }


def rank_hooks_id(candidates: list[str], title: str | None = None) -> list[dict]:
    results = [lint_hook_id(c, title=title) for c in candidates if (c or "").strip()]
    results.sort(key=lambda r: (r["ok"], r["verdict"]), reverse=True)
    return results


def _split_sentences(text: str) -> list[str]:
    clean = re.sub(r"\s+", " ", (text or "").strip())
    if not clean:
        return []
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", clean) if s.strip()]


def extract_opening_hook(episode: dict | None = None, beats: dict | None = None) -> str:
    if isinstance(beats, dict):
        beat_list = beats.get("beats") or []
        if beat_list and isinstance(beat_list[0], dict):
            narr = str(beat_list[0].get("narration") or "").strip()
            if narr:
                return narr

    if isinstance(episode, dict):
        script = str(episode.get("voiceover_script") or "").strip()
        sents = _split_sentences(script)
        if not sents:
            return ""
        first = sents[0]
        if len(sents) >= 2 and len(_tokenize_words(first)) <= 4:
            combined = f"{first} {sents[1]}"
            if len(_tokenize_words(combined)) <= 18:
                return combined
        return first
    return ""


def verify_copy(episode_path: Path, beats_path: Path | None = None) -> dict:
    if not episode_path.is_file():
        raise RuntimeError(f"QC COPY GAGAL: File episode tidak ditemukan di {episode_path}")
    episode = json.loads(episode_path.read_text(encoding="utf-8"))
    beats = None
    if beats_path and beats_path.is_file():
        beats = json.loads(beats_path.read_text(encoding="utf-8"))

    captions = episode.get("captions") or {}
    title = str(captions.get("youtube_title") or episode.get("topic") or "").strip()
    thumb = episode.get("thumbnail") or {}
    cover_headline = thumb.get("headline")
    if cover_headline is not None:
        cover_headline = str(cover_headline)

    hook_text = extract_opening_hook(episode=episode, beats=beats)
    title_res = lint_title_and_cover(title, cover_headline=cover_headline)
    hook_res = lint_hook_id(hook_text, title=title)
    return {
        "ok": title_res["ok"] and hook_res["ok"],
        "episode_path": str(episode_path),
        "title_cover": title_res,
        "hook": hook_res,
    }


def detect_black_frames(video_path: Path) -> list[str]:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", str(video_path),
            "-vf", "blackdetect=d=0.05:pic_th=0.98",
            "-an", "-f", "null", "-",
        ],
        capture_output=True, text=True,
        timeout=120,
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
        timeout=120,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"QC GAGAL: ffmpeg freezedetect gagal ({proc.returncode}): {proc.stderr[-300:]}")
    return [line.strip() for line in proc.stderr.splitlines() if "freeze_start" in line]


def _redact_secrets(text: str) -> str:
    clean = str(text or "")
    for pat in SECRET_REDACT_PATTERNS:
        clean = pat.sub("[REDACTED]", clean)
    return clean


def record_failure_event(mode: str, stage: str, error_msg: str, log_path: Path | None = None) -> Path:
    """Append a redacted failure entry to JSONL log for recurring QA tracking."""
    target = log_path or (ROOT / "out" / mode / "failure_log.jsonl")
    target.parent.mkdir(parents=True, exist_ok=True)
    entry = {
        "ts": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "mode": mode,
        "stage": stage,
        "error": _redact_secrets(error_msg)[:400],
    }
    with target.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(entry, ensure_ascii=False) + "\n")
    return target


def measure_audio_loudness(video_path: Path) -> dict[str, float | None]:
    """Measure integrated LUFS, true peak (dBTP), and LRA via ffmpeg loudnorm."""
    proc = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-nostats",
            "-i", str(video_path),
            "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json",
            "-vn", "-f", "null", "-",
        ],
        capture_output=True, text=True,
        timeout=120,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"QC GAGAL: ffmpeg loudnorm gagal ({proc.returncode}): {proc.stderr[-300:]}")
    match = re.search(r"\{[\s\S]*?\"input_tp\"[\s\S]*?\}", proc.stderr)
    if not match:
        return {"integrated_lufs": None, "true_peak_dbtp": None, "loudness_range_lu": None}
    try:
        payload = json.loads(match.group(0))
    except Exception:
        return {"integrated_lufs": None, "true_peak_dbtp": None, "loudness_range_lu": None}

    def _safe_float(key: str) -> float | None:
        raw = payload.get(key)
        try:
            val = float(raw)
        except (TypeError, ValueError):
            return None
        return round(val, 2) if math.isfinite(val) else None

    return {
        "integrated_lufs": _safe_float("input_i"),
        "true_peak_dbtp": _safe_float("input_tp"),
        "loudness_range_lu": _safe_float("input_lra"),
    }


def verify_video(
    video_path: Path,
    report_path: Path,
    max_freeze_sec: float = 2.5,
    max_true_peak_dbtp: float = DEFAULT_MAX_TRUE_PEAK_DBTP,
) -> dict:
    if not video_path.exists():
        raise RuntimeError(f"QC GAGAL: File video tidak ditemukan di {video_path}")

    probe = subprocess.run(
        [
            "ffprobe", "-v", "error",
            "-show_streams", "-show_format",
            "-of", "json", str(video_path),
        ],
        capture_output=True, text=True, check=True,
        timeout=60,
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
    if pix_fmt and pix_fmt != "yuv420p":
        raise RuntimeError(f"QC GAGAL: pix_fmt {pix_fmt}, wajib yuv420p.")
    if color_space and color_space.lower() not in ("bt709", "unknown", "reserved"):
        raise RuntimeError(f"QC GAGAL: color_space {color_space}, wajib bt709.")
    if not (24.0 <= fps <= 60.5):
        raise RuntimeError(f"QC GAGAL: Frame rate {fps} fps tidak valid (wajib 24-60 fps).")
    if not (15.0 <= duration <= 59.5):
        raise RuntimeError(f"QC GAGAL: Durasi {duration:.2f}s di luar rentang aman 15-59.5 detik.")
    if size_mb > 150:
        raise RuntimeError(f"QC GAGAL: Ukuran file {size_mb:.1f} MB melebihi batas 150 MB.")

    vol_proc = subprocess.run(
        ["ffmpeg", "-i", str(video_path), "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True,
        timeout=120,
    )
    if vol_proc.returncode != 0:
        raise RuntimeError(f"QC GAGAL: ffmpeg volumedetect gagal ({vol_proc.returncode}): {vol_proc.stderr[-300:]}")
    match = re.search(r"mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", vol_proc.stderr)
    mean_db = float(match.group(1)) if match else -99.0
    if mean_db < -42.0:
        raise RuntimeError(f"QC GAGAL: Audio terlalu pelan atau bisu ({mean_db} dB).")

    loud = measure_audio_loudness(video_path)
    if loud["true_peak_dbtp"] is not None and loud["true_peak_dbtp"] > max_true_peak_dbtp:
        raise RuntimeError(
            f"QC GAGAL: True peak audio {loud['true_peak_dbtp']:.2f} dBTP melebihi batas aman "
            f"{max_true_peak_dbtp:.1f} dBTP (risiko clipping AAC)."
        )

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
        "integrated_lufs": loud["integrated_lufs"],
        "true_peak_dbtp": loud["true_peak_dbtp"],
        "loudness_range_lu": loud["loudness_range_lu"],
        "max_true_peak_dbtp": max_true_peak_dbtp,
        "black_frame_events": 0,
        "freeze_frame_events": 0,
        "max_freeze_sec": max_freeze_sec,
    }
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    return report


def main():
    parser = argparse.ArgumentParser(description="Validasi teknis MP4 + linter judul, cover, dan hook Bahasa Indonesia.")
    parser.add_argument("--mode", choices=["motion", "animation"], default="motion", help="Jalur konten: motion atau animation")
    parser.add_argument("--video", help="Path ke file MP4 (opsional, default out/<mode>/final.mp4)")
    parser.add_argument("--report", help="Path output qc_report.json (opsional, default out/<mode>/qc_report.json)")
    parser.add_argument("--max-freeze", type=float, help="Batas maksimum frame beku dalam detik (default motion=2.5, animation=1.5)")
    parser.add_argument("--max-true-peak", type=float, default=DEFAULT_MAX_TRUE_PEAK_DBTP, help=f"Batas maksimum true peak audio dBTP (default {DEFAULT_MAX_TRUE_PEAK_DBTP})")
    parser.add_argument("--no-failure-log", action="store_true", help="Jangan tulis failure_log.jsonl saat QC gagal")
    parser.add_argument("--episode", help="Path episode JSON (default zr_engine/public/data/<mode>_episode.json)")
    parser.add_argument("--beats", help="Path beats.json opsional untuk jalur animation")
    parser.add_argument("--copy-only", action="store_true", help="Jalankan linter judul/cover/hook saja tanpa cek MP4")
    parser.add_argument("--skip-copy", action="store_true", help="Lewati linter copy/hook saat validasi MP4")
    parser.add_argument("--title", help="Cek judul ad-hoc tanpa file episode")
    parser.add_argument("--cover", help="Cek teks cover ad-hoc berpasangan dengan --title")
    parser.add_argument("--hook", help="Cek hook pembuka ad-hoc")
    parser.add_argument("--hooks-file", help="File teks berisi 1 kandidat hook per baris untuk diranking")
    args = parser.parse_args()

    try:
        # Mode ad-hoc: --title / --hook / --hooks-file
        if args.title is not None or args.hook is not None or args.hooks_file is not None:
            out: dict = {}
            ok = True
            if args.title is not None:
                tc = lint_title_and_cover(args.title, cover_headline=args.cover)
                out["title_cover"] = tc
                ok = ok and tc["ok"]
            if args.hook is not None:
                hk = lint_hook_id(args.hook, title=args.title)
                out["hook"] = hk
                ok = ok and hk["ok"]
            if args.hooks_file is not None:
                hf = Path(args.hooks_file)
                if not hf.is_file():
                    raise RuntimeError(f"File kandidat hook tidak ditemukan: {hf}")
                cands = [ln.strip() for ln in hf.read_text(encoding="utf-8-sig").splitlines() if ln.strip()]
                ranked = rank_hooks_id(cands, title=args.title)
                out["ranked_hooks"] = ranked
                if ranked:
                    ok = ok and ranked[0]["ok"]
            out["ok"] = ok
            print(json.dumps(out, indent=2, ensure_ascii=False))
            sys.exit(0 if ok else 1)

        episode_path = Path(args.episode) if args.episode else DEFAULT_EPISODE_PATH[args.mode]
        beats_path = Path(args.beats) if args.beats else DEFAULT_BEATS_PATH.get(args.mode)

        if args.copy_only:
            copy_report = verify_copy(episode_path, beats_path=beats_path)
            print(json.dumps(copy_report, indent=2, ensure_ascii=False))
            if not copy_report["ok"] and not args.no_failure_log:
                record_failure_event(args.mode, "copy_only", "QC copy/hook gagal (--copy-only).")
            sys.exit(0 if copy_report["ok"] else 1)

        video_path = Path(args.video) if args.video else ROOT / "out" / args.mode / "final.mp4"
        report_path = Path(args.report) if args.report else ROOT / "out" / args.mode / "qc_report.json"
        max_freeze = args.max_freeze if args.max_freeze is not None else DEFAULT_MAX_FREEZE_SEC[args.mode]

        report = verify_video(
            video_path,
            report_path,
            max_freeze_sec=max_freeze,
            max_true_peak_dbtp=args.max_true_peak,
        )
        if not args.skip_copy and episode_path.is_file():
            copy_report = verify_copy(episode_path, beats_path=beats_path)
            report["copy_lint"] = copy_report
            report["ok"] = bool(report["ok"] and copy_report["ok"])
            report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
            print(json.dumps(report, indent=2, ensure_ascii=False))
            if not copy_report["ok"]:
                if not args.no_failure_log:
                    record_failure_event(args.mode, "copy_lint", "QC copy/hook gagal.")
                print("ERROR: QC copy/hook gagal. Periksa field copy_lint di atas.", file=sys.stderr)
                sys.exit(1)
        else:
            print(json.dumps(report, indent=2, ensure_ascii=False))
    except Exception as e:
        is_adhoc = args.title is not None or args.hook is not None or args.hooks_file is not None
        if not args.no_failure_log and not is_adhoc:
            record_failure_event(args.mode, "copy_only" if args.copy_only else "quality_gate", str(e))
        print(f"ERROR: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
