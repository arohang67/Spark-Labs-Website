import { useEffect, useState } from 'react';

const FACTORY_BLOCKS = [
  { letter: 'S', bg: '#f26419', shade: '#c2410c', delay: '40ms' },
  { letter: 'P', bg: '#2563eb', shade: '#1d4ed8', delay: '130ms' },
  { letter: 'A', bg: '#db2777', shade: '#9d174d', delay: '220ms' },
  { letter: 'R', bg: '#169c4b', shade: '#15803d', delay: '310ms' },
  { letter: 'K', bg: '#7c3aed', shade: '#5b21b6', delay: '400ms' },
];

export function IntroSplash() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' || params.get('skipIntro') === '1') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return true;
  });
  const [lifting, setLifting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const t1 = window.setTimeout(() => setLifting(true), 1500);
    const t2 = window.setTimeout(() => setVisible(false), 1950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="SPARK Labs Intro"
      onClick={() => setVisible(false)}
      className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#faf7f0] dark:bg-[#0d111c] transition-all duration-450 ${
        lifting ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="relative mb-6 flex w-full max-w-md flex-col items-center px-6">
        {/* Clean S-P-A-R-K Shaded Building Bricks (no gears, no assembly line) */}
        <div className="flex items-end gap-2.5 sm:gap-3.5" aria-label="SPARK">
          {FACTORY_BLOCKS.map((b) => (
            <div
              key={b.letter}
              style={{ animationDelay: b.delay }}
              className="animate-rise-in flex flex-col items-center"
            >
              <div className="mb-[-2px] flex gap-1.5">
                <span
                  className="h-2.5 w-3.5 rounded-t-sm shadow-inner"
                  style={{ backgroundColor: b.bg }}
                />
                <span
                  className="h-2.5 w-3.5 rounded-t-sm shadow-inner"
                  style={{ backgroundColor: b.bg }}
                />
              </div>
              <div
                style={{
                  backgroundColor: b.bg,
                  boxShadow: `0 6px 0 ${b.shade}, 0 12px 18px rgba(15, 23, 42, 0.16)`,
                }}
                className="font-display flex h-14 w-12 items-center justify-center rounded-md text-2xl font-extrabold text-white sm:h-16 sm:w-14 sm:text-3xl"
              >
                {b.letter}
              </div>
            </div>
          ))}
        </div>
      </div>

      <span className="font-display text-sm font-extrabold tracking-[0.26em] text-[#111524] dark:text-[#f3f5fc]">
        SPARK LABS
      </span>
    </div>
  );
}
