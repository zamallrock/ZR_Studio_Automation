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
import {
  Bookmark,
  Check,
  ChevronRight,
  MessageCircle,
  Share2,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { AutoThumbnail } from "./AutoThumbnail";
import { CameraRig } from "./CameraRig";
import type { CameraTransitionStyle } from "./CameraRig";
import {
  KineticWordStream,
  MaskedLineReveal,
  RollingCounter,
} from "./KineticText";
import { LaptopMockup } from "./LaptopMockup";
import { KineticAccentBar, LightSweepOverlay, PulseBeacon } from "./MotionFX";
import { PhoneMockup } from "./PhoneMockup";
import { RobotZRAnimated } from "./RobotZRAnimated";
import { SceneCaptions, buildAutoCaptionLines } from "../shared/SceneCaptions";
import { EASE, SPRING, progressBetween } from "../shared/easing";
import type { AccentName, AutoVideoProps, EpisodeData, SceneItem } from "./types";

const PALETTE = {
  bgDeep: "#090A10",
  bgStage: "#0E0F16",
  purpleDeep: "#690AAE",
  purpleBright: "#9635DA",
  violetLight: "#C084FC",
  cyan: "#22D3EE",
  amber: "#FBBF24",
  slateLight: "#94A3B8",
  textMain: "#F8FAFC",
  hairline: "rgba(226, 232, 240, 0.14)",
};

const getAccentHex = (accent: AccentName): { primary: string; secondary: string } => {
  if (accent === "cyan") {
    return { primary: PALETTE.cyan, secondary: PALETTE.violetLight };
  }
  if (accent === "amber") {
    return { primary: PALETTE.amber, secondary: PALETTE.cyan };
  }
  return { primary: PALETTE.violetLight, secondary: PALETTE.cyan };
};

const CAMERA_STYLES: CameraTransitionStyle[] = [
  "zoom-in",
  "whip-up",
  "dolly-left",
  "dolly-right",
  "zoom-out",
];

const FontStyles: React.FC = () => {
  const css = `
    @font-face {
      font-family: 'Bricolage Grotesque';
      src: url('${staticFile("fonts/BricolageGrotesque-600.woff2")}') format('woff2');
      font-weight: 600;
      font-style: normal;
    }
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
      font-family: 'Plus Jakarta Sans';
      src: url('${staticFile("fonts/PlusJakartaSans-400.woff2")}') format('woff2');
      font-weight: 400;
      font-style: normal;
    }
    @font-face {
      font-family: 'Plus Jakarta Sans';
      src: url('${staticFile("fonts/PlusJakartaSans-500.woff2")}') format('woff2');
      font-weight: 500;
      font-style: normal;
    }
    @font-face {
      font-family: 'Plus Jakarta Sans';
      src: url('${staticFile("fonts/PlusJakartaSans-600.woff2")}') format('woff2');
      font-weight: 600;
      font-style: normal;
    }
    @font-face {
      font-family: 'Plus Jakarta Sans';
      src: url('${staticFile("fonts/PlusJakartaSans-700.woff2")}') format('woff2');
      font-weight: 700;
      font-style: normal;
    }
    @font-face {
      font-family: 'IBM Plex Mono';
      src: url('${staticFile("fonts/IBMPlexMono-400.woff2")}') format('woff2');
      font-weight: 400;
      font-style: normal;
    }
    @font-face {
      font-family: 'IBM Plex Mono';
      src: url('${staticFile("fonts/IBMPlexMono-500.woff2")}') format('woff2');
      font-weight: 500;
      font-style: normal;
    }
    @font-face {
      font-family: 'IBM Plex Mono';
      src: url('${staticFile("fonts/IBMPlexMono-600.woff2")}') format('woff2');
      font-weight: 600;
      font-style: normal;
    }
    body, div, span, p {
      -webkit-font-smoothing: antialiased;
      text-rendering: geometricPrecision;
    }
  `;
  return <style>{css}</style>;
};

/**
 * Beat Concept 1: Official Robot ZR Dual-Monitor Desk + Minimalist Flow Rail
 * (Completely replaces old thick 3-card box diagram)
 */
const DeskFlowVisual: React.FC<{
  scene: SceneItem;
  primary: string;
  secondary: string;
}> = ({ scene, primary, secondary }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = Array.isArray(scene.ui_items) ? scene.ui_items.slice(0, 3) : [];
  const railProg = progressBetween(frame, 12, 34, EASE.expoOut);

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 28,
      }}
    >
      {/* Hero Official Robot ZR Desk Artwork */}
      <div style={{ position: "relative", display: "flex", justifyContent: "center", width: "100%" }}>
        {typeof scene.metric_value === "number" && (
          <div
            style={{
              position: "absolute",
              right: 28,
              top: 26,
              zIndex: 10,
              display: "flex",
              alignItems: "baseline",
              gap: 6,
              fontFamily: "'Bricolage Grotesque', sans-serif",
              fontSize: 52,
              fontWeight: 800,
              color: PALETTE.amber,
              textShadow: "0 6px 24px rgba(0,0,0,0.8)",
            }}
          >
            <RollingCounter
              to={scene.metric_value}
              suffix={scene.metric_suffix || ""}
              startFrame={10}
              durationFrames={30}
            />
          </div>
        )}
        <RobotZRAnimated
          size={720}
          variant="desk"
          mood="idle"
          playEntrance
          softBottomFade
          rimGlow
        />
      </div>

      {/* Minimalist Horizontal Flow Rail (clean hairlines, no heavy boxes) */}
      <div style={{ width: "100%", maxWidth: 880, display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: "0.14em",
              color: primary,
            }}
          >
            {scene.ui_title}
          </span>
          <span
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 16,
              color: PALETTE.slateLight,
            }}
          >
            01 - 0{items.length}
          </span>
        </div>

        {/* Continuous progress rail */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 3,
            backgroundColor: "rgba(226, 232, 240, 0.14)",
            borderRadius: 999,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              height: "100%",
              width: `${(railProg * 100).toFixed(2)}%`,
              background: `linear-gradient(90deg, ${PALETTE.purpleDeep}, ${primary}, ${secondary})`,
              borderRadius: 999,
            }}
          />
        </div>

        {/* Clean 3-column typographic steps */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 20,
          }}
        >
          {items.map((item, idx) => {
            const p = spring({
              frame: Math.max(0, frame - (14 + idx * 8)),
              fps,
              config: SPRING.silk,
            });
            const op = interpolate(p, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const ty = interpolate(p, [0, 1], [16, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  opacity: op,
                  transform: `translateY(${ty.toFixed(2)}px)`,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      fontFamily: "'IBM Plex Mono', monospace",
                      fontSize: 16,
                      fontWeight: 600,
                      color: idx === 1 ? secondary : idx === 2 ? PALETTE.amber : primary,
                    }}
                  >
                    0{idx + 1}
                  </span>
                  {idx < items.length - 1 && <ChevronRight size={14} color={PALETTE.slateLight} />}
                </div>
                <span
                  style={{
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    fontSize: 22,
                    fontWeight: 600,
                    lineHeight: 1.3,
                    color: PALETTE.textMain,
                  }}
                >
                  {item}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Beat Concept 2: 3D Pro Laptop (Live CLI Stream) + Official Robot ZR
 */
const LaptopStageVisual: React.FC<{
  scene: SceneItem;
  primary: string;
  secondary: string;
  enableAudio?: boolean;
}> = ({ scene, primary, secondary, enableAudio = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = Array.isArray(scene.ui_items) ? scene.ui_items.slice(0, 3) : [];
  const cmdText = scene.terminal_command || "$ zr run --auto --verify";
  const typedCount = Math.floor(
    interpolate(frame, [10, 42], [0, cmdText.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );
  const showCaret = frame >= 10 && frame % 16 < 10;
  const laptopCursorCues = [
    { moveFromFrame: 18, clickFrame: 42, xPct: 82, yPct: 40, color: PALETTE.amber },
    { moveFromFrame: 56, clickFrame: 80, xPct: 82, yPct: 60, color: secondary },
  ];

  return (
    <div style={{ position: "relative", width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
      {enableAudio &&
        laptopCursorCues.map((cue, idx) => (
          <Sequence key={`laptop-sfx-${idx}`} from={cue.clickFrame} durationInFrames={10}>
            <Audio src={staticFile("sfx/focus.mp3")} volume={0.24} />
          </Sequence>
        ))}
      {/* Official Robot ZR peeking warmly above upper-right of the 3D laptop */}
      <div
        style={{
          position: "absolute",
          right: 22,
          top: -158,
          zIndex: 8,
          pointerEvents: "none",
        }}
      >
        <RobotZRAnimated
          size={256}
          variant="smirk"
          mood="happy"
          lookX={-0.7}
          lookY={0.4}
          softBottomFade
          rimGlow={false}
        />
      </div>

      <LaptopMockup
        variant="laptop"
        width={830}
        screenHeight={440}
        startFrame={6}
        tiltDirection="left"
        accentColor={primary}
        secondaryColor={secondary}
        windowTitle={scene.ui_title}
        showWindowChrome
        cursorCues={laptopCursorCues}
        style={{ zIndex: 12 }}
      >
        <div
          style={{
            padding: "28px 32px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
            flex: 1,
          }}
        >
          {/* Typed command prompt */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              paddingBottom: 16,
              borderBottom: `1px solid ${PALETTE.hairline}`,
            }}
          >
            <Terminal size={22} color={secondary} />
            <span
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 21,
                fontWeight: 600,
                color: secondary,
              }}
            >
              {cmdText.slice(0, typedCount)}
              <span style={{ opacity: showCaret ? 1 : 0, color: PALETTE.textMain }}>▍</span>
            </span>
          </div>

          {/* Clean CLI log rows (hairline separators, zero thick card boxes) */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {items.map((item, idx) => {
              const p = spring({
                frame: Math.max(0, frame - (18 + idx * 9)),
                fps,
                config: SPRING.silk,
              });
              const cueAge =
                idx === 0
                  ? frame - laptopCursorCues[0].clickFrame
                  : idx === 1
                    ? frame - laptopCursorCues[1].clickFrame
                    : -1;
              const hit =
                cueAge >= 0 && cueAge <= 24
                  ? interpolate(cueAge, [0, 4, 24], [0, 1, 0], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: EASE.expoOut,
                    })
                  : 0;
              const op = interpolate(p, [0, 1], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              const done = frame >= 36 + idx * 14;
              const statusColor = hit > 0.15 ? PALETTE.amber : done ? "#4ADE80" : primary;

              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "16px 14px",
                    borderRadius: 10,
                    backgroundColor: hit > 0.08 ? `rgba(192, 132, 252, ${(0.08 + hit * 0.12).toFixed(2)})` : "transparent",
                    borderBottom: `1px solid ${PALETTE.hairline}`,
                    opacity: op,
                    transform: `translateX(${interpolate(p, [0, 1], [-18, 0]).toFixed(2)}px)`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        backgroundColor: `${statusColor}22`,
                        border: `1.5px solid ${statusColor}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {done && <Check size={14} color={statusColor} strokeWidth={3} />}
                    </div>
                    <span
                      style={{
                        fontFamily: "'Plus Jakarta Sans', sans-serif",
                        fontSize: 23,
                        fontWeight: 600,
                        color: PALETTE.textMain,
                      }}
                    >
                      {item}
                    </span>
                  </div>
                  <span
                    style={{
                      fontFamily: "'IBM Plex Mono', monospace",
                      fontSize: 14,
                      fontWeight: 600,
                      color: statusColor,
                    }}
                  >
                    {done ? "OK" : "RUN"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </LaptopMockup>
    </div>
  );
};

/**
 * Beat Concept 3: Side-by-side Official Robot ZR + 3D Flagship Phone
 */
const PhoneStageVisual: React.FC<{
  scene: SceneItem;
  primary: string;
  secondary: string;
  enableAudio?: boolean;
}> = ({ scene, primary, secondary, enableAudio = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = Array.isArray(scene.ui_items) ? scene.ui_items.slice(0, 3) : [];
  const phoneTapCues = [
    { frame: 34, xPct: 84, yPct: 30, color: PALETTE.amber },
    { frame: 74, xPct: 84, yPct: 88, color: secondary },
  ];
  const actionAge = frame - phoneTapCues[1].frame;
  const actionPulse =
    actionAge >= 0 && actionAge <= 22
      ? interpolate(actionAge, [0, 5, 22], [0, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE.expoOut,
        })
      : 0;

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 24,
        paddingLeft: 8,
        paddingRight: 8,
      }}
    >
      {enableAudio &&
        phoneTapCues.map((cue, idx) => (
          <Sequence key={`phone-sfx-${idx}`} from={cue.frame} durationInFrames={10}>
            <Audio src={staticFile("sfx/focus.mp3")} volume={0.24} />
          </Sequence>
        ))}
      {/* Left: Official Robot ZR leaning slightly toward the Phone */}
      <div
        style={{
          flex: "0 0 38%",
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-end",
        }}
      >
        <RobotZRAnimated
          size={520}
          variant="smirk"
          mood="smirk"
          lookX={0.8}
          lookY={0.1}
          playEntrance
          softBottomFade
          rimGlow
        />
      </div>

      {/* Right: 3D Flagship Smartphone angled subtly toward Robot ZR */}
      <div style={{ flex: "0 0 58%", display: "flex", justifyContent: "center" }}>
        <PhoneMockup
          width={392}
          height={640}
          startFrame={8}
          tiltDirection="right"
          restingTiltDeg={-7}
          accentColor={primary}
          secondaryColor={secondary}
          statusTime={scene.phone_status_time || "09:41"}
          notchStyle="island"
          tapCues={phoneTapCues}
        >
          <div
            style={{
              padding: "24px 20px",
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {/* Clean mobile app header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  paddingBottom: 14,
                  borderBottom: `1px solid ${PALETTE.hairline}`,
                }}
              >
                <Zap size={20} color={primary} />
                <span
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 16,
                    fontWeight: 600,
                    color: PALETTE.textMain,
                    letterSpacing: "0.02em",
                  }}
                >
                  {scene.ui_title}
                </span>
              </div>

              {/* Minimal feed rows with clean hairlines */}
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {items.map((item, idx) => {
                  const p = spring({
                    frame: Math.max(0, frame - (16 + idx * 8)),
                    fps,
                    config: SPRING.silk,
                  });
                  const tapAge = idx === 0 ? frame - phoneTapCues[0].frame : -1;
                  const hit =
                    tapAge >= 0 && tapAge <= 24
                      ? interpolate(tapAge, [0, 4, 24], [0, 1, 0], {
                          extrapolateLeft: "clamp",
                          extrapolateRight: "clamp",
                          easing: EASE.expoOut,
                        })
                      : 0;
                  const op = interpolate(p, [0, 1], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  });
                  const dotColor = hit > 0.15 ? PALETTE.amber : idx === 1 ? secondary : primary;
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: "16px 10px",
                        borderRadius: 12,
                        backgroundColor: hit > 0.08 ? `rgba(251, 191, 36, ${(0.08 + hit * 0.1).toFixed(2)})` : "transparent",
                        borderBottom: `1px solid ${PALETTE.hairline}`,
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 12,
                        opacity: op,
                        transform: `translateY(${interpolate(p, [0, 1], [14, 0]).toFixed(2)}px) scale(${(1 + hit * 0.02).toFixed(4)})`,
                      }}
                    >
                      <div
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: "50%",
                          backgroundColor: dotColor,
                          marginTop: 8,
                          flexShrink: 0,
                          boxShadow: `0 0 10px ${dotColor}`,
                        }}
                      />
                      <span
                        style={{
                          fontFamily: "'Plus Jakarta Sans', sans-serif",
                          fontSize: 20,
                          fontWeight: 600,
                          color: PALETTE.textMain,
                          lineHeight: 1.32,
                        }}
                      >
                        {item}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Clean bottom live-sync action bar */}
            <div
              style={{
                padding: "13px 16px",
                borderRadius: 14,
                backgroundColor: "rgba(23, 24, 36, 0.96)",
                border: `1px solid ${actionPulse > 0.15 ? secondary : "rgba(192, 132, 252, 0.36)"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                transform: `scale(${(1 - actionPulse * 0.03).toFixed(4)})`,
              }}
            >
              <span
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 13,
                  fontWeight: 600,
                  color: PALETTE.slateLight,
                  letterSpacing: "0.08em",
                }}
              >
                {scene.phone_action_label || "LIVE SYNC"}
              </span>
              <span
                style={{
                  padding: "4px 12px",
                  borderRadius: 999,
                  backgroundColor: secondary,
                  color: "#04060D",
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {scene.phone_action_cta || "AKTIF"}
              </span>
            </div>
          </div>
        </PhoneMockup>
      </div>
    </div>
  );
};

const SceneVisual: React.FC<{
  scene: SceneItem;
  primary: string;
  secondary: string;
  enableAudio: boolean;
}> = ({ scene, primary, secondary, enableAudio }) => {
  if (scene.visual_type === "phone") {
    return <PhoneStageVisual scene={scene} primary={primary} secondary={secondary} enableAudio={enableAudio} />;
  }
  if (scene.visual_type === "laptop") {
    return <LaptopStageVisual scene={scene} primary={primary} secondary={secondary} enableAudio={enableAudio} />;
  }
  return <DeskFlowVisual scene={scene} primary={primary} secondary={secondary} />;
};

const SceneBeat: React.FC<{
  scene: SceneItem;
  sceneIndex: number;
  totalScenes: number;
  hookBadge: string;
  durationFrames: number;
  enableAudio: boolean;
  hasOutro: boolean;
}> = ({ scene, sceneIndex, totalScenes, hookBadge, durationFrames, enableAudio, hasOutro }) => {
  const frame = useCurrentFrame();
  const { primary, secondary } = getAccentHex(scene.accent);
  const enterStyle = CAMERA_STYLES[sceneIndex % CAMERA_STYLES.length];
  const exitStyle = CAMERA_STYLES[(sceneIndex + 1) % CAMERA_STYLES.length];
  const isLast = sceneIndex === totalScenes - 1 && !hasOutro;
  const sfxFile = scene.sfx === "focus" ? "sfx/focus.mp3" : "sfx/whoosh.mp3";
  const hookDotPulse = 0.65 + 0.35 * (0.5 + 0.5 * Math.sin(frame * 0.28));

  return (
    <AbsoluteFill>
      {enableAudio &&
        (sceneIndex === 0 ? (
          <Sequence from={4} durationInFrames={16}>
            <Audio src={staticFile("sfx/whoosh.mp3")} volume={0.30} />
          </Sequence>
        ) : (
          <Audio src={staticFile(sfxFile)} volume={0.42} />
        ))}
      <CameraRig
        enterStyle={enterStyle}
        exitStyle={exitStyle}
        sceneDurationFrames={durationFrames}
        noExit={isLast}
        driftScale={0.024}
        maxBlurPx={sceneIndex === 0 ? 0 : 1.6}
      >
        {/* Clean 9:16 Safe-Zone Stage above SceneCaptions (bottom: 396px) */}
        <div
          style={{
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            paddingTop: 215,
            paddingBottom: 540,
            paddingLeft: 64,
            paddingRight: 88,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          {/* Minimalist editorial header */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16, flexShrink: 0 }}>
            {sceneIndex === 0 ? (
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 18px",
                    borderRadius: 999,
                    backgroundColor: "rgba(150, 53, 218, 0.20)",
                    border: `1.5px solid ${primary}88`,
                    boxShadow: `0 0 24px ${primary}33`,
                  }}
                >
                  <div
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: "50%",
                      backgroundColor: PALETTE.cyan,
                      boxShadow: `0 0 12px ${PALETTE.cyan}`,
                      opacity: hookDotPulse,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: "'IBM Plex Mono', monospace",
                      fontSize: 19,
                      fontWeight: 600,
                      letterSpacing: "0.18em",
                      textTransform: "uppercase",
                      color: PALETTE.textMain,
                    }}
                  >
                    {hookBadge}
                  </span>
                </div>
                <KineticAccentBar
                  color={primary}
                  secondaryColor={secondary}
                  startFrame={4}
                  width={132}
                  height={4}
                />
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <span
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 20,
                    fontWeight: 600,
                    letterSpacing: "0.2em",
                    textTransform: "uppercase",
                    color: primary,
                  }}
                >
                  {`0${sceneIndex + 1} / 0${totalScenes}`}
                </span>
                <div
                  style={{
                    height: 1.5,
                    flex: 1,
                    maxWidth: 160,
                    background: `linear-gradient(90deg, ${primary}99, transparent)`,
                  }}
                />
              </div>
            )}

            <KineticWordStream
              text={scene.headline}
              highlightWords={scene.highlight_words || []}
              accentColor={primary}
              accentGlow={`${primary}55`}
              startFrame={4}
              stepFrames={4}
              fontSize={66}
              fontFamily="'Bricolage Grotesque', sans-serif"
              align="left"
              color={PALETTE.textMain}
              lineHeight={1.06}
            />

            <MaskedLineReveal startFrame={10} durationFrames={22}>
              <p
                style={{
                  margin: 0,
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 29,
                  fontWeight: 500,
                  color: PALETTE.slateLight,
                  lineHeight: 1.32,
                }}
              >
                {scene.subline}
              </p>
            </MaskedLineReveal>
          </div>

          {/* Dedicated Hero Visual Stage */}
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
            }}
          >
            <SceneVisual
              scene={scene}
              primary={primary}
              secondary={secondary}
              enableAudio={enableAudio}
            />
          </div>
        </div>
      </CameraRig>

      <LightSweepOverlay color={primary} startFrame={2} durationFrames={18} />
    </AbsoluteFill>
  );
};

const pickOutroPillIcon = (label: string, idx: number, isPrimary: boolean) => {
  const low = (label || "").toLowerCase();
  if (/komen|komentar|tanya|diskusi|tulis|cerita|pendapat|pilih/i.test(low)) {
    return MessageCircle;
  }
  if (/simpan|save|bookmark|catat/i.test(low)) {
    return Bookmark;
  }
  if (/bagikan|share|kirim|tag/i.test(low)) {
    return Share2;
  }
  if (/coba|pakai|tes|cek|mulai|praktek|setup/i.test(low)) {
    return Zap;
  }
  return isPrimary ? Sparkles : idx === 0 ? Bookmark : Share2;
};

const resolveOutroHighlights = (headline: string, explicit?: string[]): string[] => {
  if (explicit && explicit.length > 0) return explicit;
  const words = headline.trim().split(/\s+/).filter(Boolean);
  const hits = words.filter((w) =>
    /^(follow|simpan|komen|komentar|coba|bagikan|kirim|save|share|gratis|besok|sekarang|mulai|cek)/i.test(
      w.replace(/[^a-zA-Z0-9]/g, ""),
    ),
  );
  if (hits.length > 0) return hits;
  return words.length > 0 ? [words[words.length - 1]] : [];
};

const OutroScene: React.FC<{
  episode: EpisodeData;
  durationFrames: number;
}> = ({ episode, durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = episode.outro || {};
  const handle = cfg.handle || "@zamallrock";
  const kicker = (cfg.kicker || "LANJUT EXPLORE").toUpperCase();
  const headline = cfg.headline || "Simpan & Follow";
  const highlightWords = resolveOutroHighlights(headline, cfg.highlight_words);
  const subline = cfg.subline || `Update AI & tech harian bareng ${handle}`;
  const ctaPills =
    cfg.cta_pills && cfg.cta_pills.length > 0
      ? cfg.cta_pills.slice(0, 3)
      : ["Simpan", "Bagikan", `Follow ${handle}`];

  const glintP = progressBetween(frame, 20, 38, EASE.whipInOut);
  const glintX = interpolate(glintP, [0, 1], [-120, 220], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glintOp = interpolate(glintP, [0, 0.3, 0.7, 1], [0, 0.45, 0.35, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <CameraRig
        enterStyle="zoom-in"
        noExit
        maxBlurPx={0}
        driftScale={0.024}
        sceneDurationFrames={durationFrames}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            paddingTop: 215,
            paddingBottom: 550,
            paddingLeft: 64,
            paddingRight: 72,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Top editorial kicker flanked by subtle cyan hairlines */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 18,
              width: "100%",
            }}
          >
            <div
              style={{
                height: 1.5,
                width: 78,
                background: `linear-gradient(90deg, transparent, ${PALETTE.cyan}AA)`,
              }}
            />
            <span
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 21,
                fontWeight: 600,
                letterSpacing: "0.24em",
                color: PALETTE.cyan,
              }}
            >
              {kicker}
            </span>
            <div
              style={{
                height: 1.5,
                width: 78,
                background: `linear-gradient(90deg, ${PALETTE.cyan}AA, transparent)`,
              }}
            />
          </div>

          {/* Center Hero Robot ZR with expanding PulseBeacon rings */}
          <div
            style={{
              position: "relative",
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginTop: 4,
              marginBottom: -18,
            }}
          >
            <PulseBeacon color={PALETTE.violetLight} size={440} startFrame={0} />
            <PulseBeacon color={PALETTE.cyan} size={350} startFrame={24} />
            {durationFrames >= 90 && (
              <PulseBeacon color={PALETTE.purpleBright} size={420} startFrame={58} />
            )}
            <RobotZRAnimated
              size={460}
              variant="smirk"
              mood={cfg.robot_mood || "happy"}
              playEntrance
              softBottomFade
              rimGlow
            />
          </div>

          {/* Brand anchor + headline + subtitle + 3 staggered CTA pills */}
          <div
            style={{
              position: "relative",
              zIndex: 8,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 18,
              width: "100%",
            }}
          >
            <KineticAccentBar
              color={PALETTE.purpleDeep}
              secondaryColor={PALETTE.cyan}
              startFrame={4}
              width={180}
              height={4}
            />

            <KineticWordStream
              text={headline}
              highlightWords={highlightWords}
              accentColor={PALETTE.violetLight}
              accentGlow="rgba(192, 132, 252, 0.56)"
              startFrame={5}
              stepFrames={4}
              fontSize={68}
              fontFamily="'Bricolage Grotesque', sans-serif"
              align="center"
              color={PALETTE.textMain}
              lineHeight={1.04}
            />

            <MaskedLineReveal startFrame={10} durationFrames={18}>
              <p
                style={{
                  margin: 0,
                  textAlign: "center",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 26,
                  fontWeight: 500,
                  color: "#CBD5E1",
                  lineHeight: 1.34,
                  maxWidth: 780,
                }}
              >
                {subline}
              </p>
            </MaskedLineReveal>

            {/* 3 Staggered Animated CTA Pills */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                alignItems: "center",
                gap: 14,
                marginTop: 6,
              }}
            >
              {ctaPills.map((label, idx) => {
                const isPrimary = idx === ctaPills.length - 1;
                const p = spring({
                  frame: Math.max(0, frame - (12 + idx * 5)),
                  fps,
                  config: SPRING.snappy,
                });
                const op = interpolate(p, [0, 1], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const ty = interpolate(p, [0, 1], [20, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const sc = interpolate(p, [0, 1], [0.88, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const IconComp = pickOutroPillIcon(label, idx, isPrimary);
                const iconColor = isPrimary ? "#FFFFFF" : idx === 0 ? PALETTE.violetLight : PALETTE.cyan;

                return (
                  <div
                    key={idx}
                    style={{
                      position: "relative",
                      overflow: "hidden",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 10,
                      padding: isPrimary ? "14px 26px" : "13px 22px",
                      borderRadius: 999,
                      background: isPrimary
                        ? `linear-gradient(135deg, ${PALETTE.purpleDeep} 0%, ${PALETTE.purpleBright} 100%)`
                        : "rgba(23, 24, 36, 0.92)",
                      border: isPrimary
                        ? "1.5px solid rgba(216, 180, 254, 0.72)"
                        : idx === 0
                          ? "1.5px solid rgba(192, 132, 252, 0.42)"
                          : "1.5px solid rgba(34, 211, 238, 0.42)",
                      boxShadow: isPrimary
                        ? "0 12px 34px rgba(150, 53, 218, 0.52)"
                        : "0 10px 24px rgba(0, 0, 0, 0.45)",
                      opacity: op,
                      transform: `translateY(${ty.toFixed(2)}px) scale(${sc.toFixed(4)})`,
                    }}
                  >
                    <IconComp size={20} color={iconColor} strokeWidth={2.4} />
                    <span
                      style={{
                        fontFamily: "'Plus Jakarta Sans', sans-serif",
                        fontSize: 22,
                        fontWeight: 700,
                        color: PALETTE.textMain,
                        letterSpacing: "0.01em",
                      }}
                    >
                      {label}
                    </span>
                    {isPrimary && (
                      <div
                        style={{
                          position: "absolute",
                          top: "-35%",
                          left: `${glintX.toFixed(1)}%`,
                          width: "34%",
                          height: "170%",
                          transform: "rotate(22deg)",
                          background:
                            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
                          opacity: glintOp,
                          pointerEvents: "none",
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </CameraRig>

      <LightSweepOverlay color={PALETTE.violetLight} startFrame={2} durationFrames={20} />
    </AbsoluteFill>
  );
};

export const AutoVideo: React.FC<AutoVideoProps> = ({ episode }) => {
  const { durationInFrames, fps } = useVideoConfig();
  const scenes = episode.scenes && episode.scenes.length > 0 ? episode.scenes : [];
  const totalWeight = scenes.reduce((acc, s) => acc + (s.weight || 1), 0) || 1;
  const coverIntroFrames = Math.max(0, Math.min(24, Math.round(episode.cover_intro_frames ?? 15)));
  const outroEnabled = episode.outro?.enabled !== false;

  const hasExplicitOutroStart =
    outroEnabled &&
    typeof episode.outro_start_frame === "number" &&
    episode.outro_start_frame >= coverIntroFrames + 30 &&
    episode.outro_start_frame < durationInFrames - 20;

  let outroStartFrame: number;
  let outroFrames: number;
  let contentFrames: number;
  let isVoiceSyncedOutro: boolean;

  if (hasExplicitOutroStart && typeof episode.outro_start_frame === "number") {
    outroStartFrame = Math.round(episode.outro_start_frame);
    outroFrames = durationInFrames - outroStartFrame;
    contentFrames = Math.max(60, outroStartFrame - coverIntroFrames);
    isVoiceSyncedOutro =
      episode.outro_mode === "voice_synced" ||
      (typeof episode.audio_duration_sec === "number" &&
        outroStartFrame < coverIntroFrames + Math.round(episode.audio_duration_sec * fps) - 6);
  } else {
    outroFrames = outroEnabled
      ? Math.max(0, Math.min(90, Math.round(episode.outro_frames ?? 75)))
      : 0;
    contentFrames = Math.max(60, durationInFrames - coverIntroFrames - outroFrames);
    outroStartFrame = coverIntroFrames + contentFrames;
    isVoiceSyncedOutro = false;
  }

  const voEndFrame =
    typeof episode.audio_duration_sec === "number"
      ? Math.min(durationInFrames, coverIntroFrames + Math.ceil(episode.audio_duration_sec * fps))
      : outroStartFrame;

  let cursor = coverIntroFrames;
  const timedScenes = scenes.map((scene, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === scenes.length - 1;
    const rawDur = Math.max(45, Math.round(((scene.weight || 1) / totalWeight) * contentFrames));
    const endTarget = isLast ? outroStartFrame : Math.min(outroStartFrame, cursor + rawDur);
    const overlapHead = isFirst && coverIntroFrames >= 6 ? 4 : 0;
    const from = Math.max(0, cursor - overlapHead);
    const dur = Math.max(1, endTarget - from);
    cursor = endTarget;
    return { scene, from, dur };
  });

  const captionLines =
    episode.caption_lines && episode.caption_lines.length > 0
      ? episode.caption_lines.map((line) => ({
          ...line,
          startFrame: line.startFrame + coverIntroFrames,
          endFrame: line.endFrame + coverIntroFrames,
          tokens: line.tokens.map((tok) => ({
            ...tok,
            startFrame: tok.startFrame + coverIntroFrames,
            endFrame: tok.endFrame + coverIntroFrames,
          })),
        }))
      : timedScenes.flatMap(({ scene, from, dur }) =>
          buildAutoCaptionLines(
            scene.subtitle_text || scene.subline || "",
            from + 6,
            Math.max(36, dur - 14),
            5,
          ),
        );

  const bgmVolume = (f: number): number => {
    const fadeTailStart = Math.max(0, durationInFrames - (isVoiceSyncedOutro ? 16 : 18));
    const tailFade = interpolate(f, [fadeTailStart, durationInFrames], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    if (outroFrames > 0 && isVoiceSyncedOutro) {
      if (f < outroStartFrame - 4) {
        return (
          interpolate(f, [0, coverIntroFrames + 15], [0.36, 0.22], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }) * tailFade
        );
      }
      if (f < voEndFrame - 2) {
        return (
          interpolate(f, [outroStartFrame - 4, outroStartFrame + 10], [0.22, 0.26], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }) * tailFade
        );
      }
      const swellEnd = Math.max(voEndFrame, Math.min(durationInFrames - 10, voEndFrame + 8));
      return (
        interpolate(f, [voEndFrame - 2, swellEnd], [0.26, 0.40], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }) * tailFade
      );
    }

    if (outroFrames > 0 && f >= outroStartFrame - 4) {
      const swell = interpolate(f, [outroStartFrame - 4, outroStartFrame + 10], [0.22, 0.40], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      return swell * tailFade;
    }

    const hookEnvelope = interpolate(f, [0, coverIntroFrames + 15], [0.36, 0.22], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return hookEnvelope * tailFade;
  };

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(175deg, ${PALETTE.bgDeep} 0%, ${PALETTE.bgStage} 48%, #06070C 100%)`,
      }}
    >
      <FontStyles />

      {/* Rich dual volumetric ZR obsidian-violet-cyan key lighting */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 74% 48% at 50% 40%, rgba(150, 53, 218, 0.22) 0%, rgba(105, 10, 174, 0.10) 46%, transparent 78%)",
          pointerEvents: "none",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 56% 36% at 84% 76%, rgba(34, 211, 238, 0.08) 0%, transparent 72%)",
          pointerEvents: "none",
        }}
      />
      {/* Subtle architectural dot-grid for HD depth without clutter */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "radial-gradient(rgba(148, 163, 184, 0.12) 1.2px, transparent 1.2px)",
          backgroundSize: "44px 44px",
          opacity: 0.55,
          maskImage:
            "radial-gradient(ellipse 78% 66% at 50% 46%, black 22%, transparent 94%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 78% 66% at 50% 46%, black 22%, transparent 94%)",
          pointerEvents: "none",
        }}
      />
      {/* Ultra-fine anti-banding luminance texture (prevents H.264 yuv420p dark violet banding) */}
      <AbsoluteFill
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.012) 0px, rgba(255,255,255,0.012) 1px, transparent 1px, transparent 3px)",
          pointerEvents: "none",
        }}
      />

      {episode.has_voiceover !== false && (
        <>
          <Audio src={staticFile("audio/bgm.mp3")} volume={bgmVolume} loop />
          <Sequence from={0} durationInFrames={30}>
            <Audio src={staticFile("sfx/hook-impact.mp3")} volume={0.65} />
          </Sequence>
          <Sequence from={coverIntroFrames}>
            <Audio
              src={staticFile(episode.voiceover_file || "audio/vo_motion.mp3")}
              volume={1.0}
            />
          </Sequence>
          {outroFrames > 0 && (
            <Sequence from={outroStartFrame} durationInFrames={Math.min(60, outroFrames)}>
              <Audio
                src={staticFile("sfx/outro-stinger.mp3")}
                volume={isVoiceSyncedOutro ? 0.34 : 0.62}
              />
            </Sequence>
          )}
        </>
      )}

      {coverIntroFrames > 0 && (
        <AbsoluteFill style={{ zIndex: 60 }}>
          <Sequence from={0} durationInFrames={coverIntroFrames}>
            <AutoThumbnail episode={episode} animated durationFrames={coverIntroFrames} />
          </Sequence>
        </AbsoluteFill>
      )}

      <AbsoluteFill style={{ zIndex: 20 }}>
        {timedScenes.map(({ scene, from, dur }, idx) => (
          <Sequence key={scene.id || idx} from={from} durationInFrames={dur}>
            <SceneBeat
              scene={scene}
              sceneIndex={idx}
              totalScenes={timedScenes.length}
              hookBadge={episode.hook_badge || "AI TECH UPDATE"}
              durationFrames={dur}
              enableAudio={episode.has_voiceover !== false}
              hasOutro={outroFrames > 0}
            />
          </Sequence>
        ))}

        {outroFrames > 0 && (
          <Sequence from={outroStartFrame} durationInFrames={outroFrames}>
            <OutroScene episode={episode} durationFrames={outroFrames} />
          </Sequence>
        )}
      </AbsoluteFill>

      {/* @zamallrock Signature Word-Highlight Caption Pill (9:16 Safe-Zone bottom: 396px) */}
      <SceneCaptions
        lines={captionLines}
        accentColor="#C084FC"
        bottomPx={396}
        paddingLeftPx={52}
        paddingRightPx={104}
        maxWidthPx={920}
        fontSizePx={34}
        hideAfterFrame={outroFrames > 0 && !isVoiceSyncedOutro ? outroStartFrame : undefined}
      />

      {/* @zamallrock Glass Pill Watermark (9:16 Safe-Zone bottom: 330px; persistent across OutroScene) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 330,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
          zIndex: 40,
          opacity: 0.96,
        }}
      >
        <Img
          src={staticFile("credit/badge-zamallrock-glass.png")}
          style={{ width: 210 }}
        />
      </div>
    </AbsoluteFill>
  );
};
