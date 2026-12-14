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
  Sparkles,
  Terminal,
  Workflow,
  Zap,
} from "lucide-react";
import { AtmosphereLayer } from "./motion/AtmosphereLayer";
import { CameraRig, CameraTransitionStyle } from "./motion/CameraRig";
import { FluidCard } from "./motion/FluidCard";
import {
  KineticWordStream,
  MaskedLineReveal,
  RollingCounter,
} from "./motion/KineticText";
import { LaptopMockup } from "./motion/LaptopMockup";
import {
  KineticAccentBar,
  LightSweepOverlay,
  PulseBeacon,
} from "./motion/MotionFX";
import { PhoneMockup } from "./motion/PhoneMockup";
import { EASE, SPRING, progressBetween } from "./motion/easing";
import { AccentName, AutoVideoProps, SceneItem } from "./types";

const PALETTE = {
  bgDeep: "#07080F",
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
  const icons = [Bot, Workflow, Cpu];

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
            <Sparkles size={24} color={primary} />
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
          height={640}
          startFrame={6}
          tiltDirection="right"
          restingTiltDeg={-2}
          accentColor={primary}
          secondaryColor={secondary}
          statusTime="08:57"
          tapCues={[
            { frame: 34, xPct: 50, yPct: 48, color: PALETTE.amber },
            { frame: 74, xPct: 50, yPct: 74, color: secondary },
          ]}
        >
          <div style={{ padding: "26px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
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
                    padding: "16px 14px",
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
                      lineHeight: 1.3,
                    }}
                  >
                    {item}
                  </span>
                </div>
              );
            })}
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
          width={860}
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
                $ agent run --auto --verify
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
}> = ({ scene, sceneIndex, totalScenes, hookBadge, durationFrames }) => {
  const { primary, secondary } = getAccentHex(scene.accent);
  const enterStyle = CAMERA_STYLES[sceneIndex % CAMERA_STYLES.length];
  const exitStyle = CAMERA_STYLES[(sceneIndex + 1) % CAMERA_STYLES.length];
  const isLast = sceneIndex === totalScenes - 1;
  const sfxFile = scene.sfx === "focus" ? "sfx/focus.mp3" : "sfx/whoosh.mp3";

  return (
    <AbsoluteFill>
      <Audio src={staticFile(sfxFile)} volume={0.34} />
      <CameraRig
        enterStyle={enterStyle}
        exitStyle={exitStyle}
        sceneDurationFrames={durationFrames}
        noExit={isLast}
        driftScale={0.04}
      >
        {/* 9:16 Safe-Zone Container (art-direction.md) */}
        <div
          style={{
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            paddingTop: 225,
            paddingBottom: 480,
            paddingLeft: 64,
            paddingRight: 112,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Top Header & Kinetic Headline */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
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

          {/* Mandatory Beat Visual */}
          <div style={{ marginTop: 20 }}>
            <SceneVisual scene={scene} primary={primary} secondary={secondary} />
          </div>
        </div>
      </CameraRig>

      {/* Safe-Zone Subtitle Pill (bottom: 396px) */}
      {(scene.subtitle_text || scene.subline) && (
        <div
          style={{
            position: "absolute",
            left: 64,
            right: 112,
            bottom: 396,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              padding: "12px 24px",
              borderRadius: 16,
              background: "rgba(7, 8, 15, 0.82)",
              border: `1px solid ${primary}44`,
              backdropFilter: "blur(8px)",
            }}
          >
            <span
              style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: 27,
                fontWeight: 700,
                color: PALETTE.textMain,
                textAlign: "center",
                display: "block",
              }}
            >
              {scene.subtitle_text || scene.subline}
            </span>
          </div>
        </div>
      )}

      <LightSweepOverlay color={primary} startFrame={2} durationFrames={20} />
    </AbsoluteFill>
  );
};

export const AutoVideo: React.FC<AutoVideoProps> = ({ episode }) => {
  const { durationInFrames } = useVideoConfig();
  const scenes = episode.scenes && episode.scenes.length > 0 ? episode.scenes : [];
  const totalWeight = scenes.reduce((acc, s) => acc + (s.weight || 1), 0) || 1;

  // Compute contiguous frame ranges so there are never black gaps
  let cursor = 0;
  const timedScenes = scenes.map((scene, idx) => {
    const isLast = idx === scenes.length - 1;
    const rawDur = Math.max(45, Math.round(((scene.weight || 1) / totalWeight) * durationInFrames));
    const dur = isLast ? Math.max(45, durationInFrames - cursor) : Math.min(rawDur, durationInFrames - cursor);
    const from = cursor;
    cursor += dur;
    return { scene, from, dur };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.bgDeep }}>
      <FontStyles />
      <AtmosphereLayer
        primaryColor={PALETTE.violet}
        secondaryColor={PALETTE.cyan}
        bgDeep={PALETTE.bgDeep}
      />

      {/* Ducked BGM + Gemini TTS Charon Voiceover */}
      <Audio src={staticFile("audio/bgm.mp3")} volume={0.14} loop />
      {episode.has_voiceover !== false && (
        <Audio src={staticFile("audio/vo.mp3")} volume={1.0} />
      )}

      {timedScenes.map(({ scene, from, dur }, idx) => (
        <Sequence key={scene.id || idx} from={from} durationInFrames={dur}>
          <SceneBeat
            scene={scene}
            sceneIndex={idx}
            totalScenes={timedScenes.length}
            hookBadge={episode.hook_badge || "AI TECH UPDATE"}
            durationFrames={dur}
          />
        </Sequence>
      ))}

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
        }}
      >
        <Img
          src={staticFile("credit/badge-zamallrock-glass.png")}
          style={{ width: 180, opacity: 0.9 }}
        />
      </div>
    </AbsoluteFill>
  );
};
