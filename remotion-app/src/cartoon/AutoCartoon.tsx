import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SPRING } from "../shared/easing";
import { SceneCaptions, buildAutoCaptionLines } from "../shared/SceneCaptions";
import { ChibiCharacter, ChibiCharacterProps } from "./ChibiCharacter";
import { HostZRCharacter } from "./HostZRCharacter";
import { SmoothCartoonCam } from "./SmoothCartoonCam";
import {
  CafeStudioBackdrop,
  ComicSpeechBubble,
  DynamicComparisonBoard,
  DynamicCorkboardFact,
} from "./CartoonWorlds";
import type { AutoCartoonProps, CastMemberId, CartoonEpisodeData } from "./types";

const OVERLAP = 12;

export const CAST_PRESETS: Record<
  CastMemberId,
  Pick<
    ChibiCharacterProps,
    "name" | "hairStyle" | "skinColor" | "shirtColor" | "vestColor" | "pantsColor" | "shoeColor"
  >
> = {
  zaki: {
    name: "ZAKI",
    hairStyle: "neat",
    skinColor: "#C9936B",
    shirtColor: "#15803D",
    vestColor: "#78350F",
    pantsColor: "#1E293B",
    shoeColor: "#92400E",
  },
  rama: {
    name: "RAMA",
    hairStyle: "curly",
    skinColor: "#C68B59",
    shirtColor: "#1D4ED8",
    vestColor: "#F59E0B",
    pantsColor: "#334155",
    shoeColor: "#1D4ED8",
  },
  dino: {
    name: "DINO",
    hairStyle: "spiky",
    skinColor: "#C68B59",
    shirtColor: "#FFFFFF",
    vestColor: "#DC2626",
    pantsColor: "#1E293B",
    shoeColor: "#E11D48",
  },
};

const FontStyles: React.FC = () => {
  const css = `
    @font-face {
      font-family: 'Bricolage Grotesque';
      src: url('${staticFile("fonts/BricolageGrotesque-700.woff2")}') format('woff2');
      font-weight: 700;
    }
    @font-face {
      font-family: 'Bricolage Grotesque';
      src: url('${staticFile("fonts/BricolageGrotesque-800.woff2")}') format('woff2');
      font-weight: 800;
    }
    @font-face {
      font-family: 'Inter';
      src: url('${staticFile("fonts/PlusJakartaSans-600.woff2")}') format('woff2');
      font-weight: 600;
    }
    @font-face {
      font-family: 'Inter';
      src: url('${staticFile("fonts/PlusJakartaSans-700.woff2")}') format('woff2');
      font-weight: 700;
    }
    @font-face {
      font-family: 'Inter';
      src: url('${staticFile("fonts/BricolageGrotesque-800.woff2")}') format('woff2');
      font-weight: 800;
    }
    @font-face {
      font-family: 'Inter';
      src: url('${staticFile("fonts/BricolageGrotesque-800.woff2")}') format('woff2');
      font-weight: 900;
    }
  `;
  return <style>{css}</style>;
};

/** BEAT 1: HOST ZR APPEARS SOLO FIRST (Center Hero Hook!) */
const Beat1ZRSoloIntro: React.FC<{
  episode: CartoonEpisodeData;
  durationInFrames: number;
}> = ({ episode, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enterZR = spring({ frame: Math.max(0, frame - 2), fps, config: SPRING.snappy });
  const b1 = episode.beat1_intro;

  return (
    <SmoothCartoonCam enter="none" driftScale={0.035} durationInFrames={durationInFrames}>
      <CafeStudioBackdrop
        boardTitle={b1.board_title}
        boardLine1={b1.board_line1}
        boardLine2={b1.board_line2}
        idPrefix="b1_solo"
      />

      {/* HOST ZR SOLO CENTER HERO (larger, focused directly on viewer) */}
      <div
        style={{
          position: "absolute",
          left: 332,
          top: 810,
          transform: `translateY(${interpolate(enterZR, [0, 1], [70, 0]).toFixed(1)}px)`,
          opacity: Math.min(1, enterZR * 2),
        }}
      >
        <HostZRCharacter
          expression={b1.zr_expression || (frame > 70 ? "smug" : "happy")}
          pose={b1.zr_pose || "holdMic"}
          scale={1.30}
          seedOffset={0}
          expressiveTilt
        />
      </div>

      {/* Centered Host Speech Bubble Right Above ZR */}
      <ComicSpeechBubble
        lines={b1.zr_bubble}
        x={230}
        y={640}
        width={620}
        tailSide="center"
        delayFrames={10}
        accentBg="#F3E8FF"
      />
    </SmoothCartoonCam>
  );
};

/** BEAT 2: Cast Enters! (Dino, Zaki, Rama + 2-Column Comparison Whiteboard) */
const Beat2ComparisonScene: React.FC<{
  episode: CartoonEpisodeData;
  durationInFrames: number;
}> = ({ episode, durationInFrames }) => {
  const b2 = episode.beat2_comparison;
  const castList = b2.cast?.length
    ? b2.cast.slice(0, 3)
    : [
        { id: "dino" as CastMemberId, expression: "sweat" as const },
        { id: "zaki" as CastMemberId, expression: "smug" as const, pose: "pointUp" as const },
        { id: "rama" as CastMemberId, expression: "shocked" as const },
      ];
  const positions = [68, 382, 696];

  return (
    <SmoothCartoonCam enter="slide-up" driftScale={0.028} durationInFrames={durationInFrames}>
      <AbsoluteFill style={{ backgroundColor: "#EFE5CE", overflow: "hidden" }}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" fill="none">
          {Array.from({ length: 12 }).map((_, i) => (
            <rect key={i} x={i * 90} y="0" width="45" height="1220" fill="#E4D4B4" opacity="0.55" />
          ))}
          <rect x="0" y="1095" width="1080" height="24" fill="#92400E" stroke="#1C1917" strokeWidth="6" />
          <rect x="0" y="1119" width="1080" height="801" fill="#1E7D5A" stroke="#1C1917" strokeWidth="6" />
          <defs>
            <linearGradient id="wb_dim_auto" x1="0" y1="1380" x2="0" y2="1920" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" stopOpacity="0" />
              <stop offset="48%" stopColor="#0F172A" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#060714" stopOpacity="0.94" />
            </linearGradient>
          </defs>
          <rect x="0" y="1380" width="1080" height="540" fill="url(#wb_dim_auto)" />
        </svg>
      </AbsoluteFill>

      <DynamicComparisonBoard data={b2} />

      {castList.map((member, idx) => {
        const preset = CAST_PRESETS[member.id] || CAST_PRESETS.zaki;
        return (
          <div key={member.id + idx} style={{ position: "absolute", left: positions[idx] ?? 382, top: 895 }}>
            <ChibiCharacter
              {...preset}
              expression={member.expression}
              pose={member.pose || "idle"}
              scale={idx === 1 ? 1.08 : 1.06}
              seedOffset={idx * 14}
            />
          </div>
        );
      })}
    </SmoothCartoonCam>
  );
};

/** BEAT 3: Corkboard Fact World */
const Beat3FactScene: React.FC<{
  episode: CartoonEpisodeData;
  durationInFrames: number;
}> = ({ episode, durationInFrames }) => {
  return (
    <SmoothCartoonCam enter="slide-left" driftScale={0.028} durationInFrames={durationInFrames}>
      <DynamicCorkboardFact data={episode.beat3_fact} />
    </SmoothCartoonCam>
  );
};

/** BEAT 4: Host ZR + Cast Finale CTA */
const Beat4FinaleScene: React.FC<{
  episode: CartoonEpisodeData;
  durationInFrames: number;
}> = ({ episode, durationInFrames }) => {
  const b4 = episode.beat4_finale;
  const [leftId, rightId] = b4.side_cast || ["dino", "zaki"];
  const leftPreset = CAST_PRESETS[leftId] || CAST_PRESETS.dino;
  const rightPreset = CAST_PRESETS[rightId] || CAST_PRESETS.zaki;

  return (
    <SmoothCartoonCam enter="zoom-in" driftScale={0.028} durationInFrames={durationInFrames}>
      <CafeStudioBackdrop
        boardTitle={b4.board_title}
        boardLine1={b4.board_line1}
        boardLine2={b4.board_line2}
        idPrefix="b4_end"
      />

      <div style={{ position: "absolute", left: 26, top: 930 }}>
        <ChibiCharacter {...leftPreset} expression="laugh" scale={0.94} seedOffset={10} />
      </div>

      <div style={{ position: "absolute", left: 365, top: 830, zIndex: 10 }}>
        <HostZRCharacter
          expression={b4.zr_expression || "laugh"}
          pose="holdMic"
          scale={1.14}
          seedOffset={4}
        />
      </div>

      <div style={{ position: "absolute", left: 745, top: 930 }}>
        <ChibiCharacter {...rightPreset} expression="laugh" pose="handsUp" scale={0.94} seedOffset={22} />
      </div>

      <ComicSpeechBubble
        lines={b4.zr_bubble}
        x={260}
        y={665}
        width={560}
        tailSide="center"
        delayFrames={8}
        accentBg="#F3E8FF"
      />
    </SmoothCartoonCam>
  );
};

export const AutoCartoon: React.FC<AutoCartoonProps> = ({ episode }) => {
  const { durationInFrames } = useVideoConfig();
  const total = episode.total_frames || durationInFrames || 780;

  // Compute beat boundaries either from build_voiceover.py beat_frames or balanced defaults
  const bf = episode.beat_frames || {
    b1: 0,
    b2: Math.round(total * 0.21),
    b3: Math.round(total * 0.59),
    b4: Math.round(total * 0.84),
  };

  const b1Dur = Math.max(45, bf.b2 - bf.b1 + OVERLAP);
  const b2Dur = Math.max(60, bf.b3 - bf.b2 + OVERLAP);
  const b3Dur = Math.max(60, bf.b4 - bf.b3 + OVERLAP);
  const b4Dur = Math.max(45, total - bf.b4);

  const captionLines =
    episode.caption_lines && episode.caption_lines.length > 0
      ? episode.caption_lines
      : buildAutoCaptionLines(episode.voiceover_script, 6, total - 16, 4);

  return (
    <AbsoluteFill style={{ backgroundColor: "#EFE5CE" }}>
      <FontStyles />

      {episode.has_voiceover && (
        <>
          <Audio
            src={staticFile(episode.voiceover_file || "audio/vo_cartoon.mp3")}
            volume={1.0}
          />
          <Audio src={staticFile("audio/bgm.mp3")} volume={0.12} loop />
          <Sequence from={bf.b2} durationInFrames={24}>
            <Audio src={staticFile("sfx/whoosh.mp3")} volume={0.28} />
          </Sequence>
          <Sequence from={bf.b3} durationInFrames={24}>
            <Audio src={staticFile("sfx/whoosh.mp3")} volume={0.28} />
          </Sequence>
          <Sequence from={bf.b4} durationInFrames={24}>
            <Audio src={staticFile("sfx/focus.mp3")} volume={0.30} />
          </Sequence>
        </>
      )}

      <Sequence from={bf.b1} durationInFrames={b1Dur}>
        <Beat1ZRSoloIntro episode={episode} durationInFrames={b1Dur} />
      </Sequence>

      <Sequence from={bf.b2} durationInFrames={b2Dur}>
        <Beat2ComparisonScene episode={episode} durationInFrames={b2Dur} />
      </Sequence>

      <Sequence from={bf.b3} durationInFrames={b3Dur}>
        <Beat3FactScene episode={episode} durationInFrames={b3Dur} />
      </Sequence>

      <Sequence from={bf.b4} durationInFrames={b4Dur}>
        <Beat4FinaleScene episode={episode} durationInFrames={b4Dur} />
      </Sequence>

      <SceneCaptions
        lines={captionLines}
        sceneDurationFrames={total}
        bottomPx={396}
        fadeInDelayFrames={0}
      />

      <div
        style={{
          position: "absolute",
          bottom: 330,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 80,
          pointerEvents: "none",
        }}
      >
        <Img
          src={staticFile("credit/badge-zamallrock-glass.png")}
          style={{ width: 180, opacity: 0.92 }}
        />
      </div>
    </AbsoluteFill>
  );
};
