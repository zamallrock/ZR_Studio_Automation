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
          <svg width="456" height="456" viewBox="0 0 456 456" fill="none" aria-hidden="true" focusable="false">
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

// Variant 2: Expressive 2D cartoon storyteller actor with natural integrated hoodie (matches rig2d.js)
const CharacterActorVisual: React.FC<{ mood: AnimationThumbMood }> = ({ mood }) => {
  const leftArm =
    mood === "surprised"
      ? "M206 266 Q152 232 134 182"
      : mood === "eureka"
        ? "M206 266 Q158 296 148 338"
        : mood === "think"
          ? "M206 266 Q162 296 196 226"
          : "M206 266 Q160 306 150 348";

  const rightArm =
    mood === "surprised"
      ? "M294 266 Q348 232 366 182"
      : mood === "point" || mood === "eureka"
        ? "M294 266 Q344 218 366 158"
        : "M294 266 Q342 306 346 348";

  const leftHand =
    mood === "surprised"
      ? { cx: 134, cy: 182 }
      : mood === "eureka"
        ? { cx: 148, cy: 338 }
        : mood === "think"
          ? { cx: 196, cy: 226 }
          : { cx: 150, cy: 348 };

  const rightHand =
    mood === "surprised"
      ? { cx: 366, cy: 182 }
      : mood === "point" || mood === "eureka"
        ? { cx: 366, cy: 158 }
        : { cx: 346, cy: 348 };

  const leftCuff =
    mood === "surprised"
      ? { x: 139, y: 196, rot: -68 }
      : mood === "eureka"
        ? { x: 154, y: 325, rot: 74 }
        : mood === "think"
          ? { x: 189, y: 240, rot: -64 }
          : { x: 156, y: 336, rot: 72 };

  const rightCuff =
    mood === "surprised"
      ? { x: 361, y: 196, rot: 68 }
      : mood === "point" || mood === "eureka"
        ? { x: 359, y: 172, rot: 62 }
        : { x: 343, y: 336, rot: -78 };

  const hoodieTorsoPath =
    "M198 258 C214 238, 286 238, 302 258 C312 282, 310 326, 298 358 Q250 370 202 358 C190 326, 188 282, 198 258 Z";

  return (
    <div style={{ position: "relative", width: 520, height: 500, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="500" height="500" viewBox="0 0 500 500" fill="none" aria-hidden="true" focusable="false">
        <circle cx="250" cy="250" r="220" fill="none" stroke={THEME.primary} strokeOpacity="0.24" strokeWidth="2" strokeDasharray="10 14" />
        <circle cx="250" cy="250" r="172" fill={THEME.primaryDeep} fillOpacity="0.14" stroke={THEME.primary} strokeOpacity="0.34" strokeWidth="3" />

        {/* Ground shadow */}
        <ellipse cx="250" cy="436" rx="92" ry="16" fill="#000000" fillOpacity="0.55" />

        {/* Slate-indigo joggers + sneakers matching zr_hoodie */}
        <path d="M228 356 L212 424" stroke="#0F172A" strokeWidth="26" strokeLinecap="round" />
        <path d="M228 356 L212 424" stroke="#2A3750" strokeWidth="15" strokeLinecap="round" />
        <path d="M272 356 L288 424" stroke="#0F172A" strokeWidth="26" strokeLinecap="round" />
        <path d="M272 356 L288 424" stroke="#2A3750" strokeWidth="15" strokeLinecap="round" />
        <ellipse cx="198" cy="426" rx="22" ry="10" fill="#F8FAFC" stroke="#0F172A" strokeWidth="6" />
        <path d="M178 430 Q198 434 218 430" stroke="#9635DA" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="302" cy="426" rx="22" ry="10" fill="#F8FAFC" stroke="#0F172A" strokeWidth="6" />
        <path d="M282 430 Q302 434 322 430" stroke="#9635DA" strokeWidth="4" strokeLinecap="round" />

        {/* Bunched back hood drape tucked behind neck & shoulders */}
        <path
          d="M202 260 C196 232, 224 218, 250 225 C276 218, 304 232, 298 260 Q250 272 202 260 Z"
          fill="#5B21B6"
          stroke="#0F172A"
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path d="M218 242 Q250 232 282 242" stroke="#0F172A" strokeOpacity="0.28" strokeWidth="3.5" strokeLinecap="round" />

        {/* Matching purple hoodie sleeves behind shoulder blend caps */}
        <path d={leftArm} stroke="#0F172A" strokeWidth="26" strokeLinecap="round" />
        <path d={leftArm} stroke="#7C3AED" strokeWidth="15" strokeLinecap="round" />
        <path d={rightArm} stroke="#0F172A" strokeWidth="26" strokeLinecap="round" />
        <path d={rightArm} stroke="#7C3AED" strokeWidth="15" strokeLinecap="round" />

        {/* Ribbed wrist cuffs */}
        <g transform={`translate(${leftCuff.x}, ${leftCuff.y}) rotate(${leftCuff.rot})`}>
          <rect x="-6" y="-10" width="12" height="20" rx="4" fill="#5B21B6" stroke="#0F172A" strokeWidth="4" />
        </g>
        <g transform={`translate(${rightCuff.x}, ${rightCuff.y}) rotate(${rightCuff.rot})`}>
          <rect x="-6" y="-10" width="12" height="20" rx="4" fill="#5B21B6" stroke="#0F172A" strokeWidth="4" />
        </g>

        {/* Organic hoodie torso with clipped shading, curved hem, kangaroo pocket & subtle left-chest ZR */}
        <defs>
          <clipPath id="zr-anim-hoodie-clip">
            <path d={hoodieTorsoPath} />
          </clipPath>
          <clipPath id="zr-anim-head-clip">
            <ellipse cx="250" cy="176" rx="64" ry="59" />
          </clipPath>
          <linearGradient id="zr-anim-fleece-sheen" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path d={hoodieTorsoPath} fill="#7C3AED" />
        <g clipPath="url(#zr-anim-hoodie-clip)">
          <rect x="180" y="230" width="140" height="150" fill="url(#zr-anim-fleece-sheen)" />
          {/* Curved cel-shade shadow crescent along left side */}
          <path d="M180 232 L228 232 C214 276, 214 322, 232 374 L180 374 Z" fill="#4C1D95" fillOpacity="0.42" />
          {/* Ribbed bottom waistband hem following torso curve */}
          <path d="M186 338 Q250 350 314 338 L314 378 L186 378 Z" fill="#5B21B6" fillOpacity="0.58" />
          <path d="M192 338 Q250 350 308 338" stroke="#0F172A" strokeOpacity="0.28" strokeWidth="2.8" fill="none" />
          <line x1="218" y1="344" x2="216" y2="360" stroke="#0F172A" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
          <line x1="242" y1="347" x2="241" y2="364" stroke="#0F172A" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
          <line x1="266" y1="347" x2="267" y2="364" stroke="#0F172A" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
          <line x1="286" y1="343" x2="288" y2="360" stroke="#0F172A" strokeOpacity="0.2" strokeWidth="2" strokeLinecap="round" />
          {/* Soft integrated kangaroo pocket (subtle fill + recessed side openings) */}
          <path
            d="M212 340 Q218 318 228 310 Q250 306 272 310 Q282 318 288 340 Q250 347 212 340 Z"
            fill="#0F172A"
            fillOpacity="0.16"
          />
          <path d="M228 310 Q250 306 272 310" stroke="#0F172A" strokeOpacity="0.24" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M226 312 Q217 321 212 339" stroke="#0F172A" strokeOpacity="0.34" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M274 312 Q283 321 288 339" stroke="#0F172A" strokeOpacity="0.34" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          {/* Subtle single diagonal bend fold */}
          <path d="M266 294 Q282 302 296 292" stroke="#0F172A" strokeOpacity="0.2" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          {/* Subtle small left-chest tonal ZR monogram (clear of drawstrings) */}
          <text x="277" y="291" textAnchor="middle" fill="#0F172A" fillOpacity="0.16" fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" fontSize="13.5" letterSpacing="0.8">ZR</text>
          <text x="277" y="289.5" textAnchor="middle" fill="#E9D5FF" fillOpacity="0.58" fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" fontSize="13.5" letterSpacing="0.8">ZR</text>
        </g>
        <path d={hoodieTorsoPath} fill="none" stroke="#0F172A" strokeWidth="9" strokeLinejoin="round" />

        {/* Seamless shoulder blend caps remove hard outline slicing into hoodie torso */}
        <circle cx="204" cy="264" r="10.5" fill="#7C3AED" />
        <circle cx="296" cy="264" r="10.5" fill="#7C3AED" />
        <path d="M196 278 Q206 272 212 282" stroke="#0F172A" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" fill="none" />
        <path d="M304 278 Q294 272 288 282" stroke="#0F172A" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" fill="none" />

        {/* Overlapping soft collar wrap & short curved cotton drawstrings */}
        <path
          d="M222 246 Q250 266 278 246 Q250 256 222 246 Z"
          fill="#6D28D9"
          stroke="#0F172A"
          strokeOpacity="0.38"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <circle cx="241" cy="256" r="2.6" fill="#0F172A" fillOpacity="0.45" />
        <circle cx="259" cy="256" r="2.6" fill="#0F172A" fillOpacity="0.45" />
        <path d="M241 257 Q239 267 240 274" stroke="#0F172A" strokeOpacity="0.24" strokeWidth="4.2" strokeLinecap="round" fill="none" />
        <path d="M241 256 Q239 266 240 273" stroke="#E9D5FF" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <path d="M259 257 Q261 269 260 278" stroke="#0F172A" strokeOpacity="0.24" strokeWidth="4.2" strokeLinecap="round" fill="none" />
        <path d="M259 256 Q261 268 260 277" stroke="#E9D5FF" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        <rect x="238.5" y="272" width="3.2" height="5" rx="1.2" fill="#C4B5FD" />
        <rect x="258.4" y="276" width="3.2" height="5" rx="1.2" fill="#C4B5FD" />

        {/* Warm peach cartoon hands with thumb silhouettes at sleeve ends */}
        <g transform={`translate(${leftHand.cx}, ${leftHand.cy})`}>
          <ellipse cx="0" cy="0" rx="12" ry="10.5" fill="#F6D5B8" stroke="#0F172A" strokeWidth="5.5" />
          <ellipse cx="6" cy="-7" rx="5" ry="6.5" fill="#F6D5B8" stroke="#0F172A" strokeWidth="4.5" transform="rotate(-22 6 -7)" />
        </g>
        <g transform={`translate(${rightHand.cx}, ${rightHand.cy})`}>
          <ellipse cx="0" cy="0" rx="12" ry="10.5" fill="#F6D5B8" stroke="#0F172A" strokeWidth="5.5" />
          {mood === "point" || mood === "eureka" ? (
            <rect x="-4" y="-22" width="8.5" height="16" rx="4.2" fill="#F6D5B8" stroke="#0F172A" strokeWidth="4.5" />
          ) : (
            <ellipse cx="-6" cy="-7" rx="5" ry="6.5" fill="#F6D5B8" stroke="#0F172A" strokeWidth="4.5" transform="rotate(22 -6 -7)" />
          )}
        </g>

        {/* Warm skin side ear matching CHARACTER_LOOKS.zr_hoodie */}
        <ellipse cx="188" cy="182" rx="11" ry="14" fill="#E8C2A2" stroke="#0F172A" strokeWidth="6" transform="rotate(-10 188 182)" />

        {/* Neck bridge */}
        <rect x="238" y="224" width="24" height="24" rx="10" fill="#E8C2A2" />

        {/* Head base with clipped cheek cel-shade & inner rim highlight */}
        <ellipse cx="250" cy="176" rx="64" ry="59" fill="#F6D5B8" />
        <g clipPath="url(#zr-anim-head-clip)">
          <ellipse cx="192" cy="184" rx="34" ry="60" fill="#0F172A" fillOpacity="0.08" />
          <ellipse cx="250" cy="176" rx="61" ry="56" fill="none" stroke="#FFD9A0" strokeOpacity="0.52" strokeWidth="4.5" strokeDasharray="135 280" strokeDashoffset="-12" />
        </g>
        <ellipse cx="250" cy="176" rx="64" ry="59" fill="none" stroke="#0F172A" strokeWidth="8.5" />

        {/* Spiky dark indigo hair matching zr_hoodie with crisp violet crown rim */}
        <path
          d="M184 174 C180 120, 212 104, 224 112 L242 92 L262 110 L286 96 L296 120 C318 134, 318 158, 314 170 C294 146, 276 154, 264 148 C250 132, 232 146, 222 152 C206 144, 192 158, 184 174 Z"
          fill="#261E3D"
          stroke="#0F172A"
          strokeWidth="6.5"
          strokeLinejoin="round"
        />
        <path
          d="M190 144 C198 118, 218 108, 224 112 L242 92 L262 110 L286 96 L296 120 C308 130, 312 146, 312 156"
          fill="none"
          stroke="#C084FC"
          strokeOpacity="0.62"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M216 128 Q246 116 274 126" fill="none" stroke="#D8B4FE" strokeOpacity="0.48" strokeWidth="4" strokeLinecap="round" />

        {/* Warm rosy cheeks */}
        <ellipse cx="218" cy="194" rx="11" ry="6.2" fill="#F472B6" fillOpacity="0.28" />
        <ellipse cx="282" cy="194" rx="11" ry="6.2" fill="#F472B6" fillOpacity="0.28" />

        {/* Subtle 3/4 nose shadow hint */}
        <path d="M251 182 Q256 186 253 190" fill="none" stroke="#0F172A" strokeOpacity="0.24" strokeWidth="3.2" strokeLinecap="round" />

        {/* Facial expression */}
        {mood === "surprised" && (
          <>
            <path d="M212 152 Q226 142 240 150" fill="none" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M262 150 Q276 142 290 152" fill="none" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
            <ellipse cx="228" cy="172" rx="11" ry="13" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3.5" />
            <ellipse cx="274" cy="172" rx="11" ry="13" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3.5" />
            <circle cx="229" cy="172" r="4.5" fill="#0F172A" />
            <circle cx="275" cy="172" r="4.5" fill="#0F172A" />
            <circle cx="227.5" cy="169.5" r="1.8" fill="#FFFFFF" />
            <circle cx="273.5" cy="169.5" r="1.8" fill="#FFFFFF" />
            <ellipse cx="251" cy="204" rx="11" ry="14" fill="#2D0A1A" stroke="#0F172A" strokeWidth="4.5" />
            <rect x="244" y="193" width="14" height="5" rx="1.5" fill="#F8FAFC" />
            <ellipse cx="251" cy="212" rx="7" ry="4" fill="#FB7185" />
            <path d="M156 122 L178 140 M344 122 L322 140" stroke={THEME.amber} strokeWidth="7" strokeLinecap="round" />
          </>
        )}
        {mood === "think" && (
          <>
            <path d="M214 156 Q228 152 242 158" fill="none" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M260 152 Q274 140 290 148" fill="none" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
            <ellipse cx="228" cy="174" rx="10" ry="10.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3.5" />
            <ellipse cx="274" cy="172" rx="10" ry="10.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3.5" />
            <circle cx="231" cy="172" r="5.5" fill="#0F172A" />
            <circle cx="277" cy="170" r="5.5" fill="#0F172A" />
            <circle cx="229" cy="170" r="2.1" fill="#FFFFFF" />
            <circle cx="275" cy="168" r="2.1" fill="#FFFFFF" />
            <path d="M238 205 Q251 200 266 203" fill="none" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="352" cy="116" r="28" fill="#1E1B4B" stroke={THEME.primary} strokeWidth="5" />
            <text x="352" y="127" textAnchor="middle" fill={THEME.amber} fontFamily="'Bricolage Grotesque', sans-serif" fontWeight="800" fontSize="34">?</text>
          </>
        )}
        {(mood === "point" || mood === "eureka") && (
          <>
            <path d="M213 153 Q227 143 241 151" fill="none" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M261 151 Q275 143 289 153" fill="none" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M217 175 Q229 162 241 175" fill="none" stroke="#0F172A" strokeWidth="5.8" strokeLinecap="round" />
            <ellipse cx="274" cy="173" rx="10.5" ry="11" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3.5" />
            <circle cx="276" cy="173" r="5.8" fill="#0F172A" />
            <circle cx="273.5" cy="170.5" r="2.2" fill="#FFFFFF" />
            <circle cx="278" cy="175.2" r="1.1" fill="#FFFFFF" />
            <path d="M234 198 Q251 217 268 198 Z" fill="#3B071E" stroke="#0F172A" strokeWidth="4.8" strokeLinejoin="round" />
            <path d="M240 201 L262 201 L260 205 L242 205 Z" fill="#FFFFFF" />
            <ellipse cx="251" cy="209.5" rx="7.5" ry="4" fill="#FB7185" />
            <circle cx="372" cy="122" r="24" fill={THEME.amber} stroke="#0F172A" strokeWidth="4.5" />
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
      <svg width="480" height="480" viewBox="0 0 480 480" fill="none" aria-hidden="true" focusable="false">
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
