# Aturan Workspace `auto-post-video` (Antigravity Remote & Automations)

Workspace ini dikendalikan 100% oleh **Antigravity Automations** (cloud) untuk memproduksi dan mengunggah 1 video motion graphic vertikal `9:16` per hari ke YouTube Shorts, Instagram Reels, Facebook Reels, dan TikTok.

## Standar Wajib

1. **Skill & Aturan Wajib:** Sebelum membuat atau mengedit animasi di `remotion-app/src/`, selalu ikuti `.agents/rules/remotion.md` dan baca:
   - `.agents/skills/zr-motion/SKILL.md`
   - `.agents/skills/zr-motion/references/art-direction.md`
   - `.agents/skills/zr-motion/references/motion-primitives.md`
   - `.agents/skills/remotion-best-practices/SKILL.md` (serta skill resmi `remotion-*`: `remotion-markup`, `remotion-captions`, `remotion-render`, `remotion-elements`, `remotion-maps`, dll.)
   - Gunakan skill `.agents/skills/antislop*` untuk menjaga kode, UI, kontras, layout mobile, dan copywriting bebas AI-slop.
2. **Format 9:16 Safe-Zone:** Resolusi wajib `1080x1920`, `30 fps`, durasi total `15–58.5 detik` (`paddingTop: 225px`, `paddingBottom: 560px`, `paddingRight >= 104px`, visual utama diposisikan di tengah area `flex: 1` agar punya jarak lega dan **tidak pernah menempel** ke caption pill di `bottom: 396px`, watermark `badge-zamallrock-glass.png` ukuran `width: 180px` di `bottom: 330px`).
3. **Caption Wajib Gaya `@zamallrock` (`SceneCaptions`):** Gunakan `<SceneCaptions />` (dark translucent pill `rgba(10, 6, 22, 0.88)` + highlight kata aktif `#C084FC` teks gelap `#070510` seperti `zamallrock-intro`). Kata sinkron audio dihasilkan otomatis oleh `python tools/build_voiceover.py` ke `caption_lines` di `episode.json`.
4. **Auto Thumbnail Seragam (`AutoThumbnail`):** Selalu render `out/thumbnail.jpg` (`1080×1920` JPEG) via `npx remotion still AutoThumbnail ../out/thumbnail.jpg --image-format=jpeg --jpeg-quality=92` dengan gaya seragam **1 warna Violet (`#C084FC` di latar `#060714`) + Hero Robot ZR ekspresif lucu (`starry`/`wink`/`giggle`/`curious`/`mindblown`/`happy`) + Judul besar + `@zamallrock`** untuk semua post & platform.
5. **Maskot Robot ZR Wajib (`<RobotZRBuddy />`):** Selalu sertakan `<RobotZRBuddy cues={[...]} is9x16SafeZone />` di setiap video mendampingi watermark (`size: 112–118px`), lalu aktif mengikuti setiap penjelasan (melompat dengan squash-and-stretch, melirik ke UI/diagram via `lookX`/`lookY`, bereaksi `happy`/`excited`, dan mengintip setengah kepala `peek-left` / `peek-right` / `peek-behind-top` / `peek-top` di `size: 136–148px`).
6. **Setiap Beat Wajib Visual:** Gunakan `PhoneMockup`, `LaptopMockup`, atau ilustrasi/diagram SVG animasi yang relevan dengan topik—dilarang membuat kartu teks statis polos. Bungkus tiap scene dengan `CameraRig` (`sceneDurationFrames` eksplisit).
7. **Voiceover Ketat (NO `edge-tts`):** Selalu gunakan `python tools/build_voiceover.py` (memanggil Gemini 2.5 Flash Preview TTS suara `Charon` dan menyelaraskan `caption_lines`). DILARANG fallback ke `edge-tts`. Jika keluar `exit code 42`, langsung hentikan proses.
8. **Skrip Pembantu (`tools/`):**
   - `python tools/build_voiceover.py` — generate `vo.mp3`, `caption_lines` word-sync, dan update `total_frames` di `remotion-app/public/data/episode.json`.
   - `python tools/quality_gate.py` — validasi resolusi, durasi, dan audio `out/final.mp4` sebelum upload.
   - `python tools/publish_all.py` — upload `out/final.mp4` (+ `out/thumbnail.jpg` otomatis bila tersedia) ke platform yang terisi credential-nya (hormati `DRY_RUN`), catat ke `state/history.json`, dan kirim laporan + foto preview thumbnail ke Telegram.
   - `python tools/notify_telegram.py --message "..."` — kirim notifikasi error khusus ke Telegram.
9. **Keamanan:** Jangan pernah commit `.env`, API key, atau token ke GitHub. Hanya commit pembaruan `state/history.json` setelah upload live berhasil.
