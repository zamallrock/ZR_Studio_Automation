import type { ChibiExpression, ChibiPose } from "./ChibiCharacter";
import type { HostZRExpression, HostZRPose } from "./HostZRCharacter";
import type { CaptionLine } from "../shared/SceneCaptions";

export type PlatformName = "universal" | "youtube" | "instagram" | "tiktok" | "facebook";

export type StoryPillar =
  | "psikologi-uang"
  | "trik-marketing"
  | "psikologi-otak"
  | "teknologi-hidup"
  | "fakta-perbandingan";

export type CastMemberId = "zaki" | "rama" | "dino";

export interface ComparisonRow {
  left_label: string;
  left_value: string;
  right_label: string;
  right_value: string;
}

export interface CastReaction {
  id: CastMemberId;
  expression: ChibiExpression;
  pose?: ChibiPose;
}

export interface Beat1IntroData {
  narration: string;
  board_title: string;
  board_line1: string;
  board_line2: string;
  zr_bubble: string[];
  zr_expression?: HostZRExpression;
  zr_pose?: HostZRPose;
}

export interface Beat2ComparisonData {
  narration: string;
  left_header: string;
  right_header: string;
  rows: ComparisonRow[];
  left_summary_label: string;
  left_summary_value: string;
  right_summary_label: string;
  right_summary_value: string;
  right_badge: string;
  cast?: CastReaction[];
}

export interface Beat3FactData {
  narration: string;
  card1_header: string;
  card1_title: string;
  card1_subtitle: string;
  card2_header: string;
  card2_icon: "coin" | "brain" | "tag" | "phone" | "bulb";
  card2_title: string;
  card2_subtitle: string;
  card2_line1: string;
  card2_line2: string;
  card2_source: string;
  split_left_title: string;
  split_left_sub: string;
  split_right_title: string;
  split_right_sub: string;
  split_operator?: "≠" | "≈" | ">";
}

export interface Beat4FinaleData {
  narration: string;
  board_title: string;
  board_line1: string;
  board_line2: string;
  zr_bubble: string[];
  zr_expression?: HostZRExpression;
  side_cast?: [CastMemberId, CastMemberId];
}

export interface ThumbnailConfig {
  platform?: PlatformName;
  kicker?: string;
  headline?: string;
  highlight_words?: string[];
  zr_mood?: HostZRExpression;
  zr_pose?: HostZRPose;
}

export interface EpisodeCaptions {
  youtube_title: string;
  youtube_description: string;
  youtube_tags?: string[];
  tiktok: string;
  instagram: string;
  facebook: string;
}

export interface BeatFrames {
  b1: number;
  b2: number;
  b3: number;
  b4: number;
}

export interface CartoonEpisodeData {
  date: string;
  pillar: StoryPillar;
  topic: string;
  hook_badge: string;
  voiceover_script: string;
  beat1_intro: Beat1IntroData;
  beat2_comparison: Beat2ComparisonData;
  beat3_fact: Beat3FactData;
  beat4_finale: Beat4FinaleData;
  thumbnail?: ThumbnailConfig;
  captions: EpisodeCaptions;
  caption_lines?: CaptionLine[];
  beat_frames?: BeatFrames;
  audio_duration_sec?: number;
  fps?: number;
  total_frames?: number;
  has_voiceover?: boolean;
  voiceover_file?: string;
}

export type AutoCartoonProps = {
  episode: CartoonEpisodeData;
} & Record<string, unknown>;
