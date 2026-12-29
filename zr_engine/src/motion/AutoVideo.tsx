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
import { Check, ChevronRight, Terminal, Zap } from "lucide-react";
import { AutoThumbnail } from "./AutoThumbnail";
import { CameraRig, CameraTransitionStyle } from "./CameraRig";
import {
  KineticWordStream,
  MaskedLineReveal,
  RollingCounter,
} from "./KineticText";
import { LaptopMockup } from "./LaptopMockup";
import { LightSweepOverlay } from "./MotionFX";
import { PhoneMockup } from "./PhoneMockup";
import { RobotZRAnimated } from "./RobotZRAnimated";
import { SceneCaptions, buildAutoCaptionLines } from "../shared/SceneCaptions";
import { EASE, SPRING, progressBetween } from "../shared/easing";
import { AccentName, AutoVideoProps, SceneItem } from "./types";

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
  const items = scene.ui_items.slice(0, 3);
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
}> = ({ scene, primary, secondary }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = scene.ui_items.slice(0, 3);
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
}> = ({ scene, primary, secondary }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = scene.ui_items.slice(0, 3);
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
          restingTiltDeg={-10}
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
}> = ({ scene, primary, secondary }) => {
  if (scene.visual_type === "phone") {
    return <PhoneStageVisual scene={scene} primary={primary} secondary={secondary} />;
  }
  if (scene.visual_type === "laptop") {
    return <LaptopStageVisual scene={scene} primary={primary} secondary={secondary} />;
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
}> = ({ scene, sceneIndex, totalScenes, hookBadge, durationFrames, enableAudio }) => {
  const { primary, secondary } = getAccentHex(scene.accent);
  const enterStyle = CAMERA_STYLES[sceneIndex % CAMERA_STYLES.length];
  const exitStyle = CAMERA_STYLES[(sceneIndex + 1) % CAMERA_STYLES.length];
  const isLast = sceneIndex === totalScenes - 1;
  const sfxFile = scene.sfx === "focus" ? "sfx/focus.mp3" : "sfx/whoosh.mp3";

  return (
    <AbsoluteFill>
      {enableAudio && <Audio src={staticFile(sfxFile)} volume={0.34} />}
      <CameraRig
        enterStyle={enterStyle}
        exitStyle={exitStyle}
        sceneDurationFrames={durationFrames}
        noExit={isLast}
        driftScale={0.032}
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
                {sceneIndex === 0 ? hookBadge : `0${sceneIndex + 1} / 0${totalScenes}`}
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
            <SceneVisual scene={scene} primary={primary} secondary={secondary} />
          </div>
        </div>
      </CameraRig>

      <LightSweepOverlay color={primary} startFrame={2} durationFrames={18} />
    </AbsoluteFill>
  );
};

export const AutoVideo: React.FC<AutoVideoProps> = ({ episode }) => {
  const { durationInFrames } = useVideoConfig();
  const scenes = episode.scenes && episode.scenes.length > 0 ? episode.scenes : [];
  const totalWeight = scenes.reduce((acc, s) => acc + (s.weight || 1), 0) || 1;
  const coverIntroFrames = Math.max(0, Math.min(15, Math.round(episode.cover_intro_frames ?? 8)));
  const contentFrames = Math.max(45, durationInFrames - coverIntroFrames);

  let cursor = coverIntroFrames;
  const timedScenes = scenes.map((scene, idx) => {
    const isLast = idx === scenes.length - 1;
    const rawDur = Math.max(45, Math.round(((scene.weight || 1) / totalWeight) * contentFrames));
    const dur = isLast ? Math.max(45, durationInFrames - cursor) : Math.min(rawDur, durationInFrames - cursor);
    const from = cursor;
    cursor += dur;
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

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(175deg, ${PALETTE.bgDeep} 0%, ${PALETTE.bgStage} 48%, #07080D 100%)`,
      }}
    >
      <FontStyles />

      {/* Clean single atmospheric key glow (replaces old noisy multi-layer backdrop) */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 72% 48% at 50% 42%, rgba(150, 53, 218, 0.20) 0%, rgba(105, 10, 174, 0.09) 46%, transparent 78%)",
          pointerEvents: "none",
        }}
      />

      {episode.has_voiceover !== false && (
        <>
          <Audio src={staticFile("audio/bgm.mp3")} volume={0.14} loop />
          <Sequence from={coverIntroFrames}>
            <Audio
              src={staticFile(episode.voiceover_file || "audio/vo_motion.mp3")}
              volume={1.0}
            />
          </Sequence>
        </>
      )}

      {coverIntroFrames > 0 && (
        <AbsoluteFill style={{ zIndex: 60 }}>
          <Sequence from={0} durationInFrames={coverIntroFrames}>
            <AutoThumbnail episode={episode} />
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
            />
          </Sequence>
        ))}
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
      />

      {/* @zamallrock Glass Pill Watermark (9:16 Safe-Zone bottom: 330px) */}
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
