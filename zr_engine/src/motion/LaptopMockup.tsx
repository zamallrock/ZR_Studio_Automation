import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, SPRING, microFloat, progressBetween } from "../shared/easing";

export interface CursorCue {
  /** Frame when cursor starts moving toward this target */
  moveFromFrame: number;
  /** Frame when cursor arrives and clicks */
  clickFrame: number;
  /** Target X inside desktop screen (% of screen width, 0..100) */
  xPct: number;
  /** Target Y inside desktop screen (% of screen height, 0..100) */
  yPct: number;
  color?: string;
}

export interface LaptopMockupProps {
  children: React.ReactNode;
  variant?: "laptop" | "desktop";
  width?: number;
  screenHeight?: number;
  startFrame?: number;
  tiltDirection?: "left" | "right" | "up" | "none";
  accentColor?: string;
  secondaryColor?: string;
  screenBg?: string;
  windowTitle?: string;
  showWindowChrome?: boolean;
  cursorCues?: CursorCue[];
  style?: React.CSSProperties;
}

/**
 * 2.5D Laptop / Desktop PC Screen Mockup:
 * - Required whenever a scene explains computer, laptop, PC, desktop software, web, or terminal steps
 * - Supports "laptop" (bezel + webcam + aluminum deck/notch) and "desktop" (monitor + stand base)
 * - Includes optional macOS/desktop window chrome, glass sweep, and animated pointer/click cue
 */
export const LaptopMockup: React.FC<LaptopMockupProps> = ({
  children,
  variant = "laptop",
  width = 880,
  screenHeight = 520,
  startFrame = 6,
  tiltDirection = "up",
  accentColor = "#A78BFA",
  secondaryColor = "#22D3EE",
  screenBg = "#080C1C",
  windowTitle = "workspace — app",
  showWindowChrome = true,
  cursorCues = [],
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localF = Math.max(0, frame - startFrame);
  const enterP = spring({ frame: localF, fps, config: SPRING.snappy });

  const opacity = interpolate(enterP, [0, 0.35], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = interpolate(enterP, [0, 1], [0.88, 1]);
  const ty = interpolate(enterP, [0, 1], [68, 0]);
  const rotX =
    tiltDirection === "none"
      ? 0
      : tiltDirection === "up"
        ? interpolate(enterP, [0, 1], [14, 1.5])
        : interpolate(enterP, [0, 1], [8, 1.5]);
  const rotY =
    tiltDirection === "left"
      ? interpolate(enterP, [0, 1], [-12, 0])
      : tiltDirection === "right"
        ? interpolate(enterP, [0, 1], [12, 0])
        : 0;

  const hoverY = microFloat(frame, fps, 4.5, 4.9, 0.6) * Math.min(1, enterP);

  // Specular glass reflection sweep
  const glintP = progressBetween(frame, startFrame + 16, 36, EASE.whipInOut);
  const glintX = interpolate(glintP, [0, 1], [-130, 220]);
  const glintOpacity = interpolate(glintP, [0, 0.25, 0.75, 1], [0, 0.18, 0.18, 0]);

  // Compute animated cursor position across cues
  const renderCursor = () => {
    if (cursorCues.length === 0) return null;
    let curX = cursorCues[0].xPct;
    let curY = cursorCues[0].yPct;
    let activeColor = cursorCues[0].color || "#FBBF24";
    let clickPulse = 0;

    for (let i = 0; i < cursorCues.length; i++) {
      const cue = cursorCues[i];
      const prevX = i === 0 ? Math.min(92, cue.xPct + 14) : cursorCues[i - 1].xPct;
      const prevY = i === 0 ? Math.min(92, cue.yPct + 16) : cursorCues[i - 1].yPct;
      if (frame >= cue.moveFromFrame) {
        const moveDur = Math.max(1, cue.clickFrame - cue.moveFromFrame);
        const mp = progressBetween(frame, cue.moveFromFrame, moveDur, EASE.expoOut);
        curX = interpolate(mp, [0, 1], [prevX, cue.xPct]);
        curY = interpolate(mp, [0, 1], [prevY, cue.yPct]);
        activeColor = cue.color || "#FBBF24";
      }
      const sinceClick = frame - cue.clickFrame;
      if (sinceClick >= 0 && sinceClick <= 22) {
        clickPulse = interpolate(sinceClick, [0, 22], [0.01, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE.expoOut,
        });
      }
    }

    const cursorVisible = frame >= cursorCues[0].moveFromFrame;
    if (!cursorVisible) return null;

    return (
      <div
        style={{
          position: "absolute",
          left: `${curX.toFixed(2)}%`,
          top: `${curY.toFixed(2)}%`,
          pointerEvents: "none",
          zIndex: 25,
        }}
      >
        {clickPulse > 0 && (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 38,
              height: 38,
              borderRadius: "50%",
              border: `2.5px solid ${activeColor}`,
              backgroundColor: `${activeColor}22`,
              transform: `translate(-50%, -50%) scale(${interpolate(clickPulse, [0, 1], [0.4, 2.0]).toFixed(3)})`,
              opacity: interpolate(clickPulse, [0, 0.25, 1], [0, 0.9, 0]),
            }}
          />
        )}
        <svg
          width="24"
          height="28"
          viewBox="0 0 24 28"
          fill="none"
          style={{
            transform: `scale(${clickPulse > 0 && clickPulse < 0.3 ? 0.86 : 1})`,
            filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.65))",
          }}
        >
          <path
            d="M3 2 L20 14 L12 16 L16 24 L12.5 25.5 L8.5 17.5 L3 21 Z"
            fill="#F8FAFC"
            stroke="#0F172A"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  };

  return (
    <div
      style={{
        perspective: 1300,
        opacity,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transform: `translate3d(0, ${(ty + hoverY).toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Display Lid / Monitor Frame */}
        <div
          style={{
            position: "relative",
            width,
            height: screenHeight,
            borderRadius: variant === "laptop" ? "26px 26px 10px 10px" : 24,
            padding: 12,
            background: "linear-gradient(155deg, #242B42 0%, #101524 60%, #0A0D18 100%)",
            border: `1.5px solid ${accentColor}55`,
            boxShadow: `0 28px 66px rgba(0, 0, 0, 0.72), 0 0 40px ${accentColor}26, 0 0 24px ${secondaryColor}18, inset 0 1px 1px rgba(255,255,255,0.2)`,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Top webcam dot */}
          <div
            style={{
              position: "absolute",
              top: 4,
              left: "50%",
              transform: "translateX(-50%)",
              width: 6,
              height: 6,
              borderRadius: "50%",
              backgroundColor: "#02040A",
              border: `1px solid ${secondaryColor}66`,
            }}
          />

          {/* Inner Screen */}
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "100%",
              borderRadius: 14,
              backgroundColor: screenBg,
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.08)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {showWindowChrome && (
              <div
                style={{
                  height: 36,
                  padding: "0 16px",
                  backgroundColor: "rgba(15, 23, 42, 0.85)",
                  borderBottom: "1px solid rgba(148, 163, 184, 0.14)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexShrink: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#FB7185" }} />
                  <div style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#FBBF24" }} />
                  <div style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: "#34D399" }} />
                </div>
                <span
                  style={{
                    fontFamily: "monospace",
                    fontSize: 13,
                    color: "#94A3B8",
                    letterSpacing: "0.04em",
                  }}
                >
                  {windowTitle}
                </span>
                <div style={{ width: 42 }} />
              </div>
            )}

            {/* Desktop / App Content */}
            <div
              style={{
                position: "relative",
                flex: 1,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {children}
            </div>

            {renderCursor()}

            {/* Diagonal Glass Sheen */}
            <div
              style={{
                position: "absolute",
                top: "-30%",
                left: `${glintX}%`,
                width: "36%",
                height: "160%",
                transform: "rotate(22deg)",
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.2) 50%, transparent 100%)",
                opacity: glintOpacity,
                pointerEvents: "none",
                zIndex: 18,
              }}
            />
          </div>
        </div>

        {/* Hardware Base: Laptop Deck OR Desktop Monitor Stand */}
        {variant === "laptop" ? (
          <div
            style={{
              position: "relative",
              width: width + 56,
              height: 20,
              borderRadius: "4px 4px 16px 16px",
              background: "linear-gradient(180deg, #334155 0%, #1E293B 45%, #0F172A 100%)",
              border: "1px solid rgba(255,255,255,0.12)",
              boxShadow: "0 14px 32px rgba(0, 0, 0, 0.7)",
              display: "flex",
              justifyContent: "center",
            }}
          >
            {/* Thumb notch */}
            <div
              style={{
                width: 96,
                height: 6,
                borderRadius: "0 0 6px 6px",
                backgroundColor: "#0F172A",
                borderBottom: `1px solid ${accentColor}44`,
              }}
            />
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            {/* Monitor chin & neck */}
            <div
              style={{
                width: 84,
                height: 44,
                background: "linear-gradient(180deg, #1E293B 0%, #0F172A 100%)",
                borderLeft: "1px solid rgba(255,255,255,0.1)",
                borderRight: "1px solid rgba(255,255,255,0.1)",
              }}
            />
            {/* Monitor base foot */}
            <div
              style={{
                width: 240,
                height: 12,
                borderRadius: "6px 6px 4px 4px",
                background: "linear-gradient(180deg, #334155 0%, #1E293B 100%)",
                border: "1px solid rgba(255,255,255,0.14)",
                boxShadow: "0 10px 24px rgba(0,0,0,0.65)",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
