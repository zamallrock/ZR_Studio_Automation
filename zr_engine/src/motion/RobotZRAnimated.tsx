import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, SPRING } from "../shared/easing";

export const LOOP_FRAMES = 90; // 3.0s seamless loop @ 30fps

export type RobotMood =
  | "idle"
  | "curious"
  | "happy"
  | "excited"
  | "peek"
  | "wink"
  | "starry"
  | "giggle"
  | "mindblown";

export interface RobotZRAnimatedProps {
  size?: number;
  withAppTile?: boolean;
  playEntrance?: boolean;
  idPrefix?: string;
  /** Expressive mood changes eyes, mouth, head tilt, blush, sparkles, and hands */
  mood?: RobotMood;
  /** Show expressive floating chibi robot hands (great for hero thumbnails & portraits) */
  showHands?: boolean;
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

const getBasePose = (mood: RobotMood) => {
  switch (mood) {
    case "wink":
      return { headTilt: 10.5, torsoTilt: -3.5, antennaTilt: 16, headY: -4 };
    case "starry":
      return { headTilt: -7.5, torsoTilt: 3.0, antennaTilt: -14, headY: -10 };
    case "giggle":
      return { headTilt: -10.5, torsoTilt: 4.5, antennaTilt: -18, headY: -8 };
    case "mindblown":
      return { headTilt: -6.0, torsoTilt: 2.5, antennaTilt: -12, headY: -14 };
    case "curious":
      return { headTilt: 13.5, torsoTilt: -4.0, antennaTilt: 20, headY: -2 };
    case "excited":
      return { headTilt: -8.5, torsoTilt: 3.8, antennaTilt: -16, headY: -10 };
    case "happy":
      return { headTilt: -6.5, torsoTilt: 2.5, antennaTilt: -10, headY: -5 };
    case "peek":
      return { headTilt: 7.0, torsoTilt: 0, antennaTilt: 8, headY: 0 };
    default:
      return { headTilt: -4.0, torsoTilt: 1.5, antennaTilt: -6, headY: 0 };
  }
};

export const RobotZRAnimated: React.FC<RobotZRAnimatedProps> = ({
  size = 760,
  withAppTile = false,
  playEntrance = false,
  idPrefix = "zr_bot",
  mood = "idle",
  showHands = false,
  lookX = 0,
  lookY = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const loopF = frame % LOOP_FRAMES;
  const phase = (loopF / LOOP_FRAMES) * Math.PI * 2;
  const isHighEnergy =
    mood === "excited" || mood === "happy" || mood === "giggle" || mood === "starry" || mood === "mindblown";
  const fastPhase = phase * (isHighEnergy ? 3 : 2);

  const enterP = playEntrance ? spring({ frame, fps, config: SPRING.snappy }) : 1;
  const enterScale = playEntrance ? interpolate(enterP, [0, 1], [0.78, 1]) : 1;
  const enterY = playEntrance ? interpolate(enterP, [0, 1], [48, 0]) : 0;

  const base = getBasePose(mood);

  // Bouncy hover + playful squash & stretch
  const bounceAmp = isHighEnergy ? 20 : 14;
  const torsoHoverY = Math.sin(fastPhase * 0.5) * bounceAmp;
  const squashWave = Math.sin(fastPhase * 0.5 + 0.6);
  const bodyScaleX = 1 + squashWave * (isHighEnergy ? 0.05 : 0.03);
  const bodyScaleY = 1 - squashWave * (isHighEnergy ? 0.05 : 0.03);
  const torsoRotate = base.torsoTilt + Math.sin(phase - 0.5) * (isHighEnergy ? -4.0 : -2.2);

  // Expressive head tilt (non-zero even on frame 0 so thumbnails never look stiff!)
  const headHoverY = base.headY + Math.sin(fastPhase * 0.5 - 0.4) * 6;
  const headRotate = base.headTilt + Math.sin(phase) * 6.0 + Math.sin(fastPhase) * 2.0;
  const antennaRotate = base.antennaTilt + Math.sin(fastPhase - 0.9) * (isHighEnergy ? 15 : 10);
  const earScaleY = 0.80 + 0.28 * (0.5 + 0.5 * Math.sin(fastPhase));

  // Blinking + directed eye tracking
  const eyeScaleY = Math.min(blinkAmount(loopF, 22), blinkAmount(loopF, 68));
  const autoLookX = Math.sin(phase) * 10;
  const autoLookY = Math.cos(phase) * -2.5;
  const eyeOffsetX = lookX !== 0 ? lookX * 24 + autoLookX * 0.22 : autoLookX;
  const eyeOffsetY = lookY !== 0 ? lookY * 16 + autoLookY * 0.22 : autoLookY;

  const ringAngle = (loopF / LOOP_FRAMES) * 360;
  const zrPulse = 0.97 + 0.06 * (0.5 + 0.5 * Math.sin(fastPhase));

  const pulseLocal = (loopF % 45) / 45;
  const sonarR = interpolate(pulseLocal, [0, 1], [22, 74]);
  const sonarOpacity = interpolate(pulseLocal, [0, 0.15, 1], [0, 0.75, 0]);
  const amberOpacity = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(phase * 3));

  const sparkleScale = 0.82 + 0.28 * (0.5 + 0.5 * Math.sin(fastPhase * 1.5 + 0.8));
  const handWave = Math.sin(fastPhase * 1.2) * 10;

  const strongBlush =
    mood === "happy" || mood === "giggle" || mood === "wink" || mood === "starry" || mood === "excited";
  const blushFill = strongBlush ? "#F472B6" : "#C084FC";
  const blushOpacity = strongBlush ? "0.48" : "0.22";

  const antennaColor =
    mood === "excited" || mood === "starry" || mood === "mindblown"
      ? "#FBBF24"
      : mood === "wink" || mood === "giggle"
        ? "#F472B6"
        : "#C084FC";

  const id = (name: string) => `${idPrefix}_${name}`;

  const renderEyes = () => {
    if (mood === "happy") {
      // Cute bouncy ^ ^ happy curved eyes with tiny bottom sparkles
      return (
        <g>
          <g stroke="#22D3EE" strokeWidth="22" strokeLinecap="round" fill="none">
            <path d="M 354 398 Q 400 326 446 398" />
            <path d="M 578 398 Q 624 326 670 398" />
          </g>
          <g stroke="#E0F2FE" strokeWidth="6" strokeLinecap="round" fill="none" opacity="0.85">
            <path d="M 372 372 Q 400 342 428 372" />
            <path d="M 596 372 Q 624 342 652 372" />
          </g>
        </g>
      );
    }

    if (mood === "giggle" || mood === "excited") {
      // Super cute squeezed laughing > < eyes!
      return (
        <g>
          <g stroke="#22D3EE" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M 362 344 L 434 382 L 362 418" />
            <path d="M 662 344 L 590 382 L 662 418" />
          </g>
          <g stroke="#CCFBF1" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.8">
            <path d="M 372 350 L 424 382 L 372 412" />
            <path d="M 652 350 L 600 382 L 652 412" />
          </g>
        </g>
      );
    }

    if (mood === "wink") {
      // Left: huge sparkly kawaii eye | Right: cheeky wink arc ;)
      return (
        <g>
          {/* Left big sparkly eye */}
          <ellipse cx="400" cy="382" rx="48" ry="58" fill="#22D3EE" opacity="0.22" />
          <rect x="360" y="328" width="80" height="108" rx="40" fill={`url(#${id("eye_cyan")})`} />
          <circle cx="384" cy="356" r="14" fill="#FFFFFF" fillOpacity="0.96" />
          <circle cx="416" cy="402" r="7" fill="#FFFFFF" fillOpacity="0.85" />
          {/* Raised playful left brow */}
          <path d="M 366 306 Q 400 290 434 304" stroke="#A5F3FC" strokeWidth="7" strokeLinecap="round" opacity="0.85" />

          {/* Right cheeky wink > */}
          <path
            d="M 580 392 Q 624 334 670 384"
            stroke="#22D3EE"
            strokeWidth="21"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 594 378 Q 624 348 656 376"
            stroke="#E0F2FE"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
            opacity="0.85"
          />
        </g>
      );
    }

    if (mood === "starry") {
      // Huge amazed sparkling 4-point STAR EYES!
      return (
        <g>
          <circle cx="400" cy="378" r="60" fill="#22D3EE" opacity="0.20" />
          <circle cx="624" cy="378" r="60" fill="#22D3EE" opacity="0.20" />
          {/* Left Star Eye */}
          <path
            d="M 400 314 L 418 360 L 464 378 L 418 396 L 400 442 L 382 396 L 336 378 L 382 360 Z"
            fill={`url(#${id("eye_star")})`}
          />
          <circle cx="400" cy="378" r="14" fill="#FFFFFF" fillOpacity="0.95" />
          <circle cx="436" cy="336" r="7" fill="#FBBF24" />
          {/* Right Star Eye */}
          <path
            d="M 624 314 L 642 360 L 688 378 L 642 396 L 624 442 L 606 396 L 560 378 L 606 360 Z"
            fill={`url(#${id("eye_star")})`}
          />
          <circle cx="624" cy="378" r="14" fill="#FFFFFF" fillOpacity="0.95" />
          <circle cx="662" cy="336" r="7" fill="#FBBF24" />
        </g>
      );
    }

    if (mood === "mindblown") {
      // Wide super-round shocked cute O O eyes!
      return (
        <g>
          <circle cx="400" cy="380" r="56" fill="#22D3EE" opacity="0.22" />
          <circle cx="624" cy="380" r="56" fill="#22D3EE" opacity="0.22" />
          <circle cx="400" cy="380" r="46" fill={`url(#${id("eye_cyan")})`} />
          <circle cx="624" cy="380" r="46" fill={`url(#${id("eye_cyan")})`} />
          <circle cx="400" cy="380" r="18" fill="#04060D" />
          <circle cx="624" cy="380" r="18" fill="#04060D" />
          <circle cx="386" cy="362" r="11" fill="#FFFFFF" />
          <circle cx="610" cy="362" r="11" fill="#FFFFFF" />
          <circle cx="416" cy="396" r="6" fill="#FFFFFF" fillOpacity="0.85" />
          <circle cx="640" cy="396" r="6" fill="#FFFFFF" fillOpacity="0.85" />
        </g>
      );
    }

    if (mood === "curious") {
      // Adorable asymmetric curious eyes (one big shiny + one slightly squinted + cute raised brow)
      return (
        <g>
          {/* Left slightly squinted thoughtful eye */}
          <rect x="364" y="352" width="72" height="72" rx="36" fill={`url(#${id("eye_cyan")})`} />
          <circle cx="386" cy="374" r="11" fill="#FFFFFF" fillOpacity="0.95" />
          <path d="M 366 328 Q 400 336 434 322" stroke="#A5F3FC" strokeWidth="8" strokeLinecap="round" opacity="0.88" />

          {/* Right big curious wide eye */}
          <ellipse cx="624" cy="382" rx="52" ry="62" fill="#22D3EE" opacity="0.24" />
          <rect x="580" y="324" width="88" height="114" rx="44" fill={`url(#${id("eye_cyan")})`} />
          <circle cx="606" cy="354" r="15" fill="#FFFFFF" fillOpacity="0.96" />
          <circle cx="642" cy="404" r="7" fill="#FFFFFF" fillOpacity="0.85" />
          <path d="M 588 302 Q 624 282 660 302" stroke="#FBBF24" strokeWidth="8" strokeLinecap="round" opacity="0.92" />
        </g>
      );
    }

    // Default idle / peek: lively shiny kawaii pill eyes
    return (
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
        <g transform={`translate(400 389) scale(1 ${eyeScaleY.toFixed(3)}) translate(-400 -389)`}>
          <rect x="364" y="336" width="72" height="106" rx="36" fill={`url(#${id("eye_cyan")})`} />
          <circle cx="386" cy="364" r="12" fill="#FFFFFF" fillOpacity="0.95" />
          <circle cx="414" cy="406" r="6" fill="#FFFFFF" fillOpacity="0.8" />
        </g>
        <g transform={`translate(624 389) scale(1 ${eyeScaleY.toFixed(3)}) translate(-624 -389)`}>
          <rect x="588" y="336" width="72" height="106" rx="36" fill={`url(#${id("eye_cyan")})`} />
          <circle cx="610" cy="364" r="12" fill="#FFFFFF" fillOpacity="0.95" />
          <circle cx="638" cy="406" r="6" fill="#FFFFFF" fillOpacity="0.8" />
        </g>
      </>
    );
  };

  const renderMouth = () => {
    if (mood === "giggle" || mood === "excited") {
      // Big joyful open laughing :D mouth with cute coral-pink tongue
      return (
        <g>
          <path
            d="M 456 440 Q 512 452 568 440 C 568 494, 540 506, 512 506 C 484 506, 456 494, 456 440 Z"
            fill="#0E172A"
            stroke="#22D3EE"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <ellipse cx="512" cy="488" rx="30" ry="13" fill="#FB7185" />
          <path d="M 474 449 Q 512 456 550 449" stroke="#E0F2FE" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
        </g>
      );
    }

    if (mood === "wink") {
      // Cheeky :P tongue-out smile!
      return (
        <g>
          <path
            d="M 458 450 Q 512 486 566 448"
            stroke="#22D3EE"
            strokeWidth="8.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M 518 466 C 518 498, 550 502, 552 464 Z"
            fill="#FB7185"
            stroke="#FDA4AF"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <line x1="535" y1="468" x2="536" y2="486" stroke="#BE123C" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    }

    if (mood === "starry") {
      // Super cute excited open ":D" sparkle smile
      return (
        <g>
          <path
            d="M 464 446 Q 512 456 560 446 C 558 490, 536 502, 512 502 C 488 502, 466 490, 464 446 Z"
            fill="#0E172A"
            stroke="#22D3EE"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <ellipse cx="512" cy="486" rx="26" ry="11" fill="#F472B6" />
        </g>
      );
    }

    if (mood === "mindblown") {
      // Cute surprised little "O" mouth
      return (
        <ellipse
          cx="512"
          cy="470"
          rx="24"
          ry="28"
          fill="#0E172A"
          stroke="#22D3EE"
          strokeWidth="8"
        />
      );
    }

    if (mood === "curious") {
      // Cute small tilted "o" / cat-wondering mouth
      return (
        <path
          d="M 480 464 Q 496 478 512 464 Q 528 478 544 464"
          stroke="#22D3EE"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />
      );
    }

    if (mood === "happy") {
      // Adorable cat-smile :3
      return (
        <path
          d="M 462 452 Q 487 482 512 458 Q 537 482 562 452"
          stroke="#22D3EE"
          strokeWidth="8.5"
          strokeLinecap="round"
          fill="none"
        />
      );
    }

    return (
      <path
        d="M 468 456 Q 512 480 556 456"
        stroke="#22D3EE"
        strokeOpacity="0.9"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
    );
  };

  const renderHands = () => {
    if (!showHands || mood === "peek") return null;

    // Cute floating chibi metallic paws with glowing cyan/violet cuff rings
    if (mood === "giggle" || mood === "excited") {
      // Both hands raised high cheering! \o/
      return (
        <g>
          <g transform={`translate(154 564) rotate(${(-34 + handWave * 0.7).toFixed(1)})`}>
            <rect x="-46" y="-68" width="92" height="128" rx="46" fill={`url(#${id("head_shell")})`} stroke={`url(#${id("head_rim")})`} strokeWidth="4.5" />
            <rect x="-26" y="18" width="52" height="12" rx="6" fill="#22D3EE" />
            <circle cx="-12" cy="-32" r="10" fill="#FFFFFF" fillOpacity="0.22" />
          </g>
          <g transform={`translate(870 564) rotate(${(34 - handWave * 0.7).toFixed(1)})`}>
            <rect x="-46" y="-68" width="92" height="128" rx="46" fill={`url(#${id("head_shell")})`} stroke={`url(#${id("head_rim")})`} strokeWidth="4.5" />
            <rect x="-26" y="18" width="52" height="12" rx="6" fill="#C084FC" />
            <circle cx="-12" cy="-32" r="10" fill="#FFFFFF" fillOpacity="0.22" />
          </g>
        </g>
      );
    }

    if (mood === "starry" || mood === "mindblown") {
      // Both hands tucked cute near cheeks ("wah keren banget!!")
      return (
        <g>
          <g transform={`translate(204 590) rotate(${(24 + handWave * 0.4).toFixed(1)})`}>
            <rect x="-44" y="-62" width="88" height="118" rx="44" fill={`url(#${id("head_shell")})`} stroke={`url(#${id("head_rim")})`} strokeWidth="4.5" />
            <rect x="-24" y="16" width="48" height="11" rx="5.5" fill="#22D3EE" />
          </g>
          <g transform={`translate(820 590) rotate(${(-24 - handWave * 0.4).toFixed(1)})`}>
            <rect x="-44" y="-62" width="88" height="118" rx="44" fill={`url(#${id("head_shell")})`} stroke={`url(#${id("head_rim")})`} strokeWidth="4.5" />
            <rect x="-24" y="16" width="48" height="11" rx="5.5" fill="#C084FC" />
          </g>
        </g>
      );
    }

    if (mood === "curious") {
      // Left hand resting by hip, right hand up thinking near chin!
      return (
        <g>
          <g transform={`translate(182 742) rotate(${(18 + handWave * 0.3).toFixed(1)})`}>
            <rect x="-42" y="-58" width="84" height="110" rx="42" fill={`url(#${id("head_shell")})`} stroke={`url(#${id("head_rim")})`} strokeWidth="4.5" />
            <rect x="-22" y="-32" width="44" height="10" rx="5" fill="#22D3EE" />
          </g>
          <g transform={`translate(768 584) rotate(${(-38 - handWave * 0.35).toFixed(1)})`}>
            <rect x="-44" y="-60" width="88" height="114" rx="44" fill={`url(#${id("head_shell")})`} stroke={`url(#${id("head_rim")})`} strokeWidth="4.5" />
            <rect x="-24" y="14" width="48" height="10" rx="5" fill="#FBBF24" />
          </g>
        </g>
      );
    }

    // Wink / Happy / Idle: cute left hand waving hi, right hand relaxed
    return (
      <g>
        <g transform={`translate(160 596) rotate(${(-30 + handWave).toFixed(1)})`}>
          <rect x="-45" y="-64" width="90" height="122" rx="45" fill={`url(#${id("head_shell")})`} stroke={`url(#${id("head_rim")})`} strokeWidth="4.5" />
          <rect x="-24" y="18" width="48" height="11" rx="5.5" fill="#22D3EE" />
        </g>
        <g transform={`translate(848 738) rotate(${(-16 - handWave * 0.3).toFixed(1)})`}>
          <rect x="-42" y="-56" width="84" height="108" rx="42" fill={`url(#${id("head_shell")})`} stroke={`url(#${id("head_rim")})`} strokeWidth="4.5" />
          <rect x="-22" y="-30" width="44" height="10" rx="5" fill="#C084FC" />
        </g>
      </g>
    );
  };

  const renderMoodEmotes = () => {
    if (mood === "curious") {
      // Floating cute glowing "?" emote bubble
      return (
        <g transform={`translate(838 228) rotate(10) scale(${sparkleScale.toFixed(3)}) translate(-838 -228)`}>
          <circle cx="838" cy="228" r="46" fill="#1E1B4B" fillOpacity="0.9" stroke="#C084FC" strokeWidth="4" />
          <path
            d="M 822 214 C 822 200, 854 198, 854 214 C 854 226, 838 226, 838 238"
            stroke="#FBBF24"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="838" cy="254" r="5.5" fill="#FBBF24" />
        </g>
      );
    }

    if (mood === "wink") {
      // Cute floating sparkles + tiny playful heart
      return (
        <g>
          <path
            d="M 832 214 C 832 196, 858 196, 858 214 C 858 232, 832 248, 832 248 C 832 248, 806 232, 806 214 C 806 196, 832 196, 832 214 Z"
            fill="#F472B6"
            transform={`translate(832 224) rotate(12) scale(${sparkleScale.toFixed(3)}) translate(-832 -224)`}
          />
          <path
            d="M 188 236 L 195 256 L 215 263 L 195 270 L 188 290 L 181 270 L 161 263 L 181 256 Z"
            fill="#22D3EE"
            transform={`translate(188 263) scale(${(1.18 - sparkleScale * 0.25).toFixed(3)}) translate(-188 -263)`}
          />
        </g>
      );
    }

    if (mood === "mindblown") {
      // Cute comic shock lines + golden sparks
      return (
        <g stroke="#FBBF24" strokeWidth="8" strokeLinecap="round">
          <line x1="816" y1="226" x2="862" y2="196" />
          <line x1="836" y1="262" x2="884" y2="254" />
          <line x1="208" y1="226" x2="162" y2="196" stroke="#22D3EE" />
          <line x1="188" y1="262" x2="140" y2="254" stroke="#22D3EE" />
        </g>
      );
    }

    if (mood === "happy" || mood === "excited" || mood === "starry" || mood === "giggle") {
      return (
        <g>
          <path
            d="M 822 204 L 833 234 L 863 245 L 833 256 L 822 286 L 811 256 L 781 245 L 811 234 Z"
            fill="#FBBF24"
            transform={`translate(822 245) scale(${sparkleScale.toFixed(3)}) translate(-822 -245)`}
          />
          <path
            d="M 192 228 L 200 250 L 222 258 L 200 266 L 192 288 L 184 266 L 162 258 L 184 250 Z"
            fill="#22D3EE"
            transform={`translate(192 258) scale(${(1.22 - sparkleScale * 0.28).toFixed(3)}) translate(-192 -258)`}
          />
          <circle cx="776" cy="182" r="9" fill="#C084FC" />
          <circle cx="242" cy="196" r="7" fill="#F472B6" />
        </g>
      );
    }

    return null;
  };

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
          <linearGradient id={id("eye_star")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="48%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#A855F7" />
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
              <circle cx="512" cy="144" r="30" fill={antennaColor} fillOpacity="0.28" />
              <circle cx="512" cy="144" r="21" fill={antennaColor} stroke="#F5D0FE" strokeWidth="3" />
              <circle cx="505" cy="137" r="6.5" fill="#FFFFFF" fillOpacity="0.92" />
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

            {/* Cute Rosy Cheek Blush Glows */}
            <ellipse cx="348" cy="442" rx="34" ry="16" fill={blushFill} fillOpacity={blushOpacity} />
            <ellipse cx="676" cy="442" rx="34" ry="16" fill={blushFill} fillOpacity={blushOpacity} />
            {strongBlush && (
              <g stroke="#FDA4AF" strokeWidth="4" strokeLinecap="round" opacity="0.62">
                <line x1="336" y1="448" x2="344" y2="436" />
                <line x1="350" y1="448" x2="358" y2="436" />
                <line x1="664" y1="448" x2="672" y2="436" />
                <line x1="678" y1="448" x2="686" y2="436" />
              </g>
            )}

            {/* Expressive Eyes */}
            <g transform={`translate(${eyeOffsetX.toFixed(2)} ${eyeOffsetY.toFixed(2)})`}>
              {renderEyes()}
            </g>

            {/* Expressive Mouth */}
            {renderMouth()}

            {/* Amber Status Dot */}
            <circle cx="688" cy="306" r="10" fill="#FBBF24" fillOpacity={amberOpacity.toFixed(3)} />
            <circle cx="688" cy="306" r="18" stroke="#FBBF24" strokeOpacity={(amberOpacity * 0.45).toFixed(3)} strokeWidth="2.5" />

            {/* Floating Mood Emotes (Stars, Heart, ?, Shock lines) */}
            {renderMoodEmotes()}
          </g>

          {/* Expressive Floating Chibi Hands (on hero thumbnails / portraits) */}
          {renderHands()}
        </g>
      </svg>
    </div>
  );
};
