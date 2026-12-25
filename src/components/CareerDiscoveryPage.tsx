import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  GraduationCap,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import {
  CAREER_PROFILES,
  CAREER_QUESTIONS,
  type CareerTrackId,
} from '../data/badgesAndExtras';
import { scoreCareerDiscovery } from '../lib/rules';

interface CareerDiscoveryPageProps {
  onJoinCohort: () => void;
}

type GradeChoice = 'k-2' | '3-5' | '6-8';

const GRADE_OPTIONS: {
  id: GradeChoice;
  title: string;
  trackLabel: string;
  description: string;
  includes: string[];
}[] = [
  {
    id: 'k-2',
    title: 'Grades K–2',
    trackLabel: 'Early Explorer Guide',
    description:
      'A short, kid-friendly career summary with everyday science and building ideas to try at home or at the library.',
    includes: ['Plain-language career overview', '3 hands-on explorer activities'],
  },
  {
    id: '3-5',
    title: 'Grades 3–5',
    trackLabel: 'Elementary Discovery Guide',
    description:
      'Clear explanation of what professionals build plus simple experiments and mini-projects tailored for upper elementary students.',
    includes: ['Clear STEM career breakdown', 'Hands-on mini-project ideas'],
  },
  {
    id: '6-8',
    title: 'Grades 6–8',
    trackLabel: 'High School & College Roadmap',
    description:
      'Comprehensive academic plan including recommended 9th–12th grade coursework, action steps, nearby Virginia colleges, and top national programs.',
    includes: [
      '9th–12th grade high school course table',
      'Step-by-step action plan',
      'Nearby Virginia & top national colleges',
    ],
  },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function CareerDiscoveryPage({ onJoinCohort }: CareerDiscoveryPageProps) {
  const [grade, setGrade] = useState<GradeChoice | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, CareerTrackId[]>>({});
  const [finished, setFinished] = useState(false);
  const [activeSection, setActiveSection] = useState(0);

  const currentQuestion = CAREER_QUESTIONS[step];

  const handleChoose = (tracks: CareerTrackId[]) => {
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: tracks }));
    if (step + 1 < CAREER_QUESTIONS.length) {
      setStep(step + 1);
    } else {
      setFinished(true);
      setActiveSection(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleReset = () => {
    setGrade(null);
    setStep(0);
    setAnswers({});
    setFinished(false);
    setActiveSection(0);
  };

  const result = useMemo(() => {
    if (!finished) return null;
    const scored = scoreCareerDiscovery(answers);
    const rankedIds = (Object.entries(scored.scores) as [CareerTrackId, number][])
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id);
    return {
      top: CAREER_PROFILES[scored.top],
      others: rankedIds
        .filter((id) => id !== scored.top)
        .slice(0, 3)
        .map((id) => CAREER_PROFILES[id]),
    };
  }, [answers, finished]);

  const isMiddleSchool = grade === '6-8';
  const gradeLabel =
    grade === '6-8' ? 'Grades 6–8' : grade === '3-5' ? 'Grades 3–5' : grade === 'k-2' ? 'Grades K–2' : '';

  const reportTabs = isMiddleSchool
    ? [
        'Overview',
        'High School Course Plan',
        'Action Steps',
        'Virginia Colleges',
        'Top Nationwide Programs',
      ]
    : ['Overview', 'Hands-On Activities'];

  const progressPercent = Math.round(((step + 1) / CAREER_QUESTIONS.length) * 100);

  return (
    <div
      data-testid="career-discovery-page"
      className="min-h-[82vh] bg-[#f4f6f9] text-[#1e293b] transition-colors dark:bg-[#0c1322] dark:text-[#eef2f7]"
    >
      {/* College Board–style Institutional Header Band (0px border-radius) */}
      <header className="border-t-4 border-[#ffd200] bg-[#002d5c] text-white dark:bg-[#08172e]">
        <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10">
          <nav
            aria-label="Breadcrumb"
            className="text-xs font-semibold tracking-wider text-[#b7d4ee] uppercase"
          >
            SPARK Labs Virginia &nbsp;/&nbsp; Career Planning &nbsp;/&nbsp; Student Career Discovery
          </nav>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-4xl">
            Student Career Discovery
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#dbe8f5] sm:text-base">
            Answer five focused questions to match with a STEM career pathway. Middle school students receive a structured Virginia high school course table and college comparison guide.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-10">
        {/* STAGE 0: GRADE LEVEL SELECTION */}
        {!grade && (
          <section
            aria-labelledby="grade-select-heading"
            className="rounded-none border border-[#cbd5e1] bg-white p-6 sm:p-8 dark:border-[#2a3954] dark:bg-[#131d33]"
          >
            <div className="border-b border-[#e2e8f0] pb-4 dark:border-[#25334d]">
              <div className="text-xs font-bold tracking-widest text-[#0077c8] uppercase dark:text-[#60b5f7]">
                Step 1 of 2 &middot; Grade Level Selection
              </div>
              <h2
                id="grade-select-heading"
                className="mt-1.5 text-xl font-bold text-[#002d5c] sm:text-2xl dark:text-white"
              >
                Select your current grade level to begin
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#475569] dark:text-[#b6c3d6]">
                Your grade band determines the depth of your career report. Grades K–5 receive an accessible overview and hands-on activities; Grades 6–8 receive high school coursework planning and college program comparisons.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
              {GRADE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGrade(opt.id)}
                  className="group flex flex-col justify-between rounded-none border border-[#cbd5e1] border-t-[3px] border-t-[#002d5c] bg-white p-5 text-left transition-colors hover:border-[#0077c8] hover:border-t-[#0077c8] hover:bg-[#f8fbff] focus:outline-2 focus:outline-[#0077c8] dark:border-[#2a3954] dark:border-t-[#60b5f7] dark:bg-[#0f172a] dark:hover:border-[#60b5f7] dark:hover:bg-[#16233d] cursor-pointer"
                >
                  <div>
                    <div className="text-[11px] font-bold tracking-wider text-[#0077c8] uppercase dark:text-[#60b5f7]">
                      {opt.trackLabel}
                    </div>
                    <div className="mt-1 text-xl font-bold text-[#002d5c] dark:text-white">
                      {opt.title}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#b6c3d6]">
                      {opt.description}
                    </p>
                    <ul className="mt-4 space-y-1.5 border-t border-[#e2e8f0] pt-3 dark:border-[#25334d]">
                      {opt.includes.map((line) => (
                        <li
                          key={line}
                          className="flex items-start gap-2 text-xs font-medium text-[#334155] dark:text-[#cbd5e1]"
                        >
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0077c8] dark:text-[#60b5f7]" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#e2e8f0] pt-3 text-xs font-bold text-[#0077c8] group-hover:text-[#002d5c] dark:border-[#25334d] dark:text-[#60b5f7] dark:group-hover:text-white">
                    <span>Continue with {opt.title}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* STAGE 1: 5-QUESTION ASSESSMENT */}
        {grade && !finished && (
          <section
            aria-labelledby="quiz-question-heading"
            className="mx-auto max-w-[820px] rounded-none border border-[#cbd5e1] bg-white dark:border-[#2a3954] dark:bg-[#131d33]"
          >
            {/* Linear Progress Header */}
            <div className="border-b border-[#e2e8f0] bg-[#f8fafc] px-6 py-4 dark:border-[#25334d] dark:bg-[#0f172a]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-wider uppercase">
                <span className="font-mono-tabular text-[#002d5c] dark:text-white">
                  Question {step + 1} of {CAREER_QUESTIONS.length}
                </span>
                <span className="text-[#475569] dark:text-[#94a3b8]">
                  {gradeLabel} &middot; {progressPercent}% Complete
                </span>
              </div>
              <div
                className="mt-2.5 h-2 w-full rounded-none bg-[#dce4ef] dark:bg-[#22314d]"
                role="progressbar"
                aria-valuenow={step + 1}
                aria-valuemin={1}
                aria-valuemax={CAREER_QUESTIONS.length}
              >
                <div
                  className="h-full rounded-none bg-[#0077c8] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Question Body */}
            <div key={currentQuestion.id} className="p-6 sm:p-8">
              <h2
                id="quiz-question-heading"
                className="text-xl font-bold leading-snug text-[#002d5c] sm:text-2xl dark:text-white"
              >
                {currentQuestion.prompt}
              </h2>
              <p className="mt-1.5 text-xs font-medium text-[#64748b] dark:text-[#94a3b8]">
                Select the response that best reflects your interests.
              </p>

              <div className="mt-6 space-y-3">
                {currentQuestion.options.map((opt, idx) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleChoose(opt.tracks)}
                    className="group flex w-full items-center justify-between gap-4 rounded-none border border-[#cbd5e1] bg-white px-4 py-4 text-left transition-colors hover:border-[#0077c8] hover:bg-[#f0f7fc] focus:outline-2 focus:outline-[#0077c8] dark:border-[#2a3954] dark:bg-[#0f172a] dark:hover:border-[#60b5f7] dark:hover:bg-[#162540] cursor-pointer"
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="font-mono-tabular mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-none border border-[#94a3b8] bg-[#f8fafc] text-xs font-bold text-[#002d5c] group-hover:border-[#0077c8] group-hover:bg-[#0077c8] group-hover:text-white dark:border-[#475569] dark:bg-[#1e293b] dark:text-[#e2e8f0]">
                        {OPTION_LETTERS[idx] || idx + 1}
                      </span>
                      <span className="text-sm font-medium leading-relaxed text-[#1e293b] sm:text-[15px] dark:text-[#e2e8f0]">
                        {opt.label}
                      </span>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#94a3b8] group-hover:text-[#0077c8] dark:group-hover:text-[#60b5f7]" />
                  </button>
                ))}
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-[#e2e8f0] pt-5 dark:border-[#25334d]">
                <button
                  type="button"
                  onClick={() => (step === 0 ? setGrade(null) : setStep((s) => s - 1))}
                  className="inline-flex items-center gap-1.5 rounded-none border border-[#94a3b8] bg-white px-4 py-2 text-xs font-bold text-[#002d5c] hover:border-[#002d5c] hover:bg-[#f8fafc] dark:border-[#475569] dark:bg-[#0f172a] dark:text-[#e2e8f0] dark:hover:border-white cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{step === 0 ? 'Change Grade Level' : 'Previous Question'}</span>
                </button>

                <span className="text-xs text-[#64748b] dark:text-[#94a3b8]">
                  Select an option above to continue
                </span>
              </div>
            </div>
          </section>
        )}

        {/* STAGE 2: BIGFUTURE-STYLE STRUCTURED CAREER REPORT */}
        {grade && finished && result && (
          <div className="space-y-6">
            {/* Primary Match Summary Card */}
            <section
              aria-labelledby="career-match-title"
              className="rounded-none border border-[#cbd5e1] border-t-4 border-t-[#002d5c] bg-white dark:border-[#2a3954] dark:border-t-[#ffd200] dark:bg-[#131d33]"
            >
              <div className="flex flex-col justify-between gap-6 border-b border-[#e2e8f0] p-6 sm:p-8 lg:flex-row lg:items-start dark:border-[#25334d]">
                <div className="max-w-2xl">
                  <div className="text-xs font-bold tracking-widest text-[#0077c8] uppercase dark:text-[#60b5f7]">
                    Primary Career Match &middot; {gradeLabel} Report
                  </div>
                  <h2
                    id="career-match-title"
                    className="mt-2 text-2xl font-bold tracking-tight text-[#002d5c] sm:text-3xl dark:text-white"
                  >
                    {result.top.title}
                  </h2>
                  <p className="mt-1.5 text-xs font-semibold tracking-wide text-[#475569] uppercase dark:text-[#94a3b8]">
                    Career Profile: {result.top.personaName}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#334155] sm:text-base dark:text-[#cbd5e1]">
                    {result.top.tagline}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onJoinCohort}
                    className="rounded-none border border-[#0077c8] bg-[#0077c8] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#005a9c] cursor-pointer whitespace-nowrap"
                  >
                    Join SPARK Cohort 1
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-none border border-[#002d5c] bg-white px-4 py-2.5 text-xs font-bold text-[#002d5c] transition-colors hover:bg-[#f4f6f9] dark:border-[#60b5f7] dark:bg-transparent dark:text-[#e2e8f0] dark:hover:bg-[#1b2944] cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Retake Assessment</span>
                  </button>
                </div>
              </div>

              {/* College Board Horizontal Underline Tab Bar (Zero pills, 0px radius) */}
              <div
                role="tablist"
                aria-label="Career report sections"
                className="flex overflow-x-auto border-b border-[#cbd5e1] bg-[#f8fafc] px-4 sm:px-8 dark:border-[#2a3954] dark:bg-[#0f172a]"
              >
                {reportTabs.map((label, idx) => {
                  const selected = activeSection === idx;
                  return (
                    <button
                      key={label}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveSection(idx)}
                      className={`shrink-0 rounded-none border-b-[3px] px-4 py-3.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap sm:text-sm ${
                        selected
                          ? 'border-[#0077c8] text-[#002d5c] dark:border-[#ffd200] dark:text-white'
                          : 'border-transparent text-[#475569] hover:text-[#002d5c] dark:text-[#94a3b8] dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Active Tab Panel Content */}
              <div role="tabpanel" className="p-6 sm:p-8">
                {/* TAB 0: OVERVIEW */}
                {activeSection === 0 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-[#002d5c] dark:text-white">
                        What Professionals in This Field Do
                      </h3>
                      <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[#334155] sm:text-[15px] dark:text-[#cbd5e1]">
                        {isMiddleSchool ? result.top.whatYouDo : result.top.kidSimpleSummary}
                      </p>
                    </div>

                    <dl className="grid grid-cols-1 divide-y divide-[#e2e8f0] border border-[#cbd5e1] sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-[#25334d] dark:border-[#2a3954]">
                      <div className="bg-[#f8fafc] p-4 dark:bg-[#0f172a]">
                        <dt className="text-[11px] font-bold tracking-wider text-[#64748b] uppercase dark:text-[#94a3b8]">
                          Recommended Pathway
                        </dt>
                        <dd className="mt-1 text-sm font-bold text-[#002d5c] dark:text-white">
                          {result.top.personaName}
                        </dd>
                      </div>
                      <div className="bg-[#f8fafc] p-4 dark:bg-[#0f172a]">
                        <dt className="text-[11px] font-bold tracking-wider text-[#64748b] uppercase dark:text-[#94a3b8]">
                          Selected Grade Level
                        </dt>
                        <dd className="mt-1 text-sm font-bold text-[#002d5c] dark:text-white">
                          {gradeLabel}
                        </dd>
                      </div>
                      <div className="bg-[#f8fafc] p-4 dark:bg-[#0f172a]">
                        <dt className="text-[11px] font-bold tracking-wider text-[#64748b] uppercase dark:text-[#94a3b8]">
                          Report Scope
                        </dt>
                        <dd className="mt-1 text-sm font-bold text-[#002d5c] dark:text-white">
                          {isMiddleSchool
                            ? 'HS Coursework, Action Plan & Colleges'
                            : 'Simple Explorer Guide & Activities'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}

                {/* K-2 & 3-5 TAB 1: HANDS-ON ACTIVITIES ONLY */}
                {!isMiddleSchool && activeSection === 1 && (
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-[#002d5c] dark:text-white">
                        Hands-On Ways to Explore {result.top.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#475569] dark:text-[#b6c3d6]">
                        Simple activities designed for {gradeLabel} learners at home or during a SPARK Labs library session.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      {result.top.kidActivities.map((act, idx) => (
                        <div
                          key={act}
                          className="rounded-none border border-[#cbd5e1] bg-[#f8fafc] p-5 dark:border-[#2a3954] dark:bg-[#0f172a]"
                        >
                          <div className="font-mono-tabular text-xs font-bold tracking-wider text-[#0077c8] uppercase dark:text-[#60b5f7]">
                            Activity 0{idx + 1}
                          </div>
                          <p className="mt-2 text-sm leading-relaxed text-[#1e293b] dark:text-[#e2e8f0]">
                            {act}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-none border border-[#cbd5e1] border-t-[3px] border-t-[#ffd200] bg-white p-5 dark:border-[#2a3954] dark:bg-[#0f172a]">
                      <div className="text-xs font-bold tracking-wider text-[#002d5c] uppercase dark:text-[#ffd200]">
                        Try This Today
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#334155] dark:text-[#cbd5e1]">
                        {result.top.tryNow}
                      </p>
                    </div>
                  </div>
                )}

                {/* GRADES 6-8 TAB 1: HIGH SCHOOL COURSE PLAN TABLE */}
                {isMiddleSchool && activeSection === 1 && (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="flex items-center gap-2 text-lg font-bold text-[#002d5c] dark:text-white">
                          <BookOpen className="h-5 w-5 text-[#0077c8] dark:text-[#60b5f7]" />
                          <span>Recommended High School Classes (9th–12th Grade)</span>
                        </h3>
                        <p className="mt-1 text-sm text-[#475569] dark:text-[#b6c3d6]">
                          Share this course sequence with your school counselor when planning your Loudoun or Fairfax high school schedule.
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto border border-[#cbd5e1] dark:border-[#2a3954]">
                      <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#cbd5e1] bg-[#002d5c] text-white dark:border-[#2a3954] dark:bg-[#08172e]">
                            <th className="w-40 px-4 py-3 text-xs font-bold tracking-wider uppercase">
                              Grade Level
                            </th>
                            <th className="px-4 py-3 text-xs font-bold tracking-wider uppercase">
                              Recommended High School Courses
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#25334d]">
                          {result.top.hsClasses.map((grp) => (
                            <tr
                              key={grp.grade}
                              className="bg-white odd:bg-[#f8fafc] dark:bg-[#131d33] dark:odd:bg-[#0f172a]"
                            >
                              <td className="px-4 py-3.5 align-top font-bold text-[#002d5c] dark:text-[#60b5f7]">
                                {grp.grade}
                              </td>
                              <td className="px-4 py-3.5">
                                <ul className="space-y-1.5">
                                  {grp.courses.map((course) => (
                                    <li
                                      key={course}
                                      className="flex items-start gap-2 text-[#1e293b] dark:text-[#e2e8f0]"
                                    >
                                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0077c8] dark:text-[#60b5f7]" />
                                      <span>{course}</span>
                                    </li>
                                  ))}
                                </ul>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* GRADES 6-8 TAB 2: ACTION STEPS */}
                {isMiddleSchool && activeSection === 2 && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-bold text-[#002d5c] dark:text-white">
                        How to Achieve Your Goals
                      </h3>
                      <p className="mt-1 text-sm text-[#475569] dark:text-[#b6c3d6]">
                        Practical milestones from middle school through high school graduation to build readiness for {result.top.title}.
                      </p>
                    </div>

                    <ol className="divide-y divide-[#e2e8f0] border border-[#cbd5e1] dark:divide-[#25334d] dark:border-[#2a3954]">
                      {result.top.goalSteps.map((stepText, idx) => (
                        <li
                          key={stepText}
                          className="flex items-start gap-4 bg-white p-4 sm:p-5 dark:bg-[#0f172a]"
                        >
                          <span className="font-mono-tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-none bg-[#002d5c] text-xs font-bold text-white dark:bg-[#0077c8]">
                            0{idx + 1}
                          </span>
                          <span className="text-sm leading-relaxed text-[#1e293b] sm:text-[15px] dark:text-[#e2e8f0]">
                            {stepText}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* GRADES 6-8 TAB 3: NEARBY VIRGINIA COLLEGES */}
                {isMiddleSchool && activeSection === 3 && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="flex items-center gap-2 text-lg font-bold text-[#002d5c] dark:text-white">
                        <MapPin className="h-5 w-5 text-[#0077c8] dark:text-[#60b5f7]" />
                        <span>Strong Nearby Colleges in Virginia</span>
                      </h3>
                      <p className="mt-1 text-sm text-[#475569] dark:text-[#b6c3d6]">
                        In-state Virginia universities offering reputable undergraduate programs aligned with {result.top.title}.
                      </p>
                    </div>

                    <div className="overflow-x-auto border border-[#cbd5e1] dark:border-[#2a3954]">
                      <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#cbd5e1] bg-[#002d5c] text-white dark:border-[#2a3954] dark:bg-[#08172e]">
                            <th className="px-4 py-3 text-xs font-bold tracking-wider uppercase">
                              Institution
                            </th>
                            <th className="px-4 py-3 text-xs font-bold tracking-wider uppercase">
                              Location
                            </th>
                            <th className="px-4 py-3 text-xs font-bold tracking-wider uppercase">
                              Program Highlights
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#25334d]">
                          {result.top.vaColleges.map((col) => (
                            <tr
                              key={col.name}
                              className="bg-white odd:bg-[#f8fafc] dark:bg-[#131d33] dark:odd:bg-[#0f172a]"
                            >
                              <td className="px-4 py-3.5 align-top font-bold text-[#002d5c] dark:text-white">
                                {col.name}
                              </td>
                              <td className="px-4 py-3.5 align-top text-xs font-semibold text-[#475569] whitespace-nowrap dark:text-[#94a3b8]">
                                {col.location}
                              </td>
                              <td className="px-4 py-3.5 text-sm leading-relaxed text-[#334155] dark:text-[#cbd5e1]">
                                {col.highlight}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* GRADES 6-8 TAB 4: BEST OVERALL PROGRAMS NATIONWIDE */}
                {isMiddleSchool && activeSection === 4 && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="flex items-center gap-2 text-lg font-bold text-[#002d5c] dark:text-white">
                        <GraduationCap className="h-5 w-5 text-[#0077c8] dark:text-[#60b5f7]" />
                        <span>Best Overall Programs Nationwide</span>
                      </h3>
                      <p className="mt-1 text-sm text-[#475569] dark:text-[#b6c3d6]">
                        Leading U.S. undergraduate programs recognized for research, faculty mentorship, and outcomes in {result.top.title}.
                      </p>
                    </div>

                    <div className="overflow-x-auto border border-[#cbd5e1] dark:border-[#2a3954]">
                      <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#cbd5e1] bg-[#002d5c] text-white dark:border-[#2a3954] dark:bg-[#08172e]">
                            <th className="w-16 px-4 py-3 text-xs font-bold tracking-wider uppercase">
                              Pick
                            </th>
                            <th className="px-4 py-3 text-xs font-bold tracking-wider uppercase">
                              Institution
                            </th>
                            <th className="px-4 py-3 text-xs font-bold tracking-wider uppercase">
                              Location
                            </th>
                            <th className="px-4 py-3 text-xs font-bold tracking-wider uppercase">
                              Why It Stands Out
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e2e8f0] dark:divide-[#25334d]">
                          {result.top.topPrograms.map((prog, idx) => (
                            <tr
                              key={prog.name}
                              className="bg-white odd:bg-[#f8fafc] dark:bg-[#131d33] dark:odd:bg-[#0f172a]"
                            >
                              <td className="font-mono-tabular px-4 py-3.5 align-top font-bold text-[#0077c8] dark:text-[#60b5f7]">
                                #{idx + 1}
                              </td>
                              <td className="px-4 py-3.5 align-top font-bold text-[#002d5c] dark:text-white">
                                {prog.name}
                              </td>
                              <td className="px-4 py-3.5 align-top text-xs font-semibold text-[#475569] whitespace-nowrap dark:text-[#94a3b8]">
                                {prog.location}
                              </td>
                              <td className="px-4 py-3.5 text-sm leading-relaxed text-[#334155] dark:text-[#cbd5e1]">
                                {prog.highlight}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Report Section Navigation Footer */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e8f0] pt-5 dark:border-[#25334d]">
                  <button
                    type="button"
                    disabled={activeSection === 0}
                    onClick={() => setActiveSection((s) => Math.max(0, s - 1))}
                    className="inline-flex items-center gap-1.5 rounded-none border border-[#94a3b8] bg-white px-4 py-2 text-xs font-bold text-[#002d5c] hover:border-[#002d5c] disabled:opacity-40 dark:border-[#475569] dark:bg-[#0f172a] dark:text-[#e2e8f0] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Previous Section</span>
                  </button>

                  <span className="font-mono-tabular text-xs font-semibold text-[#64748b] dark:text-[#94a3b8]">
                    Section {activeSection + 1} of {reportTabs.length}
                  </span>

                  <button
                    type="button"
                    disabled={activeSection === reportTabs.length - 1}
                    onClick={() =>
                      setActiveSection((s) => Math.min(reportTabs.length - 1, s + 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-none border border-[#002d5c] bg-[#002d5c] px-4 py-2 text-xs font-bold text-white hover:bg-[#004080] disabled:opacity-40 dark:border-[#0077c8] dark:bg-[#0077c8] cursor-pointer"
                  >
                    <span>Next Section</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* Related STEM Pathways */}
            <section
              aria-labelledby="related-pathways-heading"
              className="rounded-none border border-[#cbd5e1] bg-white p-6 sm:p-8 dark:border-[#2a3954] dark:bg-[#131d33]"
            >
              <div className="border-b border-[#e2e8f0] pb-3 dark:border-[#25334d]">
                <h3
                  id="related-pathways-heading"
                  className="text-base font-bold text-[#002d5c] sm:text-lg dark:text-white"
                >
                  Other Strong Career Matches
                </h3>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                {result.others.map((profile, idx) => (
                  <div
                    key={profile.id}
                    className="rounded-none border border-[#cbd5e1] bg-[#f8fafc] p-5 dark:border-[#2a3954] dark:bg-[#0f172a]"
                  >
                    <div className="font-mono-tabular text-[11px] font-bold tracking-wider text-[#0077c8] uppercase dark:text-[#60b5f7]">
                      Match #{idx + 2} &middot; {profile.personaName}
                    </div>
                    <div className="mt-1.5 text-base font-bold text-[#002d5c] dark:text-white">
                      {profile.title}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#b6c3d6]">
                      {profile.tagline}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
