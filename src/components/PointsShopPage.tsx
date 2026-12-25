import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Gift,
  ShoppingBag,
  Sparkles,
  Star,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { POINTS_SHOP_REWARDS } from '../data/badgesAndExtras';
import { useSpark } from '../context/SparkContext';
import { computeLevelProgress } from '../lib/rules';
import type { PointsRedemption, PointsTransaction } from '../types/spark';
import { LegoBrickDecor, ToyRobotDecor } from './PlayfulOrnaments';

interface PointsShopPageProps {
  onRequireSignIn: () => void;
  onRequireSignUp: () => void;
}

export function PointsShopPage({ onRequireSignIn, onRequireSignUp }: PointsShopPageProps) {
  const { auth, refreshUserPoints } = useSpark();
  const [points, setPoints] = useState(auth.user?.points ?? 0);
  const [transactions, setTransactions] = useState<PointsTransaction[]>([]);
  const [redemptions, setRedemptions] = useState<PointsRedemption[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const loadPointsData = useCallback(async () => {
    if (!auth.token || auth.isDeveloper) return;
    const res = await fetch('/api/points/me', {
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      const data = await res.json();
      const nextPoints = Number(data.points);
      setPoints(Number.isFinite(nextPoints) ? nextPoints : 0);
      setTransactions(data.history || data.transactions || []);
      setRedemptions(data.redemptions || []);
    }
  }, [auth.token, auth.isDeveloper]);

  useEffect(() => {
    setPoints(auth.user?.points ?? 0);
    void loadPointsData();
  }, [auth.user?.points, loadPointsData]);

  // GUEST VIEW: When NOT signed in, hide the Points Shop catalog and explain the SPARK Points system + link to Sign Up
  if (!auth.user) {
    return (
      <div
        data-testid="points-explainer-page"
        className="relative min-h-[78vh] bg-[#faf7f0] py-12 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc] sm:py-16"
      >
        <LegoBrickDecor
          color="#f26419"
          className="pointer-events-none hidden lg:block absolute top-14 right-8 h-10 w-16 rotate-6 opacity-85"
        />
        <ToyRobotDecor className="pointer-events-none hidden xl:block absolute bottom-16 left-6 h-16 w-14 -rotate-6 opacity-85" />

        <div className="mx-auto max-w-[1060px] px-4 sm:px-6">
          {/* Header Hero Block */}
          <section className="spark-card overflow-hidden bg-white dark:bg-[#161c2d]">
            <div className="h-2.5 w-full bg-[#f26419]" />
            <div className="p-6 sm:p-10">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-widest text-[#f26419] uppercase">
                <Zap className="h-4 w-4" />
                <span>SPARK Member Recognition</span>
              </div>
              <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                How SPARK Points Work
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#3c4359] sm:text-base dark:text-[#c7cde0]">
                Every mentoring session, student project, and library milestone earns SPARK Points. Points track your growth across levels and unlock the members-only Points Shop once you sign in.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onRequireSignUp}
                  className="lego-btn lego-btn-orange px-6 py-2.5 text-sm"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Sign Up to Start Earning Points</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onRequireSignIn}
                  className="lego-btn lego-btn-cream px-5 py-2.5 text-sm"
                >
                  <span>Already Have an Account? Sign In</span>
                </button>
              </div>
            </div>
          </section>

          {/* 3-Column Breakdown of Earning & Leveling */}
          <section
            aria-label="Ways to earn SPARK Points"
            className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3"
          >
            <article className="spark-card-sm flex flex-col justify-between bg-white p-6 dark:bg-[#161c2d]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs font-extrabold text-[#2563eb] uppercase dark:text-[#60a5fa]">
                    01 · High School Mentors
                  </span>
                  <Users className="h-5 w-5 text-[#2563eb] dark:text-[#60a5fa]" />
                </div>
                <h2 className="font-display mt-3 text-xl font-extrabold">
                  300–600 pts / Session
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                  Mentors earn points each time a library mentoring session is completed, weighted by student session survey feedback to reward clarity, patience, and preparation.
                </p>
              </div>
              <div className="mt-4 border-t border-[#e2e8f0] pt-3 text-xs font-semibold text-[#5d647a] dark:border-[#2a3352] dark:text-[#9ca6c2]">
                Weighted directly from verified student surveys
              </div>
            </article>

            <article className="spark-card-sm flex flex-col justify-between bg-white p-6 dark:bg-[#161c2d]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs font-extrabold text-[#169c4b] uppercase dark:text-[#4ade80]">
                    02 · K–8 Students
                  </span>
                  <Award className="h-5 w-5 text-[#169c4b] dark:text-[#4ade80]" />
                </div>
                <h2 className="font-display mt-3 text-xl font-extrabold">
                  +100 pts / Session
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                  Students earn +100 points for each attended mentoring session and +75 points when a submitted project or video is published in Student Showcases.
                </p>
              </div>
              <div className="mt-4 border-t border-[#e2e8f0] pt-3 text-xs font-semibold text-[#5d647a] dark:border-[#2a3352] dark:text-[#9ca6c2]">
                Reaching 250 pts unlocks Student Showcase submissions
              </div>
            </article>

            <article className="spark-card-sm flex flex-col justify-between bg-white p-6 dark:bg-[#161c2d]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-xs font-extrabold text-[#db2777] uppercase dark:text-[#f472b6]">
                    03 · Levels &amp; Perks
                  </span>
                  <Star className="h-5 w-5 text-[#db2777] dark:text-[#f472b6]" />
                </div>
                <h2 className="font-display mt-3 text-xl font-extrabold">
                  500 pts per Level
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                  Every 500 points advances your account level badge. Signed-in members unlock the Points Shop to redeem points for gift cards, notebooks, and SPARK gear.
                </p>
              </div>
              <div className="mt-4 border-t border-[#e2e8f0] pt-3 text-xs font-semibold text-[#5d647a] dark:border-[#2a3352] dark:text-[#9ca6c2]">
                Tracked live in your account and side panel
              </div>
            </article>
          </section>

          {/* Summary Table & Bottom Sign-Up Callout */}
          <section className="spark-card-sm mt-8 bg-white p-6 sm:p-8 dark:bg-[#161c2d]">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-extrabold">
                  Unlock the Members-Only Points Shop
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                  Create a free SPARK Labs account to track your live point balance, level progress, session activity, and redeem rewards once you’re signed in.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onRequireSignUp}
                  className="lego-btn lego-btn-green px-6 py-3 text-sm"
                >
                  <span>Create Free Account</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // SIGNED-IN VIEW: Full Points Shop Catalog & Live Balance
  const lvl = computeLevelProgress(points);

  const handleRedeem = async (rewardId: string) => {
    if (!auth.token) {
      onRequireSignIn();
      return;
    }
    setBusyId(rewardId);
    setBanner(null);
    try {
      const res = await fetch('/api/points/redeem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({ rewardId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ ok: false, text: data.error || 'Could not redeem reward.' });
      } else {
        const nextPoints = Number(data.points ?? data.remainingPoints ?? 0);
        setPoints(Number.isFinite(nextPoints) ? nextPoints : 0);
        if (data.redemption) {
          setRedemptions((prev) => [data.redemption, ...prev]);
        }
        setBanner({
          ok: true,
          text: `Redeemed "${data.redemption?.rewardTitle || 'Reward'}"! Our board will deliver your reward at the next session.`,
        });
        await refreshUserPoints();
        void loadPointsData();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      data-testid="points-shop-page"
      className="relative min-h-[78vh] bg-[#faf7f0] py-12 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc] sm:py-16"
    >
      <LegoBrickDecor
        color="#f26419"
        className="pointer-events-none hidden lg:block absolute top-14 right-8 h-10 w-16 rotate-6 opacity-85"
      />
      <ToyRobotDecor className="pointer-events-none hidden xl:block absolute bottom-16 left-6 h-16 w-14 -rotate-6 opacity-85" />

      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-widest text-[#f26419] uppercase">
              <ShoppingBag className="h-4 w-4" />
              <span>SPARK Rewards</span>
            </div>
            <h1 className="font-display mt-1 text-3xl font-extrabold sm:text-4xl">
              Points Shop
            </h1>
            <p className="mt-2 text-sm text-[#3c4359] dark:text-[#c7cde0] sm:text-base">
              Earn points from mentoring sessions, showcases, challenges, and simulations. Every 500 points levels you up—and you can redeem your balance for gift cards and SPARK gear.
            </p>
          </div>
        </div>

        {/* Member Points & 500-Pt Level Progress Banner */}
        {!auth.isDeveloper && (
          <div className="spark-card mt-6 bg-white p-6 dark:bg-[#161c2d]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#2563eb] dark:text-[#60a5fa]">
                  {auth.user.name} · {auth.user.role}
                </div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="font-display font-mono-tabular text-4xl font-extrabold text-[#f26419]">
                    {(Number(points) || 0).toLocaleString()} pts
                  </span>
                  <span className="inline-flex items-center gap-1 rounded border-2 border-[#111524] bg-[#facc15] px-2.5 py-0.5 text-xs font-extrabold text-[#111524]">
                    <Star className="h-3.5 w-3.5" />
                    Level {lvl.level}
                  </span>
                </div>
              </div>

              <div className="w-full max-w-sm">
                <div className="flex items-center justify-between text-xs font-bold text-[#5d647a] dark:text-[#9ca6c2]">
                  <span>Level {lvl.level} Progress (500 pts / level)</span>
                  <span className="font-mono-tabular">
                    {lvl.progressInLevel} / 500 pts
                  </span>
                </div>
                <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full border-2 border-[#111524] bg-[#faf7f0] dark:border-[#3c4666] dark:bg-[#0d111c]">
                  <div
                    className="h-full bg-gradient-to-r from-[#f26419] via-[#db2777] to-[#2563eb] transition-all duration-300"
                    style={{ width: `${lvl.progressPct}%` }}
                  />
                </div>
                <div className="mt-1 text-[11px] font-semibold text-[#5d647a] dark:text-[#9ca6c2]">
                  {lvl.pointsToNextLevel} pts until Level {lvl.level + 1}
                </div>
              </div>
            </div>
          </div>
        )}

        {auth.isDeveloper && (
          <div className="spark-card-sm mt-6 bg-[#eff6ff] p-4 text-xs font-bold text-[#1d4ed8] dark:bg-[#1e2d4f] dark:text-[#93c5fd]">
            Developer Preview Mode — Developers do not hold a personal points balance, and can assign or adjust any member&apos;s points inside the Developer Console.
          </div>
        )}

        {banner && (
          <div
            role="status"
            className={`mt-5 flex items-center gap-2 rounded-lg border-2 border-[#111524] px-4 py-3 text-xs font-extrabold text-white ${
              banner.ok ? 'bg-[#169c4b]' : 'bg-[#f26419]'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner.text}</span>
          </div>
        )}

        {/* Rewards Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {POINTS_SHOP_REWARDS.map((reward) => {
            const canAfford = Boolean(!auth.isDeveloper && points >= reward.cost);
            return (
              <article
                key={reward.id}
                className="spark-card spark-card-hover flex flex-col justify-between overflow-hidden bg-white dark:bg-[#161c2d]"
              >
                <div>
                  <div className="h-2.5 w-full" style={{ backgroundColor: reward.accent }} />
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded px-2.5 py-0.5 text-[10px] font-extrabold text-white uppercase"
                        style={{ backgroundColor: reward.accent }}
                      >
                        {reward.category}
                      </span>
                      <span className="font-mono-tabular text-sm font-extrabold text-[#111524] dark:text-[#f3f5fc]">
                        {reward.cost.toLocaleString()} pts
                      </span>
                    </div>
                    <h2 className="font-display mt-3 text-xl font-extrabold">{reward.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                      {reward.description}
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#dcdde4] px-5 py-4 dark:border-[#2a3352]">
                  {auth.isDeveloper ? (
                    <span className="text-xs font-bold text-[#5d647a] dark:text-[#9ca6c2]">
                      Visible to Students &amp; Mentors
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford || busyId === reward.id}
                      onClick={() => void handleRedeem(reward.id)}
                      className={`lego-btn w-full py-2 text-xs ${
                        canAfford ? 'lego-btn-green' : 'lego-btn-cream opacity-65'
                      }`}
                    >
                      <Gift className="h-3.5 w-3.5" />
                      <span>
                        {busyId === reward.id
                          ? 'Redeeming...'
                          : canAfford
                            ? `Redeem for ${reward.cost} pts`
                            : `Need ${reward.cost - points} more pts`}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* History (Redemptions + Points Ledger) */}
        {!auth.isDeveloper && (
          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="spark-card-sm bg-white p-5 dark:bg-[#161c2d]">
              <h2 className="font-display flex items-center gap-2 text-lg font-extrabold">
                <Gift className="h-5 w-5 text-[#db2777]" />
                <span>Your Redemptions ({redemptions.length})</span>
              </h2>
              {redemptions.length === 0 ? (
                <p className="mt-3 text-xs text-[#5d647a] dark:text-[#9ca6c2]">
                  No rewards redeemed yet. Earn points at mentoring sessions or submit a showcase!
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {redemptions.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between rounded-lg border border-[#dcdde4] bg-[#faf7f0] px-3.5 py-2.5 text-xs dark:border-[#2a3352] dark:bg-[#0d111c]"
                    >
                      <div>
                        <div className="font-extrabold">{r.rewardTitle}</div>
                        <div className="text-[11px] text-[#5d647a] dark:text-[#9ca6c2]">
                          {new Date(r.createdAt).toLocaleDateString()} · {r.status}
                        </div>
                      </div>
                      <span className="font-mono-tabular font-extrabold text-[#db2777]">
                        -{r.cost} pts
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="spark-card-sm bg-white p-5 dark:bg-[#161c2d]">
              <h2 className="font-display flex items-center gap-2 text-lg font-extrabold">
                <Award className="h-5 w-5 text-[#2563eb]" />
                <span>Recent Points Activity</span>
              </h2>
              {transactions.length === 0 ? (
                <p className="mt-3 text-xs text-[#5d647a] dark:text-[#9ca6c2]">
                  Points earned from mentoring sessions, showcases, and bonuses will appear here.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {transactions.slice(0, 8).map((tx) => (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between rounded-lg border border-[#dcdde4] bg-[#faf7f0] px-3.5 py-2.5 text-xs dark:border-[#2a3352] dark:bg-[#0d111c]"
                    >
                      <div>
                        <div className="font-bold">{tx.reason}</div>
                        <div className="text-[11px] text-[#5d647a] dark:text-[#9ca6c2]">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <span
                        className={`font-mono-tabular font-extrabold ${
                          tx.delta >= 0 ? 'text-[#169c4b]' : 'text-[#db2777]'
                        }`}
                      >
                        {tx.delta >= 0 ? `+${tx.delta}` : tx.delta} pts
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* How Points Work */}
        <div className="spark-card-sm mt-8 bg-[#e8fdf5] p-5 dark:bg-[#112a24]">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#169c4b] dark:text-[#4ade80]">
            <Sparkles className="h-4 w-4" />
            <span>How to Earn SPARK Points</span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 text-xs font-semibold sm:grid-cols-3">
            <div className="rounded-lg bg-white/80 p-3 dark:bg-[#0d111c]/60">
              <strong>Mentors:</strong> Earn 300–600 pts per completed mentoring session, weighted by student session feedback.
            </div>
            <div className="rounded-lg bg-white/80 p-3 dark:bg-[#0d111c]/60">
              <strong>Students:</strong> Earn +100 pts per attended session and +75 pts when your showcase is published.
            </div>
            <div className="rounded-lg bg-white/80 p-3 dark:bg-[#0d111c]/60">
              <strong>Leveling Up:</strong> Every 500 points advances your level badge in your account &amp; side panel.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
