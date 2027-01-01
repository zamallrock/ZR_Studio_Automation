# AGENTS.md: ZR Studio Automation (`ZR_Studio_Automation`)

Satu repositori untuk Google Antigravity Remote dan Antigravity Automations yang memproduksi video pendek vertikal 9:16 (`1080x1920`, `30 fps`) untuk akun `@zamallrock` (YouTube Shorts, Instagram Reels, TikTok & Threads via Zernio, opsional Facebook Page).

Semua jalur konten berbagi 1 set environment, 1 set kredensial `.env`, 1 instalasi engine render (`zr_engine/`), dan 1 set skrip pipeline (`tools/`), namun dipisah per jalur di bawah `content/` agar gaya visual, skill, data, dan riwayat topik tidak pernah tercampur.

## Peta Jalur Konten (Wajib Patuhi Batas Jalur)

| Jalur | Folder Konten | Engine & Skill Wajib | Thumbnail | Output Sementara |
|---|---|---|---|---|
| `motion` (Tech / AI) | `content/motion/` | Remotion (`zr_engine/src/motion/`) + `zr-motion` | `AutoThumbnail` (Robot ZR) | `out/motion/` |
| `animation` (Multi-Style 2D) | `content/animation/` | Canvas2D (`zr-animation`) | `AutoAnimationThumbnail` | `out/animation/` |

Aturan pemisahan:
1. Saat menjalankan tugas `motion`, baca `content/motion/history.json`, skill `zr-motion`, dan gunakan `--mode motion` pada seluruh skrip di `tools/`.
2. Saat menjalankan tugas `animation`, baca `content/animation/history.json`, skill `zr-animation`, dan gunakan `--mode animation` pada seluruh skrip di `tools/`.
3. Kedua jalur wajib menerapkan skill `zr-prime` (`.agents/rules/zr-prime.md`, khususnya `zr-copywriting` untuk fakta terverifikasi tanpa klaim palsu, tanpa em dash, dan copy alami; `zr-ui-polish` & `zr-svg-polish` untuk QA visual/kontras/SVG; `zr-debugging`, `zr-typescript`, `zr-tdd`, dan `zr-secrets-guard` untuk kode & keamanan) serta `.agents/rules/remotion.md`.

## Aturan Produksi Bersama

1. **Zero-error self-healing dan kebijakan notifikasi Telegram:**
   - Jangan pernah mengirim notifikasi error teknis (dependensi, skrip, audit, render, thumbnail, QC, atau publish) ke Telegram. Cari akar masalahnya, perbaiki langsung, dan ulangi sampai benar-benar zero error.
   - Telegram hanya dikirim dalam 2 kondisi: (a) laporan akhir sukses 0 error dari `tools/publish_all.py`, atau (b) notifikasi `[MENUNGGU API KEY BARU]` dari `tools/build_voiceover.py` saat semua Gemini API key terkena limit.
2. **Voiceover ketat (Gemini TTS Charon, tanpa ElevenLabs dan tanpa `edge-tts`):**
   - Jalankan `python tools/build_voiceover.py --mode <motion|animation>`.
   - Jangan pernah fallback ke `edge-tts`. Saat semua Gemini API key limit, `build_voiceover.py` mengirim notifikasi Telegram dan menunggu balasan API key baru (`AIza...`) atau perintah `lanjut` hingga 15 menit, lalu otomatis menyambung proses tanpa mengulang dari awal. Jika waktu tunggu habis (`exit code 42`), simpan progres, minta user memperbarui API key di chat, dan lanjutkan tugas begitu key tersedia.
3. **Quality gate wajib (copy/hook lint + 0 black frames & 0 freeze frames):**
   - Jalankan `python tools/quality_gate.py --mode <motion|animation> --copy-only` sebelum VO untuk mengecek judul (`<= 40` ideal mobile / `<= 60` desktop di luar hashtag), teks cover (2-4 kata tanpa duplikasi judul), dan hook Bahasa Indonesia (bebas klise, 8-18 kata).
   - Jalankan `python tools/quality_gate.py --mode <motion|animation>` sebelum publikasi.
   - Cek resolusi `1080x1920`, `24-60 fps`, durasi `15-59.5` detik, ukuran `<= 150 MB`, bitrate & warna `bt709`, volume audio `>= -42 dB`, **true peak audio `<= -1.0 dBTP`**, `0` black frame (`blackdetect`), `0` freeze frame (`max_freeze_sec: 2.5s`), serta hasil `copy_lint`. Kegagalan otomatis dicatat ke `out/<mode>/failure_log.jsonl`.
4. **Evaluasi & riset mingguan opsional (manual, tanpa API key):**
   - `python tools/eval_retention.py retention.csv --transcript <file.srt|words.json|motion_episode.json>` (jendela hook Shorts default `5.0s`).
   - `python tools/research_outliers.py collected.json --min 2.0 --max-duration 65` (ranking outlier terhadap median channel).
5. **Publikasi dan riwayat terpisah:**
   - Jalankan `python tools/publish_all.py --mode <motion|animation>`.
   - Saat `DRY_RUN=false`, skrip mencatat episode dan `cta_style` ke `content/<mode>/history.json` (untuk rotasi 4 gaya CTA unik tiap hari) serta mengirim laporan sukses beserta foto thumbnail ke Telegram.
   - Commit hanya `content/<mode>/history.json`. Jangan pernah commit `.env`, kunci API, token OAuth, `out/`, `zr_engine/node_modules/`, `vo_*.mp3`, atau `*_episode.json`.
