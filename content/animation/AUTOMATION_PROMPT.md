# Prompt Antigravity Automations: Jalur Animasi Multi-Style 2D

Jadwal disarankan: harian pukul **18:15 WIB** (`Asia/Jakarta`) agar tidak bentrok dengan jadwal siang jalur `motion`, dan selesai upload sekitar **18:40–18:50 WIB** tepat sebelum prime time malam (**19:00–21:30 WIB**).

Salin seluruh blok di bawah ini ke kolom instruksi **Antigravity Automations**:

```text
Jalankan produksi dan publikasi 1 video animasi multi-style vertikal 9:16 harian (jalur `animation`) untuk @zamallrock secara mandiri sampai 100% ZERO ERROR:

ATURAN WAJIB ZERO-ERROR & TELEGRAM:
- JANGAN PERNAH mengirim notifikasi error teknis (dependensi, audit timeline, `scenes.js`, audio mix, render, thumbnail, QC, atau publish) ke Telegram.
- Jika terjadi error teknis di tahap mana pun, analisis akar masalahnya, perbaiki langsung di sumbernya, lalu jalankan ulang sampai benar-benar ZERO ERROR dan seluruh pemeriksaan LULUS.
- Satu-satunya pengecualian notifikasi jeda adalah **limit semua Gemini API key (`exit code 42`)**: `build_voiceover.py` otomatis mengirim notif `[MENUNGGU API KEY BARU]` ke Telegram dan menunggu balasan key baru dari user (hingga 15 menit) agar proses langsung lanjut tanpa mengulang dari awal. Jika belum ada balasan di Telegram, **jangan batalkan atau hapus progres**: jeda dan minta user mengirim/memperbarui API key di chat agar tugas langsung dilanjutkan dari tahap Voiceover (jangan pernah fallback ke `edge-tts`).
- Selain limit API tersebut, Telegram hanya menerima 1 laporan akhir dari `publish_all.py` setelah seluruh tahap selesai dengan sukses (0 error).

1. PERSIAPAN & ATURAN
   - Jalankan `git pull origin main`.
   - Baca `AGENTS.md`, `.agents/skills/zr-animation/SKILL.md`, `.agents/skills/kinetic-story-director/SKILL.md`, `.agents/skills/character-acting-2d/SKILL.md`, `.agents/skills/multi-style-motion-gfx/SKILL.md`, `.agents/skills/visual-motion-critic/SKILL.md`, dan `content/animation/history.json`.
   - Pastikan `ffmpeg`, dependensi Python (`pip install -r requirements.txt` + `python -m playwright install chromium`), dan engine render (`cd zr_engine && npm install && npx remotion browser ensure`) tersedia. Jika ada yang kurang, install dan verifikasi sampai siap tanpa error.
   - Patuhi batas jalur: gunakan hanya folder `content/animation/`, workspace `out/animation/project`, dan `--mode animation` pada seluruh skrip di `tools/`.

2. PILIH TOPIK & SCAFFOLD PROJECT (ANTI-DUPLIKAT)
   - Pilih 1 topik edukasi/storytelling relatable, faktual, dan kuat secara visual (psikologi uang, trik marketing, cara kerja otak, kebiasaan digital, atau perbandingan unik) yang belum pernah dibahas di `content/animation/history.json`. Pastikan semua fakta atau studi yang disebut nyata dan dapat diverifikasi.
   - Bersihkan folder kerja lama lalu scaffold project baru 9:16:
     `rm -rf out/animation/project && python ".agents/skills/kinetic-story-director/scripts/init_project.py" "out/animation/project" --template auto --ratio 9:16`
   - Tulis `out/animation/project/beats.json` berbahasa Indonesia santai bergaya storyteller ("kamu", "coba lihat", "padahal", "biar nggak", "simpan dulu"), total 80-120 kata (target durasi ideal 28-42 detik, wajib 15-57.5 detik), dengan hook B1 <= 3.0 detik dan minimal 3 gaya berbeda (`character-acting`, `editorial-motion`, `sketch-notebook`, `collage-25d`, `spatial-3d`).
   - Simpan metadata episode & caption 4 platform ke `zr_engine/public/data/animation_episode.json` (`date`, `pillar`, `topic`, `hook_badge`, `thumbnail` berisi `kicker`, `headline` 3-5 kata, `highlight_words`, `variant: "character"`, `mood` pilih dari `"surprised"` | `"point"` | `"think"` | `"eureka"`, serta `captions` untuk `youtube_title` maks 98 karakter, `youtube_description`, `youtube_tags`, `tiktok`, `instagram`, `facebook`).

3. VOICEOVER GEMINI TTS CHARON & AUDIT TIMELINE (TANPA ELEVENLABS / TANPA EDGE-TTS)
   - Jalankan `python tools/build_voiceover.py --mode animation --project-dir out/animation/project`.
   - ATURAN KETAT: Jangan pernah fallback ke `edge-tts`. Jika semua Gemini API key limit, `build_voiceover.py` otomatis mengirim notif ke Telegram dan menunggu user membalas API key baru (`AIza...`) atau ketik `lanjut` hingga 15 menit lalu langsung menyambung proses. Jika waktu tunggu habis (`exit code 42`), jangan batalkan tugas: simpan semua progres `beats.json` dan `animation_episode.json`, minta user mengganti API key di chat, lalu lanjutkan dari tahap ini begitu user membalas.
   - Jalankan audit timeline & anti-robotic gate:
     `python ".agents/skills/kinetic-story-director/scripts/plan_and_audit.py" "out/animation/project" --auto-replan`
   - Jika audit belum lulus (misalnya B1 > 3.5 detik atau gaya kurang bervariasi), perbaiki `beats.json`, selaraskan ulang, dan jalankan lagi sampai `plan_and_audit.py` PASSED 100%.

4. AUTHOR `scenes.js`, MIX AUDIO OFFLINE & QA VISUAL
   - Tulis `out/animation/project/scenes.js` menggunakan primitif dari `/engine/core/` (`math.js`, `rig2d.js`, `styles.js`, `lighting.js`). Pastikan seluruh fokus visual berada di atas `y = 1420px` agar tidak bertabrakan dengan dark pill caption (`bottom: 396px`) dan watermark `@zamallrock` (`bottom: 330px`).
   - Mix SFX DSP offline + BGM lokal:
     `python ".agents/skills/kinetic-story-director/scripts/sfx_studio.py" "out/animation/project" --no-yt`
   - Jalankan QA storyboard & motion grid, lalu periksa visualnya sebelum render penuh:
     * `python ".agents/skills/kinetic-story-director/scripts/render_video.py" "out/animation/project" --mode stills`
     * `python ".agents/skills/kinetic-story-director/scripts/render_video.py" "out/animation/project" --mode motion-grid`
     * Periksa `out/animation/project/out/storyboard.jpg` dan `motion_grid.jpg`. Jika ada teks terpotong, menumpuk, atau error JS, perbaiki `scenes.js` dan ulangi QA sampai 100% rapi tanpa error.

5. RENDER MP4 PENUH & AUTO-THUMBNAIL
   - Render video final:
     `python ".agents/skills/kinetic-story-director/scripts/render_video.py" "out/animation/project" --mode render --output-name final`
   - Salin `out/animation/project/out/final.mp4` ke `out/animation/final.mp4`.
   - Simpan props `{"episode": <isi animation_episode.json>}` ke `out/animation/remotion_props.json`, lalu dari `zr_engine/` render thumbnail (`variant: "character"`, karakter 2D ber-hoodie ZR):
     `npx remotion still AutoAnimationThumbnail ../out/animation/thumbnail.jpg --image-format=jpeg --jpeg-quality=92 --props=../out/animation/remotion_props.json`

6. QUALITY GATE SAMPAI ZERO ERROR & PUBLISH 4 PLATFORM
   - Jalankan `python tools/quality_gate.py --mode animation`. Jika ada 1 saja kegagalan QC (resolusi, fps, durasi, audio, black frame, atau freeze), perbaiki penyebabnya dan render ulang sampai `quality_gate.py` mengembalikan `"ok": true` dengan 0 error. Jangan mengirim notif error ke Telegram.
   - Jalankan `python tools/publish_all.py --mode animation`. Jika ada kegagalan sementara pada API/upload, perbaiki penyebabnya dan ulangi sampai semua platform aktif berhasil (`ok: true`) dan laporan sukses beserta foto thumbnail terkirim ke Telegram.
   - Jika `DRY_RUN=false`, jalankan `git add content/animation/history.json && git commit -m "chore(animation): update riwayat animasi harian" && git push origin main`.
```
