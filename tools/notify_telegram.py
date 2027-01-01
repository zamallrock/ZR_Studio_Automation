import argparse
import html
import json
import os
import urllib.error
import urllib.request
import uuid
from pathlib import Path


def _post_telegram(token: str, payload: dict) -> None:
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20):
        pass


def send_telegram(message: str) -> bool:
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat_id = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat_id:
        print("[Telegram] TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diset. Pesan:")
        print(message)
        return False

    trimmed = message if len(message) <= 4000 else (message[:3980] + "\n...(terpotong)")
    base_payload = {
        "chat_id": chat_id,
        "text": trimmed,
        "parse_mode": "HTML",
        "disable_web_page_preview": True,
    }

    try:
        _post_telegram(token, base_payload)
        print("[Telegram] Laporan berhasil terkirim.")
        return True
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="ignore")[:300]
        print(f"[Telegram] Gagal kirim HTML (HTTP {e.code}): {body}. Mencoba fallback plain text...")
        try:
            fallback_payload = {
                "chat_id": chat_id,
                "text": trimmed,
                "disable_web_page_preview": True,
            }
            _post_telegram(token, fallback_payload)
            print("[Telegram] Laporan plain text berhasil terkirim.")
            return True
        except Exception as e2:
            print(f"[Telegram] Fallback plain text juga gagal: {e2}")
            return False
    except Exception as e:
        print(f"[Telegram] Gagal mengirim pesan: {e}")
        return False


def _build_multipart(fields: dict[str, str], file_field: str, file_path: Path, mime: str) -> tuple[bytes, str]:
    boundary = f"----AGYBound{uuid.uuid4().hex}"
    chunks: list[bytes] = []
    for k, v in fields.items():
        chunks.append(f"--{boundary}\r\n".encode("utf-8"))
        chunks.append(f'Content-Disposition: form-data; name="{k}"\r\n\r\n'.encode("utf-8"))
        chunks.append(f"{v}\r\n".encode("utf-8"))
    chunks.append(f"--{boundary}\r\n".encode("utf-8"))
    chunks.append(
        f'Content-Disposition: form-data; name="{file_field}"; filename="{file_path.name}"\r\n'
        f"Content-Type: {mime}\r\n\r\n".encode("utf-8")
    )
    chunks.append(file_path.read_bytes())
    chunks.append(f"\r\n--{boundary}--\r\n".encode("utf-8"))
    return b"".join(chunks), f"multipart/form-data; boundary={boundary}"


def send_telegram_photo(photo_path: Path, caption: str) -> bool:
    """Send thumbnail JPEG preview with HTML caption; falls back cleanly to send_telegram."""
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat_id = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat_id:
        print(f"[Telegram] Credential belum diset. Preview thumbnail: {photo_path}")
        print(caption)
        return False
    if not photo_path.is_file():
        return send_telegram(caption)

    # Telegram sendPhoto caption limit is 1024 chars; send photo + separate text if longer
    if len(caption) > 1000:
        short_cap = "🖼️ Preview Auto Thumbnail @zamallrock"
        ok_photo = send_telegram_photo(photo_path, short_cap)
        ok_text = send_telegram(caption)
        return ok_photo or ok_text

    url = f"https://api.telegram.org/bot{token}/sendPhoto"
    for parse_mode in ("HTML", ""):
        fields = {"chat_id": chat_id, "caption": caption}
        if parse_mode:
            fields["parse_mode"] = parse_mode
        body, content_type = _build_multipart(fields, "photo", photo_path, "image/jpeg")
        try:
            req = urllib.request.Request(
                url,
                data=body,
                headers={"Content-Type": content_type},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=30):
                print("[Telegram] Thumbnail + laporan berhasil terkirim.")
                return True
        except Exception as e:
            print(f"[Telegram] Gagal kirim foto ({parse_mode or 'plain'}): {e}")
    return send_telegram(caption)


def get_latest_update_id() -> int:
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    if not token:
        return 0
    try:
        url = f"https://api.telegram.org/bot{token}/getUpdates?offset=-1&limit=1"
        with urllib.request.urlopen(url, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        updates = data.get("result") or []
        return max((int(u.get("update_id", 0)) for u in updates), default=0)
    except Exception:
        return 0


def poll_telegram_messages(offset: int) -> tuple[int, list[str]]:
    """Return (next_offset, texts) strictly from the configured TELEGRAM_CHAT_ID."""
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat_id = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat_id:
        return offset, []
    try:
        url = f"https://api.telegram.org/bot{token}/getUpdates?offset={offset}&timeout=5"
        with urllib.request.urlopen(url, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        updates = data.get("result") or []
        texts: list[str] = []
        next_offset = offset
        for u in updates:
            uid = int(u.get("update_id", 0))
            if uid >= next_offset:
                next_offset = uid + 1
            msg = u.get("message") or u.get("edited_message") or {}
            sender_chat = str((msg.get("chat") or {}).get("id", "")).strip()
            if sender_chat == chat_id:
                txt = (msg.get("text") or "").strip()
                if txt:
                    texts.append(txt)
        return next_offset, texts
    except Exception:
        return offset, []


def format_report(report: dict) -> str:
    dry_run = bool(report.get("dry_run", True))
    run_tag = "DRY-RUN" if dry_run else "LIVE"
    content_mode = str(report.get("mode", "motion")).upper()
    topic = html.escape(str(report.get("topic", "-")))
    qc = report.get("qc") or {}
    publish = report.get("publish") or {}

    lines = [
        f"<b>[{run_tag}] ZR Studio Automation ({content_mode}) @zamallrock</b>",
        f"<b>Topik:</b> {topic}",
    ]
    if qc:
        res = html.escape(str(qc.get("resolution", "-")))
        dur = html.escape(str(qc.get("duration_sec", "-")))
        size = html.escape(str(qc.get("size_mb", "-")))
        vol = html.escape(str(qc.get("mean_volume_db", "-")))
        fps = qc.get("fps")
        fps_part = f" | {html.escape(str(fps))} fps" if fps else ""
        lines.append(
            f"<b>Teknis:</b> {res}{fps_part} | {dur}s | {size} MB | {vol} dB"
        )
    lines.append("")
    lines.append("<b>Status Platform:</b>")
    for name in ["youtube", "instagram", "facebook", "tiktok", "threads"]:
        if name == "threads" and name not in publish:
            continue
        st = publish.get(name, {"ok": False, "detail": "Tidak dijalankan"})
        if st.get("skipped"):
            icon = "⏭️"
        elif st.get("ok"):
            icon = "✅"
        else:
            icon = "❌"
        raw_detail = str(st.get("detail", "-"))
        if len(raw_detail) > 450:
            raw_detail = raw_detail[:447] + "..."
        detail = html.escape(raw_detail)
        lines.append(f"{icon} <b>{name.upper()}:</b> {detail}")
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(description="Kirim notifikasi ke Telegram Bot.")
    parser.add_argument("--message", "-m", help="Pesan teks HTML langsung untuk dikirim.")
    parser.add_argument("--from-report", help="Path ke out/publish_report.json untuk format otomatis.")
    parser.add_argument("--photo", help="Path opsional ke thumbnail JPEG untuk dikirim sebagai foto preview.")
    args = parser.parse_args()

    if args.from_report:
        report = json.loads(Path(args.from_report).read_text(encoding="utf-8"))
        text = format_report(report)
        if args.photo:
            send_telegram_photo(Path(args.photo), text)
        else:
            send_telegram(text)
    elif args.message:
        if args.photo:
            send_telegram_photo(Path(args.photo), args.message)
        else:
            send_telegram(args.message)
    else:
        parser.error("Berikan --message atau --from-report.")


if __name__ == "__main__":
    main()
