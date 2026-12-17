import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import type {
  AnimationThumbIcon,
  AnimationThumbMood,
  AnimationThumbVariant,
  AnimationThumbnailConfig,
  AutoAnimationThumbnailProps,
  PlatformName,
} from "./types";

// Unified @zamallrock Violet brand theme across animation thumbnails
const THEME = {
  bgDeep: "#060714",
  primary: "#C084FC",
  primaryDeep: "#8B5CF6",
  secondary: "#22D3EE",
  amber: "#FBBF24",
  slateCard: "#11162A",
  slateBorder: "rgba(192, 132, 252, 0.34)",
  glow: "rgba(192, 132, 252, 0.42)",
  orb: "rgba(139, 92, 246, 0.28)",
  textMain: "#F8FAFC",
} as const;

const getPlatformPadding = (platform: PlatformName | undefined) => {
  switch (platform) {
    case "instagram":
      return { paddingTop: 310, paddingBottom: 335, paddingX: 64 };
    case "tiktok":
      return { paddingTop: 290, paddingBottom: 355, paddingX: 68 };
    case "facebook":
      return { paddingTop: 300, paddingBottom: 345, paddingX: 64 };
    case "youtube":
      return { paddingTop: 280, paddingBottom: 360, paddingX: 64 };
    default:
      return { paddingTop: 300, paddingBottom: 350, paddingX: 64 };
  }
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
      font-family: 'IBM Plex Mono';
      src: url('${staticFile("fonts/IBMPlexMono-600.woff2")}') format('woff2');
      font-weight: 600;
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
  const fontSize = text.length <= 18 ? 114 : text.length <= 26 ? 98 : 84;

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "baseline",
        columnGap: 20,
        rowGap: 6,
        maxWidth: 940,
        textAlign: "center",
      }}
    >
      {words.map((word, idx) => {
        const clean = word.toLowerCase().replace(/[^a-z0-9/]/g, "");
        const isHit = normalized.has(clean);
        return (
          <span
            key={`${word}-${idx}`}
            style={{
              fontFamily: "'Bricolage Grotesque', system-ui, sans-serif",
              fontWeight: 800,
              fontSize,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: isHit ? THEME.primary : THEME.textMain,
              textShadow: isHit
                ? `0 0 40px ${THEME.glow}, 0 8px 28px rgba(0,0,0,0.75)`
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

// Variant 1: Framed real keyframe from the animation episode
const HeroFrameVisual: React.FC<{ imageSrc?: string }> = ({ imageSrc }) => {
  const resolved =
    imageSrc && (imageSrc.startsWith("data:") || imageSrc.startsWith("http"))
      ? imageSrc
      : imageSrc
        ? staticFile(imageSrc)
        : null;

  return (
    <div
      style={{
        position: "relative",
        width: 520,
        height: 520,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 470,
          height: 470,
          borderRadius: 42,
          border: `2px dashed rgba(192, 132, 252, 0.34)`,
          transform: "rotate(-4deg)",
        }}
      />
      <div
        style={{
          position: "relative",
          width: 456,
          height: 456,
          borderRadius: 36,
          overflow: "hidden",
          background: THEME.slateCard,
          border: `4px solid ${THEME.primary}`,
          boxShadow: `0 26px 60px rgba(0, 0, 0, 0.72), 0 0 44px rgba(139, 92, 246, 0.35)`,
          transform: "rotate(2deg)",
        }}
      >
        {resolved ? (
          <Img
            src={resolved}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "center 32%",
            }}
          />
        ) : (
          <svg width="456" height="456" viewBox="0 0 456 456" fill="none">
            <rect width="456" height="456" fill="#131932" />
            <circle cx="228" cy="200" r="96" fill="#8B5CF6" fillOpacity="0.22" stroke="#C084FC" strokeWidth="6" />
            <path d="M204 162 L276 200 L204 238 Z" fill="#F8FAFC" />
            <rect x="96" y="340" width="264" height="16" rx="8" fill="#22D3EE" fillOpacity="0.65" />
          </svg>
        )}
      </div>
    </div>
  );
};

// Variant 2: Expressive 2D kinetic stick-storyteller actor (matches rig2d.js style)
const CharacterActorVisual: React.FC<{ mood: AnimationThumbMood }> = ({ mood }) => {
  const leftArm =
    mood === "surprised"
      ? "M205 268 Q152 232 132 178"
      : mood === "eureka"
        ? "M205 268 Q156 296 146 340"
        : mood === "think"
          ? "M205 268 Q164 295 196 226"
          : "M205 268 Q158 308 148 352";

  const rightArm =
    mood === "surprised"
      ? "M295 268 Q348 232 368 178"
      : mood === "point" || mood === "eureka"
        ? "M295 268 Q344 218 366 154"
        : "M295 268 Q344 306 346 352";

  return (
    <div style={{ position: "relative", width: 520, height: 500, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="500" height="500" viewBox="0 0 500 500" fill="none">
        <circle cx="250" cy="250" r="220" fill="none" stroke={THEME.primary} strokeOpacity="0.24" strokeWidth="2" strokeDasharray="10 14" />
        <circle cx="250" cy="250" r="172" fill={THEME.primaryDeep} fillOpacity="0.14" stroke={THEME.primary} strokeOpacity="0.34" strokeWidth="3" />

        {/* Ground shadow */}
        <ellipse cx="250" cy="436" rx="92" ry="16" fill="#000000" fillOpacity="0.55" />

        {/* Legs */}
        <path d="M228 356 L210 426 L186 426" stroke="#E2E8F0" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M272 356 L290 426 L314 426" stroke="#E2E8F0" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />

        {/* Torso hoodie */}
        <rect x="196" y="242" width="108" height="122" rx="34" fill="#7C3AED" stroke="#0F172A" strokeWidth="10" />
        <rect x="220" y="284" width="60" height="32" rx="10" fill="#0F172A" stroke="#22D3EE" strokeWidth="4" />
        <text x="250" y="307" textAnchor="middle" fill="#F8FAFC" fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" fontSize="20">ZR</text>

        {/* Expressive articulated arms */}
        <path d={leftArm} stroke="#F8FAFC" strokeWidth="14" strokeLinecap="round" />
        <path d={rightArm} stroke="#F8FAFC" strokeWidth="14" strokeLinecap="round" />

        {/* Head */}
        <circle cx="250" cy="176" r="64" fill="#F8FAFC" stroke="#0F172A" strokeWidth="10" />

        {/* Facial expression */}
        {mood === "surprised" && (
          <>
            <circle cx="228" cy="168" r="10" fill="#0F172A" />
            <circle cx="272" cy="168" r="10" fill="#0F172A" />
            <ellipse cx="250" cy="202" rx="14" ry="18" fill="#0F172A" />
            <path d="M156 122 L178 140 M344 122 L322 140" stroke={THEME.amber} strokeWidth="7" strokeLinecap="round" />
          </>
        )}
        {mood === "think" && (
          <>
            <circle cx="228" cy="170" r="8" fill="#0F172A" />
            <circle cx="272" cy="166" r="8" fill="#0F172A" />
            <path d="M214 150 L242 154 M258 148 L286 142" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
            <path d="M236 202 Q250 196 266 202" stroke="#0F172A" strokeWidth="7" strokeLinecap="round" />
            <circle cx="352" cy="116" r="28" fill="#1E1B4B" stroke={THEME.primary} strokeWidth="5" />
            <text x="352" y="127" textAnchor="middle" fill={THEME.amber} fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" fontSize="34">?</text>
          </>
        )}
        {(mood === "point" || mood === "eureka") && (
          <>
            <path d="M216 170 Q228 156 240 170" stroke="#0F172A" strokeWidth="7" strokeLinecap="round" />
            <circle cx="272" cy="168" r="9" fill="#0F172A" />
            <path d="M232 196 Q250 214 268 196" stroke="#0F172A" strokeWidth="7" strokeLinecap="round" />
            <circle cx="372" cy="122" r="24" fill={THEME.amber} />
            <path d="M372 80 L372 64 M412 122 L428 122 M400 94 L412 82" stroke={THEME.amber} strokeWidth="6" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
};

// Variant 3: Bold editorial vector emblem matching the episode topic
const EditorialIconVisual: React.FC<{ icon: AnimationThumbIcon }> = ({ icon }) => {
  return (
    <div style={{ position: "relative", width: 520, height: 500, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="480" height="480" viewBox="0 0 480 480" fill="none">
        <circle cx="240" cy="240" r="208" fill="none" stroke={THEME.primary} strokeOpacity="0.25" strokeWidth="2" strokeDasharray="10 14" />
        <rect x="86" y="86" width="308" height="308" rx="68" fill="#12172D" stroke={THEME.primary} strokeWidth="5" />

        {icon === "brain" && (
          <g stroke="#F8FAFC" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
            <path d="M240 156 C204 156 176 184 176 220 C162 232 162 260 180 274 C180 306 206 328 240 328" fill="#8B5CF6" fillOpacity="0.28" />
            <path d="M240 156 C276 156 304 184 304 220 C318 232 318 260 300 274 C300 306 274 328 240 328" fill="#22D3EE" fillOpacity="0.24" />
            <line x1="240" y1="158" x2="240" y2="326" />
            <path d="M204 216 Q220 206 232 220 M276 216 Q260 206 248 220 M202 270 Q222 258 232 272" stroke={THEME.amber} strokeWidth="8" />
          </g>
        )}
        {icon === "clock" && (
          <g>
            <circle cx="240" cy="246" r="96" fill="#8B5CF6" fillOpacity="0.22" stroke="#F8FAFC" strokeWidth="10" />
            <path d="M240 186 L240 246 L286 268" stroke={THEME.amber} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="240" cy="246" r="10" fill="#22D3EE" />
            <path d="M210 132 L270 132" stroke="#22D3EE" strokeWidth="10" strokeLinecap="round" />
          </g>
        )}
        {icon === "rocket" && (
          <g stroke="#F8FAFC" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
            <path d="M240 138 C282 170 292 224 282 288 L198 288 C188 224 198 170 240 138 Z" fill="#8B5CF6" fillOpacity="0.34" />
            <circle cx="240" cy="218" r="24" fill="#22D3EE" />
            <path d="M198 256 L164 294 L198 294 M282 256 L316 294 L282 294" fill="#C084FC" />
            <path d="M220 302 L240 348 L260 302" stroke={THEME.amber} fill={THEME.amber} />
          </g>
        )}
        {icon === "target" && (
          <g>
            <circle cx="240" cy="240" r="102" stroke="#F8FAFC" strokeWidth="10" fill="#8B5CF6" fillOpacity="0.16" />
            <circle cx="240" cy="240" r="64" stroke="#22D3EE" strokeWidth="10" />
            <circle cx="240" cy="240" r="24" fill={THEME.amber} />
            <path d="M326 154 L250 230" stroke={THEME.primary} strokeWidth="12" strokeLinecap="round" />
          </g>
        )}
        {icon === "money" && (
          <g>
            <circle cx="240" cy="240" r="98" fill={THEME.amber} fillOpacity="0.2" stroke={THEME.amber} strokeWidth="10" />
            <text x="240" y="266" textAnchor="middle" fill="#F8FAFC" fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" fontSize="92">Rp</text>
          </g>
        )}
        {icon === "bulb" && (
          <g stroke="#F8FAFC" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
            <path d="M240 144 C194 144 166 178 166 216 C166 248 188 268 202 288 L278 288 C292 268 314 248 314 216 C314 178 286 144 240 144 Z" fill={THEME.amber} fillOpacity="0.28" />
            <line x1="208" y1="312" x2="272" y2="312" stroke="#22D3EE" />
            <line x1="218" y1="334" x2="262" y2="334" stroke="#22D3EE" />
          </g>
        )}
      </svg>
    </div>
  );
};

export const AutoAnimationThumbnail: React.FC<AutoAnimationThumbnailProps> = ({ episode }) => {
  const cfg: AnimationThumbnailConfig = episode.thumbnail || {};
  const variant: AnimationThumbVariant = cfg.variant || "character";
  const kicker = (cfg.kicker || episode.hook_badge || "ZR ANIMATION").toUpperCase();
  const headline = cfg.headline || episode.topic || "Kenapa Otak Susah Fokus?";
  const highlightWords = cfg.highlight_words || [];
  const pad = getPlatformPadding(cfg.platform);

  return (
    <AbsoluteFill style={{ backgroundColor: THEME.bgDeep, overflow: "hidden" }}>
      <FontStyles />

      {/* Unified @zamallrock Violet depth aura */}
      <AbsoluteFill
        style={{
          background: `
            radial-gradient(circle at 50% 42%, ${THEME.orb} 0%, transparent 48%),
            radial-gradient(circle at 18% 18%, rgba(139, 92, 246, 0.34) 0%, transparent 46%),
            radial-gradient(circle at 84% 80%, rgba(192, 132, 252, 0.22) 0%, transparent 46%)
          `,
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
        }}
      >
        {/* Clean category label */}
        <div
          style={{
            padding: "12px 28px",
            borderRadius: 14,
            background: "rgba(15, 23, 42, 0.84)",
            border: `2px solid ${THEME.slateBorder}`,
          }}
        >
          <span
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontWeight: 600,
              fontSize: 23,
              letterSpacing: "0.14em",
              color: THEME.primary,
            }}
          >
            {kicker}
          </span>
        </div>

        {/* Center visual hero according to chosen variant */}
        {variant === "hero-frame" && <HeroFrameVisual imageSrc={cfg.hero_image} />}
        {variant === "character" && <CharacterActorVisual mood={cfg.mood || "think"} />}
        {variant === "icon-scene" && <EditorialIconVisual icon={cfg.icon || "brain"} />}

        {/* Title block */}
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
            }}
          />
          <HeroTitle text={headline} highlightWords={highlightWords} />
        </div>

        {/* Compact @zamallrock glass pill watermark */}
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", paddingTop: 10 }}>
          <Img
            src={staticFile("credit/badge-zamallrock-glass.png")}
            style={{ width: 214, opacity: 0.95 }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
