# Auto Post Video — Antigravity Automations (`@zamallrock`)

Repositori **Private** khusus untuk **Google Antigravity Remote + Automations** yang secara otomatis setiap pagi (08:30 WIB, selesai sebelum 09:00 WIB):
1. Meriset topik terbaru seputar AI, AI Agent, skill, plugin, dan teknologi tanpa duplikat (`state/history.json`).
2. Membuat voice-over Bahasa Indonesia menggunakan **Gemini 2.5 Flash Preview TTS (`Charon`)** tanpa fallback `edge-tts`.
3. Merancang dan merender video motion graphic vertikal **9:16 (`1080×1920`, 30 fps)** memakai **Remotion + FFmpeg** sesuai standar skill `zr-motion`.
4. Memvalidasi teknis video melalui `tools/quality_gate.py`.
5. Mengunggah ke **YouTube Shorts, Instagram Reels, Facebook Reels, dan TikTok** serta mengirim laporan hasilnya ke **Telegram**.

## Langkah Setup Cepat

1. **Buat Repo Private di GitHub** bernama `auto-post-video` (kosong, tanpa README).
2. **Push seluruh isi folder ini** lewat terminal/GitHub Desktop (agar `.agents/`, `.gitignore`, dan `.env.example` ikut masuk).
3. **Hubungkan ke Antigravity Remote:** Buka `antigravity.google.com` → **New Project → Remote → GitHub** → pilih repo `zamallrock/auto-post-video`. Antigravity Remote otomatis membaca `.agents/environment.json` (untuk instalasi Python deps, `ffmpeg`, Remotion `4.0.544`, dan browser Chromium), `.agents/rules/remotion.md`, serta seluruh 22 skill di `.agents/skills/` (`zr-motion`, 14 skill resmi Remotion, dan 7 skill `antislop*`).
4. **Isi Environment Variables (Secrets) di Antigravity** (lihat daftar di `.env.example`). Untuk uji coba pertama, cukup isi:
   - `DRY_RUN` = `true`
   - `GEMINI_API_KEY` (dan opsional `GEMINI_API_KEY_2` s/d `GEMINI_API_KEY_5` untuk rotasi otomatis)
   - `TELEGRAM_BOT_TOKEN` = token bot Telegram
   - `TELEGRAM_CHAT_ID` = chat ID Anda
5. **Buat Jadwal di Antigravity Automations:** Salin prompt dari `AUTOMATION_PROMPT.md`, jadwalkan **Daily 08:30 WIB**, lalu jalankan **Test Run** terlebih dahulu agar semua izin (*permissions*) terekam.
6. **Mode Live:** Setelah video *Dry-Run* lolos dan sesuai selera, tambahkan sisa secrets 4 platform + Cloudflare R2 di Antigravity, lalu ubah `DRY_RUN` menjadi `false`.
