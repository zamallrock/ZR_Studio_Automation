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
  Bot,
  CheckCircle2,
  Cpu,
  Layers,
  Lock,
  ShieldCheck,
  Terminal,
  Workflow,
  Zap,
} from "lucide-react";
import { AtmosphereLayer } from "./AtmosphereLayer";
import { AutoThumbnail } from "./AutoThumbnail";
import { CameraRig, CameraTransitionStyle } from "./CameraRig";
import { FluidCard } from "./FluidCard";
import {
  KineticWordStream,
  MaskedLineReveal,
  RollingCounter,
} from "./KineticText";
import { LaptopMockup } from "./LaptopMockup";
import {
  KineticAccentBar,
  LightSweepOverlay,
  PulseBeacon,
} from "./MotionFX";
import { PhoneMockup } from "./PhoneMockup";
import { BuddyCue, RobotZRBuddy } from "./RobotZRBuddy";
import { SceneCaptions, buildAutoCaptionLines } from "../shared/SceneCaptions";
import { EASE, SPRING, progressBetween } from "../shared/easing";
import { AccentName, AutoVideoProps, SceneItem } from "./types";

const PALETTE = {
  bgDeep: "#060714",
  violet: "#8B5CF6",
  violetLight: "#A78BFA",
  cyan: "#22D3EE",
  cyanLight: "#38BDF8",
  amber: "#FBBF24",
  slateDark: "#1E293B",
  slateMid: "#64748B",
  slateLight: "#94A3B8",
  textMain: "#F8FAFC",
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

const AnimatedDiagramVisual: React.FC<{
  scene: SceneItem;
  primary: string;
  secondary: string;
}> = ({ scene, primary, secondary }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = scene.ui_items.slice(0, 3);
  const lineProgress = progressBetween(frame, 14, 34, EASE.expoOut);
  const icons =
    scene.accent === "amber" ? [Lock, ShieldCheck, Cpu] : [Bot, Workflow, Cpu];
  const HeaderIcon = scene.accent === "amber" ? ShieldCheck : Workflow;

  return (
    <div style={{ width: "100%", position: "relative" }}>
      <FluidCard
        startFrame={8}
        accentColor={primary}
        tiltDirection="up"
        style={{
          padding: "28px 26px",
          borderRadius: 28,
          background: "rgba(15, 23, 42, 0.78)",
          border: `1.5px solid ${primary}44`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 22,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <HeaderIcon size={24} color={primary} />
            <span
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 20,
                fontWeight: 600,
                color: PALETTE.textMain,
                letterSpacing: 0.6,
              }}
            >
              {scene.ui_title}
            </span>
          </div>
          {typeof scene.metric_value === "number" && (
            <div
              style={{
                padding: "6px 14px",
                borderRadius: 999,
                background: `${PALETTE.amber}1F`,
                border: `1px solid ${PALETTE.amber}66`,
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 20,
                fontWeight: 600,
                color: PALETTE.amber,
              }}
            >
              <RollingCounter
                to={scene.metric_value}
                suffix={scene.metric_suffix || ""}
                startFrame={12}
                durationFrames={34}
              />
            </div>
          )}
        </div>

        {/* Animated SVG Flow Connector */}
        <svg
          width="100%"
          height="54"
          viewBox="0 0 760 54"
          style={{ display: "block", marginBottom: 14 }}
        >
          <line
            x1="40"
            y1="27"
            x2="720"
            y2="27"
            stroke="#1E293B"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <line
            x1="40"
            y1="27"
            x2={40 + 680 * lineProgress}
            y2="27"
            stroke={primary}
            strokeWidth="4"
            strokeLinecap="round"
          />
          {[40, 380, 720].map((cx, i) => {
            const nodeScale = spring({
              frame: Math.max(0, frame - (12 + i * 9)),
              fps,
              config: SPRING.elastic,
            });
            return (
              <g key={cx} transform={`translate(${cx}, 27) scale(${nodeScale})`}>
                <circle r="14" fill={PALETTE.bgDeep} stroke={i === 1 ? secondary : primary} strokeWidth="4" />
                <circle r="5" fill={i === 2 ? PALETTE.amber : primary} />
              </g>
            );
          })}
        </svg>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {items.map((item, idx) => {
            const IconComp = icons[idx % icons.length];
            const itemProg = spring({
              frame: Math.max(0, frame - (14 + idx * 7)),
              fps,
              config: SPRING.snappy,
            });
            return (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  padding: "16px 18px",
                  borderRadius: 18,
                  background: "rgba(30, 41, 59, 0.72)",
                  border: `1px solid ${idx === 0 ? primary : "#334155"}`,
                  opacity: itemProg,
                  transform: `translateY(${interpolate(itemProg, [0, 1], [18, 0])}px)`,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: `${idx === 1 ? secondary : primary}22`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <IconComp size={22} color={idx === 1 ? secondary : primary} />
                </div>
                <span
                  style={{
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    fontSize: 25,
                    fontWeight: 600,
                    color: PALETTE.textMain,
                    lineHeight: 1.25,
                  }}
                >
                  {item}
                </span>
              </div>
            );
          })}
        </div>
      </FluidCard>
    </div>
  );
};

const SceneVisual: React.FC<{
  scene: SceneItem;
  primary: string;
  secondary: string;
}> = ({ scene, primary, secondary }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = scene.ui_items.slice(0, 3);

  if (scene.visual_type === "phone") {
    return (
      <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
        <PhoneMockup
          width={390}
          height={560}
          startFrame={6}
          tiltDirection="right"
          restingTiltDeg={-2}
          accentColor={primary}
          secondaryColor={secondary}
          statusTime="08:57"
          tapCues={[
            { frame: 34, xPct: 50, yPct: 38, color: PALETTE.amber },
            { frame: 74, xPct: 50, yPct: 86, color: secondary },
          ]}
        >
          <div style={{ padding: "22px 18px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Zap size={20} color={PALETTE.amber} />
                <span
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 16,
                    fontWeight: 600,
                    color: primary,
                  }}
                >
                  {scene.ui_title}
                </span>
              </div>
              {items.map((item, idx) => {
                const p = spring({
                  frame: Math.max(0, frame - (14 + idx * 8)),
                  fps,
                  config: SPRING.snappy,
                });
                return (
                  <div
                    key={idx}
                    style={{
                      padding: "14px 14px",
                      borderRadius: 16,
                      background: "rgba(30, 41, 59, 0.85)",
                      border: `1px solid ${idx === 0 ? primary : "#334155"}`,
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      opacity: p,
                      transform: `translateY(${interpolate(p, [0, 1], [16, 0])}px)`,
                    }}
                  >
                    <CheckCircle2 size={20} color={idx === 1 ? secondary : primary} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span
                      style={{
                        fontFamily: "'Plus Jakarta Sans', sans-serif",
                        fontSize: 19,
                        fontWeight: 600,
                        color: PALETTE.textMain,
                        lineHeight: 1.28,
                      }}
                    >
                      {item}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Bottom Interactive Action Pill aligned with TapCue */}
            <div
              style={{
                padding: "12px 16px",
                borderRadius: 14,
                background: `linear-gradient(90deg, ${primary}26 0%, ${secondary}22 100%)`,
                border: `1.5px solid ${primary}88`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 14,
                  fontWeight: 600,
                  color: PALETTE.textMain,
                }}
              >
                KONFIRMASI USER
              </span>
              <span
                style={{
                  padding: "4px 10px",
                  borderRadius: 999,
                  backgroundColor: secondary,
                  color: "#04060D",
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                IZINKAN
              </span>
            </div>
          </div>
        </PhoneMockup>
      </div>
    );
  }

  if (scene.visual_type === "laptop") {
    return (
      <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
        <LaptopMockup
          variant="laptop"
          width={820}
          screenHeight={460}
          startFrame={6}
          tiltDirection="left"
          accentColor={primary}
          secondaryColor={secondary}
          windowTitle={scene.ui_title}
          showWindowChrome
          cursorCues={[
            { moveFromFrame: 18, clickFrame: 42, xPct: 35, yPct: 45, color: PALETTE.amber },
            { moveFromFrame: 56, clickFrame: 80, xPct: 62, yPct: 72, color: secondary },
          ]}
        >
          <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Terminal size={22} color={secondary} />
              <span
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 19,
                  fontWeight: 600,
                  color: secondary,
                }}
              >
                {scene.terminal_command || "$ agent run --auto --verify"}
              </span>
            </div>
            {items.map((item, idx) => {
              const p = spring({
                frame: Math.max(0, frame - (16 + idx * 9)),
                fps,
                config: SPRING.silk,
              });
              return (
                <div
                  key={idx}
                  style={{
                    padding: "16px 20px",
                    borderRadius: 14,
                    background: "rgba(15, 23, 42, 0.9)",
                    border: `1px solid ${idx === 0 ? primary : "#334155"}`,
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    opacity: p,
                    transform: `translateX(${interpolate(p, [0, 1], [-22, 0])}px)`,
                  }}
                >
                  <Layers size={20} color={idx === 2 ? PALETTE.amber : primary} style={{ flexShrink: 0 }} />
                  <span
                    style={{
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      fontSize: 22,
                      fontWeight: 600,
                      color: PALETTE.textMain,
                    }}
                  >
                    {item}
                  </span>
                </div>
              );
            })}
          </div>
        </LaptopMockup>
      </div>
    );
  }

  return <AnimatedDiagramVisual scene={scene} primary={primary} secondary={secondary} />;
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
        driftScale={0.04}
      >
        {/* 9:16 Safe-Zone Container — generous bottom clearance above SceneCaptions (bottom: 396px) */}
        <div
          style={{
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            paddingTop: 225,
            paddingBottom: 560,
            paddingLeft: 64,
            paddingRight: 112,
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          {/* Top Header & Kinetic Headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18, flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ position: "relative", width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <PulseBeacon color={primary} size={28} startFrame={2} />
              </div>
              <span
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: 1.8,
                  textTransform: "uppercase",
                  color: primary,
                }}
              >
                {sceneIndex === 0 ? hookBadge : `0${sceneIndex + 1} / 0${totalScenes}`}
              </span>
            </div>

            <KineticWordStream
              text={scene.headline}
              highlightWords={scene.highlight_words || []}
              accentColor={primary}
              accentGlow={`${primary}66`}
              startFrame={4}
              stepFrames={4}
              fontSize={64}
              fontFamily="'Bricolage Grotesque', sans-serif"
              align="left"
              color={PALETTE.textMain}
              lineHeight={1.08}
            />

            <KineticAccentBar
              color={primary}
              secondaryColor={secondary}
              startFrame={8}
              width={180}
              height={5}
            />

            <MaskedLineReveal startFrame={10} durationFrames={22}>
              <p
                style={{
                  margin: 0,
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 30,
                  fontWeight: 500,
                  color: PALETTE.slateLight,
                  lineHeight: 1.32,
                }}
              >
                {scene.subline}
              </p>
            </MaskedLineReveal>
          </div>

          {/* Mandatory Beat Visual — centered cleanly in mid-stage, well above subtitle pill */}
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

      <LightSweepOverlay color={primary} startFrame={2} durationFrames={20} />
    </AbsoluteFill>
  );
};

const buildBuddyCues = (
  timedScenes: Array<{ scene: SceneItem; from: number; dur: number }>,
): BuddyCue[] => {
  const cues: BuddyCue[] = [
    {
      frame: 0,
      x: 688,
      y: 1557,
      size: 118,
      pose: "stand",
      mood: "excited",
      lookX: -0.5,
      zIndex: 42,
    },
  ];

  timedScenes.forEach(({ scene, from, dur }, idx) => {
    const enterCueFrame = idx === 0 ? from + Math.min(24, Math.max(12, Math.round(dur * 0.2))) : from + 6;
    const reactFrame = from + Math.min(44, Math.max(20, Math.round(dur * 0.45)));
    const isLast = idx === timedScenes.length - 1;

    if (scene.visual_type === "phone") {
      cues.push({
        frame: enterCueFrame,
        x: 42,
        y: 860,
        size: 142,
        pose: "peek-left",
        mood: "curious",
        lookX: 1,
        lookY: 0.1,
      });
      cues.push({
        frame: reactFrame,
        x: 42,
        y: 850,
        size: 146,
        pose: "peek-left",
        mood: "happy",
        lookX: 1,
        lookY: 0.25,
      });
    } else if (scene.visual_type === "laptop") {
      // Centered laptop top bezel sits ~675px from top inside the mid-stage flex container
      cues.push({
        frame: enterCueFrame,
        x: 780,
        y: 642,
        size: 140,
        pose: "peek-behind-top",
        mood: "curious",
        lookX: -0.5,
        lookY: 0.85,
        zIndex: 15,
      });
      cues.push({
        frame: reactFrame,
        x: 780,
        y: 638,
        size: 144,
        pose: "peek-behind-top",
        mood: "excited",
        lookX: -0.35,
        lookY: 0.7,
        zIndex: 15,
      });
    } else {
      const mod = idx % 3;
      if (mod === 0) {
        cues.push({
          frame: enterCueFrame,
          x: 1038,
          y: 560,
          size: 144,
          pose: "peek-right",
          mood: "peek",
          lookX: -1,
          lookY: 0.25,
        });
      } else if (mod === 1) {
        cues.push({
          frame: enterCueFrame,
          x: 42,
          y: 640,
          size: 142,
          pose: "peek-left",
          mood: "curious",
          lookX: 1,
          lookY: 0.35,
        });
      } else {
        cues.push({
          frame: enterCueFrame,
          x: 1038,
          y: 680,
          size: 142,
          pose: "peek-right",
          mood: "happy",
          lookX: -1,
          lookY: 0.2,
        });
      }
    }

    if (isLast) {
      cues.push({
        frame: from + Math.max(30, Math.round(dur * 0.65)),
        x: 392,
        y: 1557,
        size: 118,
        pose: "stand",
        mood: "happy",
        lookX: 0.5,
        zIndex: 42,
      });
    }
  });

  return cues;
};

export const AutoVideo: React.FC<AutoVideoProps> = ({ episode }) => {
  const { durationInFrames } = useVideoConfig();
  const scenes = episode.scenes && episode.scenes.length > 0 ? episode.scenes : [];
  const totalWeight = scenes.reduce((acc, s) => acc + (s.weight || 1), 0) || 1;
  const coverIntroFrames = Math.max(0, Math.min(15, Math.round(episode.cover_intro_frames ?? 8)));
  const contentFrames = Math.max(45, durationInFrames - coverIntroFrames);

  // Compute contiguous frame ranges after opening cover bumper so there are never black gaps
  let cursor = coverIntroFrames;
  const timedScenes = scenes.map((scene, idx) => {
    const isLast = idx === scenes.length - 1;
    const rawDur = Math.max(45, Math.round(((scene.weight || 1) / totalWeight) * contentFrames));
    const dur = isLast ? Math.max(45, durationInFrames - cursor) : Math.min(rawDur, durationInFrames - cursor);
    const from = cursor;
    cursor += dur;
    return { scene, from, dur };
  });

  const buddyCues = buildBuddyCues(timedScenes);
  const captionLines =
    episode.caption_lines && episode.caption_lines.length > 0
      ? episode.caption_lines
      : timedScenes.flatMap(({ scene, from, dur }) =>
          buildAutoCaptionLines(
            scene.subtitle_text || scene.subline || "",
            from + 6,
            Math.max(36, dur - 14),
            5,
          ),
        );

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.bgDeep }}>
      <FontStyles />
      <AtmosphereLayer
        primaryColor={PALETTE.violet}
        secondaryColor={PALETTE.cyan}
        bgDeep={PALETTE.bgDeep}
      />

      {episode.has_voiceover !== false && (
        <>
          <Audio src={staticFile("audio/bgm.mp3")} volume={0.14} loop />
          <Audio
            src={staticFile(episode.voiceover_file || "audio/vo_motion.mp3")}
            volume={1.0}
          />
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

      {/* Mandatory @zamallrock Glass Pill Watermark (9:16 Safe-Zone bottom: 330px) */}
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
          style={{ width: 180, opacity: 0.9 }}
        />
      </div>

      {/* Mandatory Roaming Robot ZR Mascot Companion */}
      <RobotZRBuddy cues={buddyCues} is9x16SafeZone size={118} />
    </AbsoluteFill>
  );
};
