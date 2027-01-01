import React from "react";
import { Composition, Still } from "remotion";
import { AutoThumbnail } from "./motion/AutoThumbnail";
import { AutoVideo } from "./motion/AutoVideo";
import type { AutoVideoProps, EpisodeData } from "./motion/types";
import { AutoAnimationThumbnail } from "./animation/AutoAnimationThumbnail";
import type { AnimationEpisodeData, AutoAnimationThumbnailProps } from "./animation/types";

const DEFAULT_MOTION_EPISODE: EpisodeData = {
  date: "2026-12-17",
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
      ui_title: "automation: daily-video.yml",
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
  thumbnail: {
    platform: "universal",
    kicker: "AI AGENT",
    headline: "AI Agent Kerja Otomatis!",
    highlight_words: ["Otomatis!"],
    robot_mood: "smirk",
  },
  captions: {
    youtube_title: "AI Agent Sekarang Bisa Kerja Otomatis Tanpa Buka Laptop! #Shorts #AI",
    youtube_description: "Update AI Agent terbaru. #AI #AIAgent #Teknologi #Shorts",
    tiktok: "AI Agent makin canggih! #ai #aiagent #teknologi",
    instagram: "AI Agent makin otonom! Simpan biar nggak lupa. #ai #teknologi",
    facebook: "AI sekarang bisa eksekusi workflow sendiri! #ai #teknologi",
  },
};

const DEFAULT_ANIMATION_EPISODE: AnimationEpisodeData = {
  date: "2026-12-17",
  pillar: "psikologi-otak",
  topic: "Kenapa 5 Menit Scroll Jadi 2 Jam?",
  hook_badge: "JEBAKAN FOKUS",
  thumbnail: {
    platform: "universal",
    variant: "character",
    kicker: "JEBAKAN FOKUS",
    headline: "Kenapa 5 Menit Jadi 2 Jam?",
    highlight_words: ["5", "Menit", "2", "Jam?"],
    icon: "brain",
    mood: "think",
  },
  captions: {
    youtube_title: "Kenapa 5 Menit Scroll Sosmed Tiba-Tiba Jadi 2 Jam? #Shorts #Psikologi #Edukasi",
    youtube_description: "Penjelasan singkat cara kerja jebakan perhatian di otak saat scrolling. #Shorts #Psikologi #zamallrock",
    youtube_tags: ["psikologi", "fokus", "edukasi", "animasi", "zamallrock"],
    tiktok: "Niatnya cuma 5 menit, tau-tau udah 2 jam! Ini alasannya di otak kita #psikologi #fokus #edukasi #zamallrock",
    instagram: "Kenapa susah banget berhenti scroll padahal cuma niat 5 menit? Simpan biar makin sadar fokus #psikologi #edukasi #zamallrock",
    facebook: "Niat 5 menit scroll malah lewat 2 jam! Ini penjelasan singkatnya #psikologi #fokus #edukasi",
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
        defaultProps={{ episode: DEFAULT_MOTION_EPISODE } satisfies AutoVideoProps}
        calculateMetadata={({ props }) => {
          const ep = props.episode || DEFAULT_MOTION_EPISODE;
          const fps = ep.fps || 30;
          const frames = Math.max(90, Math.min(1770, ep.total_frames || 450));
          return { durationInFrames: frames, fps, width: 1080, height: 1920 };
        }}
      />
      <Still
        id="AutoThumbnail"
        component={AutoThumbnail}
        width={1080}
        height={1920}
        defaultProps={{ episode: DEFAULT_MOTION_EPISODE } satisfies AutoVideoProps}
      />
      <Still
        id="AutoAnimationThumbnail"
        component={AutoAnimationThumbnail}
        width={1080}
        height={1920}
        defaultProps={{ episode: DEFAULT_ANIMATION_EPISODE } satisfies AutoAnimationThumbnailProps}
      />
    </>
  );
};
