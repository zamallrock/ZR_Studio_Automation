# Prompt Antigravity Automations: Jalur Motion Tech & AI

Jadwal disarankan: harian pukul **11:00 WIB** (`Asia/Jakarta`) agar selesai render, QC, dan upload sekitar **11:25–11:35 WIB** tepat sebelum puncak istirahat siang (**12:00–13:30 WIB**).

Salin seluruh blok di bawah ini ke kolom instruksi **Antigravity Automations**:

```text
Jalankan produksi dan publikasi 1 video motion graphic vertikal 9:16 harian (jalur `motion`) untuk @zamallrock secara mandiri sampai 100% ZERO ERROR:

ATURAN WAJIB ZERO-ERROR & TELEGRAM:
- JANGAN PERNAH mengirim notifikasi error teknis (dependensi, skrip, layout, render, thumbnail, QC, atau publish) ke Telegram.
- Jika terjadi error teknis di tahap mana pun, analisis akar masalahnya, perbaiki langsung di sumbernya, lalu jalankan ulang sampai benar-benar ZERO ERROR dan seluruh pemeriksaan LULUS.
- Satu-satunya pengecualian notifikasi jeda adalah **limit semua Gemini API key (`exit code 42`)**: `build_voiceover.py` otomatis mengirim notif `[MENUNGGU API KEY BARU]` ke Telegram dan menunggu balasan key baru dari user (hingga 15 menit) agar proses langsung lanjut tanpa mengulang dari awal. Jika belum ada balasan di Telegram, **jangan batalkan atau hapus progres**: jeda dan minta user mengirim/memperbarui API key di chat agar tugas langsung dilanjutkan dari tahap Voiceover (jangan pernah fallback ke `edge-tts`).
- Selain limit API tersebut, Telegram hanya menerima 1 laporan akhir dari `publish_all.py` setelah seluruh tahap selesai dengan sukses (0 error).

1. PERSIAPAN & ATURAN
   - Jalankan `git pull origin main`.
   - Baca `AGENTS.md`, `.agents/rules/zr-prime.md`, `.agents/rules/remotion.md`, `.agents/skills/zr-copywriting/SKILL.md`, `.agents/skills/zr-ui-polish/SKILL.md`, `.agents/skills/zr-motion/SKILL.md`, `.agents/skills/zr-motion/references/art-direction.md`, `.agents/skills/zr-motion/references/motion-primitives.md`, dan `content/motion/history.json`.
   - Pastikan `ffmpeg`, dependensi Python (`python3 -m pip install -r requirements.txt`), dan engine render (`cd zr_engine && (npm ci --no-audit --no-fund || npm install --no-audit --no-fund) && npx remotion browser ensure`) tersedia. Jika ada dependensi yang kurang, install dan verifikasi sampai siap tanpa error.
   - Patuhi batas jalur: gunakan hanya folder `content/motion/`, skill `zr-motion`, dan kode di `zr_engine/src/motion/`. Jangan menyentuh jalur `content/animation/`.

2. RISET TOPIK AI TERBARU & NASKAH (ANTI-DUPLIKAT)
   - Cari 1 topik terbaru dan faktual seputar AI, AI Agent, agent skill, plugin AI, MCP, atau perkembangan teknologi AI yang belum pernah dibahas di `content/motion/history.json`.
   - Tulis naskah narasi Bahasa Indonesia santai bergaya kreator ("kamu", "bikin", "pakai", "biar nggak"), kalimat pendek 6-14 kata, total 100-135 kata (target durasi ideal 35-48 detik, wajib 15-57.5 detik untuk audio agar total video dengan cover intro + outro tetap di bawah 58.5 detik). Jangan mengarang angka atau statistik tanpa sumber nyata.
   - **Wajib 3-Second Scroll-Stopper Hook (3-5 opsi & pre-VO lint):** susun 3-5 kandidat kalimat pembuka (8-18 kata punchy dari pola angka, kesalahan umum, fakta kontra-intuitif, atau masalah nyata, bebas basa-basi seperti "Halo guys", "Di video kali ini", "Tahukah kamu", atau minta follow di awal). Ranking dengan `python3 tools/quality_gate.py --mode motion --hooks-file out/motion/hooks.txt --title "<youtube_title>"` lalu pilih yang terkuat.
   - Pastikan pasangan `youtube_title` (maks 60 karakter di luar hashtag, ideal `<= 40` karakter agar tidak terpotong di HP, maks 2 kata ALL CAPS di luar akronim teknis) dan `thumbnail.headline` (2-4 kata, tidak mengulang kata kunci judul).
   - **Wajib Closing CTA alami & rotasi unik tiap hari (Voice-Synced Outro):**
     * Cek `cta_style` episode terakhir di `content/motion/history.json`, lalu pilih **gaya CTA berbeda** dari 4 rotasi berikut: `"save_follow"` (simpan + follow), `"comment_trigger"` (ajak komen/pilihan relevan topik), `"share_friend"` (kirim/bagikan ke teman yang butuh), atau `"next_episode"` (teaser kelanjutan/trik berikutnya + follow).
     * Tutup narasi dengan 1 kalimat ajakan natural 7-11 kata yang **spesifik menyebut topik hari ini** (bukan kalimat template berulang!).
   - Simpan data lengkap ke `zr_engine/public/data/motion_episode.json` berisi `date`, `topic`, `hook_badge`, `voiceover_script`, 5 `scenes` (tiap item wajib memiliki `id`, `headline`, `subline`, `visual_type` `"phone" | "laptop" | "diagram"`, `accent` `"violet" | "cyan" | "amber"`, `ui_title`, `ui_items`, `weight`; opsional `highlight_words`, `terminal_command`, `phone_action_label`, `sfx`), `cover_intro_frames: 15`, `outro` (`enabled: true`, `voice_synced: true`, `cta_style`, `tail_sec: 0.85`, `kicker`, `headline`, `highlight_words`, `subline`, `cta_pills`, `robot_mood`, `handle`), `thumbnail` (`kicker`, `headline` singkat 2-4 kata, `highlight_words`, `robot_mood` pilih dari `"smirk"` (default) | `"starry"` | `"wink"` | `"giggle"` | `"curious"` | `"mindblown"` | `"happy"`), serta `captions` (`youtube_title` maks 98 karakter termasuk 3-4 hashtag seperti `#Shorts #AI`, `youtube_description`, `youtube_tags`, `tiktok`, `instagram`, `facebook`). Semua copy `outro` wajib disesuaikan dengan topik hari ini.
   - **Wajib Lint Copy/Hook Pra-VO:** jalankan `python3 tools/quality_gate.py --mode motion --copy-only`. Perbaiki judul, cover, atau hook jika ada `errors` sampai `"ok": true` sebelum lanjut ke langkah 3.

3. VOICEOVER GEMINI TTS CHARON (TANPA EDGE-TTS)
   - Jalankan `python3 tools/build_voiceover.py --mode motion`.
   - ATURAN KETAT: Jangan pernah fallback ke `edge-tts`. Jika semua Gemini API key limit, `build_voiceover.py` otomatis mengirim notif ke Telegram dan menunggu user membalas API key baru (`AIza...`) atau ketik `lanjut` hingga 15 menit lalu langsung menyambung proses. Jika waktu tunggu habis (`exit code 42`), jangan batalkan tugas: simpan semua progres `motion_episode.json`, minta user mengganti API key di chat, lalu lanjutkan dari tahap ini begitu user membalas.
   - Jika durasi audio di bawah 15 detik atau di atas 57.5 detik, sesuaikan panjang naskah lalu jalankan ulang `python3 tools/build_voiceover.py --mode motion` sampai masuk rentang aman.

4. RENDER AUTO-THUMBNAIL ROBOT ZR, QA STILL & VIDEO 9:16
   - Perbarui visual di `zr_engine/src/motion/` bila topik membutuhkan ilustrasi khusus, tetap mengikuti standar ZR Motion (palet ZR Obsidian `#0E0F16` + `#690AAE`/`#9635DA` + aksen Cyan/Amber, 9:16 Safe-Zone, visual wajib per beat via `PhoneMockup`/`LaptopMockup`/diagram, `SceneCaptions` dark pill `#C084FC` sinkron `caption_lines`, `<RobotZRAnimated />` dengan aset HD `public/robot/{robot-smirk,robot-desk-work,robot-desk-think}.webp`, `cover_intro_frames: 15` cover animasi + `sfx/hook-impact.mp3`, **Voice-Synced `OutroScene`** yang otomatis masuk tepat saat kalimat CTA dimulai via `outro_start_frame` + `sfx/outro-stinger.mp3` ter-duck + `0.85s` BGM swell/fade-out, dan `badge-zamallrock-glass.png` persisten).
   - Pastikan `mkdir -p out/motion`, simpan props `{"episode": <isi motion_episode.json>}` ke `out/motion/remotion_props.json`, lalu jalankan dari folder `zr_engine/`:
     * `npx remotion still AutoThumbnail ../out/motion/thumbnail.jpg --image-format=jpeg --jpeg-quality=92 --props=../out/motion/remotion_props.json`
     * `npx remotion still AutoVideo ../out/motion/qa.png --frame=45 --props=../out/motion/remotion_props.json`
     * `npx remotion still AutoVideo ../out/motion/qa_outro.png --frame=<total_frames - 25> --props=../out/motion/remotion_props.json`
     * Periksa `out/motion/thumbnail.jpg`, `out/motion/qa.png`, dan `out/motion/qa_outro.png`. Jika ada teks terpotong, menumpuk, atau error render, perbaiki kode/datanya lalu render ulang sampai 100% rapi.
     * `npx remotion render AutoVideo ../out/motion/final.mp4 --image-format=png --crf=12 --x264-preset=medium --codec=h264 --audio-codec=aac --audio-bitrate=256k --pixel-format=yuv420p --color-space=bt709 --props=../out/motion/remotion_props.json`

5. QUALITY GATE SAMPAI ZERO ERROR
   - Jalankan `python3 tools/quality_gate.py --mode motion` (memvalidasi video MP4 sekaligus linter judul/cover/hook dari `motion_episode.json`).
   - Jika ada 1 saja kegagalan QC (resolusi, fps, durasi, audio, black frame, freeze frame dengan `max_freeze_sec: 2.5s`, atau error copy/hook), perbaiki penyebabnya dan render ulang sampai `quality_gate.py` mengembalikan `"ok": true` dengan 0 error. Jangan mengirim notif error ke Telegram.

6. PUBLISH 4 PLATFORM, RIWAYAT & LAPORAN SUKSES TELEGRAM
   - Jalankan `python3 tools/publish_all.py --mode motion`. Jika ada kegagalan sementara pada API/upload, perbaiki penyebabnya dan ulangi sampai semua platform aktif berhasil (`ok: true`) dan laporan sukses beserta foto thumbnail terkirim ke Telegram.
   - Jika `DRY_RUN=false`, jalankan `git add content/motion/history.json && git commit -m "chore(motion): update riwayat video harian" && git pull --rebase origin main && git push origin main`.
```
