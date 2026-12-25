import { useState } from 'react';
import { Check, Palette, Plus, RotateCcw, X } from 'lucide-react';
import { SECTION_BACKGROUND_PRESETS } from '../data/badgesAndExtras';
import { useSpark } from '../context/SparkContext';
import type { SectionBackgroundConfig, SectionBackgroundPresetId } from '../types/spark';

interface SectionBackgroundLayerProps {
  sectionId: string;
  sectionLabel: string;
  darkSection?: boolean;
}

function renderBackgroundArt(config: SectionBackgroundConfig, darkSection?: boolean) {
  const p = config.color1 || '#169c4b';
  const s = config.color2 || '#86efac';

  switch (config.presetId) {
    case 'default':
      return null;

    case 'grass-bottom':
      return (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 overflow-hidden" aria-hidden="true">
          <svg
            viewBox="0 0 1200 130"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            {/* Soft rolling hill behind */}
            <path
              d="M0 94 Q220 56 440 84 T880 76 T1200 88 L1200 130 L0 130 Z"
              fill={s}
              opacity="0.45"
            />
            <path
              d="M0 102 Q300 72 620 96 T1200 92 L1200 130 L0 130 Z"
              fill={p}
              opacity="0.32"
            />
            {/* Animated swaying grass tufts */}
            <g className="animate-grass-sway">
              {Array.from({ length: 34 }).map((_, idx) => {
                const x = idx * 36 + 10;
                const h = 24 + ((idx * 13) % 24);
                const tilt = (idx % 2 === 0 ? 1 : -1) * (5 + (idx % 5));
                return (
                  <path
                    key={idx}
                    d={`M${x} 130 Q${x + tilt} ${130 - h * 0.6} ${x + tilt * 1.4} ${130 - h} Q${x + 6} ${130 - h * 0.55} ${x + 8} 130 Z`}
                    fill={idx % 3 === 0 ? s : p}
                    opacity={idx % 3 === 0 ? '0.68' : '0.48'}
                  />
                );
              })}
            </g>
            {/* Subtle meadow wildflowers */}
            {[95, 290, 540, 790, 1040].map((cx, i) => (
              <g key={cx} transform={`translate(${cx}, ${106 - (i % 2) * 8})`}>
                <circle cx="0" cy="0" r="3.5" fill={i % 2 === 0 ? '#facc15' : '#f472b6'} opacity="0.82" />
                <circle cx="0" cy="0" r="1.4" fill="#ffffff" />
              </g>
            ))}
          </svg>
        </div>
      );

    case 'factory-gears':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-25 dark:opacity-20" aria-hidden="true">
          <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
            {[
              { x: 110, y: 110, r: 58, color: p, rev: false },
              { x: 205, y: 195, r: 42, color: s, rev: true },
              { x: 1060, y: 120, r: 64, color: s, rev: false },
              { x: 965, y: 215, r: 44, color: p, rev: true },
              { x: 600, y: 360, r: 54, color: p, rev: false },
            ].map((g, idx) => (
              <g key={idx} transform={`translate(${g.x}, ${g.y})`}>
                <g className={g.rev ? 'animate-spark-gear-reverse' : 'animate-spark-gear'}>
                  {Array.from({ length: 10 }).map((__, t) => (
                    <rect
                      key={t}
                      x={-7}
                      y={-g.r - 10}
                      width={14}
                      height={16}
                      rx={3}
                      fill={g.color}
                      transform={`rotate(${t * 36})`}
                    />
                  ))}
                  <circle cx="0" cy="0" r={g.r} fill={g.color} />
                  <circle cx="0" cy="0" r={g.r * 0.44} fill={darkSection ? '#0c0f1a' : '#faf7f0'} />
                </g>
              </g>
            ))}
          </svg>
        </div>
      );

    case 'wind-turbines-sunset':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div
            className="absolute inset-0 opacity-20"
            style={{ background: `linear-gradient(180deg, ${p} 0%, ${s} 55%, transparent 100%)` }}
          />
          <svg
            viewBox="0 0 1200 280"
            preserveAspectRatio="xMidYMax slice"
            className="absolute inset-x-0 bottom-0 h-56 w-full opacity-40"
          >
            <circle cx="930" cy="95" r="46" fill={p} opacity="0.55" />
            <path d="M0 225 Q320 180 650 218 T1200 206 L1200 280 L0 280 Z" fill={s} opacity="0.5" />
            {[170, 410, 740, 1020].map((tx, i) => {
              const topY = 85 + (i % 2) * 26;
              return (
                <g key={tx}>
                  <rect x={tx - 2.5} y={topY} width="5" height={235 - topY} fill="#475569" opacity="0.7" />
                  <g transform={`translate(${tx}, ${topY})`}>
                    <g className="animate-turbine-spin" style={{ animationDuration: `${7 + i * 1.4}s` }}>
                      <path d="M0 0 L-4 -48 L4 -44 Z" fill="#ffffff" />
                      <path d="M0 0 L-4 -48 L4 -44 Z" fill="#ffffff" transform="rotate(120)" />
                      <path d="M0 0 L-4 -48 L4 -44 Z" fill="#ffffff" transform="rotate(240)" />
                    </g>
                    <circle cx="0" cy="0" r="4" fill="#334155" />
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      );

    case 'topdown-beach':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <svg viewBox="0 0 1200 400" preserveAspectRatio="none" className="h-full w-full opacity-30">
            {/* Warm sand corner */}
            <path d="M0 0 L420 0 Q350 180 460 400 L0 400 Z" fill={s} />
            {/* Ocean waves */}
            <path d="M390 0 L1200 0 L1200 400 L420 400 Q340 200 390 0 Z" fill={p} opacity="0.6" />
            <g className="animate-wave-drift">
              <path
                d="M420 -20 Q360 100 430 200 T410 420"
                fill="none"
                stroke="#ffffff"
                strokeWidth="12"
                strokeLinecap="round"
                opacity="0.75"
              />
              <path
                d="M495 -20 Q435 110 505 215 T485 420"
                fill="none"
                stroke="#ffffff"
                strokeWidth="7"
                strokeLinecap="round"
                opacity="0.55"
              />
            </g>
          </svg>
        </div>
      );

    case 'starry-cosmos':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div
            className="absolute inset-0 opacity-18"
            style={{ background: `radial-gradient(circle at 20% 20%, ${p}, transparent 52%), radial-gradient(circle at 80% 70%, ${s}, transparent 52%)` }}
          />
          <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" className="h-full w-full opacity-55">
            {Array.from({ length: 30 }).map((_, idx) => {
              const cx = (idx * 97 + 41) % 1160 + 20;
              const cy = (idx * 67 + 29) % 360 + 20;
              const r = idx % 4 === 0 ? 3.2 : 1.8;
              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill={idx % 3 === 0 ? s : p}
                  className="animate-twinkle"
                  style={{ animationDelay: `${(idx % 6) * 0.45}s` }}
                />
              );
            })}
          </svg>
        </div>
      );

    case 'blueprint-grid':
      return (
        <div
          className="pointer-events-none absolute inset-0 opacity-22"
          aria-hidden="true"
          style={{
            backgroundImage: `linear-gradient(${p} 1px, transparent 1px), linear-gradient(90deg, ${p} 1px, transparent 1px)`,
            backgroundSize: '32px 32px',
          }}
        />
      );

    case 'polka-dots':
      return (
        <div
          className="pointer-events-none absolute inset-0 opacity-24"
          aria-hidden="true"
          style={{
            backgroundImage: `radial-gradient(${p} 2.6px, transparent 2.6px), radial-gradient(${s} 2.2px, transparent 2.2px)`,
            backgroundSize: '34px 34px',
            backgroundPosition: '0 0, 17px 17px',
          }}
        />
      );

    case 'diagonal-stripes':
      return (
        <div
          className="pointer-events-none absolute inset-0 opacity-18"
          aria-hidden="true"
          style={{
            backgroundImage: `repeating-linear-gradient(-45deg, ${p} 0px, ${p} 12px, transparent 12px, transparent 32px)`,
          }}
        />
      );

    case 'floating-blocks':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-24" aria-hidden="true">
          <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
            {[
              { x: 90, y: 70, c: p },
              { x: 1040, y: 90, c: s },
              { x: 180, y: 310, c: s },
              { x: 980, y: 290, c: p },
              { x: 580, y: 55, c: p },
            ].map((b, i) => (
              <g
                key={i}
                transform={`translate(${b.x}, ${b.y})`}
                className="animate-confetti-drift"
                style={{ animationDelay: `${i * 0.6}s` }}
              >
                <polygon points="0,18 36,0 72,18 36,36" fill={b.c} />
                <polygon points="0,18 36,36 36,54 0,36" fill={b.c} opacity="0.72" />
                <polygon points="72,18 36,36 36,54 72,36" fill={b.c} opacity="0.54" />
                <ellipse cx="24" cy="14" rx="7" ry="4" fill="#ffffff" opacity="0.45" />
                <ellipse cx="48" cy="14" rx="7" ry="4" fill="#ffffff" opacity="0.45" />
              </g>
            ))}
          </svg>
        </div>
      );

    case 'science-bubbles':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-30" aria-hidden="true">
          <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
            {Array.from({ length: 18 }).map((_, idx) => {
              const cx = (idx * 73 + 45) % 1130 + 35;
              const cy = (idx * 89 + 55) % 320 + 40;
              const r = 8 + (idx % 4) * 6;
              return (
                <g
                  key={idx}
                  className="animate-bubble-rise"
                  style={{ animationDelay: `${(idx % 5) * 0.7}s` }}
                >
                  <circle cx={cx} cy={cy} r={r} fill={idx % 2 === 0 ? p : s} opacity="0.42" />
                  <circle cx={cx - r * 0.3} cy={cy - r * 0.3} r={r * 0.25} fill="#ffffff" opacity="0.7" />
                </g>
              );
            })}
          </svg>
        </div>
      );

    case 'aurora-waves':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-24" aria-hidden="true">
          <div
            className="animate-aurora-shift absolute -inset-x-20 top-0 h-56 blur-3xl"
            style={{
              background: `linear-gradient(90deg, transparent 5%, ${p} 35%, ${s} 68%, transparent 95%)`,
            }}
          />
        </div>
      );

    case 'mountain-dusk':
      return (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 overflow-hidden opacity-30" aria-hidden="true">
          <svg viewBox="0 0 1200 180" preserveAspectRatio="none" className="h-full w-full">
            <path d="M0 130 L180 56 L360 112 L580 34 L810 104 L1020 48 L1200 108 L1200 180 L0 180 Z" fill={s} opacity="0.65" />
            <path d="M0 148 L240 84 L460 132 L720 68 L960 128 L1200 88 L1200 180 L0 180 Z" fill={p} opacity="0.75" />
          </svg>
        </div>
      );

    case 'checkerboard-play':
      return (
        <div
          className="pointer-events-none absolute inset-0 opacity-14"
          aria-hidden="true"
          style={{
            backgroundImage: `linear-gradient(45deg, ${p} 25%, transparent 25%), linear-gradient(-45deg, ${p} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${s} 75%), linear-gradient(-45deg, transparent 75%, ${s} 75%)`,
            backgroundSize: '36px 36px',
            backgroundPosition: '0 0, 0 18px, 18px -18px, -18px 0px',
          }}
        />
      );

    case 'confetti-spark':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-32" aria-hidden="true">
          <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
            {Array.from({ length: 24 }).map((_, i) => {
              const x = (i * 83 + 35) % 1140 + 30;
              const y = (i * 61 + 25) % 340 + 25;
              const colors = [p, s, '#2563eb', '#169c4b', '#facc15'];
              const c = colors[i % colors.length];
              return (
                <g
                  key={i}
                  transform={`translate(${x}, ${y}) rotate(${(i * 37) % 180})`}
                  className="animate-confetti-drift"
                  style={{ animationDelay: `${(i % 6) * 0.45}s` }}
                >
                  {i % 3 === 0 ? (
                    <rect x="-6" y="-3" width="12" height="6" rx="2" fill={c} />
                  ) : i % 3 === 1 ? (
                    <circle cx="0" cy="0" r="4.5" fill={c} />
                  ) : (
                    <polygon points="0,-6 6,5 -6,5" fill={c} />
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      );

    default:
      return null;
  }
}

export function SectionBackgroundLayer({
  sectionId,
  sectionLabel,
  darkSection,
}: SectionBackgroundLayerProps) {
  const { auth, devEditMode, sectionBackgrounds, saveSectionBackground } = useSpark();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const activeConfig: SectionBackgroundConfig = sectionBackgrounds[sectionId] || {
    presetId: 'default',
  };

  const activeMeta =
    SECTION_BACKGROUND_PRESETS.find((item) => item.id === activeConfig.presetId) ||
    SECTION_BACKGROUND_PRESETS[0];

  const [draftPreset, setDraftPreset] = useState<SectionBackgroundPresetId>(activeConfig.presetId);
  const [draftPrimary, setDraftPrimary] = useState(
    activeConfig.color1 || activeMeta.defaultColor1,
  );
  const [draftSecondary, setDraftSecondary] = useState(
    activeConfig.color2 || activeMeta.defaultColor2,
  );

  const openPicker = () => {
    const meta =
      SECTION_BACKGROUND_PRESETS.find((item) => item.id === activeConfig.presetId) ||
      SECTION_BACKGROUND_PRESETS[0];
    setDraftPreset(activeConfig.presetId);
    setDraftPrimary(activeConfig.color1 || meta.defaultColor1);
    setDraftSecondary(activeConfig.color2 || meta.defaultColor2);
    setOpen(true);
  };

  const handleSelectPreset = (presetId: SectionBackgroundPresetId) => {
    const meta = SECTION_BACKGROUND_PRESETS.find((item) => item.id === presetId);
    setDraftPreset(presetId);
    if (meta) {
      setDraftPrimary(meta.defaultColor1);
      setDraftSecondary(meta.defaultColor2);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    await saveSectionBackground(sectionId, {
      presetId: draftPreset,
      color1: draftPrimary,
      color2: draftSecondary,
    });
    setSaving(false);
    setOpen(false);
  };

  const handleReset = async () => {
    setSaving(true);
    setDraftPreset('default');
    await saveSectionBackground(sectionId, { presetId: 'default' });
    setSaving(false);
    setOpen(false);
  };

  const previewConfig: SectionBackgroundConfig = open
    ? { presetId: draftPreset, color1: draftPrimary, color2: draftSecondary }
    : activeConfig;

  const canEdit = auth.isDeveloper && devEditMode;
  const draftMeta =
    SECTION_BACKGROUND_PRESETS.find((item) => item.id === draftPreset) ||
    SECTION_BACKGROUND_PRESETS[0];

  return (
    <>
      {renderBackgroundArt(previewConfig, darkSection)}

      {canEdit && (
        <div className="absolute top-3 right-3 z-30">
          <button
            type="button"
            onClick={() => (open ? setOpen(false) : openPicker())}
            aria-label={`Customize ${sectionLabel} background`}
            title={`Customize ${sectionLabel} background`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#111524] bg-[#facc15] text-[#111524] shadow-[3px_3px_0px_#111524] transition-transform hover:scale-105 cursor-pointer"
          >
            {open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>

          {open && (
            <div
              role="dialog"
              aria-label={`${sectionLabel} background picker`}
              className="spark-card-sm absolute top-11 right-0 z-40 w-[320px] sm:w-[360px] bg-white p-4 text-[#111524] dark:bg-[#171d2f] dark:text-[#f3f5fc]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2563eb] dark:text-[#60a5fa]">
                  <Palette className="h-4 w-4" />
                  <span>{sectionLabel} Background</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close background picker"
                  className="rounded p-1 text-[#5d647a] hover:bg-[#f4f4f6] dark:hover:bg-[#242e4d] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
                {SECTION_BACKGROUND_PRESETS.map((preset) => {
                  const selected = draftPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`flex flex-col items-start rounded border-2 px-2.5 py-2 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#2563eb] bg-[#eff6ff] dark:border-[#60a5fa] dark:bg-[#1e2d4f]'
                          : 'border-[#d4d7e0] bg-[#faf7f0] hover:border-[#111524] dark:border-[#344061] dark:bg-[#0d111c]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="truncate text-[11px] font-extrabold">{preset.name}</span>
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: preset.defaultColor1 }}
                        />
                      </div>
                      <span className="mt-0.5 text-[10px] font-semibold text-[#5d647a] dark:text-[#9aa3bd]">
                        {preset.kind === 'animated' ? 'Animated' : 'Static'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {draftMeta.customizableColors && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 rounded border border-[#dcdde4] bg-[#faf7f0] p-2.5 dark:border-[#344061] dark:bg-[#0d111c]">
                  <label className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span>Primary</span>
                    <input
                      type="color"
                      value={draftPrimary}
                      onChange={(e) => setDraftPrimary(e.target.value)}
                      className="h-7 w-10 cursor-pointer rounded border border-[#111524] bg-transparent"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span>Accent</span>
                    <input
                      type="color"
                      value={draftSecondary}
                      onChange={(e) => setDraftSecondary(e.target.value)}
                      className="h-7 w-10 cursor-pointer rounded border border-[#111524] bg-transparent"
                    />
                  </label>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleReset()}
                  className="inline-flex items-center gap-1 rounded border-2 border-[#344061] px-2.5 py-1.5 text-xs font-bold hover:bg-[#f4f4f6] dark:hover:bg-[#242e4d] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="inline-flex items-center gap-1.5 rounded border-2 border-[#111524] bg-[#169c4b] px-3.5 py-1.5 text-xs font-extrabold text-white cursor-pointer disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Background'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
