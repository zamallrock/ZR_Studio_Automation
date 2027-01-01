import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, SPRING, microFloat, progressBetween } from "../shared/easing";

export interface CursorCue {
  moveFromFrame: number;
  clickFrame: number;
  xPct: number;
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
 * 3D Editorial Unibody Titanium Laptop / Desktop Mockup:
 * - Natural 3/4 editorial perspective tilt + smooth lid-open settle (`SPRING.silk`)
 * - Perspective-angled unibody deck with subtle keyboard/trackpad depth & precision hinge
 * - Continuous multi-axis organic sway + curved Bezier pointer with click recoil
 */
export const LaptopMockup: React.FC<LaptopMockupProps> = ({
  children,
  variant = "laptop",
  width = 860,
  screenHeight = 470,
  startFrame = 6,
  tiltDirection = "left",
  accentColor = "#C084FC",
  secondaryColor = "#22D3EE",
  screenBg = "#090B12",
  windowTitle = "workspace",
  showWindowChrome = true,
  cursorCues = [],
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
  const baseScale = interpolate(enterP, [0, 1], [0.89, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ty = interpolate(enterP, [0, 1], [60, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Smooth lid-open settle from hinge
  const lidOpenRotX = interpolate(enterP, [0, 1], [-24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const baseRotX =
    tiltDirection === "none"
      ? 0
      : interpolate(enterP, [0, 1], [12, 2.6], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const baseRotY =
    tiltDirection === "left"
      ? interpolate(enterP, [0, 1], [-18, -4.8], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : tiltDirection === "right"
        ? interpolate(enterP, [0, 1], [18, 4.8], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : 0;

  // Living 3D gyro sway after settle
  const settleMix = Math.min(1, Math.max(0, enterP));
  const hoverY = microFloat(frame, fps, 6.5, 4.9, 0.5) * settleMix;
  const swayRotY = microFloat(frame, fps, 2.1, 6.7, 0.9) * settleMix;
  const swayRotX = microFloat(frame, fps, 1.1, 8.1, 2.0) * settleMix;

  // Micro-nudge recoil on cursor clicks
  let clickNudgeX = 0;
  let clickNudgeY = 0;
  let clickScaleDelta = 0;
  for (const cue of cursorCues) {
    const dt = frame - cue.clickFrame;
    if (dt >= 0 && dt <= 22) {
      const decay = interpolate(dt, [0, 4, 22], [0, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE.expoOut,
      });
      const nx = (cue.xPct - 50) / 50;
      const ny = (cue.yPct - 50) / 50;
      clickNudgeY += nx * 2.2 * decay;
      clickNudgeX -= ny * 1.6 * decay;
      clickScaleDelta -= 0.011 * decay;
    }
  }

  const finalRotX = baseRotX + swayRotX + clickNudgeX;
  const finalRotY = baseRotY + swayRotY + clickNudgeY;
  const finalScale = Math.max(0.86, baseScale + clickScaleDelta);
  const edgeX = Math.max(-8, Math.min(8, -finalRotY * 0.65));

  const shadowScale = interpolate(hoverY, [-7, 7], [0.92, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shadowOpacity = interpolate(hoverY, [-7, 7], [0.46, 0.7], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const glintP = progressBetween(frame, startFrame + 14, 42, EASE.whipInOut);
  const glintX =
    interpolate(glintP, [0, 1], [-135, 225], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) +
    finalRotY * 2.1;
  const glintOpacity = interpolate(glintP, [0, 0.25, 0.72, 1], [0, 0.2, 0.18, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const renderCursor = () => {
    if (cursorCues.length === 0) return null;
    let curX = cursorCues[0].xPct;
    let curY = cursorCues[0].yPct;
    let bankDeg = 0;
    let activeColor = cursorCues[0].color || accentColor;
    let clickPulse = 0;
    let clickPulse2 = 0;

    for (let i = 0; i < cursorCues.length; i++) {
      const cue = cursorCues[i];
      const prevX = i === 0 ? Math.min(92, cue.xPct + 16) : cursorCues[i - 1].xPct;
      const prevY = i === 0 ? Math.min(92, cue.yPct + 18) : cursorCues[i - 1].yPct;
      if (frame >= cue.moveFromFrame) {
        const moveDur = Math.max(1, cue.clickFrame - cue.moveFromFrame);
        const mp = progressBetween(frame, cue.moveFromFrame, moveDur, EASE.expoOut);
        const inv = 1 - mp;
        const ctrlX = (prevX + cue.xPct) * 0.5 + (cue.yPct - prevY) * 0.22;
        const ctrlY = (prevY + cue.yPct) * 0.5 - (cue.xPct - prevX) * 0.18;
        curX = inv * inv * prevX + 2 * inv * mp * ctrlX + mp * mp * cue.xPct;
        curY = inv * inv * prevY + 2 * inv * mp * ctrlY + mp * mp * cue.yPct;
        bankDeg = mp > 0 && mp < 1 ? Math.sin(mp * Math.PI) * Math.max(-14, Math.min(14, (cue.xPct - prevX) * 0.32)) : 0;
        activeColor = cue.color || accentColor;
      }
      const sinceClick = frame - cue.clickFrame;
      if (sinceClick >= 0 && sinceClick <= 26) {
        clickPulse = interpolate(sinceClick, [0, 26], [0.01, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE.expoOut,
        });
        clickPulse2 = interpolate(sinceClick, [3, 26], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE.expoOut,
        });
      }
    }

    if (frame < cursorCues[0].moveFromFrame) return null;
    const clickPressScale = clickPulse > 0 && clickPulse < 0.28 ? 0.84 : 1;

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
          <>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: 40,
                height: 40,
                borderRadius: "50%",
                border: `2.5px solid ${activeColor}`,
                backgroundColor: `${activeColor}22`,
                transform: `translate(-50%, -50%) scale(${interpolate(clickPulse, [0, 1], [0.35, 2.1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }).toFixed(3)})`,
                opacity: interpolate(clickPulse, [0, 0.22, 1], [0, 0.92, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            />
            {clickPulse2 > 0 && (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  border: `1.5px solid ${activeColor}`,
                  transform: `translate(-50%, -50%) scale(${interpolate(clickPulse2, [0, 1], [0.35, 1.7], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }).toFixed(3)})`,
                  opacity: interpolate(clickPulse2, [0, 0.2, 1], [0, 0.6, 0], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              />
            )}
          </>
        )}
        <svg
          width="24"
          height="28"
          viewBox="0 0 24 28"
          fill="none"
          aria-hidden="true"
          focusable="false"
          style={{
            transform: `rotate(${bankDeg.toFixed(1)}deg) scale(${clickPressScale})`,
            transformOrigin: "3px 2px",
            filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.68))",
          }}
        >
          <path
            d="M3 2 L20 14 L12 16 L16 24 L12.5 25.5 L8.5 17.5 L3 21 Z"
            fill="#F8FAFC"
            stroke="#090B12"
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
        perspective: 1400,
        opacity,
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        ...style,
      }}
    >
      {/* Reactive floor shadow */}
      <div
        style={{
          position: "absolute",
          bottom: -24,
          width: width * 0.96,
          height: 38,
          borderRadius: "50%",
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0.90) 0%, rgba(105,10,174,0.26) 46%, transparent 76%)",
          transform: `scale(${(shadowScale * finalScale).toFixed(3)}) translateX(${(finalRotY * 1.4).toFixed(1)}px)`,
          opacity: shadowOpacity * opacity,
          pointerEvents: "none",
          filter: "blur(10px)",
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transform: `translate3d(0, ${(ty + hoverY).toFixed(2)}px, 0) scale(${finalScale.toFixed(4)}) rotateX(${finalRotX.toFixed(2)}deg) rotateY(${finalRotY.toFixed(2)}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Display Lid */}
        <div
          style={{
            position: "relative",
            width,
            height: screenHeight,
            borderRadius: variant === "laptop" ? "24px 24px 6px 6px" : 22,
            padding: 10,
            background: "linear-gradient(155deg, #3D4357 0%, #171A27 52%, #0B0D14 100%)",
            border: "1.5px solid rgba(226, 232, 240, 0.20)",
            boxShadow: [
              `${(edgeX * 0.5).toFixed(1)}px 2px 0 #262B3D`,
              `${edgeX.toFixed(1)}px 3px 0 #0B0D14`,
              "0 30px 70px rgba(0, 0, 0, 0.74)",
              `0 0 42px ${accentColor}20`,
              "inset 0 1px 1.5px rgba(255,255,255,0.28)",
            ].join(", "),
            display: "flex",
            flexDirection: "column",
            transformOrigin: "50% 100%",
            transform: variant === "laptop" ? `rotateX(${lidOpenRotX.toFixed(2)}deg)` : undefined,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 3.5,
              left: "50%",
              transform: "translateX(-50%)",
              width: 6,
              height: 6,
              borderRadius: "50%",
              backgroundColor: "#020307",
              border: `1px solid ${secondaryColor}66`,
            }}
          />

          <div
            style={{
              position: "relative",
              width: "100%",
              height: "100%",
              borderRadius: 14,
              backgroundColor: screenBg,
              overflow: "hidden",
              border: "1px solid rgba(255,255,255,0.07)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {showWindowChrome && (
              <div
                style={{
                  height: 36,
                  padding: "0 16px",
                  backgroundColor: "#11131E",
                  borderBottom: "1px solid rgba(148, 163, 184, 0.12)",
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
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 13,
                    color: "#CBD5E1",
                    letterSpacing: "0.03em",
                  }}
                >
                  {windowTitle}
                </span>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 11,
                    color: "#94A3B8",
                  }}
                >
                  <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "#4ADE80" }} />
                  <span>LIVE</span>
                </div>
              </div>
            )}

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

            {renderCursor()}

            <div
              style={{
                position: "absolute",
                top: "-30%",
                left: `${glintX.toFixed(1)}%`,
                width: "36%",
                height: "160%",
                transform: "rotate(22deg)",
                background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.2) 50%, transparent 100%)",
                opacity: glintOpacity,
                pointerEvents: "none",
                zIndex: 18,
              }}
            />
          </div>
        </div>

        {/* Precision hinge & perspective-angled titanium unibody deck */}
        {variant === "laptop" ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div
              style={{
                width: width * 0.86,
                height: 6,
                background: "linear-gradient(180deg, #07080D 0%, #1F2436 100%)",
              }}
            />
            {/* Slanted keyboard deck surface */}
            <div
              style={{
                width: width + 48,
                height: 22,
                background: "linear-gradient(180deg, #272D3F 0%, #1A1E2C 100%)",
                clipPath: "polygon(3.5% 0%, 96.5% 0%, 100% 100%, 0% 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: width * 0.72,
                  height: 8,
                  borderRadius: 2,
                  background: "rgba(9, 11, 18, 0.55)",
                  marginTop: -4,
                }}
              />
            </div>
            {/* Tapered aluminum front lip */}
            <div
              style={{
                position: "relative",
                width: width + 52,
                height: 15,
                borderRadius: "2px 2px 16px 16px",
                background: "linear-gradient(180deg, #4B5268 0%, #272D3F 45%, #11131D 100%)",
                border: "1px solid rgba(255,255,255,0.16)",
                boxShadow: "0 16px 34px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255,255,255,0.28)",
                display: "flex",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: 112,
                  height: 5,
                  borderRadius: "0 0 6px 6px",
                  backgroundColor: "#0B0D14",
                }}
              />
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div
              style={{
                width: 84,
                height: 44,
                background: "linear-gradient(180deg, #272D3F 0%, #0E1018 100%)",
                borderLeft: "1px solid rgba(255,255,255,0.1)",
                borderRight: "1px solid rgba(255,255,255,0.1)",
              }}
            />
            <div
              style={{
                width: 244,
                height: 12,
                borderRadius: "6px 6px 4px 4px",
                background: "linear-gradient(180deg, #4B5268 0%, #1F2436 100%)",
                border: "1px solid rgba(255,255,255,0.16)",
                boxShadow: "0 10px 24px rgba(0,0,0,0.68)",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
