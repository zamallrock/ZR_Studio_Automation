import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

export type ChibiExpression =
  | "happy"
  | "shocked"
  | "sweat"
  | "smug"
  | "laugh"
  | "thinking";

export type ChibiHair = "neat" | "curly" | "spiky";
export type ChibiProp = "none" | "priceTag99k" | "money100k" | "coffee";
export type ChibiPose = "idle" | "pointUp" | "handsUp" | "holdRight";

export interface ChibiCharacterProps {
  name: string;
  hairStyle?: ChibiHair;
  skinColor?: string;
  shirtColor?: string;
  vestColor?: string;
  pantsColor?: string;
  shoeColor?: string;
  expression?: ChibiExpression;
  prop?: ChibiProp;
  pose?: ChibiPose;
  scale?: number;
  flipX?: boolean;
  seedOffset?: number;
}

const INK = "#1C1917";

export const ChibiCharacter: React.FC<ChibiCharacterProps> = ({
  name,
  hairStyle = "neat",
  skinColor = "#C9936B",
  shirtColor = "#15803D",
  vestColor = "#78350F",
  pantsColor = "#1E293B",
  shoeColor = "#92400E",
  expression = "happy",
  prop = "none",
  pose = "idle",
  scale = 1,
  flipX = false,
  seedOffset = 0,
}) => {
  const frame = useCurrentFrame();
  const f = frame + seedOffset;
  const phase = (f / 45) * Math.PI * 2;

  // Alive organic cartoon bounce & breathing (100% frame-deterministic)
  const breathY = Math.sin(phase) * 3.5;
  const squashX = 1 + Math.sin(phase) * 0.018;
  const squashY = 1 - Math.sin(phase) * 0.018;
  const headTilt = Math.sin(phase * 0.5) * (expression === "laugh" ? 4.5 : 2.5);
  const armWave = Math.sin(phase * 1.4) * 7;

  // Periodic cartoon blink every 78 frames
  const blinkCycle = f % 78;
  const isBlinking =
    (expression === "happy" || expression === "thinking") &&
    blinkCycle >= 70 &&
    blinkCycle <= 74;

  // Sweat drop slide animation
  const sweatSlide = interpolate(f % 36, [0, 35], [0, 14], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const sweatOpacity = interpolate(f % 36, [0, 6, 28, 35], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const renderHair = () => {
    if (hairStyle === "curly") {
      return (
        <g fill="#291D18" stroke={INK} strokeWidth="6" strokeLinejoin="round">
          <circle cx="114" cy="64" r="30" />
          <circle cx="148" cy="48" r="32" />
          <circle cx="186" cy="56" r="30" />
          <circle cx="94" cy="86" r="24" />
          <circle cx="206" cy="84" r="24" />
          <path d="M 96 92 Q 150 64 204 92 L 204 72 Q 150 42 96 72 Z" stroke="none" />
        </g>
      );
    }
    if (hairStyle === "spiky") {
      return (
        <g fill="#1F1B18" stroke={INK} strokeWidth="6" strokeLinejoin="round">
          <path d="M 88 106 L 82 68 L 112 76 L 124 38 L 152 68 L 178 38 L 188 76 L 218 68 L 212 106 Q 150 82 88 106 Z" />
          <path d="M 140 60 L 150 40 L 160 60 Z" fill="#FBBF24" stroke={INK} strokeWidth="4" />
        </g>
      );
    }
    // Neat hair with cute shine line
    return (
      <g>
        <path
          d="M 88 108 C 84 56, 114 38, 152 38 C 194 38, 218 60, 212 108 C 190 90, 118 86, 88 108 Z"
          fill="#1F1D1B"
          stroke={INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <path
          d="M 112 58 Q 146 48 182 58"
          stroke="#57534E"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  };

  const renderFace = () => {
    if (expression === "shocked") {
      return (
        <g>
          {/* Wide comic O O eyes */}
          <circle cx="126" cy="118" r="16" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <circle cx="174" cy="118" r="16" fill="#FFFFFF" stroke={INK} strokeWidth="5" />
          <circle cx="128" cy="118" r="6" fill={INK} />
          <circle cx="172" cy="118" r="6" fill={INK} />
          {/* Raised brows */}
          <path d="M 110 95 Q 126 86 140 94" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M 160 94 Q 174 86 190 95" stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* Surprised O mouth */}
          <ellipse cx="150" cy="152" rx="13" ry="16" fill="#450A0A" stroke={INK} strokeWidth="5" />
          {/* Blue comic sweat drop */}
          <path
            d="M 200 78 C 200 78, 212 96, 212 104 A 12 12 0 1 1 188 104 C 188 96, 200 78, 200 78 Z"
            fill="#60A5FA"
            stroke={INK}
            strokeWidth="4"
            opacity={sweatOpacity}
            transform={`translate(0 ${sweatSlide.toFixed(1)})`}
          />
        </g>
      );
    }

    if (expression === "sweat") {
      return (
        <g>
          {/* Squeezed > < stressed eyes */}
          <path d="M 112 108 L 134 118 L 112 128" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M 188 108 L 166 118 L 188 128" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Wavy nervous mouth */}
          <path d="M 130 152 Q 140 144 150 152 Q 160 160 170 152" stroke={INK} strokeWidth="5.5" strokeLinecap="round" fill="none" />
          {/* Sweat drop */}
          <path
            d="M 198 76 C 198 76, 210 94, 210 102 A 12 12 0 1 1 186 102 C 186 94, 198 76, 198 76 Z"
            fill="#60A5FA"
            stroke={INK}
            strokeWidth="4"
            opacity={sweatOpacity}
            transform={`translate(0 ${sweatSlide.toFixed(1)})`}
          />
        </g>
      );
    }

    if (expression === "laugh" || expression === "smug") {
      return (
        <g>
          {/* Happy ^ ^ curved eyes */}
          <path d="M 110 122 Q 126 104 142 122" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M 158 122 Q 174 104 190 122" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
          {/* Rosy cheeks */}
          <ellipse cx="106" cy="136" rx="11" ry="6" fill="#FB7185" opacity="0.45" />
          <ellipse cx="194" cy="136" rx="11" ry="6" fill="#FB7185" opacity="0.45" />
          {expression === "laugh" ? (
            <g>
              <path d="M 128 140 Q 150 144 172 140 C 170 164, 130 164, 128 140 Z" fill="#7F1D1D" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
              <ellipse cx="150" cy="156" rx="12" ry="6" fill="#FB7185" />
            </g>
          ) : (
            <path d="M 132 146 Q 152 158 170 142" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
          )}
        </g>
      );
    }

    // Happy / Thinking default cartoon eyes with periodic blink
    return (
      <g>
        {isBlinking ? (
          <>
            <line x1="114" y1="118" x2="138" y2="118" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <line x1="162" y1="118" x2="186" y2="118" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="126" cy="118" r="9" fill={INK} />
            <circle cx="174" cy="118" r="9" fill={INK} />
            <circle cx="123" cy="115" r="3" fill="#FFFFFF" />
            <circle cx="171" cy="115" r="3" fill="#FFFFFF" />
          </>
        )}
        <path
          d={expression === "thinking" ? "M 112 98 L 138 102" : "M 112 98 Q 126 92 138 98"}
          stroke={INK}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={expression === "thinking" ? "M 162 94 Q 176 86 188 94" : "M 162 98 Q 174 92 188 98"}
          stroke={INK}
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse cx="106" cy="134" rx="10" ry="5" fill="#FB7185" opacity="0.32" />
        <ellipse cx="194" cy="134" rx="10" ry="5" fill="#FB7185" opacity="0.32" />
        {expression === "thinking" ? (
          <path d="M 138 148 Q 150 144 162 150" stroke={INK} strokeWidth="5.5" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M 134 144 Q 150 160 166 144" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
        )}
      </g>
    );
  };

  const renderProp = () => {
    if (prop === "priceTag99k") {
      return (
        <g transform="translate(260 256) rotate(-14)">
          <rect x="-42" y="-26" width="88" height="50" rx="10" fill="#FEF08A" stroke={INK} strokeWidth="5" />
          <circle cx="-26" cy="-1" r="6" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
          <text x="10" y="7" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="22" fontWeight="900" fill="#B91C1C">
            99RB
          </text>
        </g>
      );
    }
    if (prop === "money100k") {
      return (
        <g transform="translate(262 256) rotate(-18)">
          <rect x="-44" y="-24" width="88" height="48" rx="8" fill="#4ADE80" stroke={INK} strokeWidth="5" />
          <rect x="-32" y="-14" width="64" height="28" rx="4" fill="#86EFAC" stroke={INK} strokeWidth="3" />
          <text x="0" y="7" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="20" fontWeight="900" fill="#14532D">
            100K
          </text>
        </g>
      );
    }
    if (prop === "coffee") {
      return (
        <g transform="translate(238 258)">
          <rect x="-20" y="-22" width="40" height="44" rx="8" fill="#FEF3C7" stroke={INK} strokeWidth="5" />
          <path d="M 20 -10 C 32 -10, 32 12, 20 12" fill="none" stroke={INK} strokeWidth="5" />
          <rect x="-20" y="-22" width="40" height="12" rx="4" fill="#92400E" stroke={INK} strokeWidth="4" />
        </g>
      );
    }
    return null;
  };

  const leftArmAngle = pose === "handsUp" ? 132 + armWave : 14 + armWave * 0.4;
  const rightArmAngle =
    pose === "handsUp"
      ? -132 - armWave
      : pose === "pointUp"
        ? -132 + armWave * 0.6
        : pose === "holdRight"
          ? -44 + armWave * 0.4
          : -14 - armWave * 0.4;

  return (
    <div
      style={{
        width: 300 * scale,
        height: 430 * scale,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: flipX ? "scaleX(-1)" : undefined,
      }}
    >
      <svg width={300 * scale} height={430 * scale} viewBox="0 0 300 430" overflow="visible">
        {/* Ground Contact Shadow */}
        <ellipse cx="150" cy="408" rx="76" ry="14" fill="#000000" opacity="0.22" />

        <g
          transform={`translate(0 ${breathY.toFixed(2)}) translate(150 400) scale(${squashX.toFixed(4)} ${squashY.toFixed(4)}) translate(-150 -400)`}
        >
          {/* Legs & Shoes */}
          <rect x="108" y="302" width="34" height="84" rx="10" fill={pantsColor} stroke={INK} strokeWidth="6" />
          <rect x="158" y="302" width="34" height="84" rx="10" fill={pantsColor} stroke={INK} strokeWidth="6" />
          <path d="M 94 384 Q 124 374 144 388 L 144 404 L 94 404 Z" fill={shoeColor} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <path d="M 156 388 Q 176 374 206 384 L 206 404 L 156 404 Z" fill={shoeColor} stroke={INK} strokeWidth="6" strokeLinejoin="round" />

          {/* Left Arm */}
          <g transform={`translate(90 212) rotate(${leftArmAngle.toFixed(1)})`}>
            <rect x="-15" y="0" width="30" height="86" rx="15" fill={shirtColor} stroke={INK} strokeWidth="6" />
            <circle cx="0" cy="88" r="16" fill={skinColor} stroke={INK} strokeWidth="6" />
          </g>

          {/* Right Arm */}
          <g transform={`translate(210 212) rotate(${rightArmAngle.toFixed(1)})`}>
            <rect x="-15" y="0" width="30" height="86" rx="15" fill={shirtColor} stroke={INK} strokeWidth="6" />
            <circle cx="0" cy="88" r="16" fill={skinColor} stroke={INK} strokeWidth="6" />
          </g>

          {/* Torso + Vest */}
          <rect x="88" y="190" width="124" height="122" rx="28" fill={shirtColor} stroke={INK} strokeWidth="6" />
          {/* Vest / Apron Detail */}
          <path
            d="M 108 190 L 130 190 L 130 312 L 100 312 Q 88 312 88 298 L 88 216 Q 88 190 108 190 Z"
            fill={vestColor}
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M 192 190 L 170 190 L 170 312 L 200 312 Q 212 312 212 298 L 212 216 Q 212 190 192 190 Z"
            fill={vestColor}
            stroke={INK}
            strokeWidth="5"
            strokeLinejoin="round"
          />

          {/* Chest Nametag Badge (Iconic Indonesian Cartoon Style!) */}
          <g>
            <rect x="94" y="232" width="112" height="36" rx="10" fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
            <text
              x="150"
              y="256"
              textAnchor="middle"
              fontFamily="Inter, sans-serif"
              fontSize="18"
              fontWeight="900"
              fill={INK}
              transform={flipX ? "translate(300 0) scale(-1 1)" : undefined}
            >
              {name}
            </text>
          </g>

          {/* Neck */}
          <rect x="136" y="170" width="28" height="28" rx="8" fill={skinColor} stroke={INK} strokeWidth="5" />

          {/* Articulated Head */}
          <g transform={`rotate(${headTilt.toFixed(2)} 150 140)`}>
            {/* Ears */}
            <circle cx="84" cy="122" r="16" fill={skinColor} stroke={INK} strokeWidth="6" />
            <circle cx="216" cy="122" r="16" fill={skinColor} stroke={INK} strokeWidth="6" />
            {/* Big Round Chibi Head */}
            <circle cx="150" cy="116" r="66" fill={skinColor} stroke={INK} strokeWidth="6" />
            {renderHair()}
            {renderFace()}
          </g>

          {/* Held Prop */}
          {renderProp()}
        </g>
      </svg>
    </div>
  );
};
