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
   - Baca `AGENTS.md`, `.agents/rules/zr-prime.md`, `.agents/skills/zr-copywriting/SKILL.md`, `.agents/skills/zr-ui-polish/SKILL.md`, `.agents/skills/zr-animation/SKILL.md` (beserta panduan relevan di `.agents/skills/zr-animation/references/`), dan `content/animation/history.json`.
   - Pastikan `ffmpeg`, dependensi Python (`python3 -m pip install -r requirements.txt` + `python3 -m playwright install chromium` di Linux x86_64; bila `playwright` tidak tersedia, `render_video.py` otomatis memakai fallback `_cdp_bridge.mjs` + Chromium), dan engine render (`cd zr_engine && (npm ci --no-audit --no-fund || npm install --no-audit --no-fund) && npx remotion browser ensure`) tersedia. Jika ada yang kurang, install dan verifikasi sampai siap tanpa error.
   - Patuhi batas jalur: gunakan hanya folder `content/animation/`, workspace `out/animation/project`, dan `--mode animation` pada seluruh skrip di `tools/`.

2. PILIH TOPIK & SCAFFOLD PROJECT (ANTI-DUPLIKAT)
   - Pilih 1 topik edukasi/storytelling relatable, faktual, dan kuat secara visual (psikologi uang, trik marketing, cara kerja otak, kebiasaan digital, atau perbandingan unik) yang belum pernah dibahas di `content/animation/history.json`. Pastikan semua fakta atau studi yang disebut nyata dan dapat diverifikasi.
   - Bersihkan folder kerja lama lalu scaffold project baru 9:16:
     `rm -rf out/animation/project && python3 ".agents/skills/zr-animation/scripts/init_project.py" "out/animation/project" --template auto --ratio 9:16`
   - Tulis `out/animation/project/beats.json` berbahasa Indonesia santai bergaya storyteller ("kamu", "coba lihat", "padahal", "biar nggak", "simpan dulu"), total 80-120 kata (target durasi ideal 28-42 detik, wajib 15-57.5 detik), dengan hook B1 6-10 kata (target <= 3.5 detik, batas keras 4.2 detik agar cocok tempo Charon dan linter hook >= 5 kata). **Standar ZR Cartoon Storytelling & Konsistensi 1 Gaya Visual:** utamakan `template_id: "zr-cartoon"` (`single_look: true`, `CHARACTER_LOOKS.zr_hoodie`, gaya `ink-toon` ber-outline tegas) sehingga **karakter kartun tampil dominan >= 70% durasi video** dalam 1 gaya visual konsisten dari awal sampai akhir (opsional preset single-look lain: `"boil-line"`, `"cut-paper"`, atau `"tool-reel-host"` untuk daftar tips dengan host sudut), dengan variasi `shot_size` (`medium`, `close_up`, `wide`, `macro_insert`) dan inset `drawComicPanelCutaway`. Untuk lolos `plan_and_audit.py` (aturan anti-layar-diam), tiap beat wajib memiliki `comprehension_goal`, `visual_metaphor`, dan `sub_events` minimal `max(1, floor(durasi_beat / 2.0))` bila durasi beat `> 2.4` detik (target aksi/pose/FX baru tiap 1.0-1.5 detik), serta tidak mengulang kombinasi `(shot_size, camera.move)` pada beat bersebelahan.
   - **Wajib Closing CTA unik & Voice-Synced Outro Card:** cek `cta_style` terakhir di `content/animation/history.json`, pilih **gaya berbeda** dari 4 rotasi (`"save_follow"`, `"comment_trigger"`, `"share_friend"`, `"next_episode"`). Set `"outro_tail_sec": 0.85` di root `beats.json`. Di beat terakhir, tulis 1 kalimat ajakan natural 7-11 kata yang **spesifik menyebut topik hari ini**, tambahkan `"is_outro": true`, dan objek `"outro": { "cta_style": "...", "kicker": "...", "headline": "...", "cta_pills": ["...", "...", "Follow @zamallrock"] }` agar `studio.html` otomatis menampilkan kartu CTA animasi di atas caption & watermark (`hook_impact` + `outro_stinger` studio otomatis disuntikkan oleh `plan_and_audit.py` + `sfx_studio.py`).
   - Simpan metadata episode & caption 4 platform ke `zr_engine/public/data/animation_episode.json` (`date`, `pillar`, `topic`, `cta_style`, `hook_badge`, `thumbnail` berisi `kicker`, `headline` 2-4 kata tanpa mengulang judul, `highlight_words`, `variant: "character"`, `mood` pilih dari `"surprised"` | `"point"` | `"think"` | `"eureka"`, serta `captions` untuk `youtube_title` maks 98 karakter termasuk hashtag dan `<= 60` karakter inti, `youtube_description`, `youtube_tags`, `tiktok`, `instagram`, `facebook`).
   - **Wajib Seleksi Hook B1 & Linter Judul/Cover Pra-VO:** susun 3-5 opsi hook pembuka B1 (6-10 kata punchy bebas klise seperti "Halo guys", "Di video kali ini", "Tahukah kamu", agar lolos linter hook >= 5 kata sekaligus batas durasi B1 <= 4.2s), pastikan pasangan `youtube_title` (maks 60 karakter di luar hashtag, ideal `<= 40` karakter di HP) dan `thumbnail.headline` (2-4 kata tanpa mengulang judul). Setelah menyimpan `beats.json` dan `animation_episode.json`, jalankan `python3 tools/quality_gate.py --mode animation --copy-only` dan perbaiki jika ada `errors` sampai `"ok": true` sebelum lanjut ke langkah 3.

3. VOICEOVER GEMINI TTS CHARON & AUDIT TIMELINE (TANPA ELEVENLABS / TANPA EDGE-TTS)
   - Jalankan `python3 tools/build_voiceover.py --mode animation --project-dir out/animation/project`.
   - ATURAN KETAT: Jangan pernah fallback ke `edge-tts`. Jika semua Gemini API key limit, `build_voiceover.py` otomatis mengirim notif ke Telegram dan menunggu user membalas API key baru (`AIza...`) atau ketik `lanjut` hingga 15 menit lalu langsung menyambung proses. Jika waktu tunggu habis (`exit code 42`), jangan batalkan tugas: simpan semua progres `beats.json` dan `animation_episode.json`, minta user mengganti API key di chat, lalu lanjutkan dari tahap ini begitu user membalas.
   - Jalankan audit timeline & anti-robotic gate:
     `python3 ".agents/skills/zr-animation/scripts/plan_and_audit.py" "out/animation/project" --auto-replan`
   - Jika audit belum lulus (misalnya B1 > 4.2 detik atau gaya kurang bervariasi), perbaiki `beats.json`, selaraskan ulang, dan jalankan lagi sampai `plan_and_audit.py` PASSED 100%.

4. AUTHOR `scenes.js`, MIX AUDIO OFFLINE & QA VISUAL
   - Tulis `out/animation/project/scenes.js` menggunakan primitif dari `/engine/core/` (`math.js`, `rig2d.js`, `props.js`, `styles.js`, `lighting.js`). Pakai `samplePoseTrack()` atau `blendPose()` untuk transisi keyframe halus, `clampCharacterPosition()` agar aman di area 9:16, **lip-sync 3-level** (`mouthLevel: wordState.mouthLevel`, `tSec: globalT`) pada setiap karakter & `drawHostCorner()` (maks 26% lebar frame, melirik ke konten, maks 1 reaksi/kalimat), ruangan berperabot (`drawRoomStage(..., { furnished: true })`, `drawBedProp`, `drawBookshelfProp`), kartu tips bernomor (`drawNumberedToolCard`), dan efek komik/vektor (`drawComicBurst`, `drawSweatDrop`, `drawSpeedLines`, `drawNotifFlood`, `drawCartoonBrain`, `drawWallClockProp`, `drawComicPanelCutaway`, `drawExclamationPop`, `drawConfettiBurst`, `drawImpactSparks`). Pastikan seluruh fokus visual berada di dalam area aman selaras `zr-motion` (`x: 64..992`, `y: 215..1380`; `top: 215px`, `left: 64px`, `right: 88px`, `bottom: 540px`, dan pada beat penutup `is_outro: true`, posisikan karakter + properti di atas `y = 1090px`) agar tidak bertabrakan dengan kartu outro (`drawOutroOverlay`), dark pill caption (`bottom: 396px`), dan watermark `@zamallrock` (`bottom: 330px`).
   - Mix SFX DSP offline + BGM lokal (`loudnorm` target `-14 LUFS`, `TP=-1.5` agar bebas clipping AAC):
     `python3 ".agents/skills/zr-animation/scripts/sfx_studio.py" "out/animation/project" --no-yt`
   - Jalankan QA storyboard & motion grid, lalu periksa visualnya sebelum render penuh:
     * `python3 ".agents/skills/zr-animation/scripts/render_video.py" "out/animation/project" --mode stills`
     * `python3 ".agents/skills/zr-animation/scripts/render_video.py" "out/animation/project" --mode motion-grid`
     * Periksa `out/animation/project/out/storyboard.jpg` dan `motion_grid.jpg` (rujuk `.agents/skills/zr-animation/references/failure-log.md` bila muncul masalah layout/sync/audio). Jika ada teks terpotong, menumpuk, atau error JS, perbaiki `scenes.js` dan ulangi QA sampai 100% rapi tanpa error.

5. RENDER MP4 PENUH & AUTO-THUMBNAIL
   - Render video final:
     `python3 ".agents/skills/zr-animation/scripts/render_video.py" "out/animation/project" --mode render --output-name final`
   - Pastikan `out/animation/project/out/render_qa.json` mencatat `"passed": true` (`freezes: []`, `blacks: []`, `has_audio: true`), lalu jalankan `mkdir -p out/animation && cp out/animation/project/out/final.mp4 out/animation/final.mp4`.
   - Simpan props `{"episode": <isi animation_episode.json>}` ke `out/animation/remotion_props.json`, lalu dari `zr_engine/` render thumbnail (`variant: "character"`, karakter 2D ber-hoodie ZR):
     `npx remotion still AutoAnimationThumbnail ../out/animation/thumbnail.jpg --image-format=jpeg --jpeg-quality=92 --props=../out/animation/remotion_props.json`
   - Periksa visual `out/animation/thumbnail.jpg`. Jika ada teks terpotong, menumpuk, atau salah mood, perbaiki datanya dan render ulang sampai 100% rapi.

6. QUALITY GATE SAMPAI ZERO ERROR & PUBLISH 4 PLATFORM
   - Jalankan `python3 tools/quality_gate.py --mode animation` (memvalidasi MP4 termasuk **True Peak `<= -1.0 dBTP`** sekaligus linter judul/cover/hook dari `animation_episode.json` + `beats.json`, dan mencatat kegagalan ke `out/animation/failure_log.jsonl`). Jika ada 1 saja kegagalan QC (resolusi, fps, durasi, audio, true peak, black frame, freeze, atau error copy/hook), perbaiki penyebabnya dan render ulang sampai `quality_gate.py` mengembalikan `"ok": true` dengan 0 error. Jangan mengirim notif error ke Telegram.
   - Jalankan `python3 tools/publish_all.py --mode animation`. Jika ada kegagalan sementara pada API/upload, perbaiki penyebabnya dan ulangi sampai semua platform aktif berhasil (`ok: true`) dan laporan sukses beserta foto thumbnail terkirim ke Telegram.
   - Jika `DRY_RUN=false`, jalankan `git add content/animation/history.json && git commit -m "chore(animation): update riwayat animasi harian" && git pull --rebase origin main && git push origin main`.
```
