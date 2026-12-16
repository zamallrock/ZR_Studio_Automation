import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { RobotMood, RobotZRAnimated } from "./motion/RobotZRAnimated";
import { AutoVideoProps, PlatformName, ThumbnailConfig } from "./types";

// Unified single-brand @zamallrock thumbnail palette (consistent Violet across all posts & platforms)
const THEME = {
  bgDeep: "#060714",
  primary: "#C084FC",
  primaryDeep: "#8B5CF6",
  secondary: "#22D3EE",
  amber: "#FBBF24",
  glow: "rgba(192, 132, 252, 0.46)",
  orb: "rgba(139, 92, 246, 0.30)",
  textMain: "#F8FAFC",
} as const;

const getPlatformPadding = (platform: PlatformName | undefined) => {
  switch (platform) {
    case "instagram":
      return { paddingTop: 315, paddingBottom: 340, paddingX: 64 };
    case "tiktok":
      return { paddingTop: 295, paddingBottom: 360, paddingX: 68 };
    case "facebook":
      return { paddingTop: 305, paddingBottom: 350, paddingX: 64 };
    case "youtube":
      return { paddingTop: 280, paddingBottom: 365, paddingX: 64 };
    default:
      return { paddingTop: 305, paddingBottom: 355, paddingX: 64 };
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
  const fontSize = text.length <= 18 ? 118 : text.length <= 26 ? 104 : 92;

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "baseline",
        gap: "10px 22px",
        textAlign: "center",
        fontFamily: "'Bricolage Grotesque', sans-serif",
        fontSize,
        fontWeight: 800,
        lineHeight: 1.03,
        letterSpacing: "-0.03em",
        maxWidth: 940,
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
                ? `0 0 44px ${THEME.glow}, 0 8px 28px rgba(0,0,0,0.75)`
                : "0 8px 28px rgba(0,0,0,0.75)",
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

export const AutoThumbnail: React.FC<AutoVideoProps> = ({ episode }) => {
  const firstScene = episode.scenes?.[0];
  const cfg: ThumbnailConfig = episode.thumbnail || {};

  const kicker = (cfg.kicker || episode.hook_badge || "AI UPDATE").toUpperCase();
  const headline = cfg.headline || firstScene?.headline || episode.topic || "AI Agent Terbaru";
  const highlightWords = cfg.highlight_words || firstScene?.highlight_words || [];
  const robotMood: RobotMood = cfg.robot_mood || "starry";
  const pad = getPlatformPadding(cfg.platform);

  return (
    <AbsoluteFill style={{ backgroundColor: THEME.bgDeep, overflow: "hidden" }}>
      <ThumbnailFontStyles />

      {/* Consistent Studio Violet Aurora */}
      <AbsoluteFill
        style={{
          background: `
            radial-gradient(circle at 50% 42%, ${THEME.orb} 0%, transparent 48%),
            radial-gradient(circle at 18% 18%, rgba(139, 92, 246, 0.36) 0%, transparent 46%),
            radial-gradient(circle at 84% 80%, rgba(192, 132, 252, 0.22) 0%, transparent 46%)
          `,
        }}
      />

      {/* Subtle Technical Dot Grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "radial-gradient(rgba(148, 163, 184, 0.22) 1.5px, transparent 1.5px)",
          backgroundSize: "38px 38px",
          opacity: 0.32,
        }}
      />

      {/* Universal Grid-Safe Hero Layout: Kicker + Big Robot ZR + Giant Bold Title + @zamallrock */}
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
        }}
      >
        {/* Minimal Top Kicker Pill */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            padding: "11px 28px",
            borderRadius: 999,
            background: "rgba(15, 23, 42, 0.88)",
            border: `1.5px solid ${THEME.primary}88`,
            boxShadow: `0 0 30px ${THEME.primary}33`,
          }}
        >
          <div
            style={{
              width: 11,
              height: 11,
              borderRadius: 999,
              background: THEME.primary,
              boxShadow: `0 0 12px ${THEME.primary}`,
            }}
          />
          <span
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 23,
              fontWeight: 600,
              letterSpacing: 2.4,
              color: THEME.primary,
            }}
          >
            {kicker}
          </span>
        </div>

        {/* Hero Centerpiece: Big Expressive Robot ZR with Subtle Orbital Halo */}
        <div
          style={{
            position: "relative",
            width: 540,
            height: 540,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              width: 520,
              height: 520,
              borderRadius: 999,
              background: `radial-gradient(circle, ${THEME.glow} 0%, rgba(139, 92, 246, 0.14) 48%, transparent 72%)`,
            }}
          />

          <svg
            width="540"
            height="540"
            viewBox="0 0 540 540"
            style={{ position: "absolute", inset: 0 }}
          >
            <circle
              cx="270"
              cy="270"
              r="242"
              fill="none"
              stroke={THEME.primary}
              strokeOpacity="0.34"
              strokeWidth="2.5"
              strokeDasharray="16 14"
            />
            <circle
              cx="270"
              cy="270"
              r="204"
              fill="none"
              stroke={THEME.primaryDeep}
              strokeOpacity="0.30"
              strokeWidth="2"
              strokeDasharray="8 12"
            />
            <circle cx="442" cy="100" r="8" fill={THEME.primary} />
            <circle cx="102" cy="418" r="6" fill={THEME.secondary} />
            <circle cx="468" cy="364" r="5" fill={THEME.amber} />
          </svg>

          <div
            style={{
              position: "relative",
              zIndex: 5,
              filter: "drop-shadow(0 28px 46px rgba(0, 0, 0, 0.72))",
            }}
          >
            <RobotZRAnimated
              size={485}
              withAppTile={false}
              playEntrance={false}
              idPrefix="thumb_hero_zr"
              mood={robotMood}
              showHands
              lookX={0}
              lookY={0.08}
            />
          </div>
        </div>

        {/* Giant High-CTR Title + Subtle Violet Accent Bar */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 24,
            width: "100%",
          }}
        >
          <div
            style={{
              width: 190,
              height: 6,
              borderRadius: 999,
              background: `linear-gradient(90deg, ${THEME.primaryDeep} 0%, ${THEME.primary} 55%, ${THEME.secondary} 100%)`,
              boxShadow: `0 0 22px ${THEME.glow}`,
            }}
          />

          <HeroTitle text={headline} highlightWords={highlightWords} />
        </div>

        {/* Clean Grid-Safe @zamallrock Watermark */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            paddingTop: 12,
          }}
        >
          <Img
            src={staticFile("credit/badge-zamallrock-glass.png")}
            style={{ width: 214, opacity: 0.95 }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
