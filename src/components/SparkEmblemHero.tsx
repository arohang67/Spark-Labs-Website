import { useState } from 'react';

interface SparkEmblemHeroProps {
  onJumpToSection?: (sectionId: string) => void;
}

const HOVER_DIRECTORY = [
  { id: 'context', label: 'Context', color: '#db2777' },
  { id: 'approach', label: 'Model', color: '#f26419' },
  { id: 'programs', label: 'Planning & Scheduling', color: '#2563eb' },
  { id: 'budget', label: 'Budget', color: '#169c4b' },
  { id: 'join', label: 'Sign Up', color: '#7c3aed' },
  { id: 'questions', label: 'Questions', color: '#f26419' },
];

export function SparkEmblemHero({ onJumpToSection }: SparkEmblemHeroProps) {
  const [hovered, setHovered] = useState(false);

  const handleJump = (sectionId: string) => {
    setHovered(false);
    if (onJumpToSection) {
      onJumpToSection(sectionId);
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      aria-label="SPARK Labs emblem and quick directory"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      className="spark-card relative flex min-h-[300px] sm:min-h-[340px] w-full flex-col items-center justify-center overflow-hidden rounded-sm bg-white p-6 dark:bg-[#171d2f]"
    >
      {/* Subtle workshop graph grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16] dark:opacity-[0.12]"
        style={{
          backgroundImage: 'radial-gradient(#5d647a 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Clean Still SPARK Labs Logo Picture (no spinning top or brick inside box) */}
      <div className="relative flex flex-col items-center justify-center">
        <div className="mix-blend-multiply dark:mix-blend-screen">
          <img
            src="/assets/aistudio/image_ae098882.png"
            alt="SPARK Labs star and sprouting leaf emblem"
            className={`h-48 w-48 object-contain select-none transition-all duration-200 sm:h-56 sm:w-56 dark:invert ${
              hovered ? 'scale-95 opacity-20' : 'opacity-100'
            }`}
          />
        </div>
      </div>

      {/* Hover Directory Overlay */}
      <div
        className={`absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/90 p-5 backdrop-blur-[2px] transition-all duration-200 dark:bg-[#141928]/92 ${
          hovered ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="font-display mb-3 text-xs font-extrabold tracking-widest text-[#db2777] uppercase">
          Page Directory
        </div>
        <div className="grid w-full max-w-xs grid-cols-2 gap-2">
          {HOVER_DIRECTORY.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleJump(item.id)}
              className="flex items-center justify-between rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-left text-xs font-extrabold text-[#111524] shadow-[2px_2px_0px_#111524] transition-transform hover:-translate-y-0.5 hover:bg-white dark:border-[#3c4666] dark:bg-[#1d253d] dark:text-white cursor-pointer"
            >
              <span className="truncate">{item.label}</span>
              <span
                aria-hidden="true"
                className="ml-1.5 h-2.5 w-2.5 shrink-0 rounded-[2px] border border-[#111524]"
                style={{ backgroundColor: item.color }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
