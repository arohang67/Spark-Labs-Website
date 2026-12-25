interface OrnamentProps {
  className?: string;
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp(((num >> 16) & 255) + amount);
  const g = clamp(((num >> 8) & 255) + amount);
  const b = clamp((num & 255) + amount);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Isometric 3D Shaded LEGO Brick (matching reference style, zero thick black borders)
 */
export function LegoBrickDecor({
  color = '#38bdf8',
  className = '',
}: {
  color?: string;
  className?: string;
}) {
  const topColor = shadeHex(color, 18);
  const leftColor = color;
  const rightColor = shadeHex(color, -28);
  const studTop = shadeHex(color, 32);
  const studSide = shadeHex(color, -14);

  return (
    <svg
      viewBox="0 0 110 82"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none micro-wiggle ${className}`}
    >
      {/* Soft cast shadow */}
      <ellipse cx="55" cy="70" rx="44" ry="9" fill="#0f172a" fillOpacity="0.12" />
      {/* Left face */}
      <polygon points="14,38 55,58 55,74 14,54" fill={leftColor} />
      {/* Right face (shaded) */}
      <polygon points="96,38 55,58 55,74 96,54" fill={rightColor} />
      {/* Top face */}
      <polygon points="55,18 96,38 55,58 14,38" fill={topColor} />
      {/* Subtle highlight edge */}
      <polyline points="16,38 55,19.5 94,38" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />

      {/* 4 Shaded Cylindrical Studs */}
      {[
        { cx: 55, cy: 27 },
        { cx: 36, cy: 36.5 },
        { cx: 74, cy: 36.5 },
        { cx: 55, cy: 46 },
      ].map((s, idx) => (
        <g key={idx}>
          <path
            d={`M${s.cx - 8} ${s.cy} v5.5 c0 2.5 3.6 4.5 8 4.5 s8 -2 8 -4.5 V${s.cy} Z`}
            fill={studSide}
          />
          <ellipse cx={s.cx} cy={s.cy} rx="8" ry="4.4" fill={studTop} />
          <ellipse cx={s.cx - 1.5} cy={s.cy - 1} rx="3.2" ry="1.4" fill="#ffffff" fillOpacity="0.35" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Reference Meshed Gears (Orchid purple smaller gear + Sky-blue larger gear with offset purple shadow)
 */
export function MeshedGearsDecor({ className = '' }: OrnamentProps) {
  const gearPath =
    'M-6,-36 L6,-36 L9,-28 A29,29 0 0,1 17,-24 L24,-28 L31,-20 L26,-13 A29,29 0 0,1 29,-5 L37,-2 L37,9 L29,12 A29,29 0 0,1 25,20 L29,27 L21,34 L14,29 A29,29 0 0,1 6,32 L3,40 L-8,40 L-11,32 A29,29 0 0,1 -19,28 L-26,32 L-33,24 L-28,17 A29,29 0 0,1 -31,9 L-39,6 L-39,-5 L-31,-8 A29,29 0 0,1 -27,-16 L-31,-23 L-23,-30 L-16,-25 A29,29 0 0,1 -8,-28 Z';

  return (
    <svg
      viewBox="0 0 160 140"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Smaller Orchid-Purple Gear (Top-Left) */}
      <g transform="translate(46 46) scale(0.84)">
        <g className="animate-spark-gear">
          {/* Offset deep purple shadow */}
          <path d={gearPath} transform="translate(3 4)" fill="#3b1d6c" />
          <path d={gearPath} fill="#c07ec2" stroke="#3b1d6c" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Soft highlight arc */}
          <circle cx="0" cy="2" r="21" stroke="#e9b7eb" strokeWidth="6" strokeOpacity="0.35" fill="none" />
          <circle cx="0" cy="2" r="14" fill="#3b1d6c" transform="translate(1.5 2)" />
          <circle cx="0" cy="2" r="13.5" fill="#faf7f0" className="dark:fill-[#0d111c]" stroke="#3b1d6c" strokeWidth="1.6" />
        </g>
      </g>

      {/* Larger Sky-Blue Gear (Bottom-Right) */}
      <g transform="translate(106 88) scale(1.12)">
        <g className="animate-spark-gear-reverse">
          <path d={gearPath} transform="translate(3 4)" fill="#3b1d6c" />
          <path d={gearPath} fill="#76cbe4" stroke="#2d225a" strokeWidth="1.4" strokeLinejoin="round" />
          <path
            d="M-20,-10 A24,24 0 0,1 18,-14"
            stroke="#bae6fd"
            strokeWidth="7"
            strokeLinecap="round"
            strokeOpacity="0.55"
            fill="none"
          />
          <circle cx="0" cy="2" r="14.5" fill="#3b1d6c" transform="translate(1.5 2)" />
          <circle cx="0" cy="2" r="14" fill="#faf7f0" className="dark:fill-[#0d111c]" stroke="#2d225a" strokeWidth="1.4" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Clean Science Erlenmeyer Flask & Test Tube (inspired by reference, zero watermark, soft borders)
 */
export function ScienceFlaskDecor({ className = '' }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 116 108"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Erlenmeyer Flask */}
      <g>
        <path
          d="M32 16 H56 V36 L75 74 C78 80 74 88 67 88 H21 C14 88 10 80 13 74 L32 36 V16 Z"
          fill="#fef3c7"
          stroke="#4b382a"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Green bubbling liquid */}
        <path
          d="M27 52 H61 L71 73 C73 78 70 83 65 83 H23 C18 83 15 78 17 73 L27 52 Z"
          fill="#4ea874"
        />
        {/* Rim */}
        <rect x="27" y="10" width="34" height="9" rx="4.5" fill="#fde68a" stroke="#4b382a" strokeWidth="2.2" />
        {/* Flask Bubbles */}
        <circle cx="33" cy="68" r="5" fill="#fef3c7" />
        <circle cx="51" cy="61" r="3.4" fill="#fef3c7" />
        <circle cx="43" cy="76" r="3" fill="#fef3c7" />
        <circle cx="41" cy="34" r="3.5" fill="#4ea874" className="animate-spark-float" />
        <circle cx="48" cy="26" r="2.2" fill="#4ea874" />
      </g>

      {/* Orange Test Tube */}
      <g>
        <path
          d="M72 44 H100 V76 C100 84 94 90 86 90 C78 90 72 84 72 76 V44 Z"
          fill="#fef3c7"
          stroke="#4b382a"
          strokeWidth="2.4"
        />
        <path
          d="M76 62 H96 V76 C96 81.5 91.5 86 86 86 C80.5 86 76 81.5 76 76 V62 Z"
          fill="#f26419"
        />
        <rect x="68" y="38" width="36" height="8" rx="4" fill="#fde68a" stroke="#4b382a" strokeWidth="2.2" />
        {/* Tube Bubbles */}
        <circle cx="83" cy="72" r="2.8" fill="#fef3c7" />
        <circle cx="90" cy="79" r="2" fill="#fef3c7" />
        <circle cx="83" cy="54" r="2.6" fill="#f26419" />
        {/* Rising bubbles above tube */}
        <circle cx="82" cy="28" r="3.6" fill="#f26419" stroke="#4b382a" strokeWidth="1.6" className="animate-spark-float" />
        <circle cx="93" cy="18" r="5" fill="#f59e0b" stroke="#4b382a" strokeWidth="1.6" className="animate-spark-float" />
      </g>
    </svg>
  );
}

/**
 * Side-Profile Wooden Workshop Ladder (leaning playfully along page margin)
 */
export function SideProfileLadderDecor({ className = '' }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 76 196"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Ground shadow */}
      <ellipse cx="42" cy="188" rx="24" ry="5" fill="#0f172a" fillOpacity="0.12" />
      {/* Back support rail (slightly recessed in side profile) */}
      <path d="M52 14 L22 186 L31 187 L61 15 Z" fill="#b45309" opacity="0.72" />
      {/* Side-profile rung pegs protruding slightly between rails */}
      {[34, 62, 90, 118, 146, 170].map((y, idx) => {
        const x = 44 - idx * 4.7;
        return (
          <g key={y}>
            <rect
              x={x - 1}
              y={y}
              width="13"
              height="6.5"
              rx="2.5"
              fill="#f59e0b"
              transform={`rotate(8 ${x} ${y})`}
            />
            <circle cx={x + 2} cy={y + 3.2} r="1.4" fill="#78350f" />
          </g>
        );
      })}
      {/* Primary front side rail */}
      <path d="M44 10 L14 185 L24 187 L54 12 Z" fill="#d97706" />
      {/* Wood highlight edge */}
      <path d="M45 12 L16 184" stroke="#fde68a" strokeWidth="1.8" strokeOpacity="0.6" strokeLinecap="round" />
      {/* Rubber non-slip foot */}
      <rect x="13" y="182" width="12" height="5" rx="2" fill="#334155" />
    </svg>
  );
}

/**
 * Reference-Style Mini Rocket (borderless colorful theme rocket)
 */
export function MiniRocketDecor({ className = '' }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 64 80"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none animate-spark-float ${className}`}
    >
      {/* Cyan antenna ball + yellow rod */}
      <rect x="30" y="10" width="4" height="8" fill="#eab308" />
      <circle cx="32" cy="7.5" r="4.5" fill="#5ce1e6" />
      {/* Curved cyan fins */}
      <path d="M21 52 C10 52 7 60 7 69 C7 73 11 74 13 71 C15 65 18 62 23 62 Z" fill="#5ce1e6" />
      <path d="M43 52 C54 52 57 60 57 69 C57 73 53 74 51 71 C49 65 46 62 41 62 Z" fill="#5ce1e6" />
      {/* Main rocket body */}
      <path d="M32 16 C42 20 46 38 43 63 H21 C18 38 22 20 32 16 Z" fill="#f43f5e" />
      {/* Green nose cap */}
      <path d="M32 16 C36.5 18 39.5 22 41.2 26 H22.8 C24.5 22 27.5 18 32 16 Z" fill="#4ade80" />
      {/* Purple collar */}
      <path d="M22.8 26 H41.2 L42.8 34 H21.2 Z" fill="#a855f7" />
      {/* Yellow stripe */}
      <rect x="20.8" y="34" width="22.4" height="3.5" fill="#facc15" />
      {/* Two cyan portholes with purple rims */}
      <circle cx="32" cy="44" r="5.4" fill="#a855f7" />
      <circle cx="32" cy="44" r="3.6" fill="#99f6e4" />
      <circle cx="32" cy="56" r="5.4" fill="#a855f7" />
      <circle cx="32" cy="56" r="3.6" fill="#99f6e4" />
      {/* Purple thruster + yellow exhaust pin */}
      <rect x="25" y="63" width="14" height="4.5" rx="2" fill="#a855f7" />
      <rect x="30" y="67.5" width="4" height="7" rx="2" fill="#facc15" />
    </svg>
  );
}

/**
 * Shaded ABC Toy Blocks (soft shading, no heavy black borders)
 */
export function ToyBlockStackDecor({ className = '' }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 88 72"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <ellipse cx="44" cy="66" rx="36" ry="5" fill="#0f172a" fillOpacity="0.1" />
      <rect x="8" y="34" width="32" height="28" rx="6" fill="#3b82f6" />
      <rect x="8" y="54" width="32" height="8" rx="4" fill="#1d4ed8" />
      <text x="24" y="52" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">A</text>

      <rect x="46" y="34" width="32" height="28" rx="6" fill="#22c55e" />
      <rect x="46" y="54" width="32" height="8" rx="4" fill="#15803d" />
      <text x="62" y="52" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">B</text>

      <rect x="27" y="6" width="32" height="28" rx="6" fill="#f97316" />
      <rect x="27" y="26" width="32" height="8" rx="4" fill="#c2410c" />
      <text x="43" y="24" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">C</text>
    </svg>
  );
}

/**
 * Playful Toy Robot (borderless shaded cartoon style)
 */
export function ToyRobotDecor({ className = '' }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 76 84"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none animate-spark-float ${className}`}
    >
      {/* Antenna */}
      <rect x="36" y="7" width="4" height="10" rx="2" fill="#94a3b8" />
      <circle cx="38" cy="6" r="4.5" fill="#f43f5e" />
      {/* Head */}
      <rect x="19" y="16" width="38" height="24" rx="8" fill="#38bdf8" />
      <rect x="24" y="22" width="28" height="12" rx="4" fill="#0f172a" />
      <circle cx="32" cy="28" r="3" fill="#fde047" />
      <circle cx="44" cy="28" r="3" fill="#fde047" />
      {/* Ear dials */}
      <rect x="14" y="24" width="5" height="9" rx="2.5" fill="#a855f7" />
      <rect x="57" y="24" width="5" height="9" rx="2.5" fill="#a855f7" />
      {/* Body */}
      <rect x="21" y="43" width="34" height="25" rx="7" fill="#6366f1" />
      <rect x="28" y="49" width="20" height="11" rx="3" fill="#e0e7ff" />
      <circle cx="33" cy="54.5" r="2.2" fill="#f97316" />
      <circle cx="38" cy="54.5" r="2.2" fill="#22c55e" />
      <circle cx="43" cy="54.5" r="2.2" fill="#db2777" />
      {/* Arms */}
      <rect x="11" y="46" width="8" height="16" rx="4" fill="#38bdf8" />
      <rect x="57" y="46" width="8" height="16" rx="4" fill="#38bdf8" />
      {/* Feet */}
      <rect x="25" y="68" width="9" height="10" rx="4" fill="#0284c7" />
      <rect x="42" y="68" width="9" height="10" rx="4" fill="#0284c7" />
    </svg>
  );
}

/**
 * Isometric Rubik's Puzzle Cube (soft borders)
 */
export function RubiksCubeDecor({ className = '' }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none micro-wiggle ${className}`}
    >
      <ellipse cx="40" cy="72" rx="24" ry="5" fill="#0f172a" fillOpacity="0.12" />
      {/* Top face */}
      <polygon points="40,10 68,24 40,38 12,24" fill="#fde047" />
      <polygon points="40,10 54,17 40,24 26,17" fill="#facc15" />
      <polygon points="54,17 68,24 54,31 40,24" fill="#4ade80" />
      {/* Left face */}
      <polygon points="12,24 40,38 40,66 12,52" fill="#3b82f6" />
      <polygon points="12,24 26,31 26,45 12,38" fill="#f43f5e" />
      <polygon points="26,45 40,52 40,66 26,59" fill="#f97316" />
      {/* Right face */}
      <polygon points="68,24 40,38 40,66 68,52" fill="#a855f7" />
      <polygon points="54,31 68,24 68,38 54,45" fill="#38bdf8" />
      <polygon points="40,52 54,45 54,59 40,66" fill="#22c55e" />
      {/* Thin white grout lines */}
      <path d="M26 17L54 31M54 17L26 31M26 31V59M54 31V59M12 38L40 52L68 38" stroke="#ffffff" strokeWidth="1.6" strokeOpacity="0.85" />
    </svg>
  );
}

/**
 * Playful Magnifying Glass (no heavy black borders)
 */
export function MagnifyingGlassDecor({ className = '' }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none animate-spark-float ${className}`}
    >
      <rect x="44" y="42" width="22" height="9" rx="4.5" transform="rotate(45 44 42)" fill="#f97316" />
      <circle cx="30" cy="30" r="21" fill="#7c3aed" />
      <circle cx="30" cy="30" r="15.5" fill="#bae6fd" />
      <path d="M22 24 A11 11 0 0 1 34 19" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

export function ToyTopDecor({ className = '' }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none animate-spark-float ${className}`}
    >
      <rect x="28" y="6" width="8" height="12" rx="3.5" fill="#7c3aed" />
      <ellipse cx="32" cy="24" rx="22" ry="9" fill="#ec4899" />
      <path d="M12 26L32 56L52 26Z" fill="#facc15" />
      <path d="M18 35H46" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function PaperPlaneDecor({ className = '' }: OrnamentProps) {
  return (
    <svg
      viewBox="0 0 76 54"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none animate-spark-float ${className}`}
    >
      <path d="M6 26L66 8L47 45L32 30L6 26Z" fill="#f8fafc" />
      <path d="M66 8L32 30L35 44L43 36" fill="#60a5fa" />
      <path d="M66 8L32 30L25 28" fill="#cbd5e1" />
    </svg>
  );
}
