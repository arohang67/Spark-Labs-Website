import React, { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  BUDGET_ROWS,
  LIBRARY_BRANCHES,
  MENTOR_COMMITMENTS,
  RUBRIC_CRITERIA,
} from '../data/defaultContent';
import { CONTEXT_SOURCE_LINKS } from '../data/badgesAndExtras';
import {
  evaluateAuditionScore,
  filterBudgetItems,
  sumBudget,
  validateEnrollmentInput,
  validateQuestionInput,
} from '../lib/rules';
import { useSpark } from '../context/SparkContext';
import { EditableText } from './EditableText';
import { SparkEmblemHero } from './SparkEmblemHero';
import { PlanningTimelineSection } from './PlanningTimelineSection';
import { LibraryBranchMap } from './LibraryBranchMap';
import { ToyTrainIdleSection } from './ToyTrainIdleSection';
import {
  LegoBrickDecor,
  MagnifyingGlassDecor,
  MeshedGearsDecor,
  MiniRocketDecor,
  PaperPlaneDecor,
  RubiksCubeDecor,
  ScienceFlaskDecor,
  SideProfileLadderDecor,
  ToyBlockStackDecor,
  ToyRobotDecor,
  ToyTopDecor,
} from './PlayfulOrnaments';
import { SectionBackgroundLayer } from './SectionBackgroundLayer';

interface LandingPageProps {
  onOpenTeam: () => void;
  onOpenDashboard: () => void;
  onJumpToSection: (sectionId: string) => void;
}

const HERO_LETTERS = [
  { char: 'S', color: '#f26419' },
  { char: 'P', color: '#2563eb' },
  { char: 'A', color: '#db2777' },
  { char: 'R', color: '#169c4b' },
  { char: 'K', color: '#7c3aed' },
  { char: ' ', color: 'transparent' },
  { char: 'L', color: '#f26419' },
  { char: 'A', color: '#2563eb' },
  { char: 'B', color: '#db2777' },
  { char: 'S', color: '#169c4b' },
  { char: ':', color: '#7c3aed' },
];

export function LandingPage({ onOpenTeam, onOpenDashboard, onJumpToSection }: LandingPageProps) {
  const { visitorId, trackEvent, refreshUnreadNotifications } = useSpark();

  // Mentor tabs & interactive rubric sliders
  const [mentorTab, setMentorTab] = useState<'rubric' | 'commitments'>('rubric');
  const [rubricScores, setRubricScores] = useState<Record<string, number>>({
    math: 4,
    reading: 4,
    patience: 4,
    clarity: 4,
  });
  const auditionResult = useMemo(() => evaluateAuditionScore(rubricScores), [rubricScores]);

  // Budget filter (zero STEM kits)
  const [budgetFilter, setBudgetFilter] = useState<'All' | 'Pantries' | 'Study Supplies' | 'Community Workshops'>('All');
  const visibleBudgetRows = useMemo(
    () => filterBudgetItems(BUDGET_ROWS, budgetFilter),
    [budgetFilter],
  );
  const visibleBudgetTotal = useMemo(() => sumBudget(visibleBudgetRows), [visibleBudgetRows]);

  // Enrollment form state
  const [enrollRole, setEnrollRole] = useState<'k8-student' | 'hs-mentor' | 'sponsor'>('k8-student');
  const [enrollName, setEnrollName] = useState('');
  const [enrollContact, setEnrollContact] = useState('');
  const [enrollGrade, setEnrollGrade] = useState('');
  const [enrollBranch, setEnrollBranch] = useState('South Riding');
  const [enrollNotes, setEnrollNotes] = useState('');
  const [enrollFeedback, setEnrollFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [enrollSubmitting, setEnrollSubmitting] = useState(false);

  // Questions form state
  const [qName, setQName] = useState('');
  const [qEmail, setQEmail] = useState('');
  const [qTopic, setQTopic] = useState('K-8 Mentoring & Study Habits');
  const [qBody, setQBody] = useState('');
  const [qFeedback, setQFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [qSubmitting, setQSubmitting] = useState(false);

  const handleEnrollmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnrollFeedback(null);
    const err = validateEnrollmentInput({
      roleType: enrollRole,
      fullName: enrollName,
      contact: enrollContact,
    });
    if (err) {
      setEnrollFeedback({ ok: false, msg: err });
      return;
    }
    setEnrollSubmitting(true);
    try {
      const res = await fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roleType: enrollRole,
          fullName: enrollName,
          contact: enrollContact,
          gradeBand: enrollGrade,
          branch: enrollBranch,
          notes: enrollNotes,
          visitorId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEnrollFeedback({ ok: false, msg: data.error || 'Could not save enrollment.' });
      } else {
        setEnrollFeedback({
          ok: true,
          msg: `Saved (${data.id || 'confirmed'})! We logged your Cohort 1 submission and notified the SPARK team.`,
        });
        setEnrollName('');
        setEnrollContact('');
        setEnrollGrade('');
        setEnrollNotes('');
        void refreshUnreadNotifications();
      }
    } catch {
      setEnrollFeedback({ ok: false, msg: 'Network error submitting form. Please retry.' });
    } finally {
      setEnrollSubmitting(false);
    }
  };

  const handleQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQFeedback(null);
    const err = validateQuestionInput({ name: qName, email: qEmail, question: qBody });
    if (err) {
      setQFeedback({ ok: false, msg: err });
      return;
    }
    setQSubmitting(true);
    try {
      const res = await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: qName,
          email: qEmail,
          topic: qTopic,
          question: qBody,
          visitorId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQFeedback({ ok: false, msg: data.error || 'Could not send question.' });
      } else {
        setQFeedback({
          ok: true,
          msg: `Question sent (${data.id || 'logged'})! Our student board has been notified and will reply by email.`,
        });
        setQName('');
        setQEmail('');
        setQBody('');
        void refreshUnreadNotifications();
      }
    } catch {
      setQFeedback({ ok: false, msg: 'Network error sending question. Please retry.' });
    } finally {
      setQSubmitting(false);
    }
  };

  return (
    <div id="top" className="w-full">
      {/* 1. HERO SHOWCASE */}
      <section className="relative overflow-hidden bg-[#faf7f0] pt-10 pb-14 sm:pt-14 sm:pb-18 dark:bg-[#0d111c]">
        <SectionBackgroundLayer sectionId="hero" sectionLabel="Hero" />
        {/* Playful workshop toys sprinkled into wide margins */}
        <LegoBrickDecor
          color="#f26419"
          className="hidden lg:block absolute top-12 left-4 z-10 h-11 w-16 -rotate-12 opacity-90"
        />
        <MiniRocketDecor className="hidden lg:block absolute right-14 top-12 z-10 h-12 w-12 rotate-12 opacity-90" />
        <ToyBlockStackDecor className="hidden xl:block absolute bottom-10 left-6 z-10 h-14 w-16 -rotate-6 opacity-90" />
        <RubiksCubeDecor className="hidden xl:block absolute bottom-10 right-8 z-10 h-12 w-12 rotate-6 opacity-90" />

        <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy */}
            <div className="animate-rise-in flex flex-col justify-center lg:col-span-6">
              <h1 className="font-display text-[clamp(2.4rem,4.5vw,3.85rem)] leading-[1.04] font-extrabold tracking-tight text-[#111524] dark:text-[#f3f5fc]">
                <span className="block" aria-label="SPARK LABS:">
                  {HERO_LETTERS.map((l, idx) => (
                    <span key={idx} style={{ color: l.color }}>
                      {l.char}
                    </span>
                  ))}
                </span>
                <EditableText contentKey="hero.title.main" as="span" className="block" />
              </h1>

              <EditableText
                contentKey="hero.subtitle"
                as="p"
                multiline
                className="mt-5 max-w-xl text-base leading-relaxed text-[#3c4359] sm:text-[17px] dark:text-[#c7cde0]"
              />

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href="#join"
                  onClick={() => trackEvent('directory_jump', 'join')}
                  className="lego-btn lego-btn-blue px-6 py-3 text-sm sm:text-base"
                >
                  <EditableText contentKey="hero.cta.primary" as="span" />
                </a>
                <a
                  href="#approach"
                  onClick={() => trackEvent('directory_jump', 'approach')}
                  className="lego-btn lego-btn-orange px-6 py-3 text-sm sm:text-base"
                >
                  <EditableText contentKey="hero.cta.secondary" as="span" />
                </a>
              </div>
            </div>

            {/* Right Visual: Still Uploaded Logo with Hover Directory */}
            <div className="lg:col-span-6">
              <SparkEmblemHero onJumpToSection={onJumpToSection} />
            </div>
          </div>

          {/* Clean 2-Card Strip ("Free" & Launch Date — removed "1 : 3" and "4 Library Hubs") */}
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {[
              { valKey: 'kpi.1.value', descKey: 'kpi.1.desc', top: '#f26419' },
              { valKey: 'kpi.2.value', descKey: 'kpi.2.desc', top: '#2563eb' },
            ].map((kpi) => (
              <div
                key={kpi.valKey}
                className="spark-card-sm spark-card-hover overflow-hidden bg-white dark:bg-[#171d2f]"
              >
                <div className="h-[6px] w-full" style={{ backgroundColor: kpi.top }} />
                <div className="p-5">
                  <EditableText
                    contentKey={kpi.valKey}
                    as="div"
                    className="font-display tabular-nums text-3xl font-extrabold text-[#111524] dark:text-[#f3f5fc]"
                  />
                  <EditableText
                    contentKey={kpi.descKey}
                    as="p"
                    multiline
                    className="mt-1.5 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. CONTEXT SECTION (#context) — Default Animated Meadow Grass + Science Flask & Reference Gears */}
      <section
        id="context"
        className="relative overflow-hidden border-y-[2.5px] border-[#111524] bg-white py-14 sm:py-20 dark:border-[#344061] dark:bg-[#141928]"
      >
        <SectionBackgroundLayer sectionId="context" sectionLabel="Context" />
        <MeshedGearsDecor className="hidden lg:block absolute top-10 right-14 z-10 h-22 w-28 opacity-95" />
        <ScienceFlaskDecor className="hidden xl:block absolute top-14 left-6 z-10 h-16 w-16 -rotate-6 opacity-95" />
        <LegoBrickDecor
          color="#2563eb"
          className="hidden lg:block absolute bottom-10 left-6 z-10 h-10 w-16 rotate-6 opacity-90"
        />

        <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="max-w-3xl">
            <EditableText
              contentKey="equity.title"
              as="h2"
              className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-extrabold text-[#111524] dark:text-[#f3f5fc]"
            />
            <EditableText
              contentKey="equity.subtitle"
              as="p"
              multiline
              className="mt-3 text-base leading-relaxed text-[#3c4359] dark:text-[#c7cde0]"
            />
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                val: 'equity.stat1.value',
                label: 'equity.stat1.label',
                desc: 'equity.stat1.desc',
                accent: '#f26419',
                source: CONTEXT_SOURCE_LINKS[0],
              },
              {
                val: 'equity.stat2.value',
                label: 'equity.stat2.label',
                desc: 'equity.stat2.desc',
                accent: '#2563eb',
                source: CONTEXT_SOURCE_LINKS[1],
              },
              {
                val: 'equity.stat3.value',
                label: 'equity.stat3.label',
                desc: 'equity.stat3.desc',
                accent: '#db2777',
                source: CONTEXT_SOURCE_LINKS[2],
              },
            ].map((st) => (
              <article
                key={st.val}
                className="spark-card-sm spark-card-hover flex flex-col justify-between bg-[#faf7f0] p-6 dark:bg-[#171d2f]"
              >
                <div>
                  <div className="h-1.5 w-12 rounded-full" style={{ backgroundColor: st.accent }} />
                  <EditableText
                    contentKey={st.val}
                    as="div"
                    className="font-display tabular-nums mt-4 text-3xl font-extrabold text-[#111524] dark:text-[#f3f5fc]"
                  />
                  <div className="mt-1 text-sm font-bold" style={{ color: st.accent }}>
                    <EditableText contentKey={st.label} as="span" />
                  </div>
                  <EditableText
                    contentKey={st.desc}
                    as="p"
                    multiline
                    className="mt-3 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]"
                  />
                </div>
                {st.source && (
                  <div className="mt-5 border-t border-[#dcdde4] pt-3 dark:border-[#2a3352]">
                    <a
                      href={st.source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2563eb] hover:underline dark:text-[#93c5fd]"
                    >
                      <span>Source: {st.source.label}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. MODEL SECTION (#approach) — "Growing confident young thinkers who take action." */}
      <section id="approach" className="relative overflow-hidden bg-[#faf7f0] py-14 sm:py-20 dark:bg-[#0d111c]">
        <SectionBackgroundLayer sectionId="approach" sectionLabel="Model" />
        <PaperPlaneDecor className="hidden lg:block absolute top-12 right-14 z-10 h-12 w-16 -rotate-6 opacity-90" />
        <SideProfileLadderDecor className="hidden xl:block absolute bottom-4 right-5 z-10 h-32 w-14 opacity-90" />
        <ScienceFlaskDecor className="hidden xl:block absolute bottom-10 left-6 z-10 h-14 w-14 rotate-6 opacity-90" />
        <LegoBrickDecor
          color="#169c4b"
          className="hidden lg:block absolute top-12 left-6 z-10 h-10 w-15 rotate-6 opacity-90"
        />

        <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="max-w-3xl">
            <EditableText
              contentKey="model.title"
              as="h2"
              className="font-display text-[clamp(1.9rem,3.4vw,2.8rem)] leading-[1.1] font-extrabold text-[#111524] dark:text-[#f3f5fc]"
            />
            <EditableText
              contentKey="model.subtitle"
              as="p"
              multiline
              className="mt-3 text-base leading-relaxed text-[#3c4359] dark:text-[#c7cde0]"
            />
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { titleKey: 'model.card1.title', descKey: 'model.card1.desc', accent: '#f26419', num: '01' },
              { titleKey: 'model.card2.title', descKey: 'model.card2.desc', accent: '#2563eb', num: '02' },
              { titleKey: 'model.card3.title', descKey: 'model.card3.desc', accent: '#db2777', num: '03' },
              { titleKey: 'model.card4.title', descKey: 'model.card4.desc', accent: '#169c4b', num: '04' },
            ].map((card) => (
              <article
                key={card.num}
                className="spark-card-sm spark-card-hover flex flex-col bg-white p-6 dark:bg-[#171d2f]"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono-tabular text-sm font-bold"
                    style={{ color: card.accent }}
                  >
                    {card.num}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-3 w-8 rounded-[2px] border-[2px] border-[#111524] dark:border-[#344061]"
                    style={{ backgroundColor: card.accent }}
                  />
                </div>
                <EditableText
                  contentKey={card.titleKey}
                  as="h3"
                  className="font-display mt-4 text-xl font-bold text-[#111524] dark:text-[#f3f5fc]"
                />
                <EditableText
                  contentKey={card.descKey}
                  as="p"
                  multiline
                  className="mt-2.5 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]"
                />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PLANNING & SCHEDULING (#programs) — Developer-Editable Timeline + Youth Service & PTSA */}
      <PlanningTimelineSection onOpenDashboard={onOpenDashboard} />

      {/* 5. TEXT-FREE OUTLINE-FREE CARTOON TOY TRAIN IDLE SECTION (Shorter, no stars, no sky-falling toys) */}
      <ToyTrainIdleSection />

      {/* 6. INTERACTIVE LIBRARY BRANCH MAP (#libraries) */}
      <section
        id="libraries"
        className="relative overflow-hidden bg-[#faf7f0] py-14 sm:py-20 dark:bg-[#0d111c]"
      >
        <SectionBackgroundLayer sectionId="libraries" sectionLabel="Library Map" />
        <ToyTopDecor className="hidden lg:block absolute top-10 right-14 z-10 h-12 w-12 rotate-12 opacity-90" />
        <MagnifyingGlassDecor className="hidden xl:block absolute bottom-12 left-6 z-10 h-12 w-12 -rotate-12 opacity-90" />

        <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <h2 className="font-display text-[clamp(1.9rem,3.4vw,2.8rem)] leading-[1.1] font-extrabold text-[#111524] dark:text-[#f3f5fc]">
              Interactive Library Branch Map
            </h2>
            <p className="mt-2 text-base text-[#3c4359] dark:text-[#c7cde0]">
              Select a Loudoun or Fairfax library branch below to inspect its location and open directions.
            </p>
          </div>
          <LibraryBranchMap />
        </div>
      </section>

      {/* 7. MENTORS (#mentors) */}
      <section
        id="mentors"
        className="relative overflow-hidden border-t-[2.5px] border-[#111524] bg-white py-14 sm:py-20 dark:border-[#344061] dark:bg-[#141928]"
      >
        <SectionBackgroundLayer sectionId="mentors" sectionLabel="Mentors" />
        <LegoBrickDecor
          color="#7c3aed"
          className="hidden lg:block absolute top-12 right-14 z-10 h-10 w-15 -rotate-6 opacity-90"
        />
        <ToyRobotDecor className="hidden xl:block absolute bottom-10 left-5 z-10 h-16 w-14 rotate-6 opacity-90" />

        <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <EditableText
                contentKey="mentors.title"
                as="h2"
                className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-extrabold text-[#111524] dark:text-[#f3f5fc]"
              />
              <EditableText
                contentKey="mentors.subtitle"
                as="p"
                multiline
                className="mt-3 text-base leading-relaxed text-[#3c4359] dark:text-[#c7cde0]"
              />
            </div>

            <div
              role="tablist"
              aria-label="Mentor tabs"
              className="inline-flex shrink-0 rounded border-[2.5px] border-[#111524] bg-[#faf7f0] p-1 dark:border-[#344061] dark:bg-[#0d111c]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mentorTab === 'rubric'}
                onClick={() => setMentorTab('rubric')}
                className={`rounded px-4 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mentorTab === 'rubric'
                    ? 'bg-[#111524] text-white dark:bg-[#db2777]'
                    : 'text-[#3c4359] hover:text-[#111524] dark:text-[#c7cde0]'
                }`}
              >
                Live Teaching Rubric
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mentorTab === 'commitments'}
                onClick={() => setMentorTab('commitments')}
                className={`rounded px-4 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mentorTab === 'commitments'
                    ? 'bg-[#111524] text-white dark:bg-[#db2777]'
                    : 'text-[#3c4359] hover:text-[#111524] dark:text-[#c7cde0]'
                }`}
              >
                Mentor Commitments
              </button>
            </div>
          </div>

          {mentorTab === 'rubric' ? (
            <div
              role="tabpanel"
              aria-label="Live Teaching Rubric"
              className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12"
            >
              <div className="spark-card-sm space-y-5 bg-[#faf7f0] p-6 dark:bg-[#171d2f] lg:col-span-7">
                {RUBRIC_CRITERIA.map((criterion) => (
                  <div key={criterion.id}>
                    <div className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[#111524] dark:text-[#f3f5fc]">
                      <label htmlFor={`rubric-${criterion.id}`}>{criterion.label}</label>
                      <span className="font-mono-tabular font-bold text-[#2563eb] dark:text-[#60a5fa]">
                        {rubricScores[criterion.id]} / 5
                      </span>
                    </div>
                    <input
                      id={`rubric-${criterion.id}`}
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={rubricScores[criterion.id]}
                      onChange={(e) =>
                        setRubricScores((prev) => ({
                          ...prev,
                          [criterion.id]: Number(e.target.value),
                        }))
                      }
                      className="h-2.5 w-full cursor-pointer accent-[#db2777]"
                    />
                  </div>
                ))}
              </div>

              <aside className="spark-card-sm flex flex-col justify-between bg-white p-6 dark:bg-[#171d2f] lg:col-span-5">
                <div>
                  <div className="font-display font-mono-tabular text-5xl font-extrabold text-[#111524] dark:text-[#f3f5fc]">
                    {auditionResult.total} / {auditionResult.maxScore}
                  </div>
                  <div
                    className={`mt-3 text-base font-bold ${
                      auditionResult.passes ? 'text-[#169c4b] dark:text-[#4ade80]' : 'text-[#f26419]'
                    }`}
                  >
                    {auditionResult.label}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                    Under 14 gets clear written notes and a welcome invite to try again next cycle.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setRubricScores({ math: 4, reading: 4, patience: 3, clarity: 3 })}
                    className="lego-btn lego-btn-cream px-4 py-2 text-sm"
                  >
                    Reset to 14 / 20
                  </button>
                  <a
                    href="#join"
                    onClick={() => setEnrollRole('hs-mentor')}
                    className="lego-btn lego-btn-blue px-4 py-2 text-sm"
                  >
                    Book Audition
                  </a>
                </div>
              </aside>
            </div>
          ) : (
            <div
              role="tabpanel"
              aria-label="Mentor Commitments"
              className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3"
            >
              {MENTOR_COMMITMENTS.map((item, idx) => (
                <article
                  key={item.title}
                  className="spark-card-sm spark-card-hover bg-[#faf7f0] p-6 dark:bg-[#171d2f]"
                >
                  <div className="font-mono-tabular text-xs font-bold text-[#db2777]">0{idx + 1}</div>
                  <h3 className="font-display mt-2 text-xl font-bold text-[#111524] dark:text-[#f3f5fc]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                    {item.detail}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 8. BUDGET (#budget) — Zero STEM Kits */}
      <section
        id="budget"
        className="relative overflow-hidden border-t-[2.5px] border-[#111524] bg-[#f4f4f6] py-14 sm:py-20 dark:border-[#344061] dark:bg-[#111624]"
      >
        <SectionBackgroundLayer sectionId="budget" sectionLabel="Budget" />
        <LegoBrickDecor
          color="#db2777"
          className="hidden lg:block absolute top-14 left-6 z-10 h-10 w-15 rotate-12 opacity-90"
        />
        <ToyBlockStackDecor className="hidden xl:block absolute bottom-12 right-8 z-10 h-14 w-16 rotate-6 opacity-85" />

        <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <EditableText
                contentKey="budget.title"
                as="h2"
                className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-extrabold text-[#111524] dark:text-[#f3f5fc]"
              />
              <EditableText
                contentKey="budget.subtitle"
                as="p"
                multiline
                className="mt-2 text-base text-[#3c4359] dark:text-[#c7cde0]"
              />
            </div>

            <div role="group" aria-label="Filter budget" className="flex flex-wrap gap-2">
              {(['All', 'Pantries', 'Study Supplies', 'Community Workshops'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={budgetFilter === cat}
                  onClick={() => setBudgetFilter(cat)}
                  className={`rounded border-2 border-[#111524] dark:border-[#344061] px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    budgetFilter === cat
                      ? 'bg-[#111524] text-white dark:bg-[#db2777]'
                      : 'bg-white text-[#111524] hover:bg-[#faf7f0] dark:bg-[#171d2f] dark:text-[#e2e8f0]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="spark-card-sm mt-8 overflow-x-auto bg-white dark:bg-[#171d2f]">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#111524] bg-[#faf7f0] dark:border-[#344061] dark:bg-[#101524]">
                  <th className="px-5 py-3.5 font-bold text-[#111524] dark:text-[#f3f5fc]">
                    Planned Spring 2027 Allocation
                  </th>
                  <th className="px-5 py-3.5 font-bold text-[#111524] dark:text-[#f3f5fc]">
                    Funding Channel
                  </th>
                  <th className="px-5 py-3.5 text-right font-bold text-[#111524] dark:text-[#f3f5fc]">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dcdde4] dark:divide-[#26304b]">
                {visibleBudgetRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#faf7f0]/60 dark:hover:bg-[#1f2740]/60">
                    <td className="px-5 py-4 font-medium text-[#111524] dark:text-[#f3f5fc]">{row.item}</td>
                    <td className="px-5 py-4 text-[#3c4359] dark:text-[#c7cde0]">{row.channel}</td>
                    <td className="px-5 py-4 text-right font-mono-tabular font-bold text-[#111524] dark:text-[#f3f5fc]">
                      ${row.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#111524] bg-[#e8fdf5] dark:border-[#344061] dark:bg-[#112a24]">
                  <td colSpan={2} className="px-5 py-4 font-display text-base font-extrabold text-[#111524] dark:text-[#f3f5fc]">
                    {budgetFilter === 'All' ? 'Spring 2027 Total' : `${budgetFilter} Subtotal`}
                  </td>
                  <td className="px-5 py-4 text-right font-mono-tabular text-base font-extrabold text-[#169c4b] dark:text-[#4ade80]">
                    ${visibleBudgetTotal.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="spark-card-sm mt-8 flex flex-col justify-between gap-4 bg-[#e8fdf5] p-6 sm:flex-row sm:items-center dark:bg-[#112a24]">
            <div>
              <EditableText
                contentKey="budget.callout.title"
                as="h3"
                className="font-display text-xl font-bold text-[#111524] dark:text-[#f3f5fc]"
              />
              <EditableText
                contentKey="budget.callout.desc"
                as="p"
                className="mt-1 text-sm text-[#3c4359] dark:text-[#c7cde0]"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenTeam}
                className="lego-btn lego-btn-cream px-4 py-2 text-sm"
              >
                Meet Our Team
              </button>
              <a
                href="#join"
                onClick={() => setEnrollRole('sponsor')}
                className="lego-btn lego-btn-green px-4 py-2 text-sm"
              >
                Partner With Us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 9. SIGN UP FOR COHORT 1 (#join) */}
      <section id="join" className="relative overflow-hidden border-t-[2.5px] border-[#111524] bg-[#0c0f1a] py-14 text-white sm:py-20 dark:border-[#344061]">
        <SectionBackgroundLayer sectionId="join" sectionLabel="Sign Up" darkSection />
        <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <EditableText
              contentKey="join.title"
              as="h2"
              className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-extrabold text-white"
            />
            <EditableText
              contentKey="join.subtitle"
              as="p"
              multiline
              className="mt-3 text-base text-[#b5bdd4]"
            />
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleEnrollmentSubmit}
              className="spark-card-dark p-6 sm:p-8 lg:col-span-8"
            >
              <div role="group" aria-label="Select your role" className="mb-6 flex flex-wrap gap-2">
                {(
                  [
                    ['k8-student', 'K-8 Student'],
                    ['hs-mentor', '9-12 Mentor'],
                    ['sponsor', 'Sponsor / Partner'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={enrollRole === val}
                    onClick={() => setEnrollRole(val)}
                    className={`rounded border-2 px-4 py-2 text-sm font-bold transition-colors cursor-pointer ${
                      enrollRole === val
                        ? 'border-white bg-[#db2777] text-white'
                        : 'border-[#334155] bg-[#0c0f1a] text-[#cbd5e1] hover:border-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="enroll-name" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                    {enrollRole === 'k8-student' ? 'Parent or Guardian Name' : 'Full Name'}
                  </label>
                  <input
                    id="enroll-name"
                    type="text"
                    required
                    value={enrollName}
                    onChange={(e) => setEnrollName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#db2777] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="enroll-contact" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                    Email or Phone
                  </label>
                  <input
                    id="enroll-contact"
                    type="text"
                    required
                    value={enrollContact}
                    onChange={(e) => setEnrollContact(e.target.value)}
                    placeholder="you@email.com"
                    className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#db2777] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="enroll-grade" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                    {enrollRole === 'k8-student'
                      ? 'Student Grade Band'
                      : enrollRole === 'hs-mentor'
                        ? 'High School Grade'
                        : 'Partnership Focus'}
                  </label>
                  <select
                    id="enroll-grade"
                    value={enrollGrade}
                    onChange={(e) => setEnrollGrade(e.target.value)}
                    className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white focus:border-[#db2777] focus:outline-none"
                  >
                    <option value="">Choose option</option>
                    {enrollRole === 'k8-student' && (
                      <>
                        <option value="Grades K-2">Grades K-2</option>
                        <option value="Grades 3-5">Grades 3-5</option>
                        <option value="Grades 6-8">Grades 6-8</option>
                      </>
                    )}
                    {enrollRole === 'hs-mentor' && (
                      <>
                        <option value="Grade 9">Grade 9</option>
                        <option value="Grade 10">Grade 10</option>
                        <option value="Grade 11">Grade 11</option>
                        <option value="Grade 12">Grade 12</option>
                      </>
                    )}
                    {enrollRole === 'sponsor' && (
                      <>
                        <option value="Study Supplies Sponsor">Study Supplies Sponsor</option>
                        <option value="PTSA Pantry Partner">PTSA Pantry Partner</option>
                        <option value="Community Donation">Community Donation</option>
                      </>
                    )}
                  </select>
                </div>
                <div>
                  <label htmlFor="enroll-branch" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                    Nearest Library Branch
                  </label>
                  <select
                    id="enroll-branch"
                    value={enrollBranch}
                    onChange={(e) => setEnrollBranch(e.target.value)}
                    className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white focus:border-[#db2777] focus:outline-none"
                  >
                    {LIBRARY_BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="enroll-notes" className="mb-1.5 block text-xs font-semibold text-[#cbd5e1]">
                  Goals or Availability (Optional)
                </label>
                <textarea
                  id="enroll-notes"
                  rows={3}
                  value={enrollNotes}
                  onChange={(e) => setEnrollNotes(e.target.value)}
                  placeholder="Reading, math, preferred schedule, or January audition window"
                  className="w-full rounded border-2 border-[#334155] bg-[#0c0f1a] px-3.5 py-2.5 text-sm text-white placeholder-[#64748b] focus:border-[#db2777] focus:outline-none"
                />
              </div>

              {enrollFeedback && (
                <div
                  role="status"
                  className={`mt-4 rounded border-2 px-4 py-2.5 text-sm font-semibold ${
                    enrollFeedback.ok
                      ? 'border-[#169c4b] bg-[#169c4b]/20 text-[#e8fdf5]'
                      : 'border-[#f26419] bg-[#f26419]/20 text-white'
                  }`}
                >
                  {enrollFeedback.msg}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={enrollSubmitting}
                  className="lego-btn lego-btn-orange px-6 py-2.5 text-sm disabled:opacity-60"
                >
                  <span>{enrollSubmitting ? 'Saving...' : 'Save Enrollment'}</span>
                </button>
                <span className="text-xs text-[#b5bdd4]">100% Free · Loudoun &amp; Fairfax Libraries</span>
              </div>
            </form>

            <aside className="spark-card-dark flex flex-col justify-between p-6 lg:col-span-4">
              <div>
                <h3 className="font-display text-xl font-bold text-white">Direct Email</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#b5bdd4]">
                  Prefer email? Reach Arohan directly for student spots, mentor auditions, or PTSA collaboration:
                </p>
                <a
                  href="mailto:arohang6@gmail.com"
                  className="mt-4 inline-block font-mono-tabular text-sm font-bold text-[#f26419] underline underline-offset-4 hover:text-white"
                >
                  arohang6@gmail.com
                </a>
              </div>

              <div className="mt-8 border-t border-[#2a3352] pt-5 text-xs text-[#b5bdd4]">
                <div className="font-bold text-white">Safety Policy</div>
                <p className="mt-1 leading-relaxed">
                  Mentoring takes place at open public library tables. A caregiver (13+) stays inside the building for children age 9 and under.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* 10. QUESTIONS (#questions) */}
      <section id="questions" className="relative overflow-hidden bg-[#faf7f0] py-14 sm:py-20 dark:bg-[#0d111c]">
        <SectionBackgroundLayer sectionId="questions" sectionLabel="Questions" />
        <MiniRocketDecor className="hidden lg:block absolute bottom-10 right-8 z-10 h-12 w-12 -rotate-12 opacity-90" />
        <ScienceFlaskDecor className="hidden xl:block absolute top-12 left-6 z-10 h-14 w-14 -rotate-6 opacity-90" />

        <div className="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <EditableText
              contentKey="questions.title"
              as="h2"
              className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.08] font-extrabold text-[#111524] dark:text-[#f3f5fc]"
            />
            <EditableText
              contentKey="questions.subtitle"
              as="p"
              multiline
              className="mt-3 text-base text-[#3c4359] dark:text-[#c7cde0]"
            />
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleQuestionSubmit}
              className="spark-card-sm bg-white p-6 sm:p-8 dark:bg-[#171d2f] lg:col-span-8"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="q-name" className="mb-1.5 block text-xs font-bold text-[#111524] dark:text-[#f3f5fc]">
                    Your Name
                  </label>
                  <input
                    id="q-name"
                    type="text"
                    required
                    value={qName}
                    onChange={(e) => setQName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3.5 py-2.5 text-sm text-[#111524] focus:border-[#db2777] focus:bg-white focus:outline-none dark:border-[#344061] dark:bg-[#0d111c] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="q-email" className="mb-1.5 block text-xs font-bold text-[#111524] dark:text-[#f3f5fc]">
                    Email for Reply
                  </label>
                  <input
                    id="q-email"
                    type="email"
                    required
                    value={qEmail}
                    onChange={(e) => setQEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3.5 py-2.5 text-sm text-[#111524] focus:border-[#db2777] focus:bg-white focus:outline-none dark:border-[#344061] dark:bg-[#0d111c] dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="q-topic" className="mb-1.5 block text-xs font-bold text-[#111524] dark:text-[#f3f5fc]">
                  Topic
                </label>
                <select
                  id="q-topic"
                  value={qTopic}
                  onChange={(e) => setQTopic(e.target.value)}
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3.5 py-2.5 text-sm text-[#111524] focus:border-[#db2777] focus:bg-white focus:outline-none dark:border-[#344061] dark:bg-[#0d111c] dark:text-white"
                >
                  <option>K-8 Mentoring &amp; Study Habits</option>
                  <option>Loudoun &amp; Fairfax Library Branches</option>
                  <option>High School Mentor Auditions</option>
                  <option>PTSA Pantry Drives &amp; Sponsorship</option>
                  <option>MSA &amp; STEM Club Partnerships</option>
                </select>
              </div>

              <div className="mt-4">
                <label htmlFor="q-body" className="mb-1.5 block text-xs font-bold text-[#111524] dark:text-[#f3f5fc]">
                  Your Question
                </label>
                <textarea
                  id="q-body"
                  rows={4}
                  required
                  value={qBody}
                  onChange={(e) => setQBody(e.target.value)}
                  placeholder="Write what you would like to know..."
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3.5 py-2.5 text-sm text-[#111524] focus:border-[#db2777] focus:bg-white focus:outline-none dark:border-[#344061] dark:bg-[#0d111c] dark:text-white"
                />
              </div>

              {qFeedback && (
                <div
                  role="status"
                  className={`mt-4 rounded border-2 px-4 py-2.5 text-sm font-semibold ${
                    qFeedback.ok
                      ? 'border-[#169c4b] bg-[#e8fdf5] text-[#111524] dark:bg-[#112a24] dark:text-[#d1fae5]'
                      : 'border-[#f26419] bg-[#fff3eb] text-[#111524] dark:bg-[#2d1a10] dark:text-[#fde68a]'
                  }`}
                >
                  {qFeedback.msg}
                </div>
              )}

              <button
                type="submit"
                disabled={qSubmitting}
                className="lego-btn lego-btn-blue mt-5 px-6 py-2.5 text-sm disabled:opacity-60"
              >
                <span>{qSubmitting ? 'Sending...' : 'Send Question'}</span>
              </button>
            </form>

            <aside className="spark-card-sm flex flex-col justify-between bg-white p-6 dark:bg-[#171d2f] lg:col-span-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#111524] dark:text-[#f3f5fc]">
                  Quick Facts
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                  Mentoring, study binders, and reading &amp; math packets are completely Free for families.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                  Student-founded at Freedom High School with Freedom HS PTSA, MSA, and STEM Club partners.
                </p>
              </div>
              <LegoBrickDecor color="#f26419" className="mt-6 h-8 w-14 opacity-90" />
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
