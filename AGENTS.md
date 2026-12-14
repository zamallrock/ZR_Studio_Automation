# Aturan Workspace `auto-post-video` (Antigravity Remote & Automations)

Workspace ini dikendalikan 100% oleh **Antigravity Automations** (cloud) untuk memproduksi dan mengunggah 1 video motion graphic vertikal `9:16` per hari ke YouTube Shorts, Instagram Reels, Facebook Reels, dan TikTok.

## Standar Wajib

1. **Skill ZR Motion:** Sebelum membuat atau mengedit animasi di `remotion-app/src/`, selalu baca:
   - `.agents/skills/zr-motion/SKILL.md`
   - `.agents/skills/zr-motion/references/art-direction.md`
   - `.agents/skills/zr-motion/references/motion-primitives.md`
2. **Format 9:16 Safe-Zone:** Resolusi wajib `1080x1920`, `30 fps`, durasi total `15–58.5 detik` (`paddingTop: 225px`, `paddingBottom: 480px`, `paddingRight >= 104px`, subtitle di `bottom: 396px`, watermark `badge-zamallrock-glass.png` ukuran `width: 180px` di `bottom: 330px`).
3. **Setiap Beat Wajib Visual:** Gunakan `PhoneMockup`, `LaptopMockup`, atau ilustrasi/diagram SVG animasi yang relevan dengan topik—dilarang membuat kartu teks statis polos. Bungkus tiap scene dengan `CameraRig` (`sceneDurationFrames` eksplisit).
4. **Voiceover Ketat (NO `edge-tts`):** Selalu gunakan `python tools/build_voiceover.py` (memanggil Gemini 2.5 Flash Preview TTS suara `Charon`). DILARANG fallback ke `edge-tts`. Jika keluar `exit code 42`, langsung hentikan proses.
5. **Skrip Pembantu (`tools/`):**
   - `python tools/build_voiceover.py` — generate `vo.mp3` dan update `total_frames` di `remotion-app/public/data/episode.json`.
   - `python tools/quality_gate.py` — validasi resolusi, durasi, dan audio `out/final.mp4` sebelum upload.
   - `python tools/publish_all.py` — upload ke 4 platform (hormati `DRY_RUN`), catat ke `state/history.json` (saat `DRY_RUN=false`), dan kirim laporan Telegram otomatis.
   - `python tools/notify_telegram.py --message "..."` — kirim notifikasi error khusus ke Telegram.
6. **Keamanan:** Jangan pernah commit `.env`, API key, atau token ke GitHub. Hanya commit pembaruan `state/history.json` setelah upload live berhasil.
