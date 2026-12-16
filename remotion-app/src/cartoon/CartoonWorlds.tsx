import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SPRING } from "../shared/easing";
import type { Beat2ComparisonData, Beat3FactData } from "./types";

const INK = "#1C1917";

export const CafeStudioBackdrop: React.FC<{
  boardTitle: string;
  boardLine1: string;
  boardLine2: string;
  idPrefix?: string;
}> = ({ boardTitle, boardLine1, boardLine2, idPrefix = "cafe" }) => {
  const frame = useCurrentFrame();
  const sway = Math.sin((frame / 60) * Math.PI * 2) * 3;
  const line2Size = boardLine2.length > 15 ? 18 : 20;

  return (
    <AbsoluteFill style={{ backgroundColor: "#EFE5CE", overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" fill="none">
        {Array.from({ length: 12 }).map((_, i) => (
          <rect key={i} x={i * 90} y="0" width="45" height="1080" fill="#E6D7B8" opacity="0.55" />
        ))}

        <g fill="#D6A984" opacity="0.65">
          <rect x="40" y="250" width="90" height="32" rx="4" />
          <rect x="142" y="250" width="90" height="32" rx="4" />
          <rect x="85" y="294" width="90" height="32" rx="4" />
          <rect x="187" y="294" width="76" height="32" rx="4" />
        </g>

        {[240, 540, 840].map((cx, i) => (
          <g key={i}>
            <line x1={cx} y1="0" x2={cx} y2="145" stroke={INK} strokeWidth="6" />
            <path d={`M ${cx - 56} 185 Q ${cx} 125 ${cx + 56} 185 Z`} fill="#4D5D3B" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
            <circle cx={cx} cy="192" r="16" fill="#FEF08A" stroke={INK} strokeWidth="4" />
            <circle cx={cx} cy="215" r="68" fill="#FDE047" opacity="0.14" />
          </g>
        ))}

        <g transform="translate(360 300)">
          <rect x="0" y="0" width="360" height="310" rx="18" fill="#7DD3FC" stroke={INK} strokeWidth="8" />
          <ellipse cx={95 + sway} cy="72" rx="46" ry="20" fill="#FFFFFF" opacity="0.92" />
          <ellipse cx={265 - sway} cy="58" rx="38" ry="16" fill="#FFFFFF" opacity="0.88" />
          <rect x="78" y="185" width="26" height="118" fill="#78350F" stroke={INK} strokeWidth="5" />
          <rect x="242" y="180" width="28" height="123" fill="#78350F" stroke={INK} strokeWidth="5" />
          <circle cx="92" cy="150" r="54" fill="#22C55E" stroke={INK} strokeWidth="6" />
          <circle cx="155" cy="166" r="44" fill="#16A34A" stroke={INK} strokeWidth="6" />
          <circle cx="256" cy="144" r="60" fill="#22C55E" stroke={INK} strokeWidth="6" />
          <rect x="4" y="268" width="352" height="38" fill="#4ADE80" />
          <line x1="180" y1="0" x2="180" y2="310" stroke="#78350F" strokeWidth="14" />
          <line x1="0" y1="155" x2="360" y2="155" stroke="#78350F" strokeWidth="14" />
          <rect x="0" y="0" width="360" height="310" rx="18" stroke="#78350F" strokeWidth="18" fill="none" />
          <rect x="0" y="0" width="360" height="310" rx="18" stroke={INK} strokeWidth="6" fill="none" />
          <rect x="-18" y="304" width="396" height="24" rx="8" fill="#92400E" stroke={INK} strokeWidth="6" />
        </g>

        {/* Left Dynamic Topic Signboard */}
        <g transform="translate(56 355)">
          <rect x="0" y="0" width="266" height="245" rx="18" fill="#FFFFFF" stroke={INK} strokeWidth="7" />
          <rect x="14" y="14" width="238" height="52" rx="12" fill="#7C3AED" stroke={INK} strokeWidth="4" />
          <text x="133" y="48" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="21" fontWeight="900" fill="#FFFFFF">
            {boardTitle}
          </text>
          <text x="133" y="124" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize={boardLine1.length > 11 ? "28" : "34"} fontWeight="800" fill="#15803D">
            {boardLine1}
          </text>
          <rect x="16" y="150" width="234" height="62" rx="12" fill="#FEF08A" stroke={INK} strokeWidth="4.5" />
          <text x="133" y="188" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize={line2Size} fontWeight="900" fill="#B91C1C">
            {boardLine2}
          </text>
        </g>

        {/* Right Bookshelf & Coin Jar */}
        <g transform="translate(766 375)">
          <rect x="0" y="0" width="256" height="225" rx="18" fill="#FEFCE8" stroke={INK} strokeWidth="7" />
          <rect x="16" y="98" width="224" height="14" rx="5" fill="#92400E" stroke={INK} strokeWidth="4" />
          <rect x="16" y="192" width="224" height="14" rx="5" fill="#92400E" stroke={INK} strokeWidth="4" />
          <rect x="34" y="38" width="28" height="60" rx="5" fill="#7C3AED" stroke={INK} strokeWidth="4.5" />
          <rect x="66" y="48" width="28" height="50" rx="5" fill="#22D3EE" stroke={INK} strokeWidth="4.5" />
          <rect x="98" y="34" width="30" height="64" rx="5" fill="#F59E0B" stroke={INK} strokeWidth="4.5" />
          <rect x="152" y="44" width="66" height="54" rx="14" fill="#DCFCE7" stroke={INK} strokeWidth="5" />
          <circle cx="185" cy="72" r="14" fill="#FACC15" stroke={INK} strokeWidth="4" />
          <text x="185" y="79" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="18" fontWeight="900" fill={INK}>Rp</text>
          <rect x="40" y="136" width="76" height="56" rx="8" fill="#4ADE80" stroke={INK} strokeWidth="5" />
          <rect x="132" y="144" width="84" height="48" rx="8" fill="#FB7185" stroke={INK} strokeWidth="5" />
        </g>

        <rect x="0" y="960" width="1080" height="220" fill="#166534" stroke={INK} strokeWidth="6" />
        <rect x="0" y="948" width="1080" height="26" fill="#92400E" stroke={INK} strokeWidth="6" />
        <rect x="0" y="1180" width="1080" height="740" fill="#C9B99B" stroke={INK} strokeWidth="6" />
        {Array.from({ length: 6 }).map((_, row) =>
          Array.from({ length: 9 }).map((__, col) =>
            (row + col) % 2 === 0 ? (
              <rect key={`${row}_${col}`} x={col * 120} y={1180 + row * 125} width="120" height="125" fill="#B3A080" />
            ) : null,
          ),
        )}
        <defs>
          <linearGradient id={`${idPrefix}_floor_dim`} x1="0" y1="1380" x2="0" y2="1920" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" stopOpacity="0" />
            <stop offset="45%" stopColor="#0F172A" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#060714" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        <rect x="0" y="1380" width="1080" height="540" fill={`url(#${idPrefix}_floor_dim)`} />
      </svg>
    </AbsoluteFill>
  );
};

export const ComicSpeechBubble: React.FC<{
  lines: string[];
  x: number;
  y: number;
  width?: number;
  tailSide?: "left" | "center" | "right";
  delayFrames?: number;
  accentBg?: string;
}> = ({ lines, x, y, width = 500, tailSide = "center", delayFrames = 6, accentBg = "#FFFFFF" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: Math.max(0, frame - delayFrames), fps, config: SPRING.snappy });

  const height = lines.length * 46 + 44;
  const tailX = tailSide === "left" ? 95 : tailSide === "right" ? width - 95 : width / 2;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `scale(${interpolate(pop, [0, 1], [0.58, 1]).toFixed(4)})`,
        opacity: Math.min(1, pop * 2),
        transformOrigin: `${tailX}px ${height + 24}px`,
      }}
    >
      <svg width={width} height={height + 36} viewBox={`0 0 ${width} ${height + 36}`} overflow="visible">
        <rect x="6" y="6" width={width - 12} height={height - 12} rx="22" fill={accentBg} stroke={INK} strokeWidth="6" />
        <path
          d={`M ${tailX - 20} ${height - 10} L ${tailX - 4} ${height + 28} L ${tailX + 22} ${height - 10} Z`}
          fill={accentBg}
          stroke={INK}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <line x1={tailX - 16} y1={height - 10} x2={tailX + 18} y2={height - 10} stroke={accentBg} strokeWidth="9" />
        {lines.map((line, i) => (
          <text
            key={i}
            x={width / 2}
            y={52 + i * 46}
            textAnchor="middle"
            fontFamily="'Bricolage Grotesque', Inter, sans-serif"
            fontSize="30"
            fontWeight="800"
            fill={INK}
          >
            {line}
          </text>
        ))}
      </svg>
    </div>
  );
};

/** Fully Data-Driven 2-Column Wooden Comparison Whiteboard */
export const DynamicComparisonBoard: React.FC<{ data: Beat2ComparisonData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const boardPop = spring({ frame, fps, config: SPRING.snappy });
  const punch = spring({ frame: Math.max(0, frame - 68), fps, config: SPRING.elastic });
  const rows = (data.rows || []).slice(0, 3);

  return (
    <div
      style={{
        position: "absolute",
        left: 52,
        top: 225,
        width: 976,
        transform: `scale(${interpolate(boardPop, [0, 1], [0.92, 1]).toFixed(4)})`,
        opacity: Math.min(1, boardPop * 2),
      }}
    >
      <svg width="976" height="630" viewBox="0 0 976 630" overflow="visible">
        <rect x="14" y="18" width="956" height="604" rx="28" fill="#000000" opacity="0.20" />
        <rect x="4" y="4" width="968" height="616" rx="28" fill="#78350F" stroke={INK} strokeWidth="7" />
        <rect x="24" y="24" width="928" height="576" rx="18" fill="#F8FAFC" stroke={INK} strokeWidth="5" />
        {[120, 260, 400, 576, 716, 856].map((cx, i) => (
          <circle key={i} cx={cx} cy="14" r="11" fill="#FEF08A" stroke={INK} strokeWidth="4" />
        ))}
        <line x1="488" y1="48" x2="488" y2="572" stroke="#94A3B8" strokeWidth="4" strokeDasharray="10 10" />

        <rect x="48" y="48" width="416" height="68" rx="16" fill="#DC2626" stroke={INK} strokeWidth="4.5" />
        <text x="256" y="92" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize={data.left_header.length > 20 ? "25" : "29"} fontWeight="800" fill="#FFFFFF">
          {data.left_header}
        </text>
        <rect x="512" y="48" width="416" height="68" rx="16" fill="#15803D" stroke={INK} strokeWidth="4.5" />
        <text x="720" y="92" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize={data.right_header.length > 20 ? "25" : "29"} fontWeight="800" fill="#FFFFFF">
          {data.right_header}
        </text>

        {rows.map((row, idx) => {
          const rp = spring({ frame: Math.max(0, frame - (14 + idx * 18)), fps, config: SPRING.snappy });
          const y = 172 + idx * 64;
          return (
            <g key={idx} opacity={rp} transform={`translate(0 ${interpolate(rp, [0, 1], [14, 0]).toFixed(1)})`}>
              <text x="62" y={y} fontFamily="Inter, sans-serif" fontSize="24" fontWeight="700" fill="#334155">{row.left_label}</text>
              <text x="454" y={y} textAnchor="end" fontFamily="Inter, sans-serif" fontSize="25" fontWeight="900" fill="#DC2626">{row.left_value}</text>
              <text x="526" y={y} fontFamily="Inter, sans-serif" fontSize="24" fontWeight="700" fill="#334155">{row.right_label}</text>
              <text x="918" y={y} textAnchor="end" fontFamily="Inter, sans-serif" fontSize="25" fontWeight="900" fill="#15803D">{row.right_value}</text>
            </g>
          );
        })}

        <line x1="56" y1="344" x2="458" y2="344" stroke={INK} strokeWidth="3.5" />
        <line x1="520" y1="344" x2="922" y2="344" stroke={INK} strokeWidth="3.5" />

        <g transform={`translate(256 468) scale(${interpolate(punch, [0, 1], [0.76, 1]).toFixed(4)}) translate(-256 -468)`} opacity={Math.min(1, punch * 2)}>
          <rect x="52" y="380" width="408" height="178" rx="20" fill="#FEE2E2" stroke="#DC2626" strokeWidth="5" />
          <text x="256" y="434" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="23" fontWeight="800" fill="#991B1B">
            {data.left_summary_label}
          </text>
          <text x="256" y="508" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize={data.left_summary_value.length > 10 ? "44" : "58"} fontWeight="800" fill="#DC2626">
            {data.left_summary_value}
          </text>
        </g>

        <g transform={`translate(720 468) scale(${interpolate(punch, [0, 1], [0.76, 1]).toFixed(4)}) translate(-720 -468)`} opacity={Math.min(1, punch * 2)}>
          <rect x="516" y="380" width="408" height="178" rx="20" fill="#DCFCE7" stroke="#15803D" strokeWidth="5" />
          <text x="720" y="428" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="23" fontWeight="800" fill="#166534">
            {data.right_summary_label}
          </text>
          <text x="720" y="484" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize={data.right_summary_value.length > 12 ? "40" : "46"} fontWeight="800" fill="#15803D">
            {data.right_summary_value}
          </text>
          <rect x="556" y="504" width="328" height="36" rx="18" fill="#15803D" />
          <text x="720" y="529" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="19" fontWeight="900" fill="#FFFFFF">
            {data.right_badge}
          </text>
        </g>
      </svg>
    </div>
  );
};

/** Fully Data-Driven Corkboard Fact World */
export const DynamicCorkboardFact: React.FC<{ data: Beat3FactData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const c1 = spring({ frame: Math.max(0, frame - 4), fps, config: SPRING.snappy });
  const c2 = spring({ frame: Math.max(0, frame - 22), fps, config: SPRING.snappy });
  const c3 = spring({ frame: Math.max(0, frame - 44), fps, config: SPRING.snappy });

  const renderBadgeIcon = () => {
    if (data.card2_icon === "brain") {
      return (
        <g>
          <path d="M -38 8 C -52 -10, -40 -42, -16 -38 C -8 -52, 16 -52, 22 -36 C 46 -38, 54 -8, 38 10 C 46 32, 24 48, 4 38 C -10 50, -38 38, -38 8 Z" fill="#F472B6" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <path d="M 0 -36 L 0 36" stroke={INK} strokeWidth="4" />
        </g>
      );
    }
    if (data.card2_icon === "tag") {
      return (
        <g transform="rotate(-12)">
          <rect x="-44" y="-26" width="88" height="52" rx="12" fill="#FEF08A" stroke={INK} strokeWidth="5" />
          <circle cx="-26" cy="0" r="6" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
          <text x="10" y="9" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="26" fontWeight="900" fill="#B91C1C">%</text>
        </g>
      );
    }
    if (data.card2_icon === "phone") {
      return (
        <g>
          <rect x="-26" y="-44" width="52" height="88" rx="12" fill="#1E293B" stroke={INK} strokeWidth="5" />
          <rect x="-18" y="-32" width="36" height="60" rx="6" fill="#38BDF8" />
        </g>
      );
    }
    if (data.card2_icon === "bulb") {
      return (
        <g>
          <circle cx="0" cy="-10" r="32" fill="#FDE047" stroke={INK} strokeWidth="5" />
          <rect x="-14" y="22" width="28" height="18" rx="5" fill="#94A3B8" stroke={INK} strokeWidth="4" />
        </g>
      );
    }
    return (
      <g>
        <circle cx="0" cy="0" r="68" fill="#FACC15" stroke={INK} strokeWidth="5" />
        <text x="0" y="20" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize="62" fontWeight="900" fill="#78350F">
          Rp
        </text>
      </g>
    );
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#BA8E5B", overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" fill="none">
        <defs>
          <radialGradient id="cork_bg_dyn" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor="#D6AD78" />
            <stop offset="100%" stopColor="#8A6136" />
          </radialGradient>
          <linearGradient id="cork_dim_dyn" x1="0" y1="1380" x2="0" y2="1920" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1C1917" stopOpacity="0" />
            <stop offset="50%" stopColor="#1C1917" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#060714" stopOpacity="0.94" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1080" height="1920" fill="url(#cork_bg_dyn)" />
        <rect x="0" y="0" width="1080" height="36" fill="#5C3A21" stroke={INK} strokeWidth="6" />

        <line x1="540" y1="430" x2="540" y2="540" stroke="#DC2626" strokeWidth="6" strokeDasharray="14 12" opacity={c2} />
        <line x1="540" y1="980" x2="540" y2="1080" stroke="#DC2626" strokeWidth="6" strokeDasharray="14 12" opacity={c3} />

        {/* CARD 1 */}
        <g transform={`translate(540 355) scale(${interpolate(c1, [0, 1], [0.85, 1]).toFixed(4)}) translate(-540 -355)`} opacity={Math.min(1, c1 * 2)}>
          <rect x="92" y="254" width="908" height="218" rx="22" fill="#000000" opacity="0.18" />
          <rect x="84" y="246" width="912" height="218" rx="22" fill="#FFFBEB" stroke={INK} strokeWidth="6" />
          <path d="M 84 268 Q 84 246 106 246 L 974 246 Q 996 246 996 268 L 996 312 L 84 312 Z" fill="#0F766E" stroke={INK} strokeWidth="6" />
          <text x="540" y="290" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize="30" fontWeight="800" fill="#FFFFFF" letterSpacing="1.5">
            {data.card1_header}
          </text>
          <text x="540" y="374" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize="39" fontWeight="800" fill={INK}>
            {data.card1_title}
          </text>
          <text x="540" y="428" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="27" fontWeight="800" fill="#B91C1C">
            {data.card1_subtitle}
          </text>
          <circle cx="540" cy="246" r="14" fill="#FACC15" stroke={INK} strokeWidth="4" />
        </g>

        {/* CARD 2 */}
        <g transform={`translate(540 760) scale(${interpolate(c2, [0, 1], [0.85, 1]).toFixed(4)}) translate(-540 -760)`} opacity={Math.min(1, c2 * 2)}>
          <rect x="92" y="544" width="908" height="444" rx="22" fill="#000000" opacity="0.18" />
          <rect x="84" y="536" width="912" height="444" rx="22" fill="#FFFBEB" stroke={INK} strokeWidth="6" />
          <path d="M 84 558 Q 84 536 106 536 L 974 536 Q 996 536 996 558 L 996 604 L 84 604 Z" fill="#D97706" stroke={INK} strokeWidth="6" />
          <text x="540" y="582" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize="29" fontWeight="800" fill="#FFFFFF" letterSpacing="1.2">
            {data.card2_header}
          </text>

          <g transform="translate(216 786)">
            <circle cx="0" cy="0" r="90" fill="#FEF08A" stroke={INK} strokeWidth="6" />
            {renderBadgeIcon()}
          </g>

          <text x="645" y="690" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize={data.card2_title.length > 15 ? "44" : "52"} fontWeight="800" fill="#DC2626">
            {data.card2_title}
          </text>
          <text x="645" y="734" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="25" fontWeight="700" fill="#78716C">
            {data.card2_subtitle}
          </text>
          <line x1="365" y1="762" x2="925" y2="762" stroke="#F59E0B" strokeWidth="3.5" />
          <text x="645" y="818" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="29" fontWeight="800" fill={INK}>
            {data.card2_line1}
          </text>
          <text x="645" y="864" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="29" fontWeight="800" fill="#15803D">
            {data.card2_line2}
          </text>
          <text x="645" y="924" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="21" fontWeight="700" fill="#64748B">
            {data.card2_source}
          </text>
          <circle cx="540" cy="536" r="14" fill="#EF4444" stroke={INK} strokeWidth="4" />
        </g>

        {/* CARD 3 */}
        <g transform={`translate(540 1165) scale(${interpolate(c3, [0, 1], [0.85, 1]).toFixed(4)}) translate(-540 -1165)`} opacity={Math.min(1, c3 * 2)}>
          <rect x="92" y="1062" width="908" height="212" rx="22" fill="#000000" opacity="0.18" />
          <rect x="84" y="1054" width="912" height="212" rx="22" fill="#FFFBEB" stroke={INK} strokeWidth="6" />

          <rect x="118" y="1088" width="352" height="144" rx="18" fill="#FEE2E2" stroke="#DC2626" strokeWidth="5" />
          <text x="294" y="1152" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize="40" fontWeight="800" fill="#DC2626">
            {data.split_left_title}
          </text>
          <text x="294" y="1198" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="24" fontWeight="800" fill="#991B1B">
            {data.split_left_sub}
          </text>

          <circle cx="540" cy="1160" r="38" fill="#FACC15" stroke={INK} strokeWidth="5" />
          <text x="540" y="1175" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="46" fontWeight="900" fill={INK}>
            {data.split_operator || "≠"}
          </text>

          <rect x="610" y="1088" width="352" height="144" rx="18" fill="#DCFCE7" stroke="#15803D" strokeWidth="5" />
          <text x="786" y="1152" textAnchor="middle" fontFamily="'Bricolage Grotesque', Inter, sans-serif" fontSize="40" fontWeight="800" fill="#15803D">
            {data.split_right_title}
          </text>
          <text x="786" y="1198" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="24" fontWeight="800" fill="#166534">
            {data.split_right_sub}
          </text>
        </g>

        <rect x="0" y="1380" width="1080" height="540" fill="url(#cork_dim_dyn)" />
      </svg>
    </AbsoluteFill>
  );
};
