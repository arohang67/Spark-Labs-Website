import { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Award,
  ShieldCheck,
  LayoutDashboard,
  LogOut,
  CalendarDays,
  Sparkles,
  Star,
} from 'lucide-react';
import { useSpark } from '../context/SparkContext';
import { SignInPage } from './SignInPage';
import { BadgeEmblem } from './BadgeEmblem';
import { DEVELOPER_RANK_BADGES, STUDENT_BADGES } from '../data/badgesAndExtras';
import { computeLevelProgress, computeTotalServiceHours, formatMonthDayNoYear } from '../lib/rules';
import type { BadgeAward, MentoringSession, ServiceHourLog } from '../types/spark';

interface MyAccountPageProps {
  onOpenDashboard: (subtab?: string) => void;
  onBackHome: () => void;
}

interface ImpactPayload {
  totalHours: number;
  verifiedHours: number;
  sessionsCount: number;
  points: number;
  hoursLogs: ServiceHourLog[];
  badges: BadgeAward[];
}

export function MyAccountPage({ onOpenDashboard, onBackHome }: MyAccountPageProps) {
  const { auth, devEditMode, setDevEditMode, logout } = useSpark();
  const [impact, setImpact] = useState<ImpactPayload | null>(null);
  const [loading, setLoading] = useState(false);

  const loadImpact = useCallback(async () => {
    if (!auth.token) return;
    setLoading(true);
    try {
      const res = await fetch('/api/account/impact', {
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          hours?: ServiceHourLog[];
          sessions?: MentoringSession[];
          badges?: BadgeAward[];
          points?: number;
        };
        const hoursLogs = data.hours || [];
        const stats = computeTotalServiceHours(hoursLogs);
        setImpact({
          totalHours: stats.totalHours,
          verifiedHours: stats.verifiedHours,
          sessionsCount: (data.sessions || []).length,
          points: data.points ?? auth.user?.points ?? 0,
          hoursLogs,
          badges: data.badges || [],
        });
      }
    } finally {
      setLoading(false);
    }
  }, [auth.token, auth.user?.points]);

  useEffect(() => {
    void loadImpact();
  }, [loadImpact]);

  // If NOT signed in, send directly to Create Account / Sign In page
  if (!auth.user) {
    return <SignInPage onSuccessDashboard={onOpenDashboard} onSuccessHome={onBackHome} />;
  }

  const allBadgeCatalog = [...STUDENT_BADGES, ...DEVELOPER_RANK_BADGES];

  return (
    <div className="min-h-[78vh] bg-[#faf7f0] py-12 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc] sm:py-16">
      <div className="mx-auto max-w-[1060px] px-4 sm:px-6">
        {/* Account Header Card */}
        <div className="spark-card bg-white p-6 dark:bg-[#161c2d] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="font-display flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#111524] bg-[#db2777] text-2xl font-extrabold text-white shadow-[3px_3px_0px_#111524]">
                {auth.user.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#169c4b] uppercase">
                  {auth.isDeveloper ? <ShieldCheck className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                  <span>{auth.isDeveloper ? 'Developer & Board Account' : `${auth.user.role} Account`}</span>
                </div>
                <h1 className="font-display mt-0.5 text-2xl font-extrabold sm:text-3xl">
                  {auth.user.name}
                </h1>
                <p className="mt-0.5 text-xs font-semibold text-[#5d647a] dark:text-[#9ca6c2] sm:text-sm">
                  {auth.user.username ? `@${auth.user.username} · ` : ''}
                  {auth.user.email} · {auth.user.branch} Hub
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenDashboard()}
                className="lego-btn lego-btn-pink px-4 py-2 text-xs sm:text-sm"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Open Dashboard</span>
              </button>
              {auth.isDeveloper && (
                <button
                  type="button"
                  onClick={() => {
                    setDevEditMode(!devEditMode);
                    if (!devEditMode) onBackHome();
                  }}
                  className={`rounded-lg border-2 border-[#111524] px-3.5 py-2 text-xs font-extrabold cursor-pointer ${
                    devEditMode ? 'bg-[#169c4b] text-white' : 'bg-[#2563eb] text-white'
                  }`}
                >
                  {devEditMode ? 'Edit Mode: ON' : 'Enable Edit Mode'}
                </button>
              )}
              <button
                type="button"
                onClick={() => void logout()}
                className="lego-btn lego-btn-cream px-3.5 py-2 text-xs sm:text-sm"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>

        {/* Points & 500-Pt Level Progress Card (non-developer accounts) */}
        {!auth.isDeveloper && (() => {
          const pts = impact?.points ?? auth.user.points ?? 0;
          const lv = computeLevelProgress(pts);
          return (
            <div className="spark-card-sm mt-6 bg-white p-5 dark:bg-[#161c2d]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#111524] bg-[#facc15] text-[#111524]">
                    <Star className="h-6 w-6" />
                  </span>
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#f26419]">
                      SPARK Points &amp; Level
                    </div>
                    <div className="font-display font-mono-tabular text-2xl font-extrabold">
                      Level {lv.level} · {pts.toLocaleString()} pts
                    </div>
                  </div>
                </div>
                <div className="w-full max-w-sm">
                  <div className="flex items-center justify-between text-xs font-bold text-[#5d647a] dark:text-[#9ca6c2]">
                    <span>500 pts per level</span>
                    <span className="font-mono-tabular">
                      {lv.progressInLevel} / 500 pts ({lv.pointsToNextLevel} to Lv.{lv.level + 1})
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full border-2 border-[#111524] bg-[#faf7f0] dark:border-[#3c4666] dark:bg-[#0d111c]">
                    <div
                      className="h-full bg-gradient-to-r from-[#f26419] via-[#db2777] to-[#2563eb]"
                      style={{ width: `${lv.progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Impact Stats */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="spark-card-sm bg-white p-5 dark:bg-[#161c2d]">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#f26419] uppercase">
              <span>Total Impact Hours</span>
              <Clock className="h-4 w-4" />
            </div>
            <div className="font-display tabular-nums mt-2 text-4xl font-extrabold">
              {loading ? '...' : `${impact?.totalHours ?? 0}h`}
            </div>
            <p className="mt-1 text-xs text-[#5d647a] dark:text-[#9ca6c2]">
              Logged &amp; developer-assigned service hours
            </p>
          </div>

          <div className="spark-card-sm bg-white p-5 dark:bg-[#161c2d]">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#169c4b] uppercase">
              <span>Verified Hours</span>
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <div className="font-display tabular-nums mt-2 text-4xl font-extrabold">
              {loading ? '...' : `${impact?.verifiedHours ?? 0}h`}
            </div>
            <p className="mt-1 text-xs text-[#5d647a] dark:text-[#9ca6c2]">
              Signed off for school service credit
            </p>
          </div>

          <div className="spark-card-sm bg-white p-5 dark:bg-[#161c2d]">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#db2777] uppercase">
              <span>Sessions &amp; Badges</span>
              <Award className="h-4 w-4" />
            </div>
            <div className="font-display tabular-nums mt-2 text-4xl font-extrabold">
              {loading ? '...' : `${impact?.sessionsCount ?? 0} / ${impact?.badges.length ?? 0}`}
            </div>
            <p className="mt-1 text-xs text-[#5d647a] dark:text-[#9ca6c2]">
              Mentoring sessions · Earned badges
            </p>
          </div>
        </div>

        {/* Earned Badges & Service Hours Log */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Earned Badges */}
          <section className="spark-card-sm bg-white p-6 dark:bg-[#161c2d] lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">Earned Badges</h2>
              <span className="rounded border border-[#111524] bg-[#fdf2f8] px-2.5 py-0.5 text-xs font-extrabold text-[#db2777] dark:border-[#3c4666] dark:bg-[#2a1324]">
                {impact?.badges.length ?? 0} Earned
              </span>
            </div>

            {!impact || impact.badges.length === 0 ? (
              <p className="mt-4 rounded-lg border-2 border-dashed border-[#cbd5e1] p-4 text-xs font-semibold text-[#5d647a] dark:border-[#344061] dark:text-[#9ca6c2]">
                No badges assigned to your account yet. Mentors and developers award badges as you complete milestones!
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {impact.badges.map((award) => {
                  const def = allBadgeCatalog.find((b) => b.id === award.badgeId);
                  return (
                    <div
                      key={award.id}
                      className="rounded-lg border-2 border-[#111524] bg-[#faf7f0] p-3.5 dark:border-[#3c4666] dark:bg-[#0d111c]"
                    >
                      <div className="flex items-center gap-2.5">
                        <BadgeEmblem badgeId={award.badgeId} size={38} />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-extrabold">
                            {def?.name || award.badgeId}
                          </div>
                          {def && 'rank' in def && (
                            <div className="text-[10px] font-bold text-[#7c3aed]">
                              Rank {def.rank} Developer Badge
                            </div>
                          )}
                        </div>
                      </div>
                      {def?.description && (
                        <p className="mt-2 text-[11px] leading-snug text-[#5d647a] dark:text-[#9ca6c2]">
                          {def.description}
                        </p>
                      )}
                      <div className="mt-2 text-[10px] font-bold text-[#5d647a] dark:text-[#9ca6c2]">
                        Awarded by {award.awardedBy}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Service Hours Breakdown */}
          <section className="spark-card-sm bg-white p-6 dark:bg-[#161c2d] lg:col-span-6">
            <h2 className="font-display text-xl font-extrabold">Your Service Hours Log</h2>
            {!impact || impact.hoursLogs.length === 0 ? (
              <p className="mt-4 rounded-lg border-2 border-dashed border-[#cbd5e1] p-4 text-xs font-semibold text-[#5d647a] dark:border-[#344061] dark:text-[#9ca6c2]">
                No hours recorded yet. Log hours from your Dashboard or ask a SPARK Labs developer to assign credit.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {impact.hoursLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-3 rounded-lg border-2 border-[#111524] bg-[#faf7f0] px-3.5 py-2.5 dark:border-[#3c4666] dark:bg-[#0d111c]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-extrabold">{log.activity}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#5d647a] dark:text-[#9ca6c2]">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />
                          {formatMonthDayNoYear(log.date)}
                        </span>
                        <span>· {log.branch}</span>
                        {log.assignedBy && <span>· Assigned by {log.assignedBy}</span>}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-display text-base font-extrabold text-[#169c4b]">
                        +{log.hours}h
                      </div>
                      <div className="text-[10px] font-bold uppercase text-[#5d647a] dark:text-[#9ca6c2]">
                        {log.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
