# ZR Studio Automation (`ZR_Studio_Automation`)

> Automated 9:16 short-form video studio for `@zamallrock`: motion graphics, 2D animation, Gemini TTS voiceover, auto thumbnails, and 4-platform publishing.

Repositori produksi video otomatis 9:16 untuk 4 akun `@zamallrock` (YouTube Shorts, TikTok, Instagram Reels, Facebook Reels) berbasis Google Antigravity Remote dan Antigravity Automations.

Satu repositori ini menampung 2 jalur konten terpisah di bawah folder `content/` dengan 1 set secrets, 1 setup VM, dan 1 pipeline publikasi bersama.

## Dua Jalur Konten

1. **Motion Tech & AI (`content/motion/`)**
   - Engine: Remotion 4.0 (`zr_engine/src/motion/`), palet Violet-Cyan-Amber + Grey (`#060714`), `PhoneMockup`, `LaptopMockup`, diagram animasi, dan maskot Robot ZR.
   - Komposisi Remotion: `AutoVideo` dan `AutoThumbnail` (Robot ZR).
   - Prompt jadwal: `content/motion/AUTOMATION_PROMPT.md` (disarankan siang, 11:00 WIB -> tayang ~11:30 WIB untuk puncak makan siang).

2. **Animasi Multi-Style 2D (`content/animation/`)**
   - Engine: Canvas2D deterministik (`zr-animation` + `kinetic-story-director`, `character-acting-2d`, `multi-style-motion-gfx`, `visual-motion-critic`) dengan subtitle dark pill dan watermark `@zamallrock` otomatis.
   - Gaya dinamis berganti per beat (minimal 3 gaya per video): `character-acting` (2-bone IK), `editorial-motion`, `sketch-notebook`, `collage-25d`, dan `spatial-3d`.
   - Thumbnail: `AutoAnimationThumbnail` (Remotion, tema Violet `@zamallrock` dengan karakter 2D ber-hoodie `ZR` sebagai default).
   - Prompt jadwal: `content/animation/AUTOMATION_PROMPT.md` (disarankan malam, 18:15 WIB -> tayang ~18:45 WIB untuk prime time malam).

## Struktur Repositori

```text
ZR_Studio_Automation/
├── AGENTS.md                        # Router jalur konten dan aturan kerja agen
├── .env.example                     # Daftar environment variables yang dibutuhkan
├── .agents/
│   ├── environment.json             # 1x setup VM (Python, FFmpeg, Playwright, Remotion)
│   ├── rules/remotion.md            # Aturan animasi deterministik
│   └── skills/
│       ├── zr-motion/               # Skill standar Motion Tech/AI (@zamallrock)
│       ├── zr-animation/            # Skill standar Animasi Multi-Style 2D (@zamallrock)
│       ├── kinetic-story-director/  # Engine & skrip jalur Animasi Multi-Style 2D
│       ├── character-acting-2d/     # Kamus akting & pose 2-bone IK
│       ├── multi-style-motion-gfx/  # Resep transisi & multi-gaya visual
│       ├── visual-motion-critic/    # Checklist QA storyboard & motion grid
│       ├── remotion-*/              # Skill resmi Remotion
│       └── antislop*/               # Filter kualitas kode, UI, dan tulisan
├── content/
│   ├── motion/
│   │   ├── AUTOMATION_PROMPT.md     # Prompt Antigravity Automations (jalur motion)
│   │   └── history.json             # Riwayat topik AI anti-duplikat
│   └── animation/
│       ├── AUTOMATION_PROMPT.md     # Prompt Antigravity Automations (jalur animation)
│       └── history.json             # Riwayat topik animasi anti-duplikat
├── zr_engine/
│   ├── public/                      # bgm.mp3, sfx/, credit/, fonts/
│   └── src/
│       ├── Root.tsx                 # AutoVideo, AutoThumbnail, AutoAnimationThumbnail
│       ├── shared/                  # easing.ts, SceneCaptions.tsx
│       ├── motion/                  # Kode Motion Tech/AI + Robot ZR
│       └── animation/               # AutoAnimationThumbnail (3 varian gaya)
├── tools/
│   ├── build_voiceover.py           # Gemini 3.8 Flash TTS Charon (NO edge-tts) untuk --mode motion|animation
│   ├── quality_gate.py              # Validasi 1080x1920, durasi, audio, & 0 black frames
│   ├── publish_all.py               # Upload 4 platform + thumbnail + update history + Telegram
│   └── notify_telegram.py           # Pengirim laporan teks & foto thumbnail ke Telegram
└── out/                             # Di-gitignore (out/motion/ dan out/animation/)
```

## Cara Pakai di Antigravity Remote & Automations

1. Sambungkan repositori `zamallrock/ZR_Studio_Automation` ke Antigravity Remote.
2. Isi 1 set environment variables sesuai `.env.example` (`GEMINI_API_KEY`, `GEMINI_API_KEY_2`, token 4 platform, Cloudflare R2, Telegram, dan `DRY_RUN=true` untuk tes awal).
3. Buat 2 jadwal di Antigravity Automations:
   - Jadwal 1 (Motion Tech/AI): salin isi `content/motion/AUTOMATION_PROMPT.md`.
   - Jadwal 2 (Animasi Multi-Style 2D): salin isi `content/animation/AUTOMATION_PROMPT.md`.
4. Setelah kedua tes `DRY_RUN=true` sukses dan laporan beserta foto thumbnail masuk ke Telegram, ubah `DRY_RUN=false`.
