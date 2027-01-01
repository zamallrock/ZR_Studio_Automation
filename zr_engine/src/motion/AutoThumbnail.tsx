import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { LightSweepOverlay } from "./MotionFX";
import { RobotZRAnimated } from "./RobotZRAnimated";
import type { RobotMood } from "./RobotZRAnimated";
import type { AutoVideoProps, PlatformName, ThumbnailConfig } from "./types";
import { EASE } from "../shared/easing";

// Editorial ZR Obsidian palette (zero dashed orbits, zero dot-grid clutter)
const THEME = {
  bgDeep: "#090A10",
  bgStage: "#0E0F16",
  primary: "#C084FC",
  purpleDeep: "#690AAE",
  purpleBright: "#9635DA",
  cyan: "#22D3EE",
  textMain: "#F8FAFC",
  muted: "#94A3B8",
} as const;

const getPlatformPadding = (platform: PlatformName | undefined) => {
  switch (platform) {
    case "instagram":
      return { paddingTop: 280, paddingBottom: 320, paddingX: 72 };
    case "tiktok":
      return { paddingTop: 268, paddingBottom: 345, paddingX: 76 };
    case "facebook":
      return { paddingTop: 276, paddingBottom: 335, paddingX: 72 };
    case "youtube":
      return { paddingTop: 256, paddingBottom: 350, paddingX: 72 };
    default:
      return { paddingTop: 272, paddingBottom: 336, paddingX: 72 };
  }
};

const ThumbnailFontStyles: React.FC = () => {
  const css = `
    @font-face {
      font-family: 'Bricolage Grotesque';
      src: url('${staticFile("fonts/BricolageGrotesque-700.woff2")}') format('woff2');
      font-weight: 700;
      font-style: normal;
    }
    @font-face {
      font-family: 'Bricolage Grotesque';
      src: url('${staticFile("fonts/BricolageGrotesque-800.woff2")}') format('woff2');
      font-weight: 800;
      font-style: normal;
    }
    @font-face {
      font-family: 'IBM Plex Mono';
      src: url('${staticFile("fonts/IBMPlexMono-600.woff2")}') format('woff2');
      font-weight: 600;
      font-style: normal;
    }
  `;
  return <style>{css}</style>;
};

const HeroTitle: React.FC<{
  text: string;
  highlightWords: string[];
}> = ({ text, highlightWords }) => {
  const normalized = new Set(
    highlightWords.map((w) => w.toLowerCase().replace(/[^a-z0-9/]/g, "")),
  );
  const words = text.trim().split(/\s+/);
  const fontSize = text.length <= 18 ? 114 : text.length <= 26 ? 98 : 88;

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "baseline",
        gap: "8px 22px",
        textAlign: "center",
        fontFamily: "'Bricolage Grotesque', sans-serif",
        fontSize,
        fontWeight: 800,
        lineHeight: 1.04,
        letterSpacing: "-0.03em",
        maxWidth: 920,
      }}
    >
      {words.map((word, idx) => {
        const clean = word.toLowerCase().replace(/[^a-z0-9/]/g, "");
        const isHit = normalized.has(clean);
        return (
          <span
            key={idx}
            style={{
              color: isHit ? THEME.primary : THEME.textMain,
              textShadow: isHit
                ? "0 0 42px rgba(150, 53, 218, 0.55), 0 10px 30px rgba(0,0,0,0.8)"
                : "0 10px 30px rgba(0,0,0,0.8)",
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

export interface AutoThumbnailProps extends AutoVideoProps {
  /** Animate cover intro (push-in + light sweep + zoom-through handoff) while keeping frame 0 razor-sharp */
  animated?: boolean;
  /** Duration in frames of the opening cover intro when animated is true */
  durationFrames?: number;
}

export const AutoThumbnail: React.FC<AutoThumbnailProps> = ({
  episode,
  animated = false,
  durationFrames = 15,
}) => {
  const frame = useCurrentFrame();
  const firstScene = episode.scenes?.[0];
  const cfg: ThumbnailConfig = episode.thumbnail || {};

  const kicker = (cfg.kicker || episode.hook_badge || "AI UPDATE").toUpperCase();
  const headline = cfg.headline || firstScene?.headline || episode.topic || "AI Agent Terbaru";
  const highlightWords = cfg.highlight_words || firstScene?.highlight_words || [];
  const robotMood: RobotMood = cfg.robot_mood || "smirk";
  const pad = getPlatformPadding(cfg.platform);

  const safeDur = Math.max(6, durationFrames);
  const handoffStart = Math.max(2, safeDur - 4);
  const zoomScale = animated
    ? frame <= handoffStart
      ? interpolate(frame, [0, handoffStart], [1.0, 1.055], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE.expoOut,
        })
      : interpolate(frame, [handoffStart, safeDur], [1.055, 1.13], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE.expoIn,
        })
    : 1.0;
  const coverOpacity = animated
    ? interpolate(frame, [handoffStart, safeDur], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;
  const glowBoost = animated
    ? interpolate(frame, [0, handoffStart], [0.30, 0.44], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0.30;

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(175deg, ${THEME.bgDeep} 0%, ${THEME.bgStage} 46%, #07080D 100%)`,
        overflow: "hidden",
        opacity: coverOpacity,
      }}
    >
      <ThumbnailFontStyles />

      {/* Single soft diagonal ZR Signature key light (clean editorial lighting) */}
      <AbsoluteFill
        style={{
          background:
            `radial-gradient(ellipse 68% 48% at 50% 42%, rgba(150, 53, 218, ${glowBoost.toFixed(3)}) 0%, rgba(105, 10, 174, 0.16) 44%, transparent 76%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(125deg, rgba(105, 10, 174, 0.18) 0%, transparent 42%, rgba(34, 211, 238, 0.08) 100%)",
        }}
      />
      {/* Subtle architectural anti-banding dither */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.012) 0px, rgba(255,255,255,0.012) 1px, transparent 1px, transparent 3px)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          paddingTop: pad.paddingTop,
          paddingBottom: pad.paddingBottom,
          paddingLeft: pad.paddingX,
          paddingRight: pad.paddingX,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          transform: `scale(${zoomScale.toFixed(4)})`,
          transformOrigin: "50% 46%",
        }}
      >
        {/* Editorial minimalist kicker flanked by subtle hairlines */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            width: "100%",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              height: 1.5,
              width: 72,
              background: "linear-gradient(90deg, transparent, rgba(192, 132, 252, 0.72))",
            }}
          />
          <span
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: "0.24em",
              color: THEME.primary,
            }}
          >
            {kicker}
          </span>
          <div
            style={{
              height: 1.5,
              width: 72,
              background: "linear-gradient(90deg, rgba(192, 132, 252, 0.72), transparent)",
            }}
          />
        </div>

        {/* Hero Official Robot ZR artwork (sharp, clean, soft bottom fade into stage) */}
        <div
          style={{
            position: "relative",
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginTop: 8,
            marginBottom: -28,
          }}
        >
          <RobotZRAnimated
            size={700}
            variant="smirk"
            mood={robotMood}
            lookX={0}
            lookY={0}
            softBottomFade
            rimGlow
          />
        </div>

        {/* Bold Editorial Title + ZR Signature hairline */}
        <div
          style={{
            position: "relative",
            zIndex: 5,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 22,
            width: "100%",
          }}
        >
          <div
            style={{
              width: 148,
              height: 4,
              borderRadius: 999,
              background: `linear-gradient(90deg, ${THEME.purpleDeep} 0%, ${THEME.purpleBright} 55%, ${THEME.cyan} 100%)`,
            }}
          />
          <HeroTitle text={headline} highlightWords={highlightWords} />
        </div>

        {/* Compact @zamallrock glass pill watermark */}
        <div
          style={{
            position: "relative",
            zIndex: 5,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            paddingTop: 10,
          }}
        >
          <Img
            src={staticFile("credit/badge-zamallrock-glass.png")}
            style={{ width: 204, opacity: 0.94 }}
          />
        </div>
      </div>

      {animated && (
        <LightSweepOverlay
          color={THEME.primary}
          startFrame={1}
          durationFrames={Math.max(8, handoffStart)}
        />
      )}
    </AbsoluteFill>
  );
};
