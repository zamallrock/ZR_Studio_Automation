# Prompt Antigravity Automations: Jalur Kartun 2D ZR

Jadwal disarankan: harian pukul **18:30 WIB** (`Asia/Jakarta`) agar tidak bentrok dengan jadwal pagi jalur `motion`, dan selesai sebelum **19:00 WIB**.

Salin seluruh blok di bawah ini ke kolom instruksi **Antigravity Automations**:

```text
Jalankan produksi dan publikasi 1 video kartun edukasi 2D vertikal 9:16 harian (jalur `cartoon`) untuk @zamallrock secara mandiri:

1. PERSIAPAN & ATURAN
   - Jalankan `git pull origin main`.
   - Baca `AGENTS.md`, `.agents/rules/remotion.md`, `.agents/skills/zr-cartoon/SKILL.md`, `.agents/skills/zr-cartoon/references/cast-bible.md`, `.agents/skills/zr-cartoon/references/story-pillars.md`, dan `content/cartoon/history.json`.
   - Pastikan `ffmpeg`, dependensi Python (`pip install -r requirements.txt`), dan Remotion (`cd remotion-app && npm install && npx remotion browser ensure`) tersedia.
   - Patuhi batas jalur: gunakan hanya folder `content/cartoon/`, skill `zr-cartoon`, dan kode di `remotion-app/src/cartoon/`. Jangan menyertakan Robot ZR.

2. PILIH PILAR & TULIS NASKAH 4 BEAT (ANTI-DUPLIKAT)
   - Periksa pilar dan topik terakhir di `content/cartoon/history.json`. Pilih 1 pilar yang berbeda dari episode sebelumnya di antara 5 pilar: `psikologi-uang`, `trik-marketing`, `psikologi-otak`, `teknologi-hidup`, `fakta-perbandingan`.
   - Pilih 1 topik relatable, faktual, dan jelas perbandingan angkanya yang belum pernah dibahas di `content/cartoon/history.json`. Pastikan nama konsep, tokoh, atau sumber fakta di Beat 3 benar dan dapat diverifikasi.
   - Tulis naskah narasi Bahasa Indonesia santai bergaya storyteller ("kamu", "coba lihat", "padahal", "biar nggak", "simpan dulu"), total 75-125 kata (target durasi 26-46 detik, wajib antara 15-57.5 detik) terbagi ke 4 beat:
     * `beat1_intro` (Host ZR SOLO): Hook pembuka 1-2 kalimat pendek + papan topik + balon dialog ZR.
     * `beat2_comparison` (Zaki, Rama, Dino): Perbandingan 2 kolom (3 baris singkat + ringkasan bawah + badge sorotan).
     * `beat3_fact` (Corkboard Fakta): Penjelasan nama konsep/efek psikologi atau ekonomi + sumber nyata + perbandingan visual `A ≠ B`.
     * `beat4_finale` (Host ZR + 2 Cast): Kesimpulan 1-2 kalimat + CTA simpan video.
   - Simpan data lengkap ke `remotion-app/public/data/cartoon_episode.json`, termasuk `thumbnail` (`kicker`, `headline` singkat 3-5 kata, `highlight_words`, `zr_mood` pilih dari `"shocked"` | `"wink"` | `"laugh"` | `"smug"` | `"thinking"` | `"happy"`, `zr_pose`) dan `captions` 4 platform (`youtube_title` maks 98 karakter termasuk 3-4 hashtag, `youtube_description`, `youtube_tags`, `tiktok`, `instagram`, `facebook`).

3. VOICEOVER GEMINI TTS CHARON + SYNC 4 BEAT (TANPA EDGE-TTS)
   - Jalankan `python tools/build_voiceover.py --mode cartoon`.
   - ATURAN KETAT: Jangan pernah fallback ke `edge-tts`. Jika keluar exit code 42, skrip sudah mengirim laporan ke Telegram; hentikan tugas segera.
   - Jika durasi audio di bawah 15 detik atau di atas 57.5 detik, sesuaikan panjang narasi lalu jalankan ulang `python tools/build_voiceover.py --mode cartoon`.

4. RENDER AUTO-THUMBNAIL KARAKTER ZR, QA STILL & VIDEO 9:16
   - Pastikan `mkdir -p out/cartoon`, lalu tulis `out/cartoon/remotion_props.json` berisi `{"episode": <isi cartoon_episode.json>}`.
   - Jalankan dari folder `remotion-app/`:
     * `npx remotion still AutoCartoonThumbnail ../out/cartoon/thumbnail.jpg --image-format=jpeg --jpeg-quality=92 --props=../out/cartoon/remotion_props.json`
     * `npx remotion still AutoCartoon ../out/cartoon/qa_b1.png --frame=45 --props=../out/cartoon/remotion_props.json`
     * Periksa `out/cartoon/thumbnail.jpg` dan `out/cartoon/qa_b1.png` untuk memastikan ZR tampil solo di Beat 1, thumbnail rapi, dan tidak ada teks terpotong atau menumpuk.
     * `npx remotion render AutoCartoon ../out/cartoon/final.mp4 --image-format=png --crf=15 --x264-preset=medium --codec=h264 --audio-codec=aac --audio-bitrate=192k --pixel-format=yuv420p --color-space=bt709 --concurrency=1 --props=../out/cartoon/remotion_props.json`

5. QUALITY GATE (TERMASUK ZERO BLACK FRAMES)
   - Jalankan `python tools/quality_gate.py --mode cartoon`.
   - Jika render atau QC gagal (termasuk bila terdeteksi black frame), perbaiki lalu ulangi maksimal 2 kali. Jika tetap gagal, kirim laporan error via `python tools/notify_telegram.py --message "..."` lalu berhenti.

6. PUBLISH 4 PLATFORM, RIWAYAT & LAPORAN TELEGRAM
   - Jalankan `python tools/publish_all.py --mode cartoon` (menghormati `DRY_RUN`, mengunggah video + `out/cartoon/thumbnail.jpg`, memperbarui `content/cartoon/history.json` saat `DRY_RUN=false`, dan mengirim laporan + foto thumbnail ke Telegram).
   - Jika `DRY_RUN=false`, jalankan `git add content/cartoon/history.json && git commit -m "chore(cartoon): update riwayat kartun harian" && git push origin main`.
```
