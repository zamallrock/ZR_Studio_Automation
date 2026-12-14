import argparse
import json
import os
import urllib.request
from pathlib import Path


def send_telegram(message: str) -> bool:
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat_id = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not chat_id:
        print("[Telegram] TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diset. Pesan:")
        print(message)
        return False

    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = json.dumps({
        "chat_id": chat_id,
        "text": message,
        "parse_mode": "HTML",
        "disable_web_page_preview": True,
    }).encode("utf-8")

    try:
        req = urllib.request.Request(
            url,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=20):
            print("[Telegram] Laporan berhasil terkirim.")
            return True
    except Exception as e:
        print(f"[Telegram] Gagal mengirim pesan: {e}")
        return False


def format_report(report: dict) -> str:
    dry_run = bool(report.get("dry_run", True))
    mode_tag = "🧪 DRY-RUN" if dry_run else "🚀 LIVE"
    topic = report.get("topic", "-")
    qc = report.get("qc") or {}
    publish = report.get("publish") or {}

    lines = [
        f"<b>{mode_tag} | Laporan Video Harian @zamallrock</b>",
        f"<b>Topik:</b> {topic}",
    ]
    if qc:
        lines.append(
            f"<b>Teknis:</b> {qc.get('resolution', '-')} | {qc.get('duration_sec', '-')}s | "
            f"{qc.get('size_mb', '-')} MB | {qc.get('mean_volume_db', '-')} dB"
        )
    lines.append("")
    lines.append("<b>Status 4 Platform:</b>")
    for name in ["youtube", "instagram", "facebook", "tiktok"]:
        st = publish.get(name, {"ok": False, "detail": "Tidak dijalankan"})
        icon = "✅" if st.get("ok") else "❌"
        lines.append(f"{icon} <b>{name.upper()}:</b> {st.get('detail', '-')}")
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
