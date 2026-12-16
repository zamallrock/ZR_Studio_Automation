import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, SPRING } from "./easing";

export const LOOP_FRAMES = 90; // 3.0s seamless loop @ 30fps

export type RobotMood = "idle" | "curious" | "happy" | "excited" | "peek";

export interface RobotZRAnimatedProps {
  size?: number;
  withAppTile?: boolean;
  playEntrance?: boolean;
  idPrefix?: string;
  /** Expressive mood changes eyes, antenna excitement, cheek blush, and sparkles */
  mood?: RobotMood;
  /** Directional eye look offset (-1..+1) so the robot literally looks toward what it's explaining */
  lookX?: number;
  lookY?: number;
}

const blinkAmount = (loopF: number, centerF: number): number => {
  const dist = Math.abs(loopF - centerF);
  if (dist > 4) return 1;
  return interpolate(dist, [0, 4], [0.08, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE.expoOut,
  });
};

export const RobotZRAnimated: React.FC<RobotZRAnimatedProps> = ({
  size = 760,
  withAppTile = false,
  playEntrance = false,
  idPrefix = "zr_bot",
  mood = "idle",
  lookX = 0,
  lookY = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const loopF = frame % LOOP_FRAMES;
  const phase = (loopF / LOOP_FRAMES) * Math.PI * 2;
  const fastPhase = phase * (mood === "excited" || mood === "happy" ? 3 : 2);

  const enterP = playEntrance ? spring({ frame, fps, config: SPRING.snappy }) : 1;
  const enterScale = playEntrance ? interpolate(enterP, [0, 1], [0.78, 1]) : 1;
  const enterY = playEntrance ? interpolate(enterP, [0, 1], [48, 0]) : 0;

  // Bouncy hover + playful squash & stretch
  const bounceAmp = mood === "excited" ? 22 : mood === "happy" ? 18 : 14;
  const torsoHoverY = Math.sin(fastPhase * 0.5) * bounceAmp;
  const squashWave = Math.sin(fastPhase * 0.5 + 0.6);
  const bodyScaleX = 1 + squashWave * (mood === "excited" ? 0.055 : 0.032);
  const bodyScaleY = 1 - squashWave * (mood === "excited" ? 0.055 : 0.032);
  const torsoRotate = Math.sin(phase - 0.5) * (mood === "excited" ? -4.2 : -2.2);

  // Expressive head tilt
  const headHoverY = Math.sin(fastPhase * 0.5 - 0.4) * 6;
  const curiousTilt = mood === "curious" ? 11 : mood === "peek" ? 6 : 0;
  const headRotate = curiousTilt + Math.sin(phase) * 6.5 + Math.sin(fastPhase) * 2.2;

  const antennaRotate = Math.sin(fastPhase - 0.9) * (mood === "excited" ? 16 : 11);
  const earScaleY = 0.78 + 0.3 * (0.5 + 0.5 * Math.sin(fastPhase));

  // Blinking + directed eye tracking
  const eyeScaleY = Math.min(blinkAmount(loopF, 22), blinkAmount(loopF, 68));
  const autoLookX = Math.sin(phase) * 10;
  const autoLookY = Math.cos(phase) * -2.5;
  const eyeOffsetX = lookX !== 0 ? lookX * 26 + autoLookX * 0.25 : autoLookX;
  const eyeOffsetY = lookY !== 0 ? lookY * 18 + autoLookY * 0.25 : autoLookY;

  const ringAngle = (loopF / LOOP_FRAMES) * 360;
  const zrPulse = 0.97 + 0.06 * (0.5 + 0.5 * Math.sin(fastPhase));

  const pulseLocal = (loopF % 45) / 45;
  const sonarR = interpolate(pulseLocal, [0, 1], [22, 74]);
  const sonarOpacity = interpolate(pulseLocal, [0, 0.15, 1], [0, 0.75, 0]);
  const amberOpacity = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(phase * 3));

  const isHappyEyes = mood === "happy";
  const showSparkles = mood === "happy" || mood === "excited";
  const sparkleScale = 0.65 + 0.45 * (0.5 + 0.5 * Math.sin(fastPhase * 1.5));

  const id = (name: string) => `${idPrefix}_${name}`;

  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: `translate3d(0, ${enterY.toFixed(2)}px, 0) scale(${enterScale.toFixed(4)})`,
        opacity: playEntrance ? Math.min(1, enterP * 1.8) : 1,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 1024 1024" fill="none" overflow="visible">
        <defs>
          <linearGradient id={id("bg_tile")} x1="48" y1="48" x2="976" y2="976" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0D0E1B" />
            <stop offset="55%" stopColor="#070811" />
            <stop offset="100%" stopColor="#05060C" />
          </linearGradient>
          <radialGradient id={id("aurora_v")} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(260 220) rotate(45) scale(640)">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#070811" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id("aurora_c")} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(800 790) rotate(45) scale(560)">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#070811" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id("tile_rim")} x1="48" y1="48" x2="976" y2="976" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.55" />
            <stop offset="50%" stopColor="#64748B" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.50" />
          </linearGradient>
          <linearGradient id={id("head_shell")} x1="512" y1="216" x2="512" y2="566" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="28%" stopColor="#273145" />
            <stop offset="78%" stopColor="#171E2E" />
            <stop offset="100%" stopColor="#0F1420" />
          </linearGradient>
          <linearGradient id={id("head_rim")} x1="242" y1="216" x2="782" y2="566" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#94A3B8" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id={id("torso_shell")} x1="512" y1="600" x2="512" y2="906" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="45%" stopColor="#1E2638" />
            <stop offset="100%" stopColor="#0E1320" />
          </linearGradient>
          <linearGradient id={id("ear_shell")} x1="0" y1="326" x2="0" y2="462" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="100%" stopColor="#1A2233" />
          </linearGradient>
          <linearGradient id={id("visor_bg")} x1="512" y1="262" x2="512" y2="516" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0A0E1B" />
            <stop offset="100%" stopColor="#04060D" />
          </linearGradient>
          <linearGradient id={id("visor_rim")} x1="286" y1="262" x2="738" y2="516" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#64748B" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.68" />
          </linearGradient>
          <linearGradient id={id("eye_cyan")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#A5F3FC" />
            <stop offset="45%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#0891B2" />
          </linearGradient>
          <linearGradient id={id("medal_bg")} x1="420" y1="640" x2="604" y2="876" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#140F24" />
            <stop offset="100%" stopColor="#07050F" />
          </linearGradient>
          <linearGradient id={id("medal_ring")} x1="392" y1="638" x2="632" y2="878" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="50%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#FBBF24" />
          </linearGradient>
          <linearGradient id={id("zr_top")} x1="560" y1="305" x2="455" y2="642" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A855F7" />
            <stop offset="55%" stopColor="#7E22CE" />
            <stop offset="100%" stopColor="#581C87" />
          </linearGradient>
          <linearGradient id={id("zr_leg")} x1="600" y1="560" x2="780" y2="730" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C084FC" />
            <stop offset="50%" stopColor="#9333EA" />
            <stop offset="100%" stopColor="#7E22CE" />
          </linearGradient>
          <linearGradient id={id("zr_zbot")} x1="295" y1="684" x2="580" y2="684" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7E22CE" />
            <stop offset="100%" stopColor="#9333EA" />
          </linearGradient>
          <linearGradient id={id("zr_zdiag")} x1="520" y1="381" x2="215" y2="730" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D8B4FE" />
            <stop offset="45%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#9333EA" />
          </linearGradient>
        </defs>

        {withAppTile && (
          <g>
            <rect x="48" y="48" width="928" height="928" rx="220" fill={`url(#${id("bg_tile")})`} />
            <rect x="48" y="48" width="928" height="928" rx="220" fill={`url(#${id("aurora_v")})`} />
            <rect x="48" y="48" width="928" height="928" rx="220" fill={`url(#${id("aurora_c")})`} />
            <rect x="51" y="51" width="922" height="922" rx="217" stroke={`url(#${id("tile_rim")})`} strokeWidth="5" />
          </g>
        )}

        <g
          transform={`translate(0 ${torsoHoverY.toFixed(2)}) translate(512 758) rotate(${torsoRotate.toFixed(2)}) scale(${bodyScaleX.toFixed(4)} ${bodyScaleY.toFixed(4)}) translate(-512 -758)`}
        >
          {/* Neck Collar */}
          <rect x="424" y="544" width="176" height="76" rx="22" fill="#141A29" stroke="#475569" strokeWidth="3" />
          <line x1="446" y1="576" x2="578" y2="576" stroke="#64748B" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" />

          {/* Torso / Shoulder Armor */}
          <path
            d="M 246 856 C 246 694, 326 602, 512 602 C 698 602, 778 694, 778 856 C 778 886, 754 906, 722 906 L 302 906 C 270 906, 246 886, 246 856 Z"
            fill={`url(#${id("torso_shell")})`}
            stroke={`url(#${id("head_rim")})`}
            strokeWidth="4"
          />
          <path d="M 284 796 C 292 718, 336 664, 396 644" stroke="#22D3EE" strokeOpacity="0.6" strokeWidth="5" strokeLinecap="round" />
          <path d="M 740 796 C 732 718, 688 664, 628 644" stroke="#A78BFA" strokeOpacity="0.6" strokeWidth="5" strokeLinecap="round" />

          {/* Chest Reactor Medallion */}
          <circle cx="512" cy="758" r="124" fill={`url(#${id("medal_bg")})`} />
          <circle
            cx="512"
            cy="758"
            r="124"
            stroke={`url(#${id("medal_ring")})`}
            strokeWidth="7"
            transform={`rotate(${ringAngle.toFixed(2)} 512 758)`}
          />
          <circle cx="512" cy="758" r="108" stroke="#FFFFFF" strokeOpacity="0.10" strokeWidth="2" />
          <g transform={`translate(512 758) scale(${(0.265 * zrPulse).toFixed(4)}) translate(-501.5 -512)`}>
            <path d="M 544 554 L 672 554 L 830 730 L 700 730 Z" fill={`url(#${id("zr_leg")})`} />
            <path
              d="M 205 294 L 658 294 A 138 138 0 0 1 658 570 L 552 570 L 497 642 L 380 642 L 506 483 L 651 483 A 51 51 0 0 0 651 381 L 261 381 Z"
              fill={`url(#${id("zr_top")})`}
            />
            <path d="M 288 730 L 362 638 L 580 638 L 580 730 Z" fill={`url(#${id("zr_zbot")})`} />
            <path d="M 445 381 L 564 381 L 292 730 L 173 730 Z" fill={`url(#${id("zr_zdiag")})`} />
          </g>

          {/* Articulated Head */}
          <g transform={`translate(0 ${headHoverY.toFixed(2)}) rotate(${headRotate.toFixed(2)} 512 460)`}>
            {/* Antenna */}
            <g transform={`rotate(${antennaRotate.toFixed(2)} 512 224)`}>
              <rect x="498" y="158" width="28" height="68" rx="14" fill="#334155" stroke="#64748B" strokeWidth="2" />
              <circle cx="512" cy="144" r={sonarR.toFixed(1)} stroke="#A78BFA" strokeOpacity={sonarOpacity.toFixed(3)} strokeWidth="3.5" />
              <circle cx="512" cy="144" r="28" fill="#A78BFA" fillOpacity="0.24" />
              <circle cx="512" cy="144" r="20" fill={mood === "excited" ? "#FBBF24" : "#A78BFA"} stroke="#E9D5FF" strokeWidth="3" />
              <circle cx="506" cy="138" r="6" fill="#FFFFFF" fillOpacity="0.88" />
            </g>

            {/* Ear Pods */}
            <rect x="190" y="324" width="66" height="138" rx="33" fill={`url(#${id("ear_shell")})`} stroke="#64748B" strokeWidth="3" />
            <rect
              x="208"
              y="358"
              width="12"
              height="70"
              rx="6"
              fill="#22D3EE"
              transform={`translate(214 393) scale(1 ${earScaleY.toFixed(3)}) translate(-214 -393)`}
            />
            <rect x="768" y="324" width="66" height="138" rx="33" fill={`url(#${id("ear_shell")})`} stroke="#64748B" strokeWidth="3" />
            <rect
              x="804"
              y="358"
              width="12"
              height="70"
              rx="6"
              fill="#22D3EE"
              transform={`translate(810 393) scale(1 ${earScaleY.toFixed(3)}) translate(-810 -393)`}
            />

            {/* Helmet */}
            <rect x="242" y="216" width="540" height="350" rx="136" fill={`url(#${id("head_shell")})`} stroke={`url(#${id("head_rim")})`} strokeWidth="4.5" />
            <path d="M 352 230 L 672 230" stroke="#FFFFFF" strokeOpacity="0.34" strokeWidth="5" strokeLinecap="round" />

            {/* Visor */}
            <rect x="284" y="262" width="456" height="254" rx="94" fill={`url(#${id("visor_bg")})`} stroke={`url(#${id("visor_rim")})`} strokeWidth="4" />

            {/* Cute Soft Cheek Blush Glows */}
            <ellipse cx="348" cy="442" rx="28" ry="13" fill="#A78BFA" fillOpacity={mood === "happy" ? "0.35" : "0.18"} />
            <ellipse cx="676" cy="442" rx="28" ry="13" fill="#A78BFA" fillOpacity={mood === "happy" ? "0.35" : "0.18"} />

            {/* Expressive Eyes */}
            <g transform={`translate(${eyeOffsetX.toFixed(2)} ${eyeOffsetY.toFixed(2)})`}>
              {isHappyEyes ? (
                /* Cute ^ ^ happy curved eyes */
                <g stroke="#22D3EE" strokeWidth="18" strokeLinecap="round" fill="none">
                  <path d="M 364 404 Q 400 342 436 404" />
                  <path d="M 588 404 Q 624 342 660 404" />
                </g>
              ) : (
                <>
                  <g opacity="0.22">
                    <rect
                      x="356"
                      y="328"
                      width="88"
                      height="122"
                      rx="44"
                      fill="#22D3EE"
                      transform={`translate(400 389) scale(1 ${eyeScaleY.toFixed(3)}) translate(-400 -389)`}
                    />
                    <rect
                      x="580"
                      y="328"
                      width="88"
                      height="122"
                      rx="44"
                      fill="#22D3EE"
                      transform={`translate(624 389) scale(1 ${eyeScaleY.toFixed(3)}) translate(-624 -389)`}
                    />
                  </g>
                  <g transform={`translate(400 389) scale(${mood === "curious" ? "0.94" : "1"} ${eyeScaleY.toFixed(3)}) translate(-400 -389)`}>
                    <rect x="366" y="338" width="68" height="102" rx="34" fill={`url(#${id("eye_cyan")})`} />
                    <circle cx="388" cy="364" r="10" fill="#FFFFFF" fillOpacity="0.92" />
                  </g>
                  <g transform={`translate(624 389) scale(${mood === "curious" ? "1.12" : "1"} ${(eyeScaleY * (mood === "curious" ? 1.1 : 1)).toFixed(3)}) translate(-624 -389)`}>
                    <rect x="590" y="338" width="68" height="102" rx="34" fill={`url(#${id("eye_cyan")})`} />
                    <circle cx="612" cy="364" r="10" fill="#FFFFFF" fillOpacity="0.92" />
                  </g>
                </>
              )}
            </g>

            {/* Playful Smile */}
            <path
              d={mood === "happy" || mood === "excited" ? "M 458 450 Q 512 490 566 450" : "M 468 456 Q 512 478 556 456"}
              stroke="#22D3EE"
              strokeOpacity="0.85"
              strokeWidth="7.5"
              strokeLinecap="round"
            />

            {/* Amber Status Dot */}
            <circle cx="688" cy="306" r="10" fill="#FBBF24" fillOpacity={amberOpacity.toFixed(3)} />
            <circle cx="688" cy="306" r="18" stroke="#FBBF24" strokeOpacity={(amberOpacity * 0.45).toFixed(3)} strokeWidth="2.5" />

            {/* Cute Sparkle Stars when Happy/Excited */}
            {showSparkles && (
              <g>
                <path
                  d="M 815 220 L 824 244 L 848 253 L 824 262 L 815 286 L 806 262 L 782 253 L 806 244 Z"
                  fill="#FBBF24"
                  transform={`translate(815 253) scale(${sparkleScale.toFixed(3)}) translate(-815 -253)`}
                />
                <path
                  d="M 195 238 L 201 255 L 218 261 L 201 267 L 195 284 L 189 267 L 172 261 L 189 255 Z"
                  fill="#22D3EE"
                  transform={`translate(195 261) scale(${(1.2 - sparkleScale * 0.35).toFixed(3)}) translate(-195 -261)`}
                />
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};
