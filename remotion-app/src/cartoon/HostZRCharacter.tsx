import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

export type HostZRExpression =
  | "happy"
  | "smug"
  | "laugh"
  | "wink"
  | "thinking"
  | "shocked";

export type HostZRPose = "idle" | "pointUp" | "handsUp" | "holdMic";

export interface HostZRCharacterProps {
  expression?: HostZRExpression;
  pose?: HostZRPose;
  scale?: number;
  seedOffset?: number;
  /** Adds playful non-zero head tilt & mood emotes (great for AutoThumbnail stills & lively intro) */
  expressiveTilt?: boolean;
}

const INK = "#1C1917";

const getBaseTilt = (expression: HostZRExpression): number => {
  switch (expression) {
    case "wink":
      return 8.5;
    case "laugh":
      return -7.5;
    case "shocked":
      return -6.0;
    case "thinking":
      return 10.5;
    case "smug":
      return -5.0;
    default:
      return -3.5;
  }
};

/**
 * Official Host & Storyteller of @zamallrock: ZR
 * Thick-Ink 2D Cartoon chibi with Violet-Cyan hoodie, ZR chest badge, thin glasses, headset, and mic.
 */
export const HostZRCharacter: React.FC<HostZRCharacterProps> = ({
  expression = "happy",
  pose = "holdMic",
  scale = 1,
  seedOffset = 0,
  expressiveTilt = false,
}) => {
  const frame = useCurrentFrame();
  const f = frame + seedOffset;
  const phase = (f / 42) * Math.PI * 2;

  const breathY = Math.sin(phase) * 3.5;
  const squashX = 1 + Math.sin(phase) * 0.018;
  const squashY = 1 - Math.sin(phase) * 0.018;
  const baseTilt = expressiveTilt ? getBaseTilt(expression) : 0;
  const headTilt = baseTilt + Math.sin(phase * 0.5) * 3.0;
  const armWave = Math.sin(phase * 1.4) * 7;

  const blinkCycle = f % 74;
  const isBlinking =
    (expression === "happy" || expression === "thinking") &&
    blinkCycle >= 66 &&
    blinkCycle <= 70;

  const sweatSlide = interpolate(f % 36, [0, 35], [0, 12], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sweatOpacity = expressiveTilt
    ? 1
    : interpolate(f % 36, [0, 6, 28, 35], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  const leftArmAngle = pose === "handsUp" ? 132 + armWave : 15 + armWave * 0.4;
  const rightArmAngle =
    pose === "handsUp"
      ? -132 - armWave
      : pose === "pointUp"
        ? -130 + armWave * 0.5
        : pose === "holdMic"
          ? -46 + armWave * 0.45
          : -15 - armWave * 0.4;

  const renderGlasses = () => (
    <g>
      <rect x="114" y="104" width="42" height="34" rx="10" fill="#22D3EE" fillOpacity="0.14" stroke={INK} strokeWidth="4.5" />
      <rect x="164" y="104" width="42" height="34" rx="10" fill="#22D3EE" fillOpacity="0.14" stroke={INK} strokeWidth="4.5" />
      <line x1="156" y1="120" x2="164" y2="120" stroke={INK} strokeWidth="4.5" />
    </g>
  );

  const renderFace = () => {
    if (expression === "shocked") {
      return (
        <g>
          <circle cx="135" cy="121" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
          <circle cx="185" cy="121" r="14" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
          <circle cx="137" cy="121" r="5.5" fill={INK} />
          <circle cx="183" cy="121" r="5.5" fill={INK} />
          {renderGlasses()}
          <path d="M 118 93 Q 135 83 152 92" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M 168 92 Q 185 83 202 93" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
          <ellipse cx="160" cy="156" rx="13" ry="15" fill="#450A0A" stroke={INK} strokeWidth="5" />
          {/* Blue comic sweat drop */}
          <path
            d="M 212 72 C 212 72, 223 89, 223 97 A 11 11 0 1 1 201 97 C 201 89, 212 72, 212 72 Z"
            fill="#60A5FA"
            stroke={INK}
            strokeWidth="4"
            opacity={sweatOpacity}
            transform={`translate(0 ${sweatSlide.toFixed(1)})`}
          />
        </g>
      );
    }

    if (expression === "wink") {
      return (
        <g>
          {/* Left shiny eye */}
          <circle cx="135" cy="121" r="10.5" fill={INK} />
          <circle cx="132" cy="117" r="3.6" fill="#FFFFFF" />
          {/* Right cheeky wink arc */}
          <path d="M 171 124 Q 185 110 199 124" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
          {renderGlasses()}
          <path d="M 118 94 Q 135 86 152 94" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M 168 96 Q 185 90 202 96" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
          <ellipse cx="114" cy="144" rx="11" ry="5.5" fill="#FB7185" opacity="0.48" />
          <ellipse cx="206" cy="144" rx="11" ry="5.5" fill="#FB7185" opacity="0.48" />
          {/* Cheeky :P tongue-out smile */}
          <path d="M 138 148 Q 160 166 182 148" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M 164 156 C 164 174, 180 174, 180 155 Z" fill="#FB7185" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        </g>
      );
    }

    if (expression === "laugh" || expression === "smug") {
      return (
        <g>
          <path d="M 122 124 Q 136 108 150 124" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M 170 124 Q 184 108 198 124" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
          {renderGlasses()}
          <ellipse cx="114" cy="144" rx="10" ry="5" fill="#FB7185" opacity="0.44" />
          <ellipse cx="206" cy="144" rx="10" ry="5" fill="#FB7185" opacity="0.44" />
          {expression === "laugh" ? (
            <g>
              <path d="M 138 146 Q 160 150 182 146 C 180 170, 140 170, 138 146 Z" fill="#7F1D1D" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
              <ellipse cx="160" cy="162" rx="12" ry="6" fill="#FB7185" />
            </g>
          ) : (
            <path d="M 140 152 Q 160 164 180 148" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
          )}
        </g>
      );
    }

    return (
      <g>
        {isBlinking ? (
          <>
            <line x1="124" y1="122" x2="148" y2="122" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <line x1="172" y1="122" x2="196" y2="122" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="136" cy="122" r="9.5" fill={INK} />
            <circle cx="184" cy="122" r="9.5" fill={INK} />
            <circle cx="133" cy="119" r="3.2" fill="#FFFFFF" />
            <circle cx="181" cy="119" r="3.2" fill="#FFFFFF" />
          </>
        )}
        {renderGlasses()}
        <path
          d={expression === "thinking" ? "M 118 96 L 152 100" : "M 118 96 Q 136 88 152 95"}
          stroke={INK}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={expression === "thinking" ? "M 168 91 Q 184 81 202 91" : "M 168 95 Q 184 88 202 96"}
          stroke={INK}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse cx="114" cy="144" rx="10" ry="5" fill="#FB7185" opacity="0.35" />
        <ellipse cx="206" cy="144" rx="10" ry="5" fill="#FB7185" opacity="0.35" />
        <path
          d={expression === "thinking" ? "M 146 154 Q 160 149 174 155" : "M 140 150 Q 160 168 180 150"}
          fill="none"
          stroke={INK}
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
    );
  };

  const renderEmotes = () => {
    if (!expressiveTilt) return null;
    if (expression === "thinking") {
      return (
        <g transform="translate(268 62) rotate(10)">
          <circle cx="0" cy="0" r="24" fill="#1E1B4B" stroke="#C084FC" strokeWidth="4" />
          <text x="0" y="10" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="30" fontWeight="900" fill="#FBBF24">?</text>
        </g>
      );
    }
    if (expression === "wink") {
      return (
        <g>
          <path d="M 262 56 C 262 46, 278 46, 278 56 C 278 66, 262 76, 262 76 C 262 76, 246 66, 246 56 C 246 46, 262 46, 262 56 Z" fill="#F472B6" stroke={INK} strokeWidth="3.5" />
          <path d="M 52 72 L 56 82 L 66 86 L 56 90 L 52 100 L 48 90 L 38 86 L 48 82 Z" fill="#22D3EE" />
        </g>
      );
    }
    if (expression === "laugh" || expression === "happy" || expression === "smug") {
      return (
        <g>
          <path d="M 266 44 L 272 60 L 288 66 L 272 72 L 266 88 L 260 72 L 244 66 L 260 60 Z" fill="#FBBF24" />
          <path d="M 52 62 L 56 74 L 68 78 L 56 82 L 52 94 L 48 82 L 36 78 L 48 74 Z" fill="#22D3EE" />
        </g>
      );
    }
    if (expression === "shocked") {
      return (
        <g stroke="#FBBF24" strokeWidth="6" strokeLinecap="round">
          <line x1="256" y1="64" x2="282" y2="48" />
          <line x1="264" y1="88" x2="292" y2="82" />
          <line x1="64" y1="64" x2="38" y2="48" stroke="#22D3EE" />
          <line x1="56" y1="88" x2="28" y2="82" stroke="#22D3EE" />
        </g>
      );
    }
    return null;
  };

  return (
    <div style={{ width: 320 * scale, height: 450 * scale, position: "relative" }}>
      <svg width={320 * scale} height={450 * scale} viewBox="0 0 320 450" overflow="visible">
        <ellipse cx="160" cy="424" rx="82" ry="15" fill="#000000" opacity="0.24" />

        <g
          transform={`translate(0 ${breathY.toFixed(2)}) translate(160 416) scale(${squashX.toFixed(4)} ${squashY.toFixed(4)}) translate(-160 -416)`}
        >
          {/* Legs & Violet Sneakers */}
          <rect x="116" y="314" width="36" height="86" rx="10" fill="#1E1B4B" stroke={INK} strokeWidth="6" />
          <rect x="168" y="314" width="36" height="86" rx="10" fill="#1E1B4B" stroke={INK} strokeWidth="6" />
          <path d="M 102 398 Q 132 388 154 402 L 154 418 L 102 418 Z" fill="#7C3AED" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <path d="M 166 402 Q 188 388 218 398 L 218 418 L 166 418 Z" fill="#7C3AED" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <rect x="104" y="410" width="48" height="8" fill="#FFFFFF" />
          <rect x="168" y="410" width="48" height="8" fill="#FFFFFF" />

          {/* Left Arm */}
          <g transform={`translate(96 222) rotate(${leftArmAngle.toFixed(1)})`}>
            <rect x="-16" y="0" width="32" height="88" rx="16" fill="#7C3AED" stroke={INK} strokeWidth="6" />
            <rect x="-16" y="64" width="32" height="14" fill="#22D3EE" stroke={INK} strokeWidth="4" />
            <circle cx="0" cy="92" r="16" fill="#E2B490" stroke={INK} strokeWidth="6" />
          </g>

          {/* Right Arm + Animated Mic */}
          <g transform={`translate(224 222) rotate(${rightArmAngle.toFixed(1)})`}>
            <rect x="-16" y="0" width="32" height="88" rx="16" fill="#7C3AED" stroke={INK} strokeWidth="6" />
            <rect x="-16" y="64" width="32" height="14" fill="#22D3EE" stroke={INK} strokeWidth="4" />
            <circle cx="0" cy="92" r="16" fill="#E2B490" stroke={INK} strokeWidth="6" />
            {pose === "holdMic" && (
              <g transform="translate(8 90) rotate(22)">
                <rect x="-8" y="-8" width="16" height="44" rx="6" fill="#334155" stroke={INK} strokeWidth="4.5" />
                <circle cx="0" cy="-20" r="18" fill="#C084FC" stroke={INK} strokeWidth="5" />
                <line x1="-14" y1="-20" x2="14" y2="-20" stroke={INK} strokeWidth="3.5" />
              </g>
            )}
          </g>

          {/* Signature Violet Hoodie */}
          <rect x="94" y="198" width="132" height="128" rx="30" fill="#8B5CF6" stroke={INK} strokeWidth="6" />
          <rect x="148" y="198" width="24" height="128" fill="#0F172A" stroke={INK} strokeWidth="5" />
          <path d="M 118 200 Q 160 226 202 200" fill="#6D28D9" stroke={INK} strokeWidth="5" />
          <line x1="142" y1="214" x2="142" y2="236" stroke="#22D3EE" strokeWidth="5" strokeLinecap="round" />
          <line x1="178" y1="214" x2="178" y2="236" stroke="#22D3EE" strokeWidth="5" strokeLinecap="round" />

          {/* Glowing ZR Chest Badge */}
          <rect x="112" y="242" width="96" height="40" rx="12" fill="#0F172A" stroke="#22D3EE" strokeWidth="4.5" />
          <text x="160" y="269" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize="24" fontWeight="900" fill="#C084FC" letterSpacing="2">
            ZR
          </text>

          {/* Neck */}
          <rect x="146" y="176" width="28" height="28" rx="8" fill="#E2B490" stroke={INK} strokeWidth="5" />

          {/* Articulated Head */}
          <g transform={`rotate(${headTilt.toFixed(2)} 160 148)`}>
            <path d="M 86 120 C 86 30, 234 30, 234 120" fill="none" stroke="#1E293B" strokeWidth="14" strokeLinecap="round" />
            <circle cx="92" cy="126" r="15" fill="#E2B490" stroke={INK} strokeWidth="6" />
            <circle cx="228" cy="126" r="15" fill="#E2B490" stroke={INK} strokeWidth="6" />
            <circle cx="160" cy="120" r="68" fill="#E2B490" stroke={INK} strokeWidth="6" />
            <path
              d="M 94 114 C 90 54, 126 36, 164 38 C 206 40, 230 64, 226 114 C 206 90, 178 78, 152 88 C 128 96, 108 98, 94 114 Z"
              fill="#18181B"
              stroke={INK}
              strokeWidth="6"
              strokeLinejoin="round"
            />
            <path d="M 134 56 Q 168 46 196 62" stroke="#A78BFA" strokeWidth="6" strokeLinecap="round" fill="none" />
            {/* Headset Earcups */}
            <rect x="74" y="102" width="24" height="50" rx="12" fill="#7C3AED" stroke={INK} strokeWidth="5.5" />
            <rect x="81" y="114" width="6" height="26" rx="3" fill="#22D3EE" />
            <rect x="222" y="102" width="24" height="50" rx="12" fill="#7C3AED" stroke={INK} strokeWidth="5.5" />
            <rect x="233" y="114" width="6" height="26" rx="3" fill="#22D3EE" />
            {/* Boom Mic */}
            <path d="M 226 142 Q 214 166 184 164" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="180" cy="164" rx="9" ry="6" fill="#22D3EE" stroke={INK} strokeWidth="3.5" />

            {renderFace()}
            {renderEmotes()}
          </g>
        </g>
      </svg>
    </div>
  );
};
