import React from "react";
import { Composition, Still } from "remotion";
import { AutoThumbnail } from "./AutoThumbnail";
import { AutoVideo } from "./AutoVideo";
import { AutoVideoProps, EpisodeData } from "./types";

const DEFAULT_EPISODE: EpisodeData = {
  date: "2026-12-14",
  topic: "AI Agent Sekarang Bisa Jalankan Skill Otomatis",
  hook_badge: "AI AGENT UPDATE",
  voiceover_script:
    "AI sekarang nggak cuma balas chat, tapi bisa jalanin workflow kerja otomatis.",
  fps: 30,
  total_frames: 450,
  has_voiceover: false,
  scenes: [
    {
      id: "hook",
      headline: "AI Agent Makin Otonom!",
      highlight_words: ["Otonom!"],
      subline: "Bukan cuma chat, tapi langsung eksekusi tugas harian.",
      subtitle_text: "AI sekarang nggak cuma balas chat biasa.",
      visual_type: "diagram",
      accent: "violet",
      ui_title: "AUTONOMOUS PIPELINE",
      ui_items: ["Riset tren AI otomatis", "Render motion graphic", "Upload ke 4 platform"],
      metric_value: 4,
      metric_suffix: "x",
      weight: 0.34,
      sfx: "whoosh",
    },
    {
      id: "laptop",
      headline: "Kerja Tanpa Buka Laptop",
      highlight_words: ["Tanpa"],
      subline: "Semua skrip jalan otomatis di cloud setiap pagi.",
      subtitle_text: "Tinggal cek hasilnya langsung dari HP kamu.",
      visual_type: "laptop",
      accent: "cyan",
      ui_title: "github-actions — daily-video.yml",
      ui_items: ["Gemini riset topik unik", "Remotion render 1080x1920", "FFprobe cek kualitas audio"],
      weight: 0.33,
      sfx: "focus",
    },
    {
      id: "phone",
      headline: "Notifikasi Masuk HP",
      highlight_words: ["HP"],
      subline: "Link TikTok, IG, FB, dan YouTube langsung terkirim.",
      subtitle_text: "Simpan dulu biar nggak ketinggalan update AI!",
      visual_type: "phone",
      accent: "amber",
      ui_title: "Telegram Bot Report",
      ui_items: ["YouTube Shorts: Published", "IG & FB Reels: Published", "TikTok: Ready to Post"],
      weight: 0.33,
      sfx: "whoosh",
    },
  ],
  captions: {
    youtube_title: "AI Agent Sekarang Bisa Kerja Otomatis Tanpa Buka Laptop! #Shorts",
    youtube_description: "Update AI Agent terbaru. #AI #AIAgent #Teknologi #Shorts",
    tiktok: "AI Agent makin canggih! #ai #aiagent #teknologi",
    instagram: "AI Agent makin otonom! Simpan biar nggak lupa. #ai #teknologi",
    facebook: "AI sekarang bisa eksekusi workflow sendiri! #ai #teknologi",
  },
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AutoVideo"
        component={AutoVideo}
        durationInFrames={450}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ episode: DEFAULT_EPISODE } as AutoVideoProps}
        calculateMetadata={({ props }) => {
          const ep = props.episode || DEFAULT_EPISODE;
          const fps = ep.fps || 30;
          const frames = Math.max(90, Math.min(1770, ep.total_frames || 450));
          return {
            durationInFrames: frames,
            fps,
            width: 1080,
            height: 1920,
          };
        }}
      />
      <Still
        id="AutoThumbnail"
        component={AutoThumbnail}
        width={1080}
        height={1920}
        defaultProps={{ episode: DEFAULT_EPISODE } as AutoVideoProps}
      />
    </>
  );
};
