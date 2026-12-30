export type VisualType = "phone" | "laptop" | "diagram";
export type PlatformName = "universal" | "youtube" | "instagram" | "tiktok" | "facebook";
export type AccentName = "violet" | "cyan" | "amber";

export type RobotMoodName =
  | "smirk"
  | "idle"
  | "curious"
  | "happy"
  | "excited"
  | "peek"
  | "wink"
  | "starry"
  | "giggle"
  | "mindblown";

export interface ThumbnailConfig {
  platform?: PlatformName;
  kicker?: string;
  headline?: string;
  highlight_words?: string[];
  robot_mood?: RobotMoodName;
}

export interface CaptionToken {
  text: string;
  startFrame: number;
  endFrame: number;
}

export interface CaptionLine {
  startFrame: number;
  endFrame: number;
  tokens: CaptionToken[];
}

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
  terminal_command?: string;
  phone_action_label?: string;
  phone_action_cta?: string;
  phone_status_time?: string;
  metric_value?: number;
  metric_suffix?: string;
  metric_label?: string;
  weight: number;
  sfx?: "whoosh" | "focus";
}

export interface EpisodeCaptions {
  youtube_title: string;
  youtube_description: string;
  youtube_tags?: string[];
  tiktok: string;
  instagram: string;
  facebook: string;
}

export interface OutroConfig {
  enabled?: boolean;
  duration_sec?: number;
  kicker?: string;
  headline?: string;
  subline?: string;
  cta_pills?: string[];
  handle?: string;
}

export interface EpisodeData {
  date: string;
  topic: string;
  hook_badge: string;
  voiceover_script: string;
  scenes: SceneItem[];
  captions: EpisodeCaptions;
  thumbnail?: ThumbnailConfig;
  outro?: OutroConfig;
  caption_lines?: CaptionLine[];
  audio_duration_sec?: number;
  fps?: number;
  total_frames?: number;
  has_voiceover?: boolean;
  voiceover_file?: string;
  cover_intro_frames?: number;
  outro_frames?: number;
}

export type AutoVideoProps = {
  episode: EpisodeData;
} & Record<string, unknown>;
