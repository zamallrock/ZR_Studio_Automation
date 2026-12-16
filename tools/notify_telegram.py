import argparse
import html
import json
import os
import urllib.error
import urllib.request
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


def format_report(report: dict) -> str:
    dry_run = bool(report.get("dry_run", True))
    mode_tag = "🧪 DRY-RUN" if dry_run else "🚀 LIVE"
    topic = html.escape(str(report.get("topic", "-")))
    qc = report.get("qc") or {}
    publish = report.get("publish") or {}

    lines = [
        f"<b>{mode_tag} | Laporan Video Harian @zamallrock</b>",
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
    lines.append("<b>Status 4 Platform:</b>")
    for name in ["youtube", "instagram", "facebook", "tiktok"]:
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
    args = parser.parse_args()

    if args.from_report:
        report = json.loads(Path(args.from_report).read_text(encoding="utf-8"))
        send_telegram(format_report(report))
    elif args.message:
        send_telegram(args.message)
    else:
        parser.error("Berikan --message atau --from-report.")


if __name__ == "__main__":
    main()
