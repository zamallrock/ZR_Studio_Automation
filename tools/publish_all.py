import argparse
import datetime
import json
import os
import re
import sys
import time
import uuid
from pathlib import Path

import boto3
import requests
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from tools.notify_telegram import format_report, send_telegram  # noqa: E402

EPISODE_PATH = ROOT / "remotion-app" / "public" / "data" / "episode.json"
HISTORY_PATH = ROOT / "state" / "history.json"
DEFAULT_VIDEO = ROOT / "out" / "final.mp4"
QC_REPORT_PATH = ROOT / "out" / "qc_report.json"
PUBLISH_REPORT_PATH = ROOT / "out" / "publish_report.json"


def with_retry(fn, label: str, attempts: int = 2):
    last_err = None
    for i in range(1, attempts + 1):
        try:
            return fn()
        except Exception as e:
            last_err = e
            print(f"[Publish][{label}] Percobaan {i}/{attempts} gagal: {e}", file=sys.stderr)
            if i < attempts:
                time.sleep(10)
    raise last_err


def r2_client():
    account_id = os.environ["R2_ACCOUNT_ID"]
    return boto3.client(
        "s3",
        endpoint_url=f"https://{account_id}.r2.cloudflarestorage.com",
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
    )


def upload_temp_r2(video_path: Path) -> tuple[str, str]:
    key = f"reels/{uuid.uuid4().hex}.mp4"
    bucket = os.environ["R2_BUCKET_NAME"]
    base = os.environ["R2_PUBLIC_BASE_URL"].rstrip("/")
    r2_client().upload_file(str(video_path), bucket, key, ExtraArgs={"ContentType": "video/mp4"})
    return key, f"{base}/{key}"


def delete_temp_r2(key: str):
    try:
        r2_client().delete_object(Bucket=os.environ["R2_BUCKET_NAME"], Key=key)
    except Exception as e:
        print(f"[Publish][R2] Gagal hapus file sementara {key}: {e}", file=sys.stderr)


def build_youtube_metadata(captions: dict) -> tuple[str, str, list[str]]:
    raw_title = (captions.get("youtube_title") or "").strip()
    description = (captions.get("youtube_description") or "").strip()
    raw_extra_tags = captions.get("youtube_tags") or []
    if isinstance(raw_extra_tags, str):
        raw_extra_tags = [t.strip() for t in re.split(r"[,\s]+", raw_extra_tags) if t.strip()]

    title_hashtags = re.findall(r"#([A-Za-z0-9_]+)", raw_title)
    desc_hashtags = re.findall(r"#([A-Za-z0-9_]+)", description)
    extra_clean = [re.sub(r"^#+", "", str(t).strip()) for t in raw_extra_tags if str(t).strip()]

    # Deduplicate all tags case-insensitively while preserving order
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

    # Keep base text <= 98 chars and ensure up to 4 visible #hashtags fit in Shorts title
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


def publish_youtube(video_path: Path, captions: dict) -> str:
    creds = Credentials(
        token=None,
        refresh_token=os.environ["YOUTUBE_REFRESH_TOKEN"],
        token_uri="https://oauth2.googleapis.com/token",
        client_id=os.environ["YOUTUBE_CLIENT_ID"],
        client_secret=os.environ["YOUTUBE_CLIENT_SECRET"],
        scopes=["https://www.googleapis.com/auth/youtube.upload"],
    )
    yt = build("youtube", "v3", credentials=creds)
    title, description, yt_tags = build_youtube_metadata(captions)
    snippet = {
        "title": title,
        "description": description,
        "categoryId": "28",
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
    media = MediaFileUpload(str(video_path), mimetype="video/mp4", resumable=True)
    resp = yt.videos().insert(part="snippet,status", body=body, media_body=media).execute()
    return f"https://youtube.com/shorts/{resp['id']}"


def publish_instagram(public_url: str, caption: str) -> str:
    token = os.environ["META_ACCESS_TOKEN"]
    ig_id = os.environ["IG_BUSINESS_ACCOUNT_ID"]
    base = "https://graph.facebook.com/v21.0"

    r1 = requests.post(
        f"{base}/{ig_id}/media",
        data={
            "media_type": "REELS",
            "video_url": public_url,
            "caption": caption,
            "share_to_feed": "true",
            "access_token": token,
        },
        timeout=60,
    )
    r1.raise_for_status()
    creation_id = r1.json()["id"]

    for _ in range(24):
        st = requests.get(
            f"{base}/{creation_id}",
            params={"fields": "status_code", "access_token": token},
            timeout=30,
        ).json()
        code = st.get("status_code")
        if code == "FINISHED":
            break
        if code in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"IG processing error: {st}")
        time.sleep(5)

    r2 = requests.post(
        f"{base}/{ig_id}/media_publish",
        data={"creation_id": creation_id, "access_token": token},
        timeout=60,
    )
    r2.raise_for_status()
    media_id = r2.json()["id"]
    perm = requests.get(
        f"{base}/{media_id}",
        params={"fields": "permalink", "access_token": token},
        timeout=30,
    ).json()
    return perm.get("permalink", f"IG Media ID: {media_id}")


def publish_facebook(video_path: Path, caption: str) -> str:
    token = os.environ["META_ACCESS_TOKEN"]
    page_id = os.environ["FB_PAGE_ID"]
    base = "https://graph.facebook.com/v21.0"

    s1 = requests.post(
        f"{base}/{page_id}/video_reels",
        data={"upload_phase": "start", "access_token": token},
        timeout=30,
    )
    s1.raise_for_status()
    video_id = s1.json()["video_id"]
    upload_url = s1.json()["upload_url"]

    file_size = video_path.stat().st_size
    with open(video_path, "rb") as f:
        s2 = requests.post(
            upload_url,
            headers={
                "Authorization": f"OAuth {token}",
                "offset": "0",
                "file_size": str(file_size),
            },
            data=f,
            timeout=180,
        )
    s2.raise_for_status()

    s3 = requests.post(
        f"{base}/{page_id}/video_reels",
        data={
            "upload_phase": "finish",
            "video_id": video_id,
            "video_state": "PUBLISHED",
            "description": caption,
            "access_token": token,
        },
        timeout=60,
    )
    s3.raise_for_status()
    return f"https://www.facebook.com/reel/{video_id}"


def publish_tiktok(video_path: Path, caption: str) -> str:
    token = os.environ["TIKTOK_ACCESS_TOKEN"]
    mode = os.environ.get("TIKTOK_PUBLISH_MODE", "inbox").lower()
    size = video_path.stat().st_size

    endpoint = (
        "https://open.tiktokapis.com/v2/post/publish/video/init/"
        if mode == "direct"
        else "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/"
    )
    payload = {
        "source_info": {
            "source": "FILE_UPLOAD",
            "video_size": size,
            "chunk_size": size,
            "total_chunk_count": 1,
        }
    }
    if mode == "direct":
        payload["post_info"] = {
            "title": caption[:2000],
            "privacy_level": "PUBLIC_TO_EVERYONE",
        }

    init_r = requests.post(
        endpoint,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json; charset=UTF-8",
        },
        json=payload,
        timeout=60,
    )
    init_r.raise_for_status()
    data = init_r.json().get("data", {})
    upload_url = data["upload_url"]
    publish_id = data.get("publish_id", "-")

    with open(video_path, "rb") as f:
        put_r = requests.put(
            upload_url,
            headers={
                "Content-Type": "video/mp4",
                "Content-Length": str(size),
                "Content-Range": f"bytes 0-{size - 1}/{size}",
            },
            data=f,
            timeout=180,
        )
    put_r.raise_for_status()
    label = "Direct Published" if mode == "direct" else "Terkirim ke Inbox/Draft TikTok"
    return f"{label} (ID: {publish_id})"


def append_history(episode: dict, qc: dict, publish: dict):
    HISTORY_PATH.parent.mkdir(parents=True, exist_ok=True)
    data = (
        json.loads(HISTORY_PATH.read_text(encoding="utf-8"))
        if HISTORY_PATH.exists()
        else {"episodes": []}
    )
    wib = datetime.timezone(datetime.timedelta(hours=7))
    data["episodes"].append({
        "date": episode.get("date") or datetime.datetime.now(wib).strftime("%Y-%m-%d"),
        "timestamp_wib": datetime.datetime.now(wib).isoformat(),
        "topic": episode.get("topic", "-"),
        "duration_sec": qc.get("duration_sec"),
        "publish": publish,
    })
    HISTORY_PATH.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="Upload MP4 ke 4 platform + simpan riwayat + kirim laporan Telegram.")
    parser.add_argument("--video", default=str(DEFAULT_VIDEO), help="Path ke file MP4")
    parser.add_argument("--episode", default=str(EPISODE_PATH), help="Path ke episode.json")
    parser.add_argument("--no-notify", action="store_true", help="Jangan kirim laporan Telegram otomatis")
    args = parser.parse_args()

    video_path = Path(args.video)
    episode = json.loads(Path(args.episode).read_text(encoding="utf-8"))
    captions = episode["captions"]
    qc = json.loads(QC_REPORT_PATH.read_text(encoding="utf-8")) if QC_REPORT_PATH.exists() else {}
    dry_run = os.environ.get("DRY_RUN", "true").lower() == "true"

    if dry_run:
        results = {
            "youtube": {"ok": True, "detail": "DRY_RUN_OK"},
            "instagram": {"ok": True, "detail": "DRY_RUN_OK"},
            "facebook": {"ok": True, "detail": "DRY_RUN_OK"},
            "tiktok": {"ok": True, "detail": "DRY_RUN_OK"},
        }
    else:
        results = {}
        r2_key = None
        r2_url = None

        if os.environ.get("IG_BUSINESS_ACCOUNT_ID") and os.environ.get("R2_ACCOUNT_ID"):
            try:
                r2_key, r2_url = upload_temp_r2(video_path)
            except Exception as e:
                results["instagram"] = {"ok": False, "detail": f"Gagal upload R2: {e}"}

        tasks = {
            "youtube": lambda: publish_youtube(video_path, captions),
            "facebook": lambda: publish_facebook(video_path, captions["facebook"]),
            "tiktok": lambda: publish_tiktok(video_path, captions["tiktok"]),
        }
        if "instagram" not in results:
            tasks["instagram"] = lambda: publish_instagram(r2_url, captions["instagram"])

        for platform, fn in tasks.items():
            try:
                url_or_info = with_retry(fn, platform, attempts=2)
                results[platform] = {"ok": True, "detail": url_or_info}
            except Exception as e:
                results[platform] = {"ok": False, "detail": str(e)}

        if r2_key:
            delete_temp_r2(r2_key)

        append_history(episode, qc, results)

    report = {
        "dry_run": dry_run,
        "topic": episode.get("topic", "-"),
        "qc": qc,
        "publish": results,
    }
    PUBLISH_REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    PUBLISH_REPORT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))

    if not args.no_notify:
        send_telegram(format_report(report))

    all_ok = all(v.get("ok") for v in results.values())
    if not all_ok and not dry_run:
        sys.exit(1)


if __name__ == "__main__":
    main()
