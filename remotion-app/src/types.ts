export type VisualType = "phone" | "laptop" | "diagram";
export type AccentName = "violet" | "cyan" | "amber";

export interface SceneItem {
  id: string;
  headline: string;
  highlight_words?: string[];
  subline: string;
  subtitle_text?: string;
  visual_type: VisualType;
  accent: AccentName;
  ui_title: string;
  ui_items: string[];
  metric_value?: number;
  metric_suffix?: string;
  metric_label?: string;
  weight: number;
  sfx?: "whoosh" | "focus";
}

export interface EpisodeCaptions {
  youtube_title: string;
  youtube_description: string;
  tiktok: string;
  instagram: string;
  facebook: string;
}

export interface EpisodeData {
  date: string;
  topic: string;
  hook_badge: string;
  voiceover_script: string;
  scenes: SceneItem[];
  captions: EpisodeCaptions;
  audio_duration_sec?: number;
  fps?: number;
  total_frames?: number;
  has_voiceover?: boolean;
}

export interface AutoVideoProps {
  episode: EpisodeData;
}
