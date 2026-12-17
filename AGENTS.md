# AGENTS.md: ZR Studio Automation (`ZR_Studio_Automation`)

Satu repositori untuk Google Antigravity Remote dan Antigravity Automations yang memproduksi video pendek vertikal 9:16 (`1080x1920`, `30 fps`) untuk 4 akun `@zamallrock` (YouTube Shorts, TikTok, Instagram Reels, Facebook Reels).

Semua jalur konten berbagi 1 set environment, 1 set kredensial `.env`, 1 instalasi Remotion (`remotion-app/`), dan 1 set skrip pipeline (`tools/`), namun dipisah per jalur di bawah `content/` agar gaya visual, skill, data, dan riwayat topik tidak pernah tercampur.

## Peta Jalur Konten (Wajib Patuhi Batas Jalur)

| Jalur | Folder Konten | Engine & Skill Wajib | Thumbnail | Output Sementara |
|---|---|---|---|---|
| `motion` (Tech / AI) | `content/motion/` | Remotion (`remotion-app/src/motion/`) + `zr-motion` | `AutoThumbnail` (Robot ZR) | `out/motion/` |
| `animation` (Multi-Style 2D) | `content/animation/` | Canvas2D (`kinetic-story-director`, `character-acting-2d`, `multi-style-motion-gfx`, `visual-motion-critic`) | `AutoAnimationThumbnail` | `out/animation/` |

Aturan pemisahan:
1. Saat menjalankan tugas `motion`, baca `content/motion/history.json`, skill `zr-motion`, dan gunakan `--mode motion` pada seluruh skrip di `tools/`.
2. Saat menjalankan tugas `animation`, baca `content/animation/history.json`, ikuti `kinetic-story-director` + 3 skill pendampingnya, dan gunakan `--mode animation` pada seluruh skrip di `tools/`.
3. Kedua jalur wajib menerapkan `antislop` (tanpa angka/klaim palsu, tanpa em dash, copy alami) dan `.agents/rules/remotion.md`.

## Aturan Produksi Bersama

1. **Zero-error self-healing dan Telegram khusus laporan sukses:**
   - Jangan pernah mengirim notifikasi error ke Telegram. Jika terjadi error di tahap mana pun (dependensi, skrip, voiceover, audit, render, thumbnail, QC, atau publish), cari akar masalahnya, perbaiki langsung, dan ulangi sampai benar-benar zero error.
   - `tools/publish_all.py` hanya mengirim notifikasi Telegram ketika seluruh tahap dan platform aktif lulus tanpa error.
2. **Voiceover ketat (Gemini TTS Charon, tanpa ElevenLabs dan tanpa `edge-tts`):**
   - Jalankan `python tools/build_voiceover.py --mode <motion|animation>`.
   - Jangan pernah fallback ke `edge-tts`. Jika terkena rate limit sementara (exit code `42`), tunggu sejenak lalu ulangi dengan Gemini TTS `Charon` tanpa mengirim notif error ke Telegram.
3. **Quality gate wajib (termasuk 0 black frames):**
   - Jalankan `python tools/quality_gate.py --mode <motion|animation>` sebelum publikasi.
   - Cek resolusi `1080x1920`, `24-60 fps`, durasi `15-59.5` detik, ukuran `<= 150 MB`, volume audio `>= -42 dB`, dan `0` black frame via FFmpeg `blackdetect`.
4. **Publikasi dan riwayat terpisah:**
   - Jalankan `python tools/publish_all.py --mode <motion|animation>`.
   - Saat `DRY_RUN=false`, skrip mencatat episode ke `content/<mode>/history.json` dan mengirim laporan sukses beserta foto thumbnail ke Telegram.
   - Commit hanya `content/<mode>/history.json`. Jangan pernah commit `.env`, kunci API, token OAuth, `out/`, `remotion-app/node_modules/`, `vo_*.mp3`, atau `*_episode.json`.
