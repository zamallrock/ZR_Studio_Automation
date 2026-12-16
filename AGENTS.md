# AGENTS.md: ZR Studio Automation (`ZR_Studio_Automation`)

Satu repositori untuk Google Antigravity Remote dan Antigravity Automations yang memproduksi video pendek vertikal 9:16 (`1080x1920`, `30 fps`) untuk 4 akun `@zamallrock` (YouTube Shorts, TikTok, Instagram Reels, Facebook Reels).

Semua jalur konten berbagi 1 set environment, 1 set kredensial `.env`, 1 instalasi Remotion (`remotion-app/`), dan 1 set skrip pipeline (`tools/`), namun dipisah per jalur di bawah `content/` agar gaya visual, skill, data, dan riwayat topik tidak pernah tercampur.

## Peta Jalur Konten (Wajib Patuhi Batas Jalur)

| Jalur | Folder Konten | Skill Wajib | Komposisi Remotion | Data Episode | Output Sementara |
|---|---|---|---|---|---|
| `motion` (Tech / AI) | `content/motion/` | `.agents/skills/zr-motion/SKILL.md` | `AutoVideo` + `AutoThumbnail` (Robot ZR) | `remotion-app/public/data/motion_episode.json` | `out/motion/` |
| `cartoon` (Kartun 2D) | `content/cartoon/` | `.agents/skills/zr-cartoon/SKILL.md` | `AutoCartoon` + `AutoCartoonThumbnail` (Host ZR + Zaki, Rama, Dino) | `remotion-app/public/data/cartoon_episode.json` | `out/cartoon/` |

Aturan pemisahan:
1. Saat menjalankan tugas `motion`, baca `content/motion/history.json`, skill `zr-motion`, dan gunakan `--mode motion` pada seluruh skrip di `tools/`. Jangan mengimpor komponen dari `remotion-app/src/cartoon/`.
2. Saat menjalankan tugas `cartoon`, baca `content/cartoon/history.json`, skill `zr-cartoon`, dan gunakan `--mode cartoon` pada seluruh skrip di `tools/`. Jangan menampilkan Robot ZR; Beat 1 wajib menampilkan Host `ZR` solo sebelum cast lain masuk.
3. Kedua jalur memakai `.agents/rules/remotion.md`, skill `antislop*`, dan skill `remotion-*` yang sama.

## Aturan Produksi Bersama

1. **Voiceover ketat (Gemini TTS Charon, tanpa fallback `edge-tts`):**
   - Jalankan `python tools/build_voiceover.py --mode <motion|cartoon>`.
   - Jangan pernah fallback ke `edge-tts`. Jika semua Gemini API key terkena limit, skrip keluar dengan exit code `42` dan mengirim notifikasi Telegram; hentikan tugas segera.
2. **Quality gate wajib (termasuk 0 black frames):**
   - Jalankan `python tools/quality_gate.py --mode <motion|cartoon>` sebelum publikasi.
   - Cek resolusi `1080x1920`, `24-60 fps`, durasi `15-59.5` detik, ukuran `<= 150 MB`, volume audio `>= -42 dB`, dan `0` black frame via FFmpeg `blackdetect`.
3. **Publikasi dan riwayat terpisah:**
   - Jalankan `python tools/publish_all.py --mode <motion|cartoon>`.
   - Saat `DRY_RUN=false`, skrip mencatat episode ke `content/<mode>/history.json` dan mengirim laporan beserta preview thumbnail ke Telegram.
   - Commit hanya `content/<mode>/history.json`. Jangan pernah commit `.env`, kunci API, token OAuth, `out/`, `remotion-app/node_modules/`, `remotion-app/public/audio/vo_*.mp3`, atau `remotion-app/public/data/*_episode.json`.
