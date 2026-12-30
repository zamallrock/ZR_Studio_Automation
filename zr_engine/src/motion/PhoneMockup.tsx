import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, SPRING, microFloat, progressBetween } from "../shared/easing";

export interface TapCue {
  frame: number;
  xPct: number;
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
 * 3D Editorial Flagship Smartphone Mockup:
 * - Natural 3/4 perspective tilt (never a flat rectangle)
 * - Solid brushed titanium side-depth edge dynamically tracking rotY
 * - Continuous multi-axis organic gyro sway (4.8s, 6.3s, 7.9s)
 * - Tactile physical press-recoil on TapCue + 2-ring luminous ripple + reactive shadow
 */
export const PhoneMockup: React.FC<PhoneMockupProps> = ({
  children,
  width = 430,
  height = 840,
  startFrame = 6,
  tiltDirection = "right",
  restingTiltDeg = -7,
  accentColor = "#C084FC",
  secondaryColor = "#22D3EE",
  screenBg = "#090B12",
  statusTime = "09:41",
  notchStyle = "island",
  tapCues = [],
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localF = Math.max(0, frame - startFrame);
  const enterP = spring({ frame: localF, fps, config: SPRING.silk });

  const opacity = interpolate(enterP, [0, 0.36], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const baseScale = interpolate(enterP, [0, 1], [0.87, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ty = interpolate(enterP, [0, 1], [68, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const baseRotX =
    tiltDirection === "none"
      ? 0
      : interpolate(enterP, [0, 1], [15, 4.2], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const baseRotY =
    tiltDirection === "left"
      ? interpolate(enterP, [0, 1], [-28, restingTiltDeg], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : tiltDirection === "right"
        ? interpolate(enterP, [0, 1], [28, restingTiltDeg], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : restingTiltDeg;
  const baseRotZ = restingTiltDeg === 0 ? 0 : restingTiltDeg < 0 ? -1.4 : 1.4;

  // Multi-axis living gyro sway so device feels suspended in air
  const settleMix = Math.min(1, Math.max(0, enterP));
  const hoverY = microFloat(frame, fps, 8, 4.8, 0.3) * settleMix;
  const swayRotY = microFloat(frame, fps, 2.8, 6.3, 1.0) * settleMix;
  const swayRotX = microFloat(frame, fps, 1.5, 7.9, 2.1) * settleMix;
  const swayRotZ = microFloat(frame, fps, 0.7, 5.6, 0.7) * settleMix;

  // Tactile micro-recoil when finger taps screen
  let pressTiltX = 0;
  let pressTiltY = 0;
  let pressScaleDelta = 0;
  for (const cue of tapCues) {
    const dt = frame - cue.frame;
    if (dt >= 0 && dt <= 24) {
      const imp = spring({
        frame: dt,
        fps,
        config: { damping: 14, stiffness: 260, mass: 0.65 },
      });
      const decay = interpolate(dt, [0, 5, 24], [0, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE.expoOut,
      });
      const nx = (cue.xPct - 50) / 50;
      const ny = (cue.yPct - 50) / 50;
      const kick = decay * Math.min(1, imp);
      pressTiltY += nx * 4.2 * kick;
      pressTiltX -= ny * 3.6 * kick;
      pressScaleDelta -= 0.016 * kick;
    }
  }

  const finalRotX = baseRotX + swayRotX + pressTiltX;
  const finalRotY = baseRotY + swayRotY + pressTiltY;
  const finalRotZ = baseRotZ + swayRotZ;
  const finalScale = Math.max(0.84, baseScale + pressScaleDelta);

  // Real 3D metallic edge thickness proportional to rotY
  const edgeX = Math.max(-11, Math.min(11, -finalRotY * 0.78));

  // Floor contact shadow tracks hover height & angle
  const shadowScale = interpolate(hoverY, [-8, 8], [0.9, 1.06], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shadowOpacity = interpolate(hoverY, [-8, 8], [0.42, 0.68], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Angle-coupled diagonal glass reflection sweep
  const glintP = progressBetween(frame, startFrame + 12, 46, EASE.whipInOut);
  const glintX =
    interpolate(glintP, [0, 1], [-145, 245], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) +
    finalRotY * 2.4;
  const glintOpacity = interpolate(glintP, [0, 0.25, 0.72, 1], [0, 0.24, 0.2, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        perspective: 1350,
        opacity,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        ...style,
      }}
    >
      {/* Reactive floor shadow */}
      <div
        style={{
          position: "absolute",
          bottom: -26,
          width: width * 0.82,
          height: 30,
          borderRadius: "50%",
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0.88) 0%, rgba(105,10,174,0.28) 46%, transparent 76%)",
          transform: `scale(${(shadowScale * finalScale).toFixed(3)}) translateX(${(finalRotY * 1.6).toFixed(1)}px)`,
          opacity: shadowOpacity * opacity,
          pointerEvents: "none",
          filter: "blur(10px)",
        }}
      />

      {/* Titanium chassis */}
      <div
        style={{
          position: "relative",
          width,
          height,
          borderRadius: 54,
          padding: 10,
          background: "linear-gradient(148deg, #4B5268 0%, #1B1E2B 38%, #0C0E16 100%)",
          border: `1.5px solid rgba(226, 232, 240, 0.22)`,
          boxShadow: [
            `${(edgeX * 0.45).toFixed(1)}px 2px 0 #31364A`,
            `${(edgeX * 0.85).toFixed(1)}px 4px 0 #1C202E`,
            `${edgeX.toFixed(1)}px 5px 0 #0A0C12`,
            "0 38px 80px rgba(0, 0, 0, 0.78)",
            `0 0 46px ${accentColor}22`,
            "inset 0 1.5px 1.5px rgba(255, 255, 255, 0.34)",
          ].join(", "),
          transform: `translate3d(0, ${(ty + hoverY).toFixed(2)}px, 0) scale(${finalScale.toFixed(4)}) rotateX(${finalRotX.toFixed(2)}deg) rotateY(${finalRotY.toFixed(2)}deg) rotateZ(${finalRotZ.toFixed(2)}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Minimal brushed metal side buttons */}
        <div
          style={{
            position: "absolute",
            right: -3,
            top: 156,
            width: 3,
            height: 74,
            borderRadius: "0 3px 3px 0",
            background: "linear-gradient(180deg, #64748B 0%, #272D3D 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -3,
            top: 126,
            width: 3,
            height: 46,
            borderRadius: "3px 0 0 3px",
            background: "linear-gradient(180deg, #64748B 0%, #272D3D 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: -3,
            top: 186,
            width: 3,
            height: 46,
            borderRadius: "3px 0 0 3px",
            background: "linear-gradient(180deg, #64748B 0%, #272D3D 100%)",
          }}
        />

        {/* Active AMOLED display */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: 45,
            backgroundColor: screenBg,
            overflow: "hidden",
            border: "1px solid rgba(255,255,255,0.08)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Minimal status bar */}
          <div
            style={{
              height: 46,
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
                fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                fontSize: 15,
                fontWeight: 700,
                color: "#F8FAFC",
              }}
            >
              {statusTime}
            </span>

            {notchStyle === "island" ? (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: 12,
                  transform: "translateX(-50%)",
                  width: 98,
                  height: 25,
                  borderRadius: 999,
                  backgroundColor: "#020307",
                  border: "1px solid rgba(255,255,255,0.07)",
                }}
              />
            ) : (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: 14,
                  transform: "translateX(-50%)",
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  backgroundColor: "#020307",
                  border: "1.5px solid #262C40",
                }}
              />
            )}

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 11 }}>
                {[5, 7, 9, 11].map((h, i) => (
                  <div key={i} style={{ width: 2.5, height: h, borderRadius: 1, backgroundColor: "#E2E8F0" }} />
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
                <div style={{ width: "86%", height: "100%", borderRadius: 1.5, backgroundColor: secondaryColor }} />
              </div>
            </div>
          </div>

          <div
            style={{
              position: "relative",
              flex: 1,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              WebkitFontSmoothing: "antialiased",
            }}
          >
            {children}
          </div>

          {/* Gesture bar */}
          <div style={{ height: 20, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, zIndex: 5 }}>
            <div style={{ width: 108, height: 4, borderRadius: 999, backgroundColor: "rgba(248,250,252,0.3)" }} />
          </div>

          {/* Dual-ring luminous TapRipple overlays */}
          {tapCues.map((cue, idx) => {
            const elapsed = frame - cue.frame;
            if (elapsed < 0 || elapsed > 28) return null;
            const p = interpolate(elapsed, [0, 28], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE.expoOut,
            });
            const p2 = interpolate(elapsed, [3, 28], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE.expoOut,
            });
            const tapColor = cue.color || accentColor;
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
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    border: `2.5px solid ${tapColor}`,
                    backgroundColor: `${tapColor}22`,
                    transform: `scale(${interpolate(p, [0, 1], [0.35, 2.35], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }).toFixed(3)})`,
                    opacity: interpolate(p, [0, 0.2, 1], [0, 0.9, 0], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: 42,
                    height: 42,
                    borderRadius: "50%",
                    border: `2px solid ${tapColor}`,
                    transform: `translate(-50%, -50%) scale(${interpolate(p2, [0, 1], [0.35, 1.85], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }).toFixed(3)})`,
                    opacity: interpolate(p2, [0, 0.2, 1], [0, 0.62, 0], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: 13,
                    height: 13,
                    borderRadius: "50%",
                    backgroundColor: "#FFFFFF",
                    boxShadow: `0 0 14px ${tapColor}`,
                    transform: `translate(-50%, -50%) scale(${interpolate(p, [0, 0.18, 1], [0.65, 1.15, 0.4], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }).toFixed(3)})`,
                    opacity: interpolate(p, [0, 0.2, 1], [0, 0.95, 0], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }),
                  }}
                />
              </div>
            );
          })}

          {/* Dynamic diagonal glass sheen */}
          <div
            style={{
              position: "absolute",
              top: "-30%",
              left: `${glintX.toFixed(1)}%`,
              width: "40%",
              height: "160%",
              transform: "rotate(22deg)",
              background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.22) 50%, transparent 100%)",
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
