# ZR Studio Automation (`ZR_Studio_Automation`)

Repositori produksi video otomatis 9:16 untuk 4 akun `@zamallrock` (YouTube Shorts, TikTok, Instagram Reels, Facebook Reels) berbasis Google Antigravity Remote, Antigravity Automations, dan Remotion 4.0.

Satu repositori ini menampung 2 jalur konten terpisah di bawah folder `content/` dengan 1 set secrets, 1 instalasi Remotion, dan 1 pipeline publikasi bersama.

## Dua Jalur Konten

1. **Motion Tech & AI (`content/motion/`)**
   - Gaya: Motion graphics dark studio Violet-Cyan-Amber + Grey (`#060714`), `PhoneMockup`, `LaptopMockup`, diagram animasi, dan maskot Robot ZR.
   - Komposisi Remotion: `AutoVideo` dan `AutoThumbnail` (Robot ZR ekspresif).
   - Prompt jadwal: `content/motion/AUTOMATION_PROMPT.md` (disarankan pagi, 08:30 WIB).

2. **Kartun Edukasi 2D (`content/cartoon/`)**
   - Gaya: Kartun 2D Thick-Ink dengan kamera 2D anti-glitch (`SmoothCartoonCam`) dan overlap 12 frame.
   - Cast resmi: Host **ZR** (tampil solo di Beat 1 dan menjadi ikon thumbnail), **Zaki** (logis), **Rama** (polos), dan **Dino** (impulsif). Tanpa Robot ZR.
   - Rotasi 5 pilar harian: `psikologi-uang`, `trik-marketing`, `psikologi-otak`, `teknologi-hidup`, `fakta-perbandingan`.
   - Komposisi Remotion: `AutoCartoon` dan `AutoCartoonThumbnail` (Host Chibi ZR).
   - Prompt jadwal: `content/cartoon/AUTOMATION_PROMPT.md` (disarankan sore, 18:30 WIB).

## Struktur Repositori

```text
ZR_Studio_Automation/
├── AGENTS.md                        # Router jalur konten dan aturan kerja agen
├── .env.example                     # Daftar environment variables yang dibutuhkan
├── .agents/
│   ├── environment.json             # 1x setup VM (Python, FFmpeg, Remotion Chromium)
│   ├── rules/remotion.md            # Aturan animasi deterministik dan anti-glitch 2D
│   └── skills/
│       ├── zr-motion/               # Skill khusus Motion Tech/AI
│       ├── zr-cartoon/              # Skill khusus Kartun 2D + Cast Bible + 5 Pilar
│       ├── remotion-*/              # Skill resmi Remotion
│       └── antislop*/               # Filter kualitas kode, UI, dan tulisan
├── content/
│   ├── motion/
│   │   ├── AUTOMATION_PROMPT.md     # Prompt Antigravity Automations (jalur motion)
│   │   └── history.json             # Riwayat topik AI anti-duplikat
│   └── cartoon/
│       ├── AUTOMATION_PROMPT.md     # Prompt Antigravity Automations (jalur kartun)
│       └── history.json             # Riwayat pilar & topik kartun anti-duplikat
├── remotion-app/
│   ├── public/
│   │   ├── audio/                   # bgm.mp3 (+ vo_motion.mp3 / vo_cartoon.mp3 saat runtime)
│   │   ├── sfx/                     # whoosh.mp3, focus.mp3
│   │   ├── credit/                  # badge-zamallrock-glass.png
│   │   ├── fonts/                   # BricolageGrotesque, PlusJakartaSans, IBMPlexMono
│   │   └── data/                    # motion_episode.json & cartoon_episode.json (runtime)
│   └── src/
│       ├── Root.tsx                 # 4 komposisi: AutoVideo, AutoThumbnail, AutoCartoon, AutoCartoonThumbnail
│       ├── shared/                  # easing.ts, SceneCaptions.tsx
│       ├── motion/                  # Kode Motion Tech/AI + Robot ZR
│       └── cartoon/                 # Kode Kartun 2D + Host ZR + Zaki, Rama, Dino
├── tools/
│   ├── build_voiceover.py           # Gemini 2.5 Flash TTS Charon (NO edge-tts) untuk --mode motion|cartoon
│   ├── quality_gate.py              # Validasi 1080x1920, durasi, audio, & 0 black frames
│   ├── publish_all.py               # Upload 4 platform + thumbnail + update history + Telegram
│   └── notify_telegram.py           # Pengirim laporan teks & foto thumbnail ke Telegram
└── out/                             # Di-gitignore (out/motion/ dan out/cartoon/)
```

## Cara Pakai di Antigravity Remote & Automations

1. Sambungkan repositori `zamallrock/ZR_Studio_Automation` ke Antigravity Remote.
2. Isi 1 set environment variables sesuai `.env.example` (`GEMINI_API_KEY`, `GEMINI_API_KEY_2`, token 4 platform, Cloudflare R2, Telegram, dan `DRY_RUN=true` untuk tes awal).
3. Buat 2 jadwal di Antigravity Automations:
   - Jadwal 1 (Motion Tech/AI): salin isi `content/motion/AUTOMATION_PROMPT.md`.
   - Jadwal 2 (Kartun 2D ZR): salin isi `content/cartoon/AUTOMATION_PROMPT.md`.
4. Setelah kedua tes `DRY_RUN=true` sukses dan laporan beserta foto thumbnail masuk ke Telegram, ubah `DRY_RUN=false`.
