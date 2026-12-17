import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, SPRING, microFloat, progressBetween } from "../shared/easing";

export interface TapCue {
  /** Relative frame inside the Sequence when the finger tap hits */
  frame: number;
  /** X coordinate inside screen (% of screen width, 0..100) */
  xPct: number;
  /** Y coordinate inside screen (% of screen height, 0..100) */
  yPct: number;
  color?: string;
}

export interface PhoneMockupProps {
  children: React.ReactNode;
  width?: number;
  height?: number;
  startFrame?: number;
  tiltDirection?: "left" | "right" | "up" | "none";
  restingTiltDeg?: number;
  accentColor?: string;
  secondaryColor?: string;
  screenBg?: string;
  statusTime?: string;
  notchStyle?: "island" | "punch";
  tapCues?: TapCue[];
  style?: React.CSSProperties;
}

/**
 * 2.5D Smartphone Screen Mockup:
 * - Required whenever a scene explains HP / smartphone settings, apps, or mobile steps
 * - Frame-deterministic perspective entrance + gentle 3D buoyancy float
 * - Authentic status bar, Dynamic Island / Android punch-hole camera, glass sweep & TapRipple cues
 */
export const PhoneMockup: React.FC<PhoneMockupProps> = ({
  children,
  width = 430,
  height = 840,
  startFrame = 6,
  tiltDirection = "left",
  restingTiltDeg = 0,
  accentColor = "#A78BFA",
  secondaryColor = "#22D3EE",
  screenBg = "#090D1D",
  statusTime = "09:41",
  notchStyle = "punch",
  tapCues = [],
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
  const scale = interpolate(enterP, [0, 1], [0.86, 1]);
  const ty = interpolate(enterP, [0, 1], [76, 0]);
  const rotX =
    tiltDirection === "none"
      ? 0
      : tiltDirection === "up"
        ? interpolate(enterP, [0, 1], [18, 2])
        : interpolate(enterP, [0, 1], [10, 2]);
  const rotY =
    tiltDirection === "left"
      ? interpolate(enterP, [0, 1], [-18, restingTiltDeg])
      : tiltDirection === "right"
        ? interpolate(enterP, [0, 1], [18, restingTiltDeg])
        : restingTiltDeg;

  const hoverY = microFloat(frame, fps, 5, 4.8, 0.4) * Math.min(1, enterP);

  // Subtle diagonal glass sweep across phone display
  const glintP = progressBetween(frame, startFrame + 16, 38, EASE.whipInOut);
  const glintX = interpolate(glintP, [0, 1], [-140, 240]);
  const glintOpacity = interpolate(glintP, [0, 0.25, 0.75, 1], [0, 0.22, 0.22, 0]);

  return (
    <div
      style={{
        perspective: 1300,
        opacity,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        ...style,
      }}
    >
      {/* Outer titanium/aluminum chassis */}
      <div
        style={{
          position: "relative",
          width,
          height,
          borderRadius: 52,
          padding: 12,
          background: `linear-gradient(145deg, #272E47 0%, #121728 48%, #0B0E1A 100%)`,
          border: `1.5px solid ${accentColor}55`,
          boxShadow: `0 34px 72px rgba(0, 0, 0, 0.72), 0 0 42px ${accentColor}28, 0 0 24px ${secondaryColor}18, inset 0 1px 1px rgba(255, 255, 255, 0.22)`,
          transform: `translate3d(0, ${(ty + hoverY).toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Hardware side buttons */}
        <div
          style={{
            position: "absolute",
            right: -4,
            top: 165,
            width: 4,
            height: 76,
            borderRadius: "0 4px 4px 0",
            backgroundColor: "#334155",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -4,
            top: 140,
            width: 4,
            height: 54,
            borderRadius: "4px 0 0 4px",
            backgroundColor: "#334155",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -4,
            top: 210,
            width: 4,
            height: 54,
            borderRadius: "4px 0 0 4px",
            backgroundColor: "#334155",
          }}
        />

        {/* Inner active AMOLED screen */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: 42,
            backgroundColor: screenBg,
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.08)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Authentic status bar */}
          <div
            style={{
              height: 44,
              padding: "10px 24px 0 24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              position: "relative",
              zIndex: 5,
              flexShrink: 0,
            }}
          >
            <span
              style={{
                fontFamily: "system-ui, sans-serif",
                fontSize: 15,
                fontWeight: 700,
                color: "#F8FAFC",
                letterSpacing: "0.02em",
              }}
            >
              {statusTime}
            </span>

            {/* Camera cutout */}
            {notchStyle === "island" ? (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: 12,
                  transform: "translateX(-50%)",
                  width: 96,
                  height: 24,
                  borderRadius: 999,
                  backgroundColor: "#02040A",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              />
            ) : (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: 14,
                  transform: "translateX(-50%)",
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  backgroundColor: "#02040A",
                  border: "1.5px solid #1E293B",
                  boxShadow: "inset 0 0 4px rgba(56,189,248,0.35)",
                }}
              />
            )}

            {/* Signal + Wi-Fi + Battery indicator */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 11 }}>
                {[5, 7, 9, 11].map((h, i) => (
                  <div
                    key={i}
                    style={{
                      width: 2.5,
                      height: h,
                      borderRadius: 1,
                      backgroundColor: "#E2E8F0",
                    }}
                  />
                ))}
              </div>
              <div
                style={{
                  width: 22,
                  height: 11,
                  borderRadius: 3.5,
                  border: "1.5px solid rgba(226,232,240,0.8)",
                  padding: 1.5,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: "82%",
                    height: "100%",
                    borderRadius: 1.5,
                    backgroundColor: secondaryColor,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Screen app content */}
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

          {/* Home gesture bar */}
          <div
            style={{
              height: 20,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              zIndex: 5,
            }}
          >
            <div
              style={{
                width: 110,
                height: 4,
                borderRadius: 999,
                backgroundColor: "rgba(248,250,252,0.32)",
              }}
            />
          </div>

          {/* Interactive TapRipple overlays */}
          {tapCues.map((cue, idx) => {
            const elapsed = frame - cue.frame;
            if (elapsed < 0 || elapsed > 26) return null;
            const p = interpolate(elapsed, [0, 26], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE.expoOut,
            });
            const tapColor = cue.color || "#FBBF24";
            const ringScale = interpolate(p, [0, 1], [0.4, 2.3]);
            const ringOpacity = interpolate(p, [0, 0.25, 1], [0, 0.85, 0]);
            const dotScale = interpolate(p, [0, 0.2, 1], [0.7, 1.15, 0.5]);

            return (
              <div
                key={`tap-${idx}`}
                style={{
                  position: "absolute",
                  left: `${cue.xPct}%`,
                  top: `${cue.yPct}%`,
                  transform: "translate(-50%, -50%)",
                  pointerEvents: "none",
                  zIndex: 20,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: "50%",
                    border: `3px solid ${tapColor}`,
                    backgroundColor: `${tapColor}24`,
                    transform: `scale(${ringScale.toFixed(3)})`,
                    opacity: ringOpacity,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: 14,
                    height: 14,
                    borderRadius: "50%",
                    backgroundColor: tapColor,
                    boxShadow: `0 0 14px ${tapColor}`,
                    transform: `translate(-50%, -50%) scale(${dotScale.toFixed(3)})`,
                    opacity: ringOpacity,
                  }}
                />
              </div>
            );
          })}

          {/* Glass reflection sweep */}
          <div
            style={{
              position: "absolute",
              top: "-30%",
              left: `${glintX}%`,
              width: "40%",
              height: "160%",
              transform: "rotate(22deg)",
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.22) 50%, transparent 100%)",
              opacity: glintOpacity,
              pointerEvents: "none",
              zIndex: 15,
            }}
          />
        </div>
      </div>
    </div>
  );
};
