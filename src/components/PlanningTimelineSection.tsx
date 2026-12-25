import { useEffect, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Plus, Save, Trash2, Users } from 'lucide-react';
import { PTSA_DRIVES } from '../data/defaultContent';
import { useSpark } from '../context/SparkContext';
import type { TimelineMilestone } from '../types/spark';
import { EditableText } from './EditableText';
import { SectionBackgroundLayer } from './SectionBackgroundLayer';

const COLOR_HEX: Record<TimelineMilestone['color'], string> = {
  orange: '#f26419',
  blue: '#2563eb',
  pink: '#db2777',
  green: '#169c4b',
  purple: '#7c3aed',
};

interface PlanningTimelineSectionProps {
  onOpenDashboard: () => void;
}

function ScrollRocketStage({ progress }: { progress: number }) {
  // Noticeably slower launch progression with slight spiral into space oblivion
  const eased = Math.pow(progress, 1.18);
  const liftY = eased * 430;
  const spiralX =
    progress > 0.04
      ? Math.sin(progress * Math.PI * 3.2) * (14 + progress * 24)
      : 0;
  const bankDeg =
    progress > 0.04
      ? Math.cos(progress * Math.PI * 3.2) * (5 + progress * 6)
      : 0;
  const scale = Math.max(0.56, 1 - eased * 0.34);
  const rocketOpacity = progress > 0.86 ? Math.max(0, 1 - (progress - 0.86) / 0.14) : 1;
  const flameScale = 0.45 + Math.min(1.4, progress * 1.65);
  const padSmokeScale = 0.6 + progress * 1.15;
  const padSmokeOpacity = Math.max(0, 0.88 - progress * 0.92);

  return (
    <div
      aria-label="Scroll-powered toy rocket launch animation"
      data-testid="rocket-scroll-stage"
      data-progress={progress.toFixed(2)}
      className="relative mt-4 h-[430px] w-full overflow-hidden bg-transparent"
    >
      <svg
        viewBox="0 0 360 430"
        className="h-full w-full"
        role="img"
        aria-label="Toy rocket launching from pad in a spiral as you scroll"
      >
        <defs>
          <radialGradient id="spark-exhaust-glow" cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#f26419" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#db2777" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle spiral vapor trail behind the ascending rocket */}
        {progress > 0.08 && (
          <path
            d={`M180 378 Q${180 + spiralX * 0.35} ${355 - liftY * 0.25} ${180 - spiralX * 0.4} ${330 - liftY * 0.5} T${180 + spiralX} ${312 - liftY}`}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3.5"
            strokeDasharray="6 9"
            strokeLinecap="round"
            opacity={Math.max(0.12, 0.55 - progress * 0.38)}
          />
        )}

        {/* Launchpad Base Only (No ladder tower, no box borders) */}
        <g transform="translate(0, 126)">
          {/* Support struts */}
          <path d="M114 278 L130 258 L142 258 L130 278 Z" fill="#334155" />
          <path d="M246 278 L230 258 L218 258 L230 278 Z" fill="#334155" />
          {/* Pad platform */}
          <rect x="96" y="274" width="168" height="14" rx="7" fill="#1e293b" />
          <rect x="116" y="256" width="128" height="14" rx="5" fill="#7c3aed" />
          <rect x="128" y="260" width="104" height="5" rx="2.5" fill="#facc15" />
          {/* Blast deflector plate */}
          <ellipse cx="180" cy="274" rx="44" ry="5" fill="#0f172a" opacity="0.6" />
        </g>

        {/* Expanding Launchpad Smoke Puffs */}
        <g
          transform={`translate(180, 384) scale(${padSmokeScale})`}
          opacity={padSmokeOpacity}
        >
          <circle cx="-40" cy="4" r="15" fill="#fbcfe8" />
          <circle cx="-18" cy="-4" r="20" fill="#ffffff" />
          <circle cx="16" cy="-5" r="19" fill="#ffffff" />
          <circle cx="40" cy="3" r="14" fill="#fed7aa" />
        </g>

        {/* Reference Cartoon Rocket in SPARK Theme Colors */}
        <g
          transform={`translate(${180 + spiralX}, ${312 - liftY}) rotate(${bankDeg}) scale(${scale})`}
          opacity={rocketOpacity}
        >
          {/* Exhaust glow + flame */}
          <g transform={`translate(0, 62) scale(1, ${flameScale})`}>
            <ellipse cx="0" cy="22" rx="26" ry="30" fill="url(#spark-exhaust-glow)" />
            <path d="M-12 0 Q0 46 12 0 Z" fill="#f26419" />
            <path d="M-6.5 0 Q0 30 6.5 0 Z" fill="#facc15" />
            <path d="M-3 0 Q0 16 3 0 Z" fill="#ffffff" />
          </g>

          {/* Left & Right Curved Cyan Fins (matching reference silhouette) */}
          <path
            d="M-24 24 C-46 24 -56 38 -54 62 C-53 74 -42 78 -36 68 C-32 60 -32 48 -20 44 Z"
            fill="#4fd8dc"
          />
          <path
            d="M-47 34 C-52 44 -52 56 -50 65 C-44 71 -38 69 -38 60 C-38 48 -42 38 -47 34 Z"
            fill="#32c5ca"
            opacity="0.65"
          />
          <path
            d="M24 24 C46 24 56 38 54 62 C53 74 42 78 36 68 C32 60 32 48 20 44 Z"
            fill="#4fd8dc"
          />
          <path
            d="M47 34 C52 44 52 56 50 65 C44 71 38 69 38 60 C38 48 42 38 47 34 Z"
            fill="#32c5ca"
            opacity="0.65"
          />

          {/* Bottom Thruster Pin (gold) & Purple Nozzle Block */}
          <rect x="-5" y="54" width="10" height="17" rx="4.5" fill="#facc15" />
          <rect x="-18" y="45" width="36" height="11" rx="4" fill="#a855c7" />
          <rect x="6" y="45" width="12" height="11" rx="3" fill="#8b3da8" opacity="0.55" />

          {/* Main Pink-Red Body */}
          <path
            d="M-26 -24 L26 -24 C32 2 30 28 22 47 L-22 47 C-30 28 -32 2 -26 -24 Z"
            fill="#f21d52"
          />
          {/* Subtle Right-Side Body Shading */}
          <path
            d="M15 -24 L26 -24 C32 2 30 28 22 47 L12 47 C19 28 21 2 15 -24 Z"
            fill="#cf1443"
            opacity="0.65"
          />

          {/* Yellow Trim Stripe */}
          <path d="M-26 -24 L26 -24 L24.5 -32 L-24.5 -32 Z" fill="#facc15" />
          <path d="M14 -24 L26 -24 L24.5 -32 L13 -32 Z" fill="#eab308" opacity="0.65" />

          {/* Purple Upper Band */}
          <path d="M-24.5 -32 L24.5 -32 C21 -44 17 -53 13 -59 L-13 -59 C-17 -53 -21 -44 -24.5 -32 Z" fill="#b262d4" />
          <path d="M11 -32 L24.5 -32 C21 -44 17 -53 13 -59 L6 -59 C9 -52 11 -42 11 -32 Z" fill="#9346b5" opacity="0.55" />

          {/* Bright Green Nose Cap */}
          <path d="M-13 -59 C-7 -69 -3 -73 0 -74 C3 -73 7 -69 13 -59 Z" fill="#32b814" />
          <path d="M3 -59 L13 -59 C8 -68 4 -72 0 -74 C2 -69 3 -64 3 -59 Z" fill="#23960d" opacity="0.55" />

          {/* Antenna Rod (Yellow) & Cyan Orb */}
          <rect x="-3.5" y="-85" width="7" height="12" rx="2" fill="#facc15" />
          <circle cx="0" cy="-91" r="9" fill="#5ce1e6" />
          <path d="M2 -99 A9 9 0 0 1 6 -84 A8 8 0 0 0 2 -99 Z" fill="#32c5ca" opacity="0.6" />
          <circle cx="-3" cy="-94" r="2.2" fill="#ffffff" opacity="0.65" />

          {/* Upper Porthole Window */}
          <circle cx="0" cy="-3" r="14.5" fill="#b262d4" />
          <circle cx="0" cy="-3" r="10.2" fill="#8ef0f3" />
          <path d="M-7 -6 A8 8 0 0 1 5 -10 A10 10 0 0 0 -7 -6 Z" fill="#ffffff" opacity="0.55" />

          {/* Lower Porthole Window */}
          <circle cx="0" cy="24" r="14.5" fill="#b262d4" />
          <circle cx="0" cy="24" r="10.2" fill="#8ef0f3" />
          <path d="M-7 21 A8 8 0 0 1 5 17 A10 10 0 0 0 -7 21 Z" fill="#ffffff" opacity="0.55" />
        </g>
      </svg>
    </div>
  );
}

const SPACE_STARS = Array.from({ length: 42 }).map((_, i) => ({
  id: i,
  left: `${(i * 23 + 7) % 96 + 2}%`,
  top: `${(i * 31 + 11) % 92 + 4}%`,
  size: i % 5 === 0 ? 3.5 : i % 2 === 0 ? 2.2 : 1.5,
  delay: `${(i % 7) * 0.45}s`,
}));

export function PlanningTimelineSection({ onOpenDashboard }: PlanningTimelineSectionProps) {
  const { auth, devEditMode, timeline, saveTimeline } = useSpark();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [phaseFilter, setPhaseFilter] = useState<'All' | TimelineMilestone['phase']>('All');
  const [localItems, setLocalItems] = useState<TimelineMilestone[]>(timeline);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    setLocalItems(timeline);
  }, [timeline]);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewH = window.innerHeight || 900;
      // Slower, deeper scroll runway: spans from section top at 78% viewport height until near bottom exit
      const totalRunway = Math.max(400, rect.height - viewH * 0.12);
      const raw = (viewH * 0.62 - rect.top) / totalRunway;
      const clamped = Math.max(0, Math.min(1, raw));
      setScrollProgress(clamped);
    };
    const onScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const canEdit = auth.isDeveloper && devEditMode;

  // Smooth fade-to-black space transition as the user scrolls deeper into Planning & Scheduling
  const spaceAlpha = Math.max(0, Math.min(0.96, (scrollProgress - 0.1) * 1.45));
  const inSpaceMode = spaceAlpha > 0.42;

  const visibleItems =
    phaseFilter === 'All'
      ? localItems
      : localItems.filter((item) => item.phase === phaseFilter);

  const updateItem = (id: string, patch: Partial<TimelineMilestone>) => {
    setLocalItems((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const addMilestone = () => {
    const newItem: TimelineMilestone = {
      id: `tl-${Date.now().toString(36)}`,
      phase: phaseFilter === 'All' ? 'Spring 2027' : phaseFilter,
      when: 'New Date',
      title: 'New Milestone',
      details: 'Add details for this milestone.',
      owner: 'Arohan, Ibrahim & Aadarsh',
      color: 'pink',
    };
    setLocalItems((prev) => [...prev, newItem]);
  };

  const removeMilestone = (id: string) => {
    setLocalItems((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSaveTimeline = async () => {
    setSaving(true);
    setFeedback(null);
    const res = await saveTimeline(localItems);
    setSaving(false);
    setFeedback(res.ok ? 'Timeline saved publicly!' : res.error || 'Could not save timeline.');
  };

  return (
    <section
      ref={sectionRef}
      id="programs"
      className="relative overflow-x-clip border-t-[2.5px] border-[#111524] bg-white pt-16 pb-36 sm:pt-20 sm:pb-48 dark:border-[#344061] dark:bg-[#141928]"
    >
      {/* Developer-customizable background layer */}
      <SectionBackgroundLayer sectionId="programs" sectionLabel="Planning & Scheduling" />

      {/* Scroll-driven Fade-to-Black Deep Space Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,9,20,0.94) 0%, rgba(4,6,13,0.99) 48%, rgba(2,4,9,1) 100%)',
          opacity: spaceAlpha,
        }}
      >
        {SPACE_STARS.map((star) => (
          <span
            key={star.id}
            className="animate-twinkle absolute rounded-full bg-white"
            style={{
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDelay: star.delay,
              opacity: spaceAlpha * 0.9,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <EditableText
              contentKey="planning.title"
              as="h2"
              className={`font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-extrabold transition-colors duration-300 ${
                inSpaceMode ? 'text-white' : 'text-[#111524] dark:text-[#f3f5fc]'
              }`}
            />
            <EditableText
              contentKey="planning.subtitle"
              as="p"
              className={`mt-2 text-sm font-medium sm:text-base transition-colors duration-300 ${
                inSpaceMode ? 'text-[#cbd5e1]' : 'text-[#3c4359] dark:text-[#c7cde0]'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {auth.user && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="lego-btn lego-btn-cream px-4 py-2 text-sm"
              >
                Open Dashboard
              </button>
            )}
            <a href="#join" className="lego-btn lego-btn-pink px-5 py-2 text-sm">
              Reserve a Seat
            </a>
          </div>
        </div>

        {/* Phase Filter Tabs + Developer Timeline Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Timeline phases" className="flex flex-wrap gap-2">
            {(['All', 'Getting Ready', 'Spring 2027', 'Summer & Fall'] as const).map((ph) => (
              <button
                key={ph}
                type="button"
                role="tab"
                aria-selected={phaseFilter === ph}
                onClick={() => setPhaseFilter(ph)}
                className={`rounded border-2 px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  phaseFilter === ph
                    ? 'border-[#db2777] bg-[#db2777] text-white'
                    : inSpaceMode
                      ? 'border-[#334155] bg-[#111827]/90 text-[#e2e8f0] hover:-translate-y-0.5'
                      : 'border-[#111524] bg-[#faf7f0] text-[#111524] hover:-translate-y-0.5 dark:border-[#344061] dark:bg-[#1c2338] dark:text-[#e2e8f0]'
                }`}
              >
                {ph}
              </button>
            ))}
          </div>

          {canEdit && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={addMilestone}
                className="inline-flex items-center gap-1.5 rounded border-2 border-[#111524] bg-[#facc15] px-3 py-1.5 text-xs font-extrabold text-[#111524] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Milestone</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveTimeline()}
                className="inline-flex items-center gap-1.5 rounded border-2 border-[#111524] bg-[#169c4b] px-3.5 py-1.5 text-xs font-extrabold text-white cursor-pointer disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? 'Saving...' : 'Save Timeline'}</span>
              </button>
            </div>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className="mt-3 inline-flex items-center gap-2 rounded border-2 border-[#169c4b] bg-[#e8fdf5] px-3.5 py-2 text-xs font-bold text-[#111524] dark:bg-[#112a24] dark:text-[#d1fae5]"
          >
            <CheckCircle2 className="h-4 w-4 text-[#169c4b]" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Interactive Vertical Timeline */}
          <div className="relative pl-6 sm:pl-8 lg:col-span-7">
            <div
              aria-hidden="true"
              className={`absolute top-2 bottom-2 left-2.5 w-[3px] rounded-full transition-colors ${
                inSpaceMode ? 'bg-[#38bdf8]/60' : 'bg-[#111524] dark:bg-[#344061]'
              }`}
            />

            <ol className="space-y-5">
              {visibleItems.map((item) => {
                const dotColor = COLOR_HEX[item.color] || '#2563eb';
                return (
                  <li key={item.id} className="relative">
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: dotColor }}
                      className="absolute top-5 -left-[25px] sm:-left-[33px] h-4 w-4 rounded-full border-[2.5px] border-[#111524] dark:border-[#f3f5fc]"
                    />

                    <div
                      className={`spark-card-sm spark-card-hover p-4 sm:p-5 transition-colors duration-300 ${
                        inSpaceMode
                          ? '!border-[#2b3759] !bg-[#12182b]/92 text-white'
                          : 'bg-[#faf7f0] dark:bg-[#171d2f]'
                      }`}
                    >
                      {canEdit ? (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={item.when}
                              onChange={(e) => updateItem(item.id, { when: e.target.value })}
                              aria-label="Milestone date"
                              className="w-36 rounded border-2 border-[#111524] bg-white px-2.5 py-1 text-xs font-bold text-[#111524] dark:bg-[#0d111c] dark:text-white"
                            />
                            <select
                              value={item.phase}
                              onChange={(e) =>
                                updateItem(item.id, { phase: e.target.value as TimelineMilestone['phase'] })
                              }
                              aria-label="Milestone phase"
                              className="rounded border-2 border-[#111524] bg-white px-2 py-1 text-xs font-bold text-[#111524] dark:bg-[#0d111c] dark:text-white"
                            >
                              <option value="Getting Ready">Getting Ready</option>
                              <option value="Spring 2027">Spring 2027</option>
                              <option value="Summer & Fall">Summer &amp; Fall</option>
                            </select>
                            <select
                              value={item.color}
                              onChange={(e) =>
                                updateItem(item.id, { color: e.target.value as TimelineMilestone['color'] })
                              }
                              aria-label="Milestone accent color"
                              className="rounded border-2 border-[#111524] bg-white px-2 py-1 text-xs font-bold text-[#111524] dark:bg-[#0d111c] dark:text-white"
                            >
                              <option value="orange">Orange</option>
                              <option value="blue">Blue</option>
                              <option value="pink">Pink</option>
                              <option value="green">Green</option>
                              <option value="purple">Purple</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => removeMilestone(item.id)}
                              aria-label={`Delete ${item.title}`}
                              className="ml-auto rounded border-2 border-[#f26419] px-2 py-1 text-xs font-bold text-[#f26419] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => updateItem(item.id, { title: e.target.value })}
                            aria-label="Milestone title"
                            className="w-full rounded border-2 border-[#111524] bg-white px-2.5 py-1.5 text-sm font-bold text-[#111524] dark:bg-[#0d111c] dark:text-white"
                          />
                          <textarea
                            rows={2}
                            value={item.details}
                            onChange={(e) => updateItem(item.id, { details: e.target.value })}
                            aria-label="Milestone details"
                            className="w-full rounded border-2 border-[#111524] bg-white px-2.5 py-1.5 text-xs text-[#111524] dark:bg-[#0d111c] dark:text-white"
                          />
                          <input
                            type="text"
                            value={item.owner}
                            onChange={(e) => updateItem(item.id, { owner: e.target.value })}
                            aria-label="Milestone owner"
                            className="w-full rounded border-2 border-[#111524] bg-white px-2.5 py-1 text-xs font-semibold text-[#111524] dark:bg-[#0d111c] dark:text-white"
                          />
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-extrabold"
                              style={{ color: inSpaceMode ? '#38bdf8' : dotColor }}
                            >
                              <Calendar className="h-3.5 w-3.5" />
                              {item.when}
                            </span>
                            <span
                              className={`text-[11px] font-bold ${
                                inSpaceMode ? 'text-[#94a3b8]' : 'text-[#5d647a] dark:text-[#9aa3bd]'
                              }`}
                            >
                              {item.phase}
                            </span>
                          </div>
                          <h3
                            className={`font-display mt-1.5 text-lg font-extrabold ${
                              inSpaceMode ? 'text-white' : 'text-[#111524] dark:text-[#f3f5fc]'
                            }`}
                          >
                            {item.title}
                          </h3>
                          <p
                            className={`mt-1 text-sm leading-relaxed ${
                              inSpaceMode ? 'text-[#cbd5e1]' : 'text-[#3c4359] dark:text-[#c7cde0]'
                            }`}
                          >
                            {item.details}
                          </p>
                          <div
                            className={`mt-2.5 flex items-center gap-1.5 text-xs font-semibold ${
                              inSpaceMode ? 'text-[#94a3b8]' : 'text-[#5d647a] dark:text-[#9aa3bd]'
                            }`}
                          >
                            <Users className="h-3.5 w-3.5" />
                            <span>{item.owner}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Youth Service Card + Borderless Scroll-Powered Reference Rocket */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24">
              <article
                className={`spark-card-sm p-6 transition-colors duration-300 ${
                  inSpaceMode
                    ? '!border-[#3f2c52] !bg-[#1b1229]/92 text-white'
                    : 'bg-[#fdf2f8] dark:bg-[#241524]'
                }`}
              >
                <EditableText
                  contentKey="planning.ptsa.title"
                  as="h3"
                  className={`font-display text-2xl font-extrabold ${
                    inSpaceMode ? 'text-white' : 'text-[#111524] dark:text-[#f3f5fc]'
                  }`}
                />
                <EditableText
                  contentKey="planning.ptsa.desc"
                  as="p"
                  multiline
                  className={`mt-2 text-sm leading-relaxed ${
                    inSpaceMode ? 'text-[#e2d4e6]' : 'text-[#3c4359] dark:text-[#e2d4e6]'
                  }`}
                />

                <div
                  className={`mt-5 divide-y border-y ${
                    inSpaceMode
                      ? 'divide-[#4a2848] border-[#4a2848]'
                      : 'divide-[#f3c6df] border-[#f3c6df] dark:divide-[#4a2848] dark:border-[#4a2848]'
                  }`}
                >
                  {PTSA_DRIVES.map((drive) => (
                    <div
                      key={drive.name}
                      className="flex items-center justify-between gap-4 py-2.5 text-sm"
                    >
                      <strong
                        className={`font-semibold ${
                          inSpaceMode ? 'text-white' : 'text-[#111524] dark:text-[#f3f5fc]'
                        }`}
                      >
                        {drive.name}
                      </strong>
                      <span
                        className={`font-mono-tabular shrink-0 text-xs font-bold ${
                          inSpaceMode ? 'text-[#f472b6]' : 'text-[#db2777] dark:text-[#f472b6]'
                        }`}
                      >
                        {drive.tag}
                      </span>
                    </div>
                  ))}
                </div>
              </article>

              {/* Borderless Scroll-Driven Spiral Rocket Launchpad */}
              <ScrollRocketStage progress={scrollProgress} />
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
