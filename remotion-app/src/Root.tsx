import React from "react";
import { Composition, Still } from "remotion";
import { AutoThumbnail } from "./motion/AutoThumbnail";
import { AutoVideo } from "./motion/AutoVideo";
import type { AutoVideoProps, EpisodeData } from "./motion/types";
import { AutoCartoon } from "./cartoon/AutoCartoon";
import { AutoCartoonThumbnail } from "./cartoon/AutoCartoonThumbnail";
import type { AutoCartoonProps, CartoonEpisodeData } from "./cartoon/types";

const DEFAULT_MOTION_EPISODE: EpisodeData = {
  date: "2026-12-16",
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
    robot_mood: "starry",
  },
  captions: {
    youtube_title: "AI Agent Sekarang Bisa Kerja Otomatis Tanpa Buka Laptop! #Shorts #AI",
    youtube_description: "Update AI Agent terbaru. #AI #AIAgent #Teknologi #Shorts",
    tiktok: "AI Agent makin canggih! #ai #aiagent #teknologi",
    instagram: "AI Agent makin otonom! Simpan biar nggak lupa. #ai #teknologi",
    facebook: "AI sekarang bisa eksekusi workflow sendiri! #ai #teknologi",
  },
};

const DEFAULT_CARTOON_EPISODE: CartoonEpisodeData = {
  date: "2026-12-16",
  pillar: "psikologi-uang",
  topic: "Kenapa Gaji 4 Juta Bisa Lebih Sisa dari 8 Juta?",
  hook_badge: "ILUSI UANG",
  voiceover_script:
    "Pernah bingung nggak? Kok orang bergaji kecil kadang tabungannya malah lebih tebal dari yang gajinya gede? Coba lihat Dino dan Zaki. Gaji Dino delapan juta di kota, tapi habis buat kos, makan, dan nongkrong. Zaki cuma empat juta di kampung, tapi masih sisa sejuta setengah tiap bulan! Di ekonomi, ini disebut Ilusi Uang. Otak kita sering terkecoh angka besar di depan, padahal yang penting itu sisanya. Jadi jangan cuma lihat nominalnya. Simpan dulu biar makin bijak atur uang!",
  beat1_intro: {
    narration:
      "Pernah bingung nggak? Kok orang bergaji kecil kadang tabungannya malah lebih tebal dari yang gajinya gede?",
    board_title: "CERITA HARI INI",
    board_line1: "GAJI KECIL",
    board_line2: "TABUNGAN TEBAL?!",
    zr_bubble: ['"Kok gaji kecil bisa', 'lebih banyak sisanya?"'],
    zr_expression: "thinking",
    zr_pose: "holdMic",
  },
  beat2_comparison: {
    narration:
      "Coba lihat Dino dan Zaki. Gaji Dino delapan juta di kota, tapi habis buat kos, makan, dan nongkrong. Zaki cuma empat juta di kampung, tapi masih sisa sejuta setengah tiap bulan!",
    left_header: "DINO · Rp8.000.000",
    right_header: "ZAKI · Rp4.000.000",
    rows: [
      { left_label: "Kos & Listrik", left_value: "-2.500.000", right_label: "Rumah Ortu", right_value: "Rp0" },
      { left_label: "Makan di Kota", left_value: "-3.000.000", right_label: "Makan & Kasih Ibu", right_value: "-1.800.000" },
      { left_label: "Nongkrong & Kopi", left_value: "-2.500.000", right_label: "Bensin & Kuota", right_value: "-700.000" },
    ],
    left_summary_label: "SISA AKHIR BULAN",
    left_summary_value: "Rp0",
    right_summary_label: "SISA TIAP BULAN:",
    right_summary_value: "Rp1.500.000",
    right_badge: "SETAHUN = Rp18 JUTA!",
    cast: [
      { id: "dino", expression: "sweat" },
      { id: "zaki", expression: "smug", pose: "pointUp" },
      { id: "rama", expression: "shocked" },
    ],
  },
  beat3_fact: {
    narration:
      "Di ekonomi, ini disebut Ilusi Uang. Otak kita sering terkecoh angka besar di depan, padahal yang penting itu sisanya.",
    card1_header: "FAKTA EKONOMI",
    card1_title: "Gaji Dino = 2× Gaji Zaki",
    card1_subtitle: "Tapi otak kita gampang tertipu angka!",
    card2_header: "EKONOM IRVING FISHER · 1928",
    card2_icon: "coin",
    card2_title: "ILUSI UANG",
    card2_subtitle: "(Money Illusion)",
    card2_line1: "Menilai uang dari NOMINALNYA,",
    card2_line2: "bukan dari DAYA BELI & SISANYA!",
    card2_source: "Sumber: The Money Illusion (Irving Fisher, 1928)",
    split_left_title: "Rp8 JUTA",
    split_left_sub: "di Kota Besar (Sisa Rp0)",
    split_right_title: "Rp4 JUTA",
    split_right_sub: "di Kampung (Sisa 1,5jt)",
    split_operator: "≠",
  },
  beat4_finale: {
    narration: "Jadi jangan cuma lihat nominalnya. Simpan dulu biar makin bijak atur uang!",
    board_title: "PESAN ZR",
    board_line1: "CEK SISANYA",
    board_line2: "BUKAN ANGKANYA!",
    zr_bubble: ['"Simpan dulu biar makin', 'bijak atur uang!"'],
    zr_expression: "laugh",
    side_cast: ["dino", "zaki"],
  },
  thumbnail: {
    platform: "universal",
    kicker: "ILUSI UANG",
    headline: "Gaji 4 Juta Kalahkan 8 Juta?!",
    highlight_words: ["4", "Juta"],
    zr_mood: "shocked",
    zr_pose: "handsUp",
  },
  captions: {
    youtube_title: "Kenapa Gaji 4 Juta Lebih Sisa dari 8 Juta? #Shorts #Keuangan #Edukasi",
    youtube_description:
      "Kenapa gaji kecil kadang tabungannya lebih tebal dari gaji besar? ZR bareng Dino, Zaki, dan Rama bahas Ilusi Uang (Irving Fisher, 1928). #Shorts #IlusiUang #Keuangan #zamallrock",
    youtube_tags: ["ilusi uang", "keuangan", "edukasi", "kartun edukasi", "zamallrock"],
    tiktok: "Gaji 8 juta sisa Rp0 vs 4 juta sisa 18 juta/tahun?! Simpan dulu biar makin bijak atur uang! #ilusiung #keuangan #edukasi #zamallrock",
    instagram: "Pernah bingung kok gaji kecil tabungannya bisa lebih tebal? Itu namanya Ilusi Uang! Simpan dulu biar nggak ketipu nominal #keuangan #edukasi #zamallrock",
    facebook: "Gaji gede belum tentu sisanya gede! Yuk lihat hitungan Dino vs Zaki bareng ZR di sini #ilusiung #keuangan #edukasi",
  },
  fps: 30,
  total_frames: 780,
  has_voiceover: false,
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
        defaultProps={{ episode: DEFAULT_MOTION_EPISODE } as AutoVideoProps}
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
        defaultProps={{ episode: DEFAULT_MOTION_EPISODE } as AutoVideoProps}
      />
      <Composition
        id="AutoCartoon"
        component={AutoCartoon}
        durationInFrames={780}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ episode: DEFAULT_CARTOON_EPISODE } as AutoCartoonProps}
        calculateMetadata={({ props }: { props: AutoCartoonProps }) => {
          const ep = props.episode || DEFAULT_CARTOON_EPISODE;
          const total = Math.max(456, ep.total_frames || 780);
          return { durationInFrames: total, fps: ep.fps || 30, width: 1080, height: 1920 };
        }}
      />
      <Still
        id="AutoCartoonThumbnail"
        component={AutoCartoonThumbnail}
        width={1080}
        height={1920}
        defaultProps={{ episode: DEFAULT_CARTOON_EPISODE } as AutoCartoonProps}
      />
    </>
  );
};
