import { Wrench, ArrowLeft } from 'lucide-react';
import { MeshedGearsDecor, LegoBrickDecor } from './PlayfulOrnaments';

interface WipPageProps {
  title: string;
  subtitle: string;
  accent?: string;
  onBackHome: () => void;
}

export function WipPage({ title, subtitle, accent = '#db2777', onBackHome }: WipPageProps) {
  return (
    <div className="relative flex min-h-[72vh] items-center justify-center bg-[#faf7f0] px-4 py-16 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc]">
      <MeshedGearsDecor className="pointer-events-none hidden lg:block absolute top-14 right-14 h-20 w-28 opacity-85" />
      <LegoBrickDecor
        color={accent}
        className="pointer-events-none hidden lg:block absolute bottom-14 left-12 h-9 w-16 -rotate-6 opacity-85"
      />

      <div className="spark-card max-w-xl bg-white p-8 text-center dark:bg-[#161c2d] sm:p-10">
        <div
          style={{ backgroundColor: accent }}
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border-[2.5px] border-[#111524] text-white shadow-[3px_3px_0px_#111524]"
        >
          <Wrench className="h-7 w-7" />
        </div>

        <div className="mt-5 inline-flex items-center rounded border-2 border-[#111524] bg-[#fef3c7] px-3 py-1 text-xs font-extrabold tracking-wide text-[#92400e] uppercase dark:border-[#526085] dark:bg-[#2a2210] dark:text-[#fde68a]">
          Work In Progress
        </div>

        <h1 className="font-display mt-4 text-3xl font-extrabold sm:text-4xl">{title}</h1>

        <p className="mt-3 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0] sm:text-base">
          {subtitle}
        </p>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onBackHome}
            className="lego-btn lego-btn-blue px-5 py-2.5 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Main Page</span>
          </button>
        </div>
      </div>
    </div>
  );
}
