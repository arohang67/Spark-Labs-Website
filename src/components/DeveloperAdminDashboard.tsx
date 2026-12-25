import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Terminal,
  ClipboardList,
  Clock,
  Award,
  Users,
  BarChart3,
  ShieldCheck,
  Trash2,
  CheckCircle2,
  Plus,
  CalendarDays,
  MessageSquare,
  Edit3,
  RefreshCw,
  Coins,
  Film,
  XCircle,
} from 'lucide-react';
import { LIBRARY_BRANCHES } from '../data/defaultContent';
import { DEVELOPER_RANK_BADGES, STUDENT_BADGES } from '../data/badgesAndExtras';
import { computeLevelProgress, computeTotalServiceHours, formatMonthDayNoYear } from '../lib/rules';
import { useSpark } from '../context/SparkContext';
import { BadgeEmblem } from './BadgeEmblem';
import type {
  AccountStatus,
  AnalyticsSummary,
  BadgeAward,
  CalendarEvent,
  EnrollmentRecord,
  LibraryBranch,
  MentoringSession,
  PointsRedemption,
  PointsTransaction,
  QuestionRecord,
  ServiceHourLog,
  StudentProgressRecord,
  StudentShowcase,
  StudentSurvey,
  UserAccount,
  UserRole,
} from '../types/spark';

export type AdminSection =
  | 'overview'
  | 'logs'
  | 'hours'
  | 'points'
  | 'showcases'
  | 'badges'
  | 'accounts'
  | 'analytics';

interface DeveloperAdminDashboardProps {
  initialSection?: string;
  onOpenEvents?: () => void;
  onOpenShowcases?: () => void;
  onOpenNewsletterDocs?: () => void;
}

export function DeveloperAdminDashboard({
  initialSection = 'overview',
  onOpenEvents,
  onOpenShowcases,
  onOpenNewsletterDocs,
}: DeveloperAdminDashboardProps) {
  const { auth, devEditMode, setDevEditMode, refreshUnreadNotifications } = useSpark();

  const normalizeSection = (s?: string): AdminSection => {
    if (
      s === 'logs' ||
      s === 'hours' ||
      s === 'points' ||
      s === 'showcases' ||
      s === 'badges' ||
      s === 'accounts' ||
      s === 'analytics'
    ) {
      return s;
    }
    return 'overview';
  };

  const [section, setSection] = useState<AdminSection>(() => normalizeSection(initialSection));
  const [logTab, setLogTab] = useState<'students' | 'mentors' | 'events' | 'questions'>('students');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Admin datasets
  const [accounts, setAccounts] = useState<UserAccount[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [sessions, setSessions] = useState<MentoringSession[]>([]);
  const [hours, setHours] = useState<ServiceHourLog[]>([]);
  const [students, setStudents] = useState<StudentProgressRecord[]>([]);
  const [surveys, setSurveys] = useState<StudentSurvey[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [badgeAwards, setBadgeAwards] = useState<BadgeAward[]>([]);
  const [showcases, setShowcases] = useState<StudentShowcase[]>([]);
  const [pointsTransactions, setPointsTransactions] = useState<PointsTransaction[]>([]);
  const [pointsRedemptions, setPointsRedemptions] = useState<PointsRedemption[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  // Assign Hours Form
  const [assignTargetId, setAssignTargetId] = useState('');
  const [assignTargetName, setAssignTargetName] = useState('');
  const [assignHoursVal, setAssignHoursVal] = useState('2');
  const [assignDate, setAssignDate] = useState('2027-01-23');
  const [assignBranch, setAssignBranch] = useState<LibraryBranch>('South Riding');
  const [assignActivity, setAssignActivity] = useState('Mentoring & Session Prep');

  // Assign Points Form
  const [pointsUserId, setPointsUserId] = useState('');
  const [pointsDelta, setPointsDelta] = useState('150');
  const [pointsReason, setPointsReason] = useState('Developer bonus award');

  // Badge Award Form
  const [badgeCategory, setBadgeCategory] = useState<'developer' | 'student'>('developer');
  const [selectedBadgeId, setSelectedBadgeId] = useState(DEVELOPER_RANK_BADGES[0].id);
  const [badgeRecipientName, setBadgeRecipientName] = useState('');
  const [badgeRecipientId, setBadgeRecipientId] = useState('');
  const [badgeNote, setBadgeNote] = useState('');

  useEffect(() => {
    setSection(normalizeSection(initialSection));
  }, [initialSection]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadOverview = useCallback(async () => {
    if (!auth.token || !auth.isDeveloper) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data.accounts || []);
        setEnrollments(data.enrollments || []);
        setQuestions(data.questions || []);
        setSessions(data.sessions || []);
        setHours(data.serviceHours || []);
        setStudents(data.students || []);
        setSurveys(data.surveys || []);
        setEvents(data.events || []);
        setBadgeAwards(data.badgeAwards || []);
        setShowcases(data.showcases || []);
        setPointsTransactions(data.pointsTransactions || []);
        setPointsRedemptions(data.pointsRedemptions || []);
        setAnalytics(data.analytics || null);
      }
    } finally {
      setLoading(false);
    }
  }, [auth.token, auth.isDeveloper]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const studentSignups = useMemo(
    () => enrollments.filter((e) => e.roleType === 'k8-student'),
    [enrollments],
  );
  const studentAccounts = useMemo(
    () => accounts.filter((a) => a.role === 'student' || a.role === 'parent'),
    [accounts],
  );
  const mentorSignups = useMemo(
    () => enrollments.filter((e) => e.roleType === 'hs-mentor' || e.roleType === 'board-role'),
    [enrollments],
  );
  const mentorAccounts = useMemo(
    () => accounts.filter((a) => a.role === 'mentor' || a.role === 'admin'),
    [accounts],
  );
  const hourSummary = useMemo(() => computeTotalServiceHours(hours), [hours]);

  const handleAssignHours = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token) return;
    setBusy(true);
    try {
      const chosenUser = accounts.find((a) => a.id === assignTargetId);
      const res = await fetch('/api/admin/hours/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          ownerId: chosenUser?.id || '',
          mentorName: chosenUser?.name || assignTargetName,
          date: assignDate,
          hours: Number(assignHoursVal),
          branch: assignBranch,
          activity: assignActivity,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not assign hours.');
      } else {
        setHours((prev) => [data, ...prev]);
        setAssignTargetName('');
        showToast(`Assigned +${data.hours}h to ${data.mentorName}!`);
        void refreshUnreadNotifications();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyHour = async (id: string) => {
    if (!auth.token) return;
    const res = await fetch(`/api/dashboard/hours/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ status: 'verified' }),
    });
    if (res.ok) {
      const updated = await res.json();
      setHours((prev) => prev.map((h) => (h.id === id ? updated : h)));
      showToast('Hours verified.');
    }
  };

  const handleRemoveHour = async (id: string) => {
    if (!auth.token) return;
    const res = await fetch(`/api/admin/hours/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      setHours((prev) => prev.filter((h) => h.id !== id));
      showToast('Hour entry removed.');
    }
  };

  const handleToggleQuestionStatus = async (q: QuestionRecord) => {
    if (!auth.token) return;
    const next = q.status === 'answered' ? 'open' : 'answered';
    const res = await fetch(`/api/admin/questions/${q.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      const updated = await res.json();
      setQuestions((prev) => prev.map((item) => (item.id === q.id ? updated : item)));
      showToast(`Marked question ${next}.`);
    }
  };

  const handleAwardBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token) return;
    setBusy(true);
    try {
      const matchedAcc = accounts.find((a) => a.id === badgeRecipientId);
      const res = await fetch('/api/badges/award', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          badgeId: selectedBadgeId,
          recipientKey: matchedAcc?.id || badgeRecipientName.trim(),
          recipientName: matchedAcc?.name || badgeRecipientName.trim(),
          note: badgeNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not assign badge.');
      } else {
        setBadgeAwards((prev) => [data, ...prev]);
        setBadgeRecipientName('');
        setBadgeNote('');
        showToast(`Awarded badge to ${data.recipientName}!`);
        void refreshUnreadNotifications();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeBadge = async (id: string) => {
    if (!auth.token) return;
    const res = await fetch(`/api/badges/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      setBadgeAwards((prev) => prev.filter((b) => b.id !== id));
      showToast('Badge revoked.');
    }
  };

  const handleUpdateAccount = async (id: string, patch: { role?: UserRole; status?: AccountStatus }) => {
    if (!auth.token) return;
    const res = await fetch(`/api/admin/accounts/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const updated = await res.json();
      setAccounts((prev) => prev.map((a) => (a.id === id ? updated : a)));
      showToast('Account updated.');
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!auth.token) return;
    const res = await fetch(`/api/admin/accounts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      setAccounts((prev) => prev.filter((a) => a.id !== id));
      showToast('Account deleted.');
    }
  };

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token || !pointsUserId) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/points', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          userId: pointsUserId,
          delta: Number(pointsDelta),
          reason: pointsReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not adjust points.');
      } else {
        setAccounts((prev) =>
          prev.map((a) => (a.id === pointsUserId ? { ...a, points: data.points } : a)),
        );
        if (data.transaction) {
          setPointsTransactions((prev) => [data.transaction, ...prev]);
        }
        showToast(`Updated points balance to ${data.points} pts!`);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReviewShowcase = async (id: string, action: 'approve' | 'reject') => {
    if (!auth.token) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/showcases/${id}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        const updated = await res.json();
        setShowcases((prev) => prev.map((s) => (s.id === id ? updated : s)));
        showToast(
          action === 'approve'
            ? 'Showcase published live (+75 pts awarded to creator)!'
            : 'Marked showcase for changes.',
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteShowcase = async (id: string) => {
    if (!auth.token) return;
    const res = await fetch(`/api/showcases/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      setShowcases((prev) => prev.filter((s) => s.id !== id));
      showToast('Showcase removed.');
    }
  };

  const allCatalog = [...DEVELOPER_RANK_BADGES, ...STUDENT_BADGES];
  const pendingShowcasesCount = showcases.filter((s) => (s.status || 'published') !== 'published').length;

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'HUD Overview', icon: <Terminal className="h-4 w-4" /> },
    { id: 'logs', label: 'Sign-Up & Event Logs', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'points', label: 'Points Manager', icon: <Coins className="h-4 w-4" /> },
    {
      id: 'showcases',
      label: 'Showcase Approvals',
      icon: <Film className="h-4 w-4" />,
      badge: pendingShowcasesCount > 0 ? pendingShowcasesCount : undefined,
    },
    { id: 'hours', label: 'Assign & Remove Hours', icon: <Clock className="h-4 w-4" /> },
    { id: 'badges', label: 'Badges Studio', icon: <Award className="h-4 w-4" /> },
    { id: 'accounts', label: 'Accounts & Roles', icon: <Users className="h-4 w-4" /> },
    { id: 'analytics', label: 'Site Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  ];

  return (
    <div
      data-testid="developer-admin-dashboard"
      className="relative min-h-[86vh] overflow-hidden bg-[#040814] text-[#e2e8f0]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 18% 12%, rgba(34,211,238,0.12), transparent 40%), radial-gradient(circle at 86% 80%, rgba(245,158,11,0.08), transparent 42%), linear-gradient(rgba(34,211,238,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.04) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 100% 100%, 36px 36px, 36px 36px',
      }}
    >
      <div className="mx-auto max-w-[1440px] px-3 py-6 sm:px-6 lg:py-8">
        <div className="relative overflow-hidden rounded-2xl border border-[#22d3ee]/35 bg-[#081022]/90 shadow-[0_0_50px_rgba(34,211,238,0.12)] backdrop-blur-md">
          {/* JARVIS Holographic Corner Brackets */}
          <span aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-[#22d3ee]" />
          <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-[#22d3ee]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-[#f59e0b]" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-[#f59e0b]" />

          <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr]">
            {/* JARVIS HOLOGRAPHIC SIDEBAR */}
            <aside className="flex flex-col justify-between border-b border-[#22d3ee]/25 bg-[#050b18]/95 p-5 lg:border-r lg:border-b-0">
              <div>
                <div className="relative rounded-xl border border-[#22d3ee]/35 bg-[#0a152b] p-4">
                  <div className="flex items-center gap-3">
                    {/* Animated Arc Core Emblem */}
                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
                      <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
                        <circle
                          cx="24"
                          cy="24"
                          r="21"
                          fill="none"
                          stroke="#22d3ee"
                          strokeWidth="1.8"
                          strokeDasharray="10 5 3 5"
                          className="animate-jarvis-ring"
                        />
                        <circle
                          cx="24"
                          cy="24"
                          r="14"
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="1.5"
                          strokeDasharray="6 6"
                          className="animate-jarvis-ring-reverse"
                        />
                        <circle cx="24" cy="24" r="7" fill="#22d3ee" opacity="0.22" />
                      </svg>
                      <ShieldCheck className="absolute h-5 w-5 text-[#67e8f9]" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-[10px] font-bold tracking-[0.2em] text-[#22d3ee] uppercase">
                        SPARK.OS // HUD
                      </div>
                      <div className="truncate font-display text-sm font-extrabold text-white">
                        Developer Command
                      </div>
                      <div className="truncate text-[11px] font-semibold text-[#94a3b8]">
                        {auth.user?.email}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDevEditMode(!devEditMode)}
                    className={`mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-extrabold transition-all cursor-pointer ${
                      devEditMode
                        ? 'border-[#22d3ee] bg-[#22d3ee]/20 text-[#a5f3fc] shadow-[0_0_16px_rgba(34,211,238,0.25)]'
                        : 'border-[#22d3ee]/35 bg-[#050b18] text-[#67e8f9] hover:border-[#22d3ee]'
                    }`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{devEditMode ? 'Inline Edit Mode: ACTIVE' : 'Enable Inline Edit Mode'}</span>
                  </button>
                </div>

                <nav aria-label="Developer Console Sections" className="mt-5 flex flex-row gap-1.5 overflow-x-auto lg:flex-col">
                  {navItems.map((item) => {
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={`flex shrink-0 items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-xs font-bold transition-all cursor-pointer sm:text-sm ${
                          active
                            ? 'border-[#22d3ee]/70 bg-[#22d3ee]/15 text-[#a5f3fc] shadow-[inset_3px_0_0_#22d3ee]'
                            : 'border-transparent text-[#94a3b8] hover:border-[#22d3ee]/25 hover:bg-[#0d1933] hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          {item.icon}
                          <span className="whitespace-nowrap">{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span className="rounded bg-[#f59e0b] px-1.5 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#040814]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>

                {/* Quick Admin Jumps */}
                <div className="mt-6 hidden border-t border-[#22d3ee]/20 pt-4 lg:block">
                  <div className="mb-2 font-mono-tabular text-[10px] font-extrabold tracking-[0.18em] text-[#67e8f9]/70 uppercase">
                    Direct Modules
                  </div>
                  <div className="space-y-1.5">
                    {onOpenEvents && (
                      <button
                        type="button"
                        onClick={onOpenEvents}
                        className="flex w-full items-center gap-2 rounded-lg border border-[#22d3ee]/20 bg-[#0a152b] px-3 py-2 text-xs font-bold text-[#cbd5e1] hover:border-[#22d3ee] cursor-pointer"
                      >
                        <CalendarDays className="h-3.5 w-3.5 text-[#22d3ee]" />
                        <span>Edit Event Calendar</span>
                      </button>
                    )}
                    {onOpenShowcases && (
                      <button
                        type="button"
                        onClick={onOpenShowcases}
                        className="flex w-full items-center gap-2 rounded-lg border border-[#22d3ee]/20 bg-[#0a152b] px-3 py-2 text-xs font-bold text-[#cbd5e1] hover:border-[#f59e0b] cursor-pointer"
                      >
                        <Film className="h-3.5 w-3.5 text-[#f59e0b]" />
                        <span>Open Showcases Page</span>
                      </button>
                    )}
                    {onOpenNewsletterDocs && (
                      <button
                        type="button"
                        onClick={onOpenNewsletterDocs}
                        className="flex w-full items-center gap-2 rounded-lg border border-[#22d3ee]/20 bg-[#0a152b] px-3 py-2 text-xs font-bold text-[#cbd5e1] hover:border-[#4ade80] cursor-pointer"
                      >
                        <ClipboardList className="h-3.5 w-3.5 text-[#4ade80]" />
                        <span>Newsletter &amp; Team Docs</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 hidden border-t border-[#22d3ee]/20 pt-3 font-mono-tabular text-[10px] font-semibold text-[#64748b] lg:block">
                JARVIS INTERFACE · SPARK LABS VA
              </div>
            </aside>

            {/* MAIN HUD WORKSPACE */}
            <div className="p-5 sm:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#22d3ee]/20 pb-4">
                <div>
                  <div className="font-mono-tabular text-[11px] font-extrabold tracking-[0.2em] text-[#22d3ee] uppercase">
                    J.A.R.V.I.S // Operations Telemetry &amp; Oversight
                  </div>
                  <h1 className="font-display mt-0.5 text-2xl font-extrabold text-white sm:text-3xl">
                    SPARK Labs Developer Command
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => void loadOverview()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#22d3ee]/40 bg-[#0a152b] px-3.5 py-2 text-xs font-bold text-[#a5f3fc] hover:border-[#22d3ee] cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Sync Live Feed</span>
                </button>
              </div>

              {toast && (
                <div
                  role="status"
                  className="mb-5 rounded-lg border border-[#169c4b] bg-[#169c4b]/20 px-4 py-2.5 text-xs font-bold text-[#86efac]"
                >
                  {toast}
                </div>
              )}

              {/* 1. OVERVIEW */}
              {section === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    <div className="rounded-xl border border-[#273454] bg-[#141d33] p-4">
                      <div className="text-xs font-bold text-[#94a3b8]">Students Signed Up</div>
                      <div className="font-display tabular-nums mt-1 text-3xl font-extrabold text-[#38bdf8]">
                        {studentSignups.length + studentAccounts.length}
                      </div>
                      <div className="mt-1 text-[11px] text-[#64748b]">
                        {studentSignups.length} enrollments · {studentAccounts.length} accounts
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#273454] bg-[#141d33] p-4">
                      <div className="text-xs font-bold text-[#94a3b8]">Mentors Signed Up</div>
                      <div className="font-display tabular-nums mt-1 text-3xl font-extrabold text-[#4ade80]">
                        {mentorSignups.length + mentorAccounts.length}
                      </div>
                      <div className="mt-1 text-[11px] text-[#64748b]">
                        {mentorSignups.length} applications · {mentorAccounts.length} accounts
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#273454] bg-[#141d33] p-4">
                      <div className="text-xs font-bold text-[#94a3b8]">Events &amp; Sessions</div>
                      <div className="font-display tabular-nums mt-1 text-3xl font-extrabold text-[#f59e0b]">
                        {sessions.length + events.length}
                      </div>
                      <div className="mt-1 text-[11px] text-[#64748b]">
                        {sessions.length} sessions · {events.length} calendar events
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#273454] bg-[#141d33] p-4">
                      <div className="text-xs font-bold text-[#94a3b8]">Total Service Hours</div>
                      <div className="font-display tabular-nums mt-1 text-3xl font-extrabold text-[#f472b6]">
                        {hourSummary.totalHours}h
                      </div>
                      <div className="mt-1 text-[11px] text-[#64748b]">
                        {hourSummary.verifiedHours}h verified · {questions.filter((q) => q.status === 'open').length} open Qs
                      </div>
                    </div>
                  </div>

                  {/* Quick Summary Columns */}
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-base font-extrabold text-white">
                          Latest Cohort &amp; Account Sign-Ups
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSection('logs')}
                          className="text-xs font-bold text-[#38bdf8] hover:underline cursor-pointer"
                        >
                          Open Full Logs &rarr;
                        </button>
                      </div>
                      <div className="mt-3 space-y-2">
                        {enrollments.slice(0, 5).map((en) => (
                          <div
                            key={en.id}
                            className="flex items-center justify-between rounded-lg border border-[#24304d] bg-[#0d1322] px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <div className="font-bold text-white">{en.fullName}</div>
                              <div className="text-[11px] text-[#94a3b8]">
                                {en.roleType} · {en.branch} · {en.contact}
                              </div>
                            </div>
                            <span className="rounded bg-[#1e293b] px-2 py-0.5 text-[10px] font-bold text-[#38bdf8]">
                              {en.gradeBand || 'Cohort 1'}
                            </span>
                          </div>
                        ))}
                        {enrollments.length === 0 && (
                          <p className="text-xs text-[#94a3b8]">No Cohort 1 enrollments yet.</p>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-base font-extrabold text-white">
                          Recent Student Survey Feedback ({surveys.length})
                        </h2>
                        <span className="text-xs text-[#94a3b8]">Post-session check-ins</span>
                      </div>
                      <div className="mt-3 space-y-2">
                        {surveys.slice(0, 4).map((sv) => (
                          <div
                            key={sv.id}
                            className="rounded-lg border border-[#24304d] bg-[#0d1322] p-3 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white">{sv.studentLabel}</span>
                              <span className="rounded bg-[#1e293b] px-2 py-0.5 text-[10px] font-bold uppercase text-[#fbbf24]">
                                {sv.mood} · {formatMonthDayNoYear(sv.date)}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-[#86efac]">Improved: {sv.improved}</p>
                            <p className="mt-0.5 text-[11px] text-[#fca5a5]">Needs work: {sv.lacked}</p>
                          </div>
                        ))}
                        {surveys.length === 0 && (
                          <p className="text-xs text-[#94a3b8]">No student surveys submitted yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. COMPLETE SIGN-UP, MENTOR, EVENT & QUESTION LOGS */}
              {section === 'logs' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ['students', `Students Signed Up (${studentSignups.length + studentAccounts.length})`],
                        ['mentors', `Mentors Signed Up (${mentorSignups.length + mentorAccounts.length})`],
                        ['events', `All Events & Sessions (${sessions.length + events.length})`],
                        ['questions', `Family Questions (${questions.length})`],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setLogTab(id)}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-extrabold cursor-pointer ${
                          logTab === id
                            ? 'border-[#38bdf8] bg-[#2563eb] text-white'
                            : 'border-[#273454] bg-[#141d33] text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {logTab === 'students' && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                        <h3 className="font-display text-base font-extrabold text-white">
                          K-8 Student Cohort Sign-Up Log ({studentSignups.length})
                        </h3>
                        <div className="mt-3 overflow-x-auto">
                          <table className="w-full min-w-[620px] text-left text-xs">
                            <thead className="border-b border-[#273454] text-[#94a3b8]">
                              <tr>
                                <th className="py-2 pr-4">Parent / Student</th>
                                <th className="py-2 pr-4">Contact</th>
                                <th className="py-2 pr-4">Grade</th>
                                <th className="py-2 pr-4">Branch</th>
                                <th className="py-2">Notes</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1e293b]">
                              {studentSignups.map((en) => (
                                <tr key={en.id}>
                                  <td className="py-2.5 pr-4 font-bold text-white">{en.fullName}</td>
                                  <td className="py-2.5 pr-4 text-[#38bdf8]">{en.contact}</td>
                                  <td className="py-2.5 pr-4">{en.gradeBand || '—'}</td>
                                  <td className="py-2.5 pr-4">{en.branch}</td>
                                  <td className="py-2.5 text-[#94a3b8]">{en.notes || '—'}</td>
                                </tr>
                              ))}
                              {studentSignups.length === 0 && (
                                <tr>
                                  <td colSpan={5} className="py-4 text-[#94a3b8]">
                                    No student sign-up forms logged yet.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                        <h3 className="font-display text-base font-extrabold text-white">
                          Registered Student &amp; Parent Accounts ({studentAccounts.length}) · Tracked Roster ({students.length})
                        </h3>
                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {studentAccounts.map((acc) => (
                            <div key={acc.id} className="rounded-lg border border-[#24304d] bg-[#0d1322] p-3 text-xs">
                              <div className="font-bold text-white">{acc.name}</div>
                              <div className="text-[#38bdf8]">{acc.email}</div>
                              <div className="mt-1 text-[11px] text-[#94a3b8]">
                                {acc.role.toUpperCase()} · {acc.branch}
                              </div>
                            </div>
                          ))}
                          {students.map((st) => (
                            <div key={st.id} className="rounded-lg border border-[#24304d] bg-[#0d1322] p-3 text-xs">
                              <div className="font-bold text-[#f472b6]">{st.studentCode}</div>
                              <div className="text-[#cbd5e1]">
                                Grade {st.gradeBand} · {st.branch}
                              </div>
                              <div className="mt-1 text-[11px] text-[#94a3b8]">{st.mentorNote}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {logTab === 'mentors' && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                        <h3 className="font-display text-base font-extrabold text-white">
                          Registered Mentor &amp; Board Accounts ({mentorAccounts.length})
                        </h3>
                        <div className="mt-3 overflow-x-auto">
                          <table className="w-full min-w-[600px] text-left text-xs">
                            <thead className="border-b border-[#273454] text-[#94a3b8]">
                              <tr>
                                <th className="py-2 pr-4">Name</th>
                                <th className="py-2 pr-4">Username / Email</th>
                                <th className="py-2 pr-4">Role</th>
                                <th className="py-2 pr-4">Branch</th>
                                <th className="py-2">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1e293b]">
                              {mentorAccounts.map((m) => (
                                <tr key={m.id}>
                                  <td className="py-2.5 pr-4 font-bold text-white">{m.name}</td>
                                  <td className="py-2.5 pr-4 text-[#4ade80]">
                                    {m.username ? `@${m.username} · ` : ''}
                                    {m.email}
                                  </td>
                                  <td className="py-2.5 pr-4 uppercase">{m.role}</td>
                                  <td className="py-2.5 pr-4">{m.branch}</td>
                                  <td className="py-2.5">{m.status}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                        <h3 className="font-display text-base font-extrabold text-white">
                          Mentor &amp; Board Sign-Up Applications ({mentorSignups.length})
                        </h3>
                        <div className="mt-3 space-y-2">
                          {mentorSignups.map((en) => (
                            <div
                              key={en.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#24304d] bg-[#0d1322] p-3 text-xs"
                            >
                              <div>
                                <div className="font-bold text-white">
                                  {en.fullName} ({en.roleType})
                                </div>
                                <div className="text-[#94a3b8]">
                                  {en.contact} · {en.gradeBand} · {en.branch}
                                </div>
                                {en.notes && <div className="mt-1 text-[#cbd5e1]">{en.notes}</div>}
                              </div>
                            </div>
                          ))}
                          {mentorSignups.length === 0 && (
                            <p className="text-xs text-[#94a3b8]">No mentor applications logged yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {logTab === 'events' && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                        <h3 className="font-display text-base font-extrabold text-white">
                          All Scheduled Mentoring Sessions ({sessions.length})
                        </h3>
                        <div className="mt-3 overflow-x-auto">
                          <table className="w-full min-w-[680px] text-left text-xs">
                            <thead className="border-b border-[#273454] text-[#94a3b8]">
                              <tr>
                                <th className="py-2 pr-4">Date &amp; Time</th>
                                <th className="py-2 pr-4">Student / Title</th>
                                <th className="py-2 pr-4">Subject</th>
                                <th className="py-2 pr-4">Mentor</th>
                                <th className="py-2 pr-4">Branch</th>
                                <th className="py-2">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1e293b]">
                              {sessions.map((s) => (
                                <tr key={s.id}>
                                  <td className="py-2.5 pr-4 font-mono text-[#38bdf8]">
                                    {formatMonthDayNoYear(s.date)} · {s.timeSlot}
                                  </td>
                                  <td className="py-2.5 pr-4 font-bold text-white">
                                    {s.studentName || s.title}
                                  </td>
                                  <td className="py-2.5 pr-4">{s.subject}</td>
                                  <td className="py-2.5 pr-4">{s.mentorName}</td>
                                  <td className="py-2.5 pr-4">{s.branch}</td>
                                  <td className="py-2.5 uppercase text-[#4ade80]">{s.status}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                        <h3 className="font-display text-base font-extrabold text-white">
                          Public Event Calendar Entries ({events.length})
                        </h3>
                        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                          {events.map((ev) => (
                            <div key={ev.id} className="rounded-lg border border-[#24304d] bg-[#0d1322] p-3.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-white">{ev.title}</span>
                                <span className="font-mono text-[#f59e0b]">
                                  {formatMonthDayNoYear(ev.date)}
                                </span>
                              </div>
                              <div className="mt-1 text-[#94a3b8]">
                                {ev.time} · {ev.location} · {ev.category}
                              </div>
                              {ev.description && (
                                <p className="mt-1.5 text-[11px] text-[#cbd5e1]">{ev.description}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {logTab === 'questions' && (
                    <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                      <h3 className="font-display text-base font-extrabold text-white">
                        Submitted Family &amp; Community Questions ({questions.length})
                      </h3>
                      <div className="mt-3 space-y-3">
                        {questions.map((q) => (
                          <div
                            key={q.id}
                            className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#24304d] bg-[#0d1322] p-4 text-xs"
                          >
                            <div className="max-w-2xl">
                              <div className="flex items-center gap-2">
                                <MessageSquare className="h-3.5 w-3.5 text-[#38bdf8]" />
                                <span className="font-bold text-white">{q.name}</span>
                                <span className="text-[#38bdf8]">{q.email}</span>
                                <span className="rounded bg-[#1e293b] px-2 py-0.5 text-[10px] font-bold text-[#cbd5e1]">
                                  {q.topic}
                                </span>
                              </div>
                              <p className="mt-2 leading-relaxed text-[#e2e8f0]">{q.question}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleToggleQuestionStatus(q)}
                              className={`rounded-md px-3 py-1.5 text-[11px] font-extrabold cursor-pointer ${
                                q.status === 'answered'
                                  ? 'bg-[#169c4b] text-white'
                                  : 'bg-[#f59e0b] text-[#0b101d]'
                              }`}
                            >
                              {q.status === 'answered' ? 'Answered ✓' : 'Mark Answered'}
                            </button>
                          </div>
                        ))}
                        {questions.length === 0 && (
                          <p className="text-xs text-[#94a3b8]">No questions submitted yet.</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 3. HOURS MANAGER (ASSIGN & REMOVE HOURS) */}
              {section === 'hours' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleAssignHours}
                    className="rounded-xl border border-[#273454] bg-[#141d33] p-5 lg:col-span-5"
                  >
                    <h2 className="font-display text-lg font-extrabold text-white">
                      Assign Service Hours
                    </h2>
                    <p className="mt-1 text-xs text-[#94a3b8]">
                      Directly credit verified volunteer hours to any mentor or member.
                    </p>

                    <div className="mt-4 space-y-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">
                          Select Registered Account
                        </label>
                        <select
                          value={assignTargetId}
                          onChange={(e) => setAssignTargetId(e.target.value)}
                          className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                        >
                          <option value="">-- Or type custom name below --</option>
                          {accounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name} ({acc.role})
                            </option>
                          ))}
                        </select>
                      </div>
                      {!assignTargetId && (
                        <div>
                          <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">
                            Recipient Name *
                          </label>
                          <input
                            type="text"
                            required={!assignTargetId}
                            value={assignTargetName}
                            onChange={(e) => setAssignTargetName(e.target.value)}
                            placeholder="e.g. Joe Mentor"
                            className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                          />
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">Hours *</label>
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            max="24"
                            required
                            value={assignHoursVal}
                            onChange={(e) => setAssignHoursVal(e.target.value)}
                            className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">Date *</label>
                          <input
                            type="date"
                            required
                            value={assignDate}
                            onChange={(e) => setAssignDate(e.target.value)}
                            className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">Branch</label>
                        <select
                          value={assignBranch}
                          onChange={(e) => setAssignBranch(e.target.value as LibraryBranch)}
                          className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                        >
                          {LIBRARY_BRANCHES.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">Activity *</label>
                        <input
                          type="text"
                          required
                          value={assignActivity}
                          onChange={(e) => setAssignActivity(e.target.value)}
                          placeholder="Mentoring, prep, or PTSA pantry shift"
                          className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={busy}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#169c4b] py-2.5 text-xs font-extrabold text-white hover:bg-[#15803d] cursor-pointer disabled:opacity-60"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{busy ? 'Assigning...' : 'Assign Verified Hours'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5 lg:col-span-7">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-lg font-extrabold text-white">
                        All Service Hour Entries ({hours.length})
                      </h2>
                      <span className="text-xs font-bold text-[#4ade80]">
                        {hourSummary.verifiedHours}h verified / {hourSummary.totalHours}h total
                      </span>
                    </div>
                    <div className="mt-4 space-y-2.5">
                      {hours.map((h) => (
                        <div
                          key={h.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#24304d] bg-[#0d1322] px-4 py-3 text-xs"
                        >
                          <div>
                            <div className="font-bold text-white">
                              {h.mentorName} · <span className="text-[#4ade80]">+{h.hours}h</span>
                            </div>
                            <div className="text-[11px] text-[#94a3b8]">
                              {formatMonthDayNoYear(h.date)} · {h.branch} · {h.activity}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {h.status === 'pending' ? (
                              <button
                                type="button"
                                onClick={() => void handleVerifyHour(h.id)}
                                className="inline-flex items-center gap-1 rounded bg-[#2563eb] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#1d4ed8] cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Verify
                              </button>
                            ) : (
                              <span className="rounded bg-[#169c4b]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#4ade80]">
                                Verified
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleRemoveHour(h.id)}
                              aria-label={`Remove ${h.hours}h for ${h.mentorName}`}
                              className="inline-flex items-center gap-1 rounded bg-[#be123c]/25 px-2.5 py-1 text-[11px] font-bold text-[#fda4af] hover:bg-[#be123c]/40 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 3B. POINTS MANAGER (ASSIGN / DEDUCT POINTS + REDEMPTION LOG) */}
              {section === 'points' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleAdjustPoints}
                    className="rounded-xl border border-[#22d3ee]/30 bg-[#0a152b] p-5 lg:col-span-5"
                  >
                    <h2 className="font-display text-lg font-extrabold text-white">
                      Assign or Adjust Member Points
                    </h2>
                    <p className="mt-1 text-xs text-[#94a3b8]">
                      Award bonus points or adjust balances for students &amp; mentors (every 500 pts = +1 Level).
                    </p>
                    <div className="mt-4 space-y-3">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">
                          Select Member Account *
                        </label>
                        <select
                          required
                          value={pointsUserId}
                          onChange={(e) => setPointsUserId(e.target.value)}
                          className="w-full rounded border border-[#22d3ee]/35 bg-[#050b18] px-3 py-2 text-xs text-white"
                        >
                          <option value="">-- Choose account --</option>
                          {accounts
                            .filter((a) => a.role !== 'admin')
                            .map((acc) => {
                              const lv = computeLevelProgress(acc.points ?? 0);
                              return (
                                <option key={acc.id} value={acc.id}>
                                  {acc.name} ({acc.role}) — Lv.{lv.level} · {acc.points ?? 0} pts
                                </option>
                              );
                            })}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">
                          Points Delta (use negative to deduct) *
                        </label>
                        <input
                          type="number"
                          required
                          value={pointsDelta}
                          onChange={(e) => setPointsDelta(e.target.value)}
                          className="w-full rounded border border-[#22d3ee]/35 bg-[#050b18] px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">
                          Reason *
                        </label>
                        <input
                          type="text"
                          required
                          value={pointsReason}
                          onChange={(e) => setPointsReason(e.target.value)}
                          placeholder="e.g. Challenge winner or showcase bonus"
                          className="w-full rounded border border-[#22d3ee]/35 bg-[#050b18] px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={busy || !pointsUserId}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#22d3ee] py-2.5 text-xs font-extrabold text-[#040814] hover:bg-[#67e8f9] cursor-pointer disabled:opacity-50"
                      >
                        <Coins className="h-4 w-4" />
                        <span>{busy ? 'Applying...' : 'Apply Points Adjustment'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-4 lg:col-span-7">
                    <div className="rounded-xl border border-[#22d3ee]/30 bg-[#0a152b] p-5">
                      <h3 className="font-display text-base font-extrabold text-white">
                        Member Points &amp; Levels
                      </h3>
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {accounts
                          .filter((a) => a.role !== 'admin')
                          .map((acc) => {
                            const lv = computeLevelProgress(acc.points ?? 0);
                            return (
                              <div
                                key={acc.id}
                                className="flex items-center justify-between rounded-lg border border-[#22d3ee]/20 bg-[#050b18] px-3.5 py-2.5 text-xs"
                              >
                                <div>
                                  <div className="font-bold text-white">{acc.name}</div>
                                  <div className="text-[11px] text-[#94a3b8] uppercase">
                                    {acc.role} · Lv. {lv.level}
                                  </div>
                                </div>
                                <span className="font-mono-tabular text-sm font-extrabold text-[#f59e0b]">
                                  {(acc.points ?? 0).toLocaleString()} pts
                                </span>
                              </div>
                            );
                          })}
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#22d3ee]/30 bg-[#0a152b] p-5">
                      <h3 className="font-display text-base font-extrabold text-white">
                        Shop Redemptions ({pointsRedemptions.length}) &amp; Ledger ({pointsTransactions.length})
                      </h3>
                      <div className="mt-3 space-y-2">
                        {pointsRedemptions.slice(0, 5).map((r) => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between rounded-lg border border-[#f59e0b]/30 bg-[#050b18] px-3 py-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-white">{r.userName}</span> redeemed{' '}
                              <span className="text-[#f59e0b]">{r.rewardTitle}</span>
                            </div>
                            <span className="font-mono-tabular font-bold text-[#fda4af]">
                              -{r.cost} pts
                            </span>
                          </div>
                        ))}
                        {pointsTransactions.slice(0, 6).map((tx) => (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between rounded-lg border border-[#22d3ee]/15 bg-[#050b18] px-3 py-2 text-xs"
                          >
                            <span className="text-[#cbd5e1]">{tx.reason}</span>
                            <span
                              className={`font-mono-tabular font-extrabold ${
                                tx.delta >= 0 ? 'text-[#4ade80]' : 'text-[#fda4af]'
                              }`}
                            >
                              {tx.delta >= 0 ? `+${tx.delta}` : tx.delta} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 3C. STAGE-2 SHOWCASE APPROVALS & MANAGEMENT */}
              {section === 'showcases' && (
                <div className="rounded-xl border border-[#22d3ee]/30 bg-[#0a152b] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-extrabold text-white">
                        Showcase Review &amp; Publishing Queue ({showcases.length})
                      </h2>
                      <p className="text-xs text-[#94a3b8]">
                        Student submissions arrive here after Stage-1 Mentor approval. Publishing awards +75 pts automatically.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-3">
                    {showcases.map((sc) => (
                      <div
                        key={sc.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#22d3ee]/20 bg-[#050b18] p-4 text-xs"
                      >
                        <div className="max-w-xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-[#22d3ee]/20 px-2 py-0.5 font-mono-tabular text-[10px] font-extrabold text-[#67e8f9] uppercase">
                              {sc.track || 'student'}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                                (sc.status || 'published') === 'published'
                                  ? 'bg-[#169c4b]/25 text-[#4ade80]'
                                  : 'bg-[#f59e0b]/25 text-[#fcd34d]'
                              }`}
                            >
                              {sc.status || 'published'}
                            </span>
                            <span className="font-bold text-white">{sc.title}</span>
                          </div>
                          <div className="mt-1 text-[#94a3b8]">
                            By {sc.studentName} · {sc.gradeBand}
                            {sc.approvedByMentor ? ` · Mentor OK: ${sc.approvedByMentor}` : ''}
                          </div>
                          <p className="mt-1 text-[11px] text-[#cbd5e1]">{sc.description}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {(sc.status || 'published') !== 'published' && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleReviewShowcase(sc.id, 'approve')}
                                className="inline-flex items-center gap-1 rounded bg-[#169c4b] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#15803d] cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Publish (+75 pts)</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleReviewShowcase(sc.id, 'reject')}
                                className="inline-flex items-center gap-1 rounded bg-[#f59e0b]/25 px-3 py-1.5 text-[11px] font-extrabold text-[#fcd34d] cursor-pointer"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Request Changes</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteShowcase(sc.id)}
                            className="inline-flex items-center gap-1 rounded bg-[#be123c]/25 px-2.5 py-1.5 text-[11px] font-bold text-[#fda4af] hover:bg-[#be123c]/40 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. BADGES STUDIO (5 RANK DEVELOPER BADGES + 10 UNIQUE STUDENT BADGES) */}
              {section === 'badges' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <form
                      onSubmit={handleAwardBadge}
                      className="rounded-xl border border-[#22d3ee]/30 bg-[#0a152b] p-5 lg:col-span-5"
                    >
                      <h2 className="font-display text-lg font-extrabold text-white">
                        Award a SPARK Badge
                      </h2>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setBadgeCategory('developer');
                            setSelectedBadgeId(DEVELOPER_RANK_BADGES[0].id);
                          }}
                          className={`rounded-lg border py-2 text-xs font-extrabold cursor-pointer ${
                            badgeCategory === 'developer'
                              ? 'border-[#38bdf8] bg-[#7c3aed] text-white'
                              : 'border-[#273454] bg-[#0d1322] text-[#94a3b8]'
                          }`}
                        >
                          5 Developer Ranks
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBadgeCategory('student');
                            setSelectedBadgeId(STUDENT_BADGES[0].id);
                          }}
                          className={`rounded-lg border py-2 text-xs font-extrabold cursor-pointer ${
                            badgeCategory === 'student'
                              ? 'border-[#f472b6] bg-[#db2777] text-white'
                              : 'border-[#273454] bg-[#0d1322] text-[#94a3b8]'
                          }`}
                        >
                          10 Student Badges
                        </button>
                      </div>

                      <div className="mt-4 space-y-3">
                        <div>
                          <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">
                            Choose Badge
                          </label>
                          <select
                            value={selectedBadgeId}
                            onChange={(e) => setSelectedBadgeId(e.target.value)}
                            className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                          >
                            {(badgeCategory === 'developer'
                              ? DEVELOPER_RANK_BADGES
                              : STUDENT_BADGES
                            ).map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">
                            Recipient Account (Optional)
                          </label>
                          <select
                            value={badgeRecipientId}
                            onChange={(e) => setBadgeRecipientId(e.target.value)}
                            className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                          >
                            <option value="">-- Or type recipient name below --</option>
                            {accounts.map((acc) => (
                              <option key={acc.id} value={acc.id}>
                                {acc.name} ({acc.role})
                              </option>
                            ))}
                          </select>
                        </div>

                        {!badgeRecipientId && (
                          <div>
                            <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">
                              Recipient Name *
                            </label>
                            <input
                              type="text"
                              required={!badgeRecipientId}
                              value={badgeRecipientName}
                              onChange={(e) => setBadgeRecipientName(e.target.value)}
                              placeholder="Student or developer name"
                              className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                            />
                          </div>
                        )}

                        <div>
                          <label className="mb-1 block text-xs font-bold text-[#cbd5e1]">
                            Note (Optional)
                          </label>
                          <input
                            type="text"
                            value={badgeNote}
                            onChange={(e) => setBadgeNote(e.target.value)}
                            placeholder="Reason for badge award..."
                            className="w-full rounded border border-[#334155] bg-[#0d1322] px-3 py-2 text-xs text-white"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={busy}
                          className="w-full rounded-lg bg-[#2563eb] py-2.5 text-xs font-extrabold text-white hover:bg-[#1d4ed8] cursor-pointer disabled:opacity-60"
                        >
                          {busy ? 'Awarding...' : 'Assign Badge'}
                        </button>
                      </div>
                    </form>

                    {/* Catalog Overview + Awarded Feed */}
                    <div className="space-y-4 lg:col-span-7">
                      <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                        <h3 className="font-display text-base font-extrabold text-white">
                          5 Rank-Based Developer Badges
                        </h3>
                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {DEVELOPER_RANK_BADGES.map((b) => (
                            <div
                              key={b.id}
                              className="flex items-start gap-2.5 rounded-lg border border-[#22d3ee]/20 bg-[#050b18] p-3 text-xs"
                            >
                              <BadgeEmblem badgeId={b.id} size={34} />
                              <div>
                                <div className="font-bold text-white">{b.name}</div>
                                <div className="text-[11px] text-[#94a3b8]">{b.description}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#22d3ee]/30 bg-[#0a152b] p-5">
                        <h3 className="font-display text-base font-extrabold text-white">
                          Awarded Badges Log ({badgeAwards.length})
                        </h3>
                        <div className="mt-3 space-y-2">
                          {badgeAwards.map((aw) => {
                            const def = allCatalog.find((b) => b.id === aw.badgeId);
                            return (
                              <div
                                key={aw.id}
                                className="flex items-center justify-between gap-2 rounded-lg border border-[#22d3ee]/20 bg-[#050b18] px-3.5 py-2.5 text-xs"
                              >
                                <div className="flex items-center gap-2.5">
                                  <BadgeEmblem badgeId={aw.badgeId} size={30} />
                                  <div>
                                    <div className="font-bold text-white">
                                      {def?.name || aw.badgeId} &rarr; {aw.recipientName}
                                    </div>
                                    <div className="text-[11px] text-[#94a3b8]">
                                      {aw.badgeTrack.toUpperCase()} · By {aw.awardedBy}
                                      {aw.note ? ` · "${aw.note}"` : ''}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleRevokeBadge(aw.id)}
                                  className="text-[#fda4af] hover:underline cursor-pointer"
                                >
                                  Revoke
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 5. ACCOUNTS & ROLES */}
              {section === 'accounts' && (
                <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                  <h2 className="font-display text-lg font-extrabold text-white">
                    Registered Accounts ({accounts.length})
                  </h2>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[660px] text-left text-xs">
                      <thead className="border-b border-[#273454] text-[#94a3b8]">
                        <tr>
                          <th className="py-2 pr-4">Name</th>
                          <th className="py-2 pr-4">Username / Email</th>
                          <th className="py-2 pr-4">Role</th>
                          <th className="py-2 pr-4">Status</th>
                          <th className="py-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1e293b]">
                        {accounts.map((acc) => (
                          <tr key={acc.id}>
                            <td className="py-2.5 pr-4 font-bold text-white">{acc.name}</td>
                            <td className="py-2.5 pr-4 text-[#38bdf8]">
                              {acc.username ? `@${acc.username} · ` : ''}
                              {acc.email}
                            </td>
                            <td className="py-2.5 pr-4">
                              <select
                                value={acc.role}
                                onChange={(e) =>
                                  void handleUpdateAccount(acc.id, { role: e.target.value as UserRole })
                                }
                                className="rounded border border-[#334155] bg-[#0d1322] px-2 py-1 text-xs text-white"
                              >
                                <option value="student">student</option>
                                <option value="parent">parent</option>
                                <option value="mentor">mentor</option>
                                <option value="admin">admin</option>
                              </select>
                            </td>
                            <td className="py-2.5 pr-4">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleUpdateAccount(acc.id, {
                                    status: acc.status === 'active' ? 'suspended' : 'active',
                                  })
                                }
                                className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase cursor-pointer ${
                                  acc.status === 'active'
                                    ? 'bg-[#169c4b]/25 text-[#4ade80]'
                                    : 'bg-[#be123c]/25 text-[#fda4af]'
                                }`}
                              >
                                {acc.status}
                              </button>
                            </td>
                            <td className="py-2.5 text-right">
                              {acc.email !== auth.user?.email && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteAccount(acc.id)}
                                  className="text-[#fda4af] hover:underline cursor-pointer"
                                >
                                  Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 6. ANALYTICS */}
              {section === 'analytics' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                    <div className="text-xs text-[#94a3b8]">Page Views</div>
                    <div className="font-display mt-1 text-3xl font-extrabold text-white">
                      {analytics?.totalViews ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                    <div className="text-xs text-[#94a3b8]">Unique Visitors</div>
                    <div className="font-display mt-1 text-3xl font-extrabold text-[#38bdf8]">
                      {analytics?.uniqueVisitors ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                    <div className="text-xs text-[#94a3b8]">Total Accounts</div>
                    <div className="font-display mt-1 text-3xl font-extrabold text-[#4ade80]">
                      {analytics?.totalAccounts ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#273454] bg-[#141d33] p-5">
                    <div className="text-xs text-[#94a3b8]">Enrollments + Questions</div>
                    <div className="font-display mt-1 text-3xl font-extrabold text-[#f472b6]">
                      {(analytics?.totalEnrollments ?? 0) + (analytics?.totalQuestions ?? 0)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
