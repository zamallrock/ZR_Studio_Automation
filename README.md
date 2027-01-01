# ZR Studio Automation (`ZR_Studio_Automation`)

> Automated 9:16 short-form video studio for `@zamallrock`: motion graphics, 2D animation, Gemini TTS voiceover, auto thumbnails, and multi-platform publishing (YouTube Shorts, Instagram Reels, TikTok, Threads, Facebook).

Repositori produksi video otomatis 9:16 untuk akun `@zamallrock` (YouTube Shorts, Instagram Reels, TikTok, Threads, dan opsional Facebook Page) berbasis Google Antigravity Remote dan Antigravity Automations.

Satu repositori ini menampung 2 jalur konten terpisah di bawah folder `content/` dengan 1 set secrets, 1 setup VM, dan 1 pipeline publikasi bersama.

## Dua Jalur Konten

1. **Motion Tech & AI (`content/motion/`)**
   - Engine: Remotion 4.0 (`zr_engine/src/motion/`), palet ZR Obsidian (`#0E0F16` + `#690AAE`/`#9635DA` + aksen Cyan/Amber), `PhoneMockup`, `LaptopMockup`, diagram animasi, dan maskot HD Robot ZR RGBA (`1168x1768` & `1152x864`).
   - Hook, Voice-Synced Outro & Audio HD: cover intro animasi (`15` frame) + `hook-impact.mp3`, **Voice-Synced `OutroScene`** yang masuk tepat saat kalimat CTA diucapkan VO Charon (`outro-stinger.mp3` ter-duck + `0.85s` BGM tail), rotasi 4 gaya CTA (`save_follow`, `comment_trigger`, `share_friend`, `next_episode`) unik sesuai topik harian, caption sinkron per segmen akustik Gemini, serta render HD (`CRF 12`, `AAC 256 kbps`, `bt709`).
   - Komposisi Remotion: `AutoVideo` dan `AutoThumbnail` (Robot ZR).
   - Prompt jadwal: `content/motion/AUTOMATION_PROMPT.md` (disarankan siang, 11:00 WIB -> tayang ~11:30 WIB untuk puncak makan siang).

2. **Animasi Multi-Style 2D (`content/animation/`)**
   - Engine: Canvas2D deterministik (`zr-animation`: `rig2d.js`, `styles.js`, `rough.js`, `transitions.js`, & QA visual) dengan subtitle dark pill dan watermark `@zamallrock` otomatis.
   - Gaya visual default memakai `zr-cartoon` konsisten satu tampilan (alternatif gaya: `character-acting`, `editorial-motion`, `sketch-notebook`, `collage-25d`, dan `spatial-3d`).
   - Hook, Voice-Synced Outro & Audio HD: audio studio `bgm.mp3` + `hook-impact.mp3` + `outro-stinger.mp3`, **Voice-Synced `drawOutroOverlay()`** (kartu CTA animasi unik per topik + `0.85s` BGM tail + rotasi 4 gaya CTA), serta render HD (`CRF 13`, `AAC 256 kbps`, `bt709`).
   - Thumbnail: `AutoAnimationThumbnail` (Remotion, tema Violet `@zamallrock` dengan karakter 2D ber-hoodie `ZR` sebagai default).
   - Prompt jadwal: `content/animation/AUTOMATION_PROMPT.md` (disarankan malam, 18:15 WIB -> tayang ~18:45 WIB untuk prime time malam).

## Struktur Repositori

```text
ZR_Studio_Automation/
├── AGENTS.md                        # Router jalur konten dan aturan kerja agen
├── .env.example                     # Daftar environment variables yang dibutuhkan
├── .agents/
│   ├── environment.json             # 1x setup VM (Python, FFmpeg, Playwright, Remotion)
│   ├── rules/
│   │   ├── remotion.md              # Aturan animasi deterministik
│   │   └── zr-prime.md              # 4 gerbang engineering & routing skill ZR Prime
│   └── skills/
│       ├── zr-motion/               # Skill lengkap Motion Tech/AI (@zamallrock)
│       ├── zr-animation/            # Skill lengkap Animasi Multi-Style 2D (engine, skrip, & QA)
│       ├── remotion-best-practices/ # Router lengkap seluruh skill resmi Remotion
│       ├── zr-copywriting/          # ZR Prime: copywriting faktual, tanpa em dash & AI slop
│       ├── zr-ui-polish/            # ZR Prime: QA visual, kontras WCAG AA & layout responsif
│       ├── zr-svg-polish/           # ZR Prime: kebersihan, viewBox, & aksesibilitas SVG
│       ├── zr-typescript/           # ZR Prime: standar TypeScript ketat
│       ├── zr-debugging/            # ZR Prime: debugging akar masalah sistematis
│       ├── zr-tdd/                  # ZR Prime: verifikasi & pengembangan berbasis tes
│       └── zr-secrets-guard/        # ZR Prime: pemindaian & higienitas kredensial
├── content/
│   ├── motion/
│   │   ├── AUTOMATION_PROMPT.md     # Prompt Antigravity Automations (jalur motion)
│   │   └── history.json             # Riwayat topik & cta_style anti-duplikat
│   └── animation/
│       ├── AUTOMATION_PROMPT.md     # Prompt Antigravity Automations (jalur animation)
│       └── history.json             # Riwayat topik & cta_style anti-duplikat
├── zr_engine/
│   ├── public/                      # audio/bgm.mp3, sfx/, robot/, credit/, fonts/
│   └── src/
│       ├── Root.tsx                 # AutoVideo, AutoThumbnail, AutoAnimationThumbnail
│       ├── shared/                  # easing.ts, SceneCaptions.tsx
│       ├── motion/                  # Kode Motion Tech/AI + Robot ZR
│       └── animation/               # AutoAnimationThumbnail (3 varian gaya)
├── tools/
│   ├── build_voiceover.py           # Gemini 3.8 Flash TTS Charon + per-segment alignment + Voice-Synced Outro (NO edge-tts)
│   ├── quality_gate.py              # Validasi MP4 (1080x1920, bt709, 0 black & freeze) + linter judul/cover/hook Bahasa Indonesia
│   ├── eval_retention.py            # Evaluasi mingguan retention.csv YouTube Studio khusus Shorts (hook 5s, cliffs, slide)
│   ├── research_outliers.py         # Riset mingguan video outlier per channel (>= 2x median, tanpa login/API key)
│   ├── publish_all.py               # Upload YT Shorts, IG Reels, TikTok & Threads (Zernio), FB opsional + history + Telegram
│   └── notify_telegram.py           # Pengirim laporan teks & foto thumbnail ke Telegram
├── tests/
│   └── test_pipeline.py             # Unit & FFmpeg integration tests
└── out/                             # Di-gitignore (out/motion/ dan out/animation/)
```

## Cara Pakai di Antigravity Remote & Automations

1. Sambungkan repositori `zamallrock/ZR_Studio_Automation` ke Antigravity Remote.
2. Isi 1 set environment variables sesuai `.env.example` dengan setup hybrid gratis (`$0`): `GEMINI_API_KEY`..`_4`, `YOUTUBE_*` + `META_ACCESS_TOKEN` + `GH_STAGING_TOKEN` (API resmi YouTube & Instagram), `ZERNIO_API_KEY` (2 akun gratis untuk TikTok Direct Publish + Threads), `TELEGRAM_*`, dan `DRY_RUN=true` untuk tes awal.
3. Buat 2 jadwal di Antigravity Automations:
   - Jadwal 1 (Motion Tech/AI): salin isi `content/motion/AUTOMATION_PROMPT.md`.
   - Jadwal 2 (Animasi Multi-Style 2D): salin isi `content/animation/AUTOMATION_PROMPT.md`.
4. Setelah kedua tes `DRY_RUN=true` sukses dan laporan beserta foto thumbnail masuk ke Telegram, ubah `DRY_RUN=false`.

## Verifikasi Lokal & Tool Evaluasi Mingguan

```bash
VO_ALIGN_OFFLINE=1 python3 -m unittest discover -s tests -v

# Ranking kandidat hook & cek pasangan judul/cover (pra-VO)
python3 tools/quality_gate.py --mode motion --copy-only
python3 tools/quality_gate.py --title "Kenapa AI Agent Butuh MCP? #Shorts" --cover "Hemat 90% Setup" --hook "Prompt AI kamu masih kepanjangan? Ini cara bikin skill rapi dalam 2 menit."

# Evaluasi retensi mingguan (opsional, dari ekspor CSV YouTube Studio)
python3 tools/eval_retention.py retention.csv --duration 40 --transcript file.srt

# Riset outlier niche mingguan (opsional, tanpa API key)
python3 tools/research_outliers.py collected.json --min 2.0 --max-duration 65
```
