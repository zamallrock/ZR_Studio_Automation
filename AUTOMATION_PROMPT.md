# Prompt Siap Pakai untuk Antigravity Automations

Jadwal disarankan: **Daily pukul 08:30 WIB** (`Asia/Jakarta`) agar selesai render, QC, dan upload sebelum **09:00 WIB**.

Salin seluruh blok di bawah ini ke kolom instruksi **Antigravity Automations**:

```text
Jalankan produksi dan publikasi 1 video motion graphic vertikal 9:16 harian untuk @zamallrock secara mandiri:

1. PERSIAPAN & ATURAN
   - Jalankan `git pull origin main`.
   - Baca `AGENTS.md`, `.agents/skills/zr-motion/SKILL.md`, `references/art-direction.md`, `references/motion-primitives.md`, dan `state/history.json`.
   - Pastikan `ffmpeg`, dependensi Python (`pip install -r requirements.txt`), dan Remotion (`cd remotion-app && npm install && npx remotion browser ensure`) tersedia.

2. RISET TOPIK AI TERBARU & NASKAH (ANTI-DUPLIKAT)
   - Cari di internet 1 topik terbaru, menarik, dan faktual seputar AI, AI Agent, agent skill, plugin AI, MCP, atau terobosan teknologi AI terkini yang BELUM pernah dibahas di `state/history.json`.
   - Tulis naskah narasi Bahasa Indonesia santai bergaya kreator ("kamu", "bikin", "pakai", "biar nggak"), kalimat pendek 6-14 kata, total 105-140 kata (target durasi 38-52 detik, wajib di bawah 58 detik).
   - Simpan data lengkap ke `remotion-app/public/data/episode.json` (berisi `date`, `topic`, `hook_badge`, `voiceover_script`, 5 `scenes`, `thumbnail` berisi `kicker`, `headline` singkat 3-5 kata, `highlight_words`, `robot_mood` pilih ekspresi lucu yang cocok: `"starry"` | `"wink"` | `"giggle"` | `"curious"` | `"mindblown"` | `"happy"`, serta `captions` khusus `youtube_title` singkat ~45-65 karakter + 3-4 hashtag utama seperti `#Shorts #AI ...` total maks 98 karakter, `youtube_description`, opsional `youtube_tags`, `tiktok`, `instagram`, `facebook`).

3. VOICEOVER GEMINI TTS CHARON (TANPA EDGE-TTS)
   - Jalankan `python tools/build_voiceover.py`.
   - ATURAN KETAT: Jangan pernah fallback ke `edge-tts`. Jika keluar exit code 42, skrip sudah mengirim laporan ke Telegram—segera HENTIKAN tugas.
   - Jika durasi audio di bawah 14 detik atau melebihi 57.5 detik, sesuaikan panjang naskahnya lalu jalankan ulang `python tools/build_voiceover.py`.

4. DESAIN KUSTOM REMOTION & RENDER 9:16
   - Perbarui atau kustomisasi visual di `remotion-app/src/` sesuai topik hari ini mengikuti seluruh standar ZR Motion (palet Violet-Cyan-Amber+Grey `#060714`, 9:16 Safe-Zone, `CameraRig`, `AtmosphereLayer`, `FluidCard`, `KineticText`, `SceneCaptions` dark pill highlight kata `#C084FC` sinkron `episode.caption_lines`, visual wajib per beat via `PhoneMockup`/`LaptopMockup`/SVG diagram animasi, maskot `<RobotZRBuddy cues={[...]} />` mengikuti penjelasan & peek setengah kepala, audio `vo.mp3` + `bgm.mp3` ducked + SFX `whoosh.mp3`/`focus.mp3`, dan watermark `badge-zamallrock-glass.png`).
   - Dari root repo, pastikan `mkdir -p out`, simpan props `{"episode": <isi episode.json>}` ke `out/remotion_props.json`, lalu jalankan dari folder `remotion-app/`:
     - `npx remotion still AutoThumbnail ../out/thumbnail.jpg --image-format=jpeg --jpeg-quality=92 --props=../out/remotion_props.json`
     - `npx remotion still AutoVideo ../out/qa.png --frame=45 --props=../out/remotion_props.json`
     - Periksa `out/thumbnail.jpg` dan `out/qa.png` untuk memastikan tidak ada teks terpotong atau menumpuk.
     - `npx remotion render AutoVideo ../out/final.mp4 --image-format=png --crf=15 --x264-preset=medium --codec=h264 --audio-codec=aac --audio-bitrate=192k --pixel-format=yuv420p --color-space=bt709 --props=../out/remotion_props.json`

5. QUALITY GATE & PERBAIKAN OTOMATIS
   - Jalankan `python tools/quality_gate.py`.
   - Jika render atau QC gagal, perbaiki kodenya dan ulangi (maksimal 2 kali percobaan). Jika tetap gagal, kirim detail error via `python tools/notify_telegram.py --message "..."` lalu berhenti.

6. PUBLISH 4 PLATFORM, RIWAYAT & LAPORAN TELEGRAM
   - Jalankan `python tools/publish_all.py` (otomatis menghormati `DRY_RUN`, memperbarui `state/history.json` saat `DRY_RUN=false`, dan mengirim laporan hasil ke Telegram).
   - Jika `DRY_RUN=false`, jalankan `git add state/history.json && git commit -m "chore: update riwayat video harian" && git push origin main`.
```
