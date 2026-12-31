export type PlatformName = "universal" | "youtube" | "instagram" | "tiktok" | "facebook";

export type AnimationThumbVariant = "hero-frame" | "character" | "icon-scene";
export type AnimationThumbIcon = "brain" | "clock" | "rocket" | "target" | "money" | "bulb";
export type AnimationThumbMood = "surprised" | "point" | "think" | "eureka";

export interface AnimationThumbnailConfig {
  platform?: PlatformName;
  variant?: AnimationThumbVariant;
  kicker?: string;
  headline?: string;
  highlight_words?: string[];
  hero_image?: string;
  icon?: AnimationThumbIcon;
  mood?: AnimationThumbMood;
}

export interface AnimationCaptions {
  youtube_title: string;
  youtube_description: string;
  youtube_tags?: string[];
  tiktok: string;
  instagram: string;
  facebook: string;
}

export interface AnimationEpisodeData {
  date: string;
  pillar?: string;
  topic: string;
  cta_style?: string;
  audio_duration_sec?: number;
  hook_badge?: string;
  voiceover_script?: string;
  thumbnail?: AnimationThumbnailConfig;
  captions: AnimationCaptions;
}

export type AutoAnimationThumbnailProps = {
  episode: AnimationEpisodeData;
} & Record<string, unknown>;
