from __future__ import annotations

import argparse
import base64
import datetime
import ipaddress
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.parse
import uuid
from pathlib import Path

try:
    import requests  # type: ignore
except ImportError:
    requests = None

try:
    from google.oauth2.credentials import Credentials  # type: ignore
    from googleapiclient.discovery import build  # type: ignore
    from googleapiclient.http import MediaFileUpload  # type: ignore
except ImportError:
    Credentials = None
    build = None
    MediaFileUpload = None


def _require_requests():
    if requests is None:
        raise RuntimeError("Modul 'requests' belum terpasang. Jalankan: pip install -r requirements.txt")
    return requests


def _require_google_youtube():
    if Credentials is None or build is None or MediaFileUpload is None:
        raise RuntimeError(
            "Modul Google YouTube API belum terpasang. Jalankan: pip install -r requirements.txt"
        )
    return Credentials, build, MediaFileUpload

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from tools.notify_telegram import format_report, send_telegram, send_telegram_photo  # noqa: E402

MODE_DEFAULTS = {
    "motion": {
        "episode": ROOT / "zr_engine" / "public" / "data" / "motion_episode.json",
        "history": ROOT / "content" / "motion" / "history.json",
        "video": ROOT / "out" / "motion" / "final.mp4",
        "thumbnail": ROOT / "out" / "motion" / "thumbnail.jpg",
        "qc_report": ROOT / "out" / "motion" / "qc_report.json",
        "publish_report": ROOT / "out" / "motion" / "publish_report.json",
        "yt_category_id": "28",
    },
    "animation": {
        "episode": ROOT / "zr_engine" / "public" / "data" / "animation_episode.json",
        "history": ROOT / "content" / "animation" / "history.json",
        "video": ROOT / "out" / "animation" / "final.mp4",
        "thumbnail": ROOT / "out" / "animation" / "thumbnail.jpg",
        "qc_report": ROOT / "out" / "animation" / "qc_report.json",
        "publish_report": ROOT / "out" / "animation" / "publish_report.json",
        "yt_category_id": "27",
    },
}


_SECRET_REDACT_PATTERNS = [
    re.compile(r"EAA[A-Za-z0-9_-]{20,}"),
    re.compile(r"AIza[0-9A-Za-z_-]{20,}"),
    re.compile(r"AQ\.[0-9A-Za-z._-]{20,}"),
    re.compile(r"gh[pousr]_[0-9A-Za-z_]{20,}"),
    re.compile(r"github_pat_[0-9A-Za-z_]{20,}"),
    re.compile(r"sk[_-][0-9A-Za-z_-]{16,}"),
    re.compile(r"\b\d{8,12}:[A-Za-z0-9_-]{25,}\b"),
    re.compile(r"(?i)(access_token|key|client_secret|refresh_token)=([^&\s'\"\\)]+)"),
]


def _redact_secrets(text: str) -> str:
    clean = str(text or "")
    for pat in _SECRET_REDACT_PATTERNS:
        if pat.groups == 2:
            clean = pat.sub(r"\1=[REDACTED]", clean)
        else:
            clean = pat.sub("[REDACTED]", clean)
    return clean


def _validate_https_url(url: str, allowed_host_suffixes: tuple[str, ...] | None = None) -> str:
    raw = (url or "").strip()
    parsed = urllib.parse.urlparse(raw)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise RuntimeError(f"URL upload tidak aman atau tidak valid: {raw[:80]}")
    host = parsed.hostname.lower()
    if host == "localhost" or host.endswith(".localhost"):
        raise RuntimeError(f"Host loopback diblokir untuk URL upload: {host}")
    try:
        ip = ipaddress.ip_address(host)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_unspecified:
            raise RuntimeError(f"Alamat IP privat/lokal diblokir untuk URL upload: {host}")
    except ValueError:
        pass
    if allowed_host_suffixes:
        if not any(host == suf.lstrip(".") or host.endswith(suf) for suf in allowed_host_suffixes):
            raise RuntimeError(f"Host upload tidak diizinkan: {host}")
    return raw


def _validate_gh_repo(repo: str) -> str:
    clean = (repo or "").strip()
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", clean):
        raise RuntimeError(f"Format GH_STAGING_REPO tidak valid: {clean!r}")
    return clean


def _load_local_env() -> None:
    """Load private env file (ZR_STUDIO_ENV_FILE -> ~/.config/zr-studio/.env -> ROOT/.env) without overriding os.environ."""
    candidates = []
    override = os.environ.get("ZR_STUDIO_ENV_FILE", "").strip()
    if override:
        candidates.append(Path(override))
    candidates.extend([
        Path.home() / ".config" / "zr-studio" / ".env",
        ROOT / ".env",
    ])
    for cand in candidates:
        if not cand.is_file():
            continue
        try:
            for line in cand.read_text(encoding="utf-8", errors="ignore").splitlines():
                s = line.strip()
                if not s or s.startswith("#") or "=" not in s:
                    continue
                k, v = s.split("=", 1)
                key = k.strip()
                if key and key not in os.environ:
                    os.environ[key] = v.strip().strip('"').strip("'")
            break
        except Exception:
            continue


def _env(name: str) -> str:
    return os.environ.get(name, "").strip()


def _has_all(*names: str) -> bool:
    return all(bool(_env(n)) for n in names)


def _raise_with_body(resp: requests.Response, label: str) -> None:
    if not resp.ok:
        body = _redact_secrets((resp.text or "").strip().replace("\n", " "))[:400]
        raise RuntimeError(f"{label} HTTP {resp.status_code}: {body}")


def with_retry(fn, label: str, attempts: int = 2):
    last_err = None
    for i in range(1, attempts + 1):
        try:
            return fn()
        except Exception as e:
            last_err = e
            print(f"[Publish][{label}] Percobaan {i}/{attempts} gagal: {_redact_secrets(str(e))}", file=sys.stderr)
            if i < attempts:
                time.sleep(10)
    raise last_err


def upload_temp_github_staging(file_path: Path, repo: str, ext: str = "jpg") -> tuple[str, str, str]:
    repo = _validate_gh_repo(repo)
    repo_path = f"staging/{uuid.uuid4().hex}.{ext}"
    b64 = base64.b64encode(file_path.read_bytes()).decode("ascii")
    gh_token = _env("GH_STAGING_TOKEN")
    payload_dict = {
        "message": f"chore(staging): temp {ext} for IG cover",
        "content": b64,
    }

    if gh_token:
        resp = _require_requests().put(
            f"https://api.github.com/repos/{repo}/contents/{repo_path}",
            headers={
                "Authorization": f"Bearer {gh_token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            },
            json=payload_dict,
            timeout=60,
        )
        _raise_with_body(resp, "GitHub staging PUT")
        data = resp.json()
    else:
        gh_bin = shutil.which("gh")
        if not gh_bin:
            raise RuntimeError("GH_STAGING_TOKEN belum diset dan gh CLI tidak ditemukan.")
        proc = subprocess.run(
            [gh_bin, "api", "-X", "PUT", f"repos/{repo}/contents/{repo_path}", "--input", "-"],
            input=json.dumps(payload_dict),
            capture_output=True,
            text=True,
            timeout=60,
        )
        if proc.returncode != 0:
            err = (proc.stderr or proc.stdout or "").strip()[:300]
            raise RuntimeError(f"gh api PUT gagal ({proc.returncode}): {err}")
        data = json.loads(proc.stdout)

    content = data.get("content") or {}
    sha = str(content.get("sha") or "")
    raw_url = str(content.get("download_url") or f"https://raw.githubusercontent.com/{repo}/main/{repo_path}")
    for _ in range(5):
        try:
            r = _require_requests().get(raw_url, timeout=15)
            if r.ok:
                break
        except Exception:
            pass
        time.sleep(1.5)
    return repo_path, sha, raw_url


def delete_temp_github_staging(repo: str, repo_path: str, sha: str):
    if not repo_path or not sha:
        return
    repo = _validate_gh_repo(repo)
    gh_token = _env("GH_STAGING_TOKEN")
    payload_dict = {
        "message": "chore(staging): cleanup temp IG cover",
        "sha": sha,
    }
    try:
        if gh_token:
            resp = _require_requests().delete(
                f"https://api.github.com/repos/{repo}/contents/{repo_path}",
                headers={
                    "Authorization": f"Bearer {gh_token}",
                    "Accept": "application/vnd.github+json",
                    "X-GitHub-Api-Version": "2022-11-28",
                },
                json=payload_dict,
                timeout=30,
            )
            if not resp.ok:
                print(f"[Publish][GH-Staging] Gagal hapus {repo_path}: HTTP {resp.status_code}", file=sys.stderr)
            return

        gh_bin = shutil.which("gh")
        if not gh_bin:
            return
        proc = subprocess.run(
            [gh_bin, "api", "-X", "DELETE", f"repos/{repo}/contents/{repo_path}", "--input", "-"],
            input=json.dumps(payload_dict),
            capture_output=True,
            text=True,
            timeout=30,
        )
        if proc.returncode != 0:
            err = (proc.stderr or proc.stdout or "").strip()[:200]
            print(f"[Publish][GH-Staging] Gagal hapus {repo_path}: {err}", file=sys.stderr)
    except Exception as e:
        print(f"[Publish][GH-Staging] Gagal hapus {repo_path}: {_redact_secrets(str(e))}", file=sys.stderr)


def build_youtube_metadata(captions: dict) -> tuple[str, str, list[str]]:
    raw_title = (captions.get("youtube_title") or "").strip()
    description = (captions.get("youtube_description") or "").strip()
    raw_extra_tags = captions.get("youtube_tags") or []
    if isinstance(raw_extra_tags, str):
        raw_extra_tags = [t.strip() for t in re.split(r"[,\s]+", raw_extra_tags) if t.strip()]

    title_hashtags = re.findall(r"#([A-Za-z0-9_]+)", raw_title)
    desc_hashtags = re.findall(r"#([A-Za-z0-9_]+)", description)
    extra_clean = [re.sub(r"^#+", "", str(t).strip()) for t in raw_extra_tags if str(t).strip()]

    yt_tags: list[str] = []
    seen_lower: set[str] = set()
    tags_char_budget = 0
    for tag in [*title_hashtags, *desc_hashtags, *extra_clean]:
        clean = re.sub(r"\s+", " ", tag).strip()
        if not clean:
            continue
        low = clean.lower()
        if low in seen_lower:
            continue
        cost = len(clean) + (2 if " " in clean else 0) + 1
        if tags_char_budget + cost > 450:
            break
        seen_lower.add(low)
        yt_tags.append(clean)
        tags_char_budget += cost

    base_title = re.sub(r"\s*#[A-Za-z0-9_]+", "", raw_title).strip()
    selected_title_tags: list[str] = []
    seen_title_lower: set[str] = set()
    for tag in [*title_hashtags, *desc_hashtags, *extra_clean]:
        clean = re.sub(r"[^A-Za-z0-9_]", "", str(tag))
        if not clean:
            continue
        low = clean.lower()
        if low in seen_title_lower:
            continue
        seen_title_lower.add(low)
        selected_title_tags.append(clean)
        if len(selected_title_tags) >= 4:
            break

    suffix = (" " + " ".join(f"#{t}" for t in selected_title_tags)) if selected_title_tags else ""
    max_base_len = max(20, 98 - len(suffix))
    if len(base_title) > max_base_len:
        trimmed = base_title[:max_base_len].rsplit(" ", 1)[0].strip()
        base_title = trimmed or base_title[:max_base_len].strip()

    title = f"{base_title}{suffix}".strip()
    if len(title) > 98:
        title = title[:98].rsplit(" ", 1)[0].strip() or title[:98]

    return title, description, yt_tags


def publish_youtube(
    video_path: Path,
    captions: dict,
    thumbnail_path: Path | None = None,
    category_id: str = "28",
) -> str:
    creds_cls, build_fn, media_cls = _require_google_youtube()
    creds = creds_cls(
        token=None,
        refresh_token=_env("YOUTUBE_REFRESH_TOKEN"),
        token_uri="https://oauth2.googleapis.com/token",
        client_id=_env("YOUTUBE_CLIENT_ID"),
        client_secret=_env("YOUTUBE_CLIENT_SECRET"),
        scopes=["https://www.googleapis.com/auth/youtube.upload"],
    )
    yt = build_fn("youtube", "v3", credentials=creds)
    title, description, yt_tags = build_youtube_metadata(captions)
    snippet = {
        "title": title,
        "description": description,
        "categoryId": category_id,
    }
    if yt_tags:
        snippet["tags"] = yt_tags
    body = {
        "snippet": snippet,
        "status": {
            "privacyStatus": "public",
            "selfDeclaredMadeForKids": False,
        },
    }
    media = media_cls(str(video_path), mimetype="video/mp4", resumable=True)
    resp = yt.videos().insert(part="snippet,status", body=body, media_body=media).execute()
    video_id = resp["id"]
    url = f"https://youtube.com/shorts/{video_id}"

    if thumbnail_path and thumbnail_path.is_file():
        try:
            thumb_media = media_cls(str(thumbnail_path), mimetype="image/jpeg")
            yt.thumbnails().set(videoId=video_id, media_body=thumb_media).execute()
            return f"{url} (+ thumbnail)"
        except Exception as e:
            print(f"[Publish][YouTube] Info: custom thumbnail Shorts dilewati API ({e})", file=sys.stderr)
    return url


def resolve_ig_business_account_id(token: str) -> str:
    ig_id = _env("IG_BUSINESS_ACCOUNT_ID")
    if ig_id:
        return ig_id
    if not token:
        return ""
    base = "https://graph.facebook.com/v21.0"
    meta_headers = {"Authorization": f"Bearer {token}"}
    try:
        r = _require_requests().get(
            f"{base}/me/assigned_instagram_accounts",
            headers=meta_headers,
            params={"fields": "id,username"},
            timeout=15,
        )
        if r.ok:
            rows = r.json().get("data") or []
            if rows and rows[0].get("id"):
                return str(rows[0]["id"])
    except Exception:
        pass
    try:
        r = _require_requests().get(
            f"{base}/me/accounts",
            headers=meta_headers,
            params={"fields": "id,name,instagram_business_account{id,username}"},
            timeout=15,
        )
        if r.ok:
            for page in r.json().get("data") or []:
                ig_obj = page.get("instagram_business_account") or {}
                if ig_obj.get("id"):
                    return str(ig_obj["id"])
    except Exception:
        pass
    return ""


def publish_instagram(
    video_path: Path,
    caption: str,
    cover_url: str | None = None,
    ig_id: str | None = None,
) -> str:
    token = _env("META_ACCESS_TOKEN")
    ig_id = (ig_id or resolve_ig_business_account_id(token)).strip()
    if not ig_id:
        raise RuntimeError("IG_BUSINESS_ACCOUNT_ID tidak ditemukan (isi env atau assign akun IG ke System User).")
    base = "https://graph.facebook.com/v21.0"
    meta_headers = {"Authorization": f"Bearer {token}"}
    ig_seg = urllib.parse.quote(ig_id, safe="")

    if not video_path or not video_path.is_file():
        raise RuntimeError("File video lokal kosong atau tidak ditemukan; tidak bisa upload ke Instagram Reels.")
    media_data = {
        "media_type": "REELS",
        "upload_type": "resumable",
        "caption": caption,
        "share_to_feed": "true",
    }
    if cover_url:
        media_data["cover_url"] = cover_url
    else:
        media_data["thumb_offset"] = "100"
    r1 = _require_requests().post(f"{base}/{ig_seg}/media", headers=meta_headers, data=media_data, timeout=60)
    _raise_with_body(r1, "IG create resumable media")
    r1_json = r1.json()
    creation_id = str(r1_json["id"])
    creation_seg = urllib.parse.quote(creation_id, safe="")
    upload_uri = _validate_https_url(
        r1_json.get("uri") or f"https://rupload.facebook.com/ig-api-upload/v21.0/{creation_seg}",
        allowed_host_suffixes=(".facebook.com", "facebook.com"),
    )

    file_size = video_path.stat().st_size
    with open(video_path, "rb") as f:
        ru = _require_requests().post(
            upload_uri,
            headers={
                "Authorization": f"OAuth {token}",
                "offset": "0",
                "file_size": str(file_size),
                "Content-Type": "application/octet-stream",
            },
            data=f,
            timeout=300,
        )
    _raise_with_body(ru, "IG resumable binary upload")
    try:
        ru_json = ru.json()
    except Exception:
        ru_json = {}
    if isinstance(ru_json, dict) and (ru_json.get("debug_info") or ru_json.get("success") is False):
        raise RuntimeError(f"IG resumable upload ditolak Meta: {ru_json}")

    code = None
    st: dict = {}
    for _ in range(40):
        st_resp = _require_requests().get(
            f"{base}/{creation_seg}",
            headers=meta_headers,
            params={"fields": "status_code,status"},
            timeout=30,
        )
        _raise_with_body(st_resp, "IG status poll")
        st = st_resp.json()
        code = st.get("status_code")
        if code in ("FINISHED", "PUBLISHED"):
            break
        if code in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"IG processing error: {st}")
        time.sleep(5)

    if code not in ("FINISHED", "PUBLISHED"):
        raise RuntimeError(f"IG processing timeout setelah 200s (status terakhir={code}): {st}")

    if code == "PUBLISHED":
        return f"IG Container Published (ID: {creation_id})"

    pub_resp = _require_requests().post(
        f"{base}/{ig_seg}/media_publish",
        headers=meta_headers,
        data={"creation_id": creation_id},
        timeout=60,
    )
    _raise_with_body(pub_resp, "IG media_publish")
    media_id = str(pub_resp.json()["id"])
    media_seg = urllib.parse.quote(media_id, safe="")
    try:
        perm_resp = _require_requests().get(
            f"{base}/{media_seg}",
            headers=meta_headers,
            params={"fields": "permalink"},
            timeout=30,
        )
        perm = perm_resp.json() if perm_resp.ok else {}
    except Exception:
        perm = {}
    out_url = perm.get("permalink", f"IG Media ID: {media_id}")
    return f"{out_url} (+ cover)" if cover_url else out_url


def publish_facebook(video_path: Path, caption: str, thumbnail_path: Path | None = None) -> str:
    token = _env("META_ACCESS_TOKEN")
    page_id = _env("FB_PAGE_ID")
    base = "https://graph.facebook.com/v21.0"
    meta_headers = {"Authorization": f"Bearer {token}"}
    page_seg = urllib.parse.quote(page_id, safe="")

    s1 = _require_requests().post(
        f"{base}/{page_seg}/video_reels",
        headers=meta_headers,
        data={"upload_phase": "start"},
        timeout=30,
    )
    _raise_with_body(s1, "FB start")
    s1_json = s1.json()
    video_id = str(s1_json["video_id"])
    video_seg = urllib.parse.quote(video_id, safe="")
    upload_url = _validate_https_url(
        s1_json["upload_url"],
        allowed_host_suffixes=(".facebook.com", "facebook.com"),
    )

    file_size = video_path.stat().st_size
    with open(video_path, "rb") as f:
        s2 = _require_requests().post(
            upload_url,
            headers={
                "Authorization": f"OAuth {token}",
                "offset": "0",
                "file_size": str(file_size),
            },
            data=f,
            timeout=180,
        )
    _raise_with_body(s2, "FB binary upload")

    s3 = _require_requests().post(
        f"{base}/{page_seg}/video_reels",
        headers=meta_headers,
        data={
            "upload_phase": "finish",
            "video_id": video_id,
            "video_state": "PUBLISHED",
            "description": caption,
        },
        timeout=60,
    )
    _raise_with_body(s3, "FB finish")
    url = f"https://www.facebook.com/reel/{video_seg}"

    if thumbnail_path and thumbnail_path.is_file():
        try:
            with open(thumbnail_path, "rb") as tf:
                t_resp = _require_requests().post(
                    f"{base}/{video_seg}/thumbnails",
                    headers=meta_headers,
                    data={"is_preferred": "true"},
                    files={"source": (thumbnail_path.name, tf, "image/jpeg")},
                    timeout=60,
                )
            if t_resp.ok:
                return f"{url} (+ thumbnail)"
            print(f"[Publish][Facebook] Info: custom thumbnail dilewati ({t_resp.status_code})", file=sys.stderr)
        except Exception as e:
            print(f"[Publish][Facebook] Info: custom thumbnail dilewati ({_redact_secrets(str(e))})", file=sys.stderr)
    return url


def _tiktok_refresh_token_path() -> Path:
    return Path.home() / ".config" / "zr-studio" / "tiktok_refresh_token"


def _legacy_tiktok_refresh_token_path() -> Path:
    return ROOT / "out" / ".tiktok_refresh_token"


def _save_tiktok_refresh_token(token: str) -> None:
    target = _tiktok_refresh_token_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    try:
        os.chmod(str(target.parent), 0o700)
    except OSError:
        pass
    tmp = target.parent / f"{target.name}.tmp.{os.getpid()}"
    fd = os.open(str(tmp), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(token.strip() + "\n")
            f.flush()
            os.fsync(f.fileno())
        os.chmod(str(tmp), 0o600)
        os.replace(str(tmp), str(target))
    except Exception:
        try:
            tmp.unlink(missing_ok=True)
        except Exception:
            pass
        raise


def _load_tiktok_refresh_token() -> str:
    env_tok = _env("TIKTOK_REFRESH_TOKEN")
    for state_file in (_tiktok_refresh_token_path(), _legacy_tiktok_refresh_token_path()):
        if state_file.is_file():
            try:
                saved = state_file.read_text(encoding="utf-8").strip()
                if saved:
                    return saved
            except Exception:
                pass
    return env_tok


def get_tiktok_access_token() -> str:
    refresh_token = _load_tiktok_refresh_token()
    if refresh_token and _has_all("TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"):
        resp = _require_requests().post(
            "https://open.tiktokapis.com/v2/oauth/token/",
            headers={"Content-Type": "application/x-www-form-urlencoded"},
            data={
                "client_key": _env("TIKTOK_CLIENT_KEY"),
                "client_secret": _env("TIKTOK_CLIENT_SECRET"),
                "grant_type": "refresh_token",
                "refresh_token": refresh_token,
            },
            timeout=30,
        )
        _raise_with_body(resp, "TikTok refresh_token")
        tok_json = resp.json()
        access_token = (tok_json.get("access_token") or "").strip()
        if not access_token:
            raise RuntimeError(f"TikTok refresh response tanpa access_token: {tok_json}")
        new_refresh = (tok_json.get("refresh_token") or "").strip()
        if new_refresh and new_refresh != refresh_token:
            try:
                _save_tiktok_refresh_token(new_refresh)
                print(
                    "[Publish][TikTok] INFO: TikTok merotasi refresh_token baru; "
                    "tersimpan atomik ke ~/.config/zr-studio/tiktok_refresh_token (0600). "
                    "Perbarui secret TIKTOK_REFRESH_TOKEN untuk runner baru.",
                    file=sys.stderr,
                )
            except Exception as exc:
                print(
                    f"[Publish][TikTok] WARN: gagal menyimpan refresh_token baru ke file lokal ({type(exc).__name__}).",
                    file=sys.stderr,
                )
        return access_token

    token = _env("TIKTOK_ACCESS_TOKEN")
    if not token:
        raise RuntimeError("TIKTOK_ACCESS_TOKEN maupun TIKTOK_REFRESH_TOKEN belum diset.")
    return token


def _plan_tiktok_chunks(total_size: int) -> list[tuple[int, int]]:
    max_single = 64 * 1024 * 1024
    if total_size <= max_single:
        return [(0, total_size - 1)]
    base_chunk = 32 * 1024 * 1024
    count = total_size // base_chunk
    chunks: list[tuple[int, int]] = []
    for i in range(count):
        start = i * base_chunk
        end = (total_size - 1) if i == count - 1 else (start + base_chunk - 1)
        chunks.append((start, end))
    return chunks


def publish_tiktok(video_path: Path, caption: str) -> str:
    token = get_tiktok_access_token()
    mode = (_env("TIKTOK_PUBLISH_MODE") or "inbox").lower()
    size = video_path.stat().st_size
    chunks = _plan_tiktok_chunks(size)
    chunk_size = size if len(chunks) == 1 else (32 * 1024 * 1024)

    endpoint = (
        "https://open.tiktokapis.com/v2/post/publish/video/init/"
        if mode == "direct"
        else "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/"
    )
    payload: dict = {
        "source_info": {
            "source": "FILE_UPLOAD",
            "video_size": size,
            "chunk_size": chunk_size,
            "total_chunk_count": len(chunks),
        }
    }
    if mode == "direct":
        payload["post_info"] = {
            "title": caption[:2000],
            "privacy_level": "PUBLIC_TO_EVERYONE",
            "video_cover_timestamp_ms": 1500,
        }

    init_r = _require_requests().post(
        endpoint,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json; charset=UTF-8",
        },
        json=payload,
        timeout=60,
    )
    _raise_with_body(init_r, "TikTok init")
    init_json = init_r.json()
    err_obj = init_json.get("error") or {}
    if err_obj.get("code") not in (None, "", "ok"):
        raise RuntimeError(f"TikTok API error: {err_obj}")

    data = init_json.get("data") or {}
    raw_upload_url = data.get("upload_url")
    if not raw_upload_url:
        raise RuntimeError(f"TikTok init tidak mengembalikan upload_url: {init_json}")
    upload_url = _validate_https_url(str(raw_upload_url))
    publish_id = data.get("publish_id", "-")

    with open(video_path, "rb") as f:
        for idx, (start, end) in enumerate(chunks, start=1):
            chunk_len = end - start + 1
            f.seek(start)
            chunk_data = f.read(chunk_len)
            put_r = _require_requests().put(
                upload_url,
                headers={
                    "Content-Type": "video/mp4",
                    "Content-Length": str(chunk_len),
                    "Content-Range": f"bytes {start}-{end}/{size}",
                },
                data=chunk_data,
                timeout=180,
            )
            _raise_with_body(put_r, f"TikTok file upload chunk {idx}/{len(chunks)}")
    label = "Direct Published" if mode == "direct" else "Terkirim ke Inbox/Draft TikTok"
    return f"{label} (ID: {publish_id})"


ZERNIO_API_BASE = "https://zernio.com/api/v1"


def _zernio_headers(api_key: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }


def resolve_zernio_accounts(api_key: str) -> dict[str, str]:
    out: dict[str, str] = {}
    tt_override = _env("ZERNIO_TIKTOK_ACCOUNT_ID")
    if tt_override:
        out["tiktok"] = tt_override
    if not api_key or "tiktok" in out:
        return out
    try:
        resp = _require_requests().get(
            f"{ZERNIO_API_BASE}/accounts",
            headers=_zernio_headers(api_key),
            timeout=30,
        )
        if not resp.ok:
            return out
        payload = resp.json() or {}
        rows = payload.get("accounts") or payload.get("data") or []
        for row in rows:
            if not isinstance(row, dict) or row.get("isActive") is False:
                continue
            plat = str(row.get("platform") or "").strip().lower()
            aid = str(row.get("_id") or row.get("id") or "").strip()
            if plat == "tiktok" and aid and plat not in out:
                out[plat] = aid
    except Exception:
        pass
    return out


def upload_zernio_media(video_path: Path, api_key: str) -> str:
    if not video_path or not video_path.is_file():
        raise RuntimeError(f"File video tidak ditemukan untuk Zernio upload: {video_path}")
    presign_r = _require_requests().post(
        f"{ZERNIO_API_BASE}/media/presign",
        headers=_zernio_headers(api_key),
        json={"filename": video_path.name, "contentType": "video/mp4"},
        timeout=60,
    )
    _raise_with_body(presign_r, "Zernio media presign")
    presign = presign_r.json() or {}
    upload_url = str(presign.get("uploadUrl") or presign.get("upload_url") or "").strip()
    public_url = str(presign.get("publicUrl") or presign.get("public_url") or presign.get("url") or "").strip()
    if not upload_url or not public_url:
        raise RuntimeError(f"Zernio presign tidak mengembalikan uploadUrl/publicUrl: {presign}")
    upload_url = _validate_https_url(upload_url)
    public_url = _validate_https_url(public_url)

    file_size = video_path.stat().st_size
    with open(video_path, "rb") as f:
        put_r = _require_requests().put(
            upload_url,
            headers={
                "Content-Type": "video/mp4",
                "Content-Length": str(file_size),
            },
            data=f,
            timeout=300,
        )
    _raise_with_body(put_r, "Zernio media PUT")
    return public_url


def publish_zernio_platform(
    platform: str,
    account_id: str,
    public_url: str,
    caption: str,
    api_key: str,
) -> str:
    plat = platform.strip().lower()
    if plat == "tiktok":
        content = (caption or "").strip()[:2200]
        plat_entry: dict = {
            "platform": "tiktok",
            "accountId": account_id,
            "platformSpecificData": {
                "privacyLevel": "PUBLIC_TO_EVERYONE",
                "allowComment": True,
                "allowDuet": True,
                "allowStitch": True,
                "contentPreviewConfirmed": True,
                "expressConsentGiven": True,
            },
        }
    else:
        raise ValueError(f"Platform Zernio tidak didukung: {platform}")

    payload = {
        "content": content,
        "publishNow": True,
        "mediaItems": [{"type": "video", "url": public_url}],
        "platforms": [plat_entry],
    }
    headers = _zernio_headers(api_key)
    create_r = _require_requests().post(
        f"{ZERNIO_API_BASE}/posts",
        headers=headers,
        json=payload,
        timeout=90,
    )
    _raise_with_body(create_r, f"Zernio publish {plat}")
    created = create_r.json() or {}
    post_obj = created.get("post") if isinstance(created.get("post"), dict) else created
    post_id = str((post_obj or {}).get("_id") or (post_obj or {}).get("id") or "").strip()
    post_seg = urllib.parse.quote(post_id, safe="")

    in_progress = {"processing", "publishing", "pending", "scheduled", "queued", ""}
    cur = post_obj or {}
    if post_id and str(cur.get("status") or "").lower() in in_progress:
        for _ in range(24):
            time.sleep(5)
            try:
                poll_r = _require_requests().get(
                    f"{ZERNIO_API_BASE}/posts/{post_seg}",
                    headers=headers,
                    timeout=30,
                )
            except Exception:
                continue
            if not poll_r.ok:
                continue
            polled = poll_r.json() or {}
            cur = polled.get("post") if isinstance(polled.get("post"), dict) else polled
            if str((cur or {}).get("status") or "").lower() not in in_progress:
                break

    plat_rows = [
        p for p in ((cur or {}).get("platforms") or [])
        if isinstance(p, dict) and str(p.get("platform") or "").lower() == plat
    ]
    plat_res = plat_rows[0] if plat_rows else {}
    p_status = str(plat_res.get("status") or (cur or {}).get("status") or "").lower()
    err_msg = plat_res.get("errorMessage") or plat_res.get("error") or (cur or {}).get("error")
    if p_status == "failed" or err_msg:
        raise RuntimeError(f"Zernio {plat} gagal ({p_status}): {_redact_secrets(str(err_msg or cur))}")
    if p_status not in ("published", "completed", "success"):
        return f"Zernio {plat} Submitted (status={p_status}, post_id={post_id})"

    post_url = str(plat_res.get("platformPostUrl") or "").strip()
    if post_url:
        return post_url
    pid = str(plat_res.get("platformPostId") or post_id or "-").strip()
    return f"Zernio {plat} Published (ID: {pid})"


def append_history(history_path: Path, mode: str, episode: dict, qc: dict, publish: dict):
    history_path.parent.mkdir(parents=True, exist_ok=True)
    data = (
        json.loads(history_path.read_text(encoding="utf-8"))
        if history_path.exists()
        else {"episodes": []}
    )
    wib = datetime.timezone(datetime.timedelta(hours=7))
    ep_date = episode.get("date") or datetime.datetime.now(wib).strftime("%Y-%m-%d")
    ep_topic = episode.get("topic", "-")
    cta_style = (episode.get("outro") or {}).get("cta_style") or episode.get("cta_style")
    now_iso = datetime.datetime.now(wib).isoformat()

    existing = None
    for item in reversed(data.get("episodes", [])):
        if item.get("mode") == mode and item.get("date") == ep_date and item.get("topic") == ep_topic:
            existing = item
            break

    if existing is not None:
        merged_pub = dict(existing.get("publish") or {})
        for plat, st in publish.items():
            if not st.get("skipped") or plat not in merged_pub:
                merged_pub[plat] = st
        existing["publish"] = merged_pub
        existing["timestamp_wib"] = now_iso
        if qc.get("duration_sec") is not None:
            existing["duration_sec"] = qc.get("duration_sec")
        if cta_style:
            existing["cta_style"] = cta_style
    else:
        entry = {
            "date": ep_date,
            "timestamp_wib": now_iso,
            "mode": mode,
            "topic": ep_topic,
            "duration_sec": qc.get("duration_sec"),
            "publish": publish,
        }
        if episode.get("pillar"):
            entry["pillar"] = episode["pillar"]
        if cta_style:
            entry["cta_style"] = cta_style
        data["episodes"].append(entry)
    tmp_path = history_path.parent / f"{history_path.name}.tmp.{os.getpid()}"
    try:
        with open(tmp_path, "w", encoding="utf-8") as f:
            f.write(json.dumps(data, indent=2, ensure_ascii=False))
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp_path, history_path)
    except Exception:
        try:
            tmp_path.unlink(missing_ok=True)
        except Exception:
            pass
        raise


def main():
    _load_local_env()
    parser = argparse.ArgumentParser(
        description="Upload MP4 ke akun @zamallrock (YouTube, Instagram, Facebook, TikTok) + riwayat + laporan Telegram."
    )
    parser.add_argument("--mode", choices=["motion", "animation"], default="motion", help="Jalur konten: motion atau animation")
    parser.add_argument("--video", help="Path ke file MP4 (default out/<mode>/final.mp4)")
    parser.add_argument("--thumbnail", help="Path ke thumbnail JPEG (default out/<mode>/thumbnail.jpg)")
    parser.add_argument("--episode", help="Path ke JSON episode (default sesuai --mode)")
    parser.add_argument("--history", help="Path ke history.json (default content/<mode>/history.json)")
    parser.add_argument("--publish-report", help="Path opsional untuk publish_report.json")
    parser.add_argument(
        "--platforms",
        help="Opsional: daftar platform dipisah koma (youtube,instagram,facebook,tiktok). Default semua platform.",
    )
    parser.add_argument("--no-notify", action="store_true", help="Jangan kirim laporan Telegram otomatis")
    args = parser.parse_args()

    valid_platforms = {"youtube", "instagram", "facebook", "tiktok"}
    selected_platforms = valid_platforms
    if args.platforms:
        selected_platforms = {p.strip().lower() for p in args.platforms.split(",") if p.strip()}
        unknown = selected_platforms - valid_platforms
        if unknown or not selected_platforms:
            raise ValueError(f"Platform tidak valid pada --platforms: {sorted(unknown)}")

    cfg = MODE_DEFAULTS[args.mode]
    video_path = Path(args.video) if args.video else cfg["video"]
    thumb_path = Path(args.thumbnail) if args.thumbnail else cfg["thumbnail"]
    ep_path = Path(args.episode) if args.episode else cfg["episode"]
    history_path = Path(args.history) if args.history else cfg["history"]
    qc_path = cfg["qc_report"]
    publish_report_path = Path(args.publish_report) if args.publish_report else cfg["publish_report"]

    has_thumb = bool(thumb_path and thumb_path.is_file())
    episode = json.loads(ep_path.read_text(encoding="utf-8"))
    captions = episode.get("captions") or {}
    qc = json.loads(qc_path.read_text(encoding="utf-8")) if qc_path.exists() else {}
    dry_run = (_env("DRY_RUN") or "true").lower() == "true"

    if dry_run:
        suffix = " (+ thumbnail)" if has_thumb else ""
        results = {
            "youtube": {"ok": True, "detail": f"DRY_RUN_OK{suffix}"},
            "instagram": {"ok": True, "detail": f"DRY_RUN_OK{suffix}"},
            "facebook": {"ok": True, "detail": f"DRY_RUN_OK{suffix}"},
            "tiktok": {"ok": True, "detail": "DRY_RUN_OK"},
        }
        for plat in list(results.keys()):
            if plat not in selected_platforms:
                results[plat] = {"ok": True, "skipped": True, "detail": "Dilewati (tidak dipilih di --platforms)"}
    else:
        if not video_path.is_file():
            raise RuntimeError(f"File video tidak ditemukan: {video_path}")

        meta_token = _env("META_ACCESS_TOKEN")
        ig_id = resolve_ig_business_account_id(meta_token) if "instagram" in selected_platforms else ""
        zernio_key = _env("ZERNIO_API_KEY")
        zernio_accounts = (
            resolve_zernio_accounts(zernio_key)
            if zernio_key and "tiktok" in selected_platforms
            else {}
        )

        yt_ready = _has_all("YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN")
        fb_ready = _has_all("META_ACCESS_TOKEN", "FB_PAGE_ID")
        ig_ready = bool(meta_token and ig_id)
        zernio_tt_id = zernio_accounts.get("tiktok", "")
        tt_legacy_ready = bool(_env("TIKTOK_ACCESS_TOKEN")) or _has_all(
            "TIKTOK_REFRESH_TOKEN", "TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"
        )

        results: dict[str, dict] = {}
        gh_staging_items: list[tuple[str, str, str]] = []
        gh_cover_url = None
        zernio_media_cache: dict[str, str] = {}

        def _get_zernio_media_url() -> str:
            if "url" not in zernio_media_cache:
                zernio_media_cache["url"] = upload_zernio_media(video_path, zernio_key)
            return zernio_media_cache["url"]
        gh_staging_repo = _env("GH_STAGING_REPO") or "zamallrock/zr-reels-staging"
        gh_staging_enabled = bool(
            (_env("GH_STAGING_TOKEN") or shutil.which("gh"))
            and gh_staging_repo.lower() not in ("", "none", "false", "0")
        )
        tasks: dict = {}
        active_thumb = thumb_path if has_thumb else None

        def _stage_ig_cover_github() -> str | None:
            if not active_thumb or not gh_staging_enabled:
                return None
            try:
                repo_path, sha, raw_url = upload_temp_github_staging(
                    active_thumb, gh_staging_repo, ext="jpg"
                )
                gh_staging_items.append((gh_staging_repo, repo_path, sha))
                return raw_url
            except Exception as exc:
                print(
                    f"[Publish][Instagram] Info GitHub staging ({gh_staging_repo}) dilewati ({exc}); "
                    "pakai thumb_offset=100...",
                    file=sys.stderr,
                )
                return None

        try:
            if "youtube" not in selected_platforms:
                results["youtube"] = {"ok": True, "skipped": True, "detail": "Dilewati (tidak dipilih di --platforms)"}
            elif yt_ready:
                tasks["youtube"] = lambda: publish_youtube(
                    video_path, captions, active_thumb, cfg["yt_category_id"]
                )
            else:
                results["youtube"] = {"ok": True, "skipped": True, "detail": "Dilewati (credential YouTube belum diisi)"}

            if "facebook" not in selected_platforms:
                results["facebook"] = {"ok": True, "skipped": True, "detail": "Dilewati (tidak dipilih di --platforms)"}
            elif fb_ready:
                tasks["facebook"] = lambda: publish_facebook(video_path, captions.get("facebook", ""), active_thumb)
            else:
                results["facebook"] = {"ok": True, "skipped": True, "detail": "Dilewati (credential Facebook belum diisi)"}

            if "tiktok" not in selected_platforms:
                results["tiktok"] = {"ok": True, "skipped": True, "detail": "Dilewati (tidak dipilih di --platforms)"}
            elif zernio_key and zernio_tt_id:
                tt_cap = (captions.get("tiktok") or captions.get("instagram") or episode.get("topic") or "").strip()
                tasks["tiktok"] = lambda c=tt_cap: publish_zernio_platform(
                    "tiktok", zernio_tt_id, _get_zernio_media_url(), c, zernio_key
                )
            elif tt_legacy_ready:
                tasks["tiktok"] = lambda: publish_tiktok(video_path, captions.get("tiktok", ""))
            else:
                results["tiktok"] = {"ok": True, "skipped": True, "detail": "Dilewati (credential TikTok / ZERNIO_API_KEY belum diisi)"}

            if "instagram" not in selected_platforms:
                results["instagram"] = {"ok": True, "skipped": True, "detail": "Dilewati (tidak dipilih di --platforms)"}
            elif ig_ready:
                gh_cover_url = _stage_ig_cover_github()
                tasks["instagram"] = lambda: publish_instagram(
                    video_path, captions.get("instagram", ""), gh_cover_url, ig_id=ig_id
                )
            else:
                results["instagram"] = {"ok": True, "skipped": True, "detail": "Dilewati (credential Instagram belum diisi)"}

            for platform, fn in tasks.items():
                try:
                    # Do not retry Zernio TikTok POST /posts automatically to avoid duplicate posts.
                    max_attempts = 1 if platform == "tiktok" and zernio_key and zernio_tt_id else 2
                    url_or_info = with_retry(fn, platform, attempts=max_attempts)
                    results[platform] = {"ok": True, "detail": _redact_secrets(str(url_or_info))}
                except Exception as e:
                    results[platform] = {"ok": False, "detail": _redact_secrets(str(e))}
        finally:
            for repo, repo_path, sha in gh_staging_items:
                delete_temp_github_staging(repo, repo_path, sha)

        any_published = any(v.get("ok") and not v.get("skipped") for v in results.values())
        if any_published:
            append_history(history_path, args.mode, episode, qc, results)

    report = {
        "mode": args.mode,
        "dry_run": dry_run,
        "topic": episode.get("topic", "-"),
        "qc": qc,
        "thumbnail": str(thumb_path) if has_thumb else None,
        "publish": results,
    }
    publish_report_path.parent.mkdir(parents=True, exist_ok=True)
    publish_report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))

    if not dry_run:
        attempted = [v for v in results.values() if not v.get("skipped")]
        if not attempted:
            print("ERROR: DRY_RUN=false tetapi tidak ada satupun credential platform yang terisi.", file=sys.stderr)
            sys.exit(1)
        if any(not v.get("ok") for v in attempted):
            print("ERROR: Sebagian platform gagal publish; notifikasi Telegram ditahan agar agen memperbaiki dulu sampai zero error.", file=sys.stderr)
            sys.exit(1)

    if not args.no_notify:
        msg = format_report(report)
        if has_thumb and thumb_path:
            send_telegram_photo(thumb_path, msg)
        else:
            send_telegram(msg)


if __name__ == "__main__":
    main()
