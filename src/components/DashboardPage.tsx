import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  CalendarDays,
  Users,
  Clock,
  Bell,
  Search,
  Plus,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  Trash2,
  BookOpen,
  FileText,
  Sparkles,
  Award,
  ClipboardCheck,
  Smile,
  Meh,
  Frown,
  Compass,
  Film,
  Lock,
} from 'lucide-react';
import { LIBRARY_BRANCHES } from '../data/defaultContent';
import { STUDENT_BADGES } from '../data/badgesAndExtras';
import {
  computeCalendarBlockCounts,
  computeLevelProgress,
  computeTotalServiceHours,
  formatMonthDayNoYear,
  groupSessionsByDate,
  validateSurveyInput,
} from '../lib/rules';
import { useSpark } from '../context/SparkContext';
import { DeveloperAdminDashboard } from './DeveloperAdminDashboard';
import { BadgeEmblem } from './BadgeEmblem';
import type {
  AnnouncementItem,
  BadgeAward,
  LibraryBranch,
  MentoringSession,
  ServiceHourLog,
  StudentProgressRecord,
  StudentShowcase,
  StudentSurvey,
} from '../types/spark';

export type DashboardSection =
  | 'overview'
  | 'calendar'
  | 'students'
  | 'survey'
  | 'accounts'
  | 'analytics'
  | 'logs'
  | 'hours'
  | 'badges';

interface DashboardPageProps {
  initialSection?: DashboardSection;
  onRequireSignIn: () => void;
  onOpenNotifications?: () => void;
  onOpenNewsletterDocs?: () => void;
  onOpenCareer?: () => void;
  onOpenShowcases?: () => void;
  onOpenEvents?: () => void;
}

interface TodoItem {
  id: string;
  text: string;
  tag: string;
  done: boolean;
}

const DEFAULT_TODOS: TodoItem[] = [
  { id: 'todo-1', text: 'Confirm South Riding room reservation', tag: 'Rooms', done: false },
  { id: 'todo-2', text: 'Prep math warmup sheets for Grade 3-5', tag: 'Prep', done: false },
  { id: 'todo-3', text: 'Review LCPL open-table safety checklist', tag: 'Safety', done: true },
  { id: 'todo-4', text: 'Send parent reminder before session day', tag: 'Families', done: false },
];

const BLOCK_COLORS = [
  'bg-[#db2777] text-white border-[#831843]',
  'bg-[#2563eb] text-white border-[#1e3a8a]',
  'bg-[#f26419] text-white border-[#7c2d12]',
  'bg-[#169c4b] text-white border-[#14532d]',
  'bg-[#7c3aed] text-white border-[#4c1d95]',
];

const STACK_BLOCK_FILLS = ['#db2777', '#2563eb', '#f26419'];

function formatIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMonthGrid(
  year: number,
  monthIndex: number,
): { dateStr: string; dayNum: number; inMonth: boolean }[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();

  const cells: { dateStr: string; dayNum: number; inMonth: boolean }[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = new Date(year, monthIndex - 1, d);
    cells.push({ dateStr: formatIsoDate(prevDate), dayNum: d, inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const cur = new Date(year, monthIndex, d);
    cells.push({ dateStr: formatIsoDate(cur), dayNum: d, inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const nextIdx = cells.length - (startOffset + daysInMonth) + 1;
    const nextDate = new Date(year, monthIndex + 1, nextIdx);
    cells.push({ dateStr: formatIsoDate(nextDate), dayNum: nextIdx, inMonth: false });
  }
  return cells;
}

export function DashboardPage({
  initialSection = 'overview',
  onRequireSignIn,
  onOpenNotifications,
  onOpenNewsletterDocs,
  onOpenCareer,
  onOpenShowcases,
  onOpenEvents,
}: DashboardPageProps) {
  const { auth, unreadNotifications, refreshUnreadNotifications } = useSpark();

  // Route Developer Mode to its completely separate Admin Console
  if (auth.isDeveloper) {
    return (
      <DeveloperAdminDashboard
        initialSection={initialSection}
        onOpenEvents={onOpenEvents}
        onOpenShowcases={onOpenShowcases}
        onOpenNewsletterDocs={onOpenNewsletterDocs}
      />
    );
  }

  // Gate Dashboard for signed-out visitors
  if (!auth.user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#faf7f0] px-4 py-16 dark:bg-[#0d111c]">
        <div className="spark-card max-w-md bg-white p-8 text-center dark:bg-[#161c2d]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#111524] bg-[#fce7f3] text-[#db2777]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-extrabold">Sign In to Open Dashboard</h1>
          <p className="mt-2 text-sm text-[#3c4359] dark:text-[#b7c0d9]">
            The SPARK Labs Dashboard is available for signed-in students, mentors, and developers.
          </p>
          <button
            type="button"
            onClick={onRequireSignIn}
            className="lego-btn lego-btn-pink mt-5 px-5 py-2.5 text-sm"
          >
            Sign In / Create Account
          </button>
        </div>
      </div>
    );
  }

  const isStudentView = auth.user.role === 'student' || auth.user.role === 'parent';

  return (
    <MentorOrStudentDashboard
      isStudentView={isStudentView}
      initialSection={initialSection}
      onRequireSignIn={onRequireSignIn}
      onOpenNotifications={onOpenNotifications}
      onOpenNewsletterDocs={onOpenNewsletterDocs}
      onOpenCareer={onOpenCareer}
      onOpenShowcases={onOpenShowcases}
      unreadNotifications={unreadNotifications}
      refreshUnreadNotifications={refreshUnreadNotifications}
    />
  );
}

interface InnerDashProps {
  isStudentView: boolean;
  initialSection: DashboardSection;
  onRequireSignIn: () => void;
  onOpenNotifications?: () => void;
  onOpenNewsletterDocs?: () => void;
  onOpenCareer?: () => void;
  onOpenShowcases?: () => void;
  unreadNotifications: number;
  refreshUnreadNotifications: () => Promise<void>;
}

function MentorOrStudentDashboard({
  isStudentView,
  initialSection,
  onRequireSignIn,
  onOpenNotifications,
  onOpenNewsletterDocs,
  onOpenCareer,
  onOpenShowcases,
  unreadNotifications,
  refreshUnreadNotifications,
}: InnerDashProps) {
  const { auth, refreshUserPoints } = useSpark();
  const [section, setSection] = useState<'overview' | 'calendar' | 'students' | 'survey'>(() =>
    initialSection === 'calendar' || initialSection === 'students' || initialSection === 'survey'
      ? initialSection
      : 'overview',
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Core data
  const [sessions, setSessions] = useState<MentoringSession[]>([]);
  const [hours, setHours] = useState<ServiceHourLog[]>([]);
  const [students, setStudents] = useState<StudentProgressRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [surveys, setSurveys] = useState<StudentSurvey[]>([]);
  const [badgeAwards, setBadgeAwards] = useState<BadgeAward[]>([]);
  const [pendingShowcases, setPendingShowcases] = useState<StudentShowcase[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Calendar state
  const [calYear, setCalYear] = useState(2027);
  const [calMonth, setCalMonth] = useState(0); // January 2027
  const [selectedDate, setSelectedDate] = useState('2027-01-23');

  // Schedule student form
  const [showAddSession, setShowAddSession] = useState(false);
  const [sessStudent, setSessStudent] = useState('');
  const [sessTitle, setSessTitle] = useState('');
  const [sessSubject, setSessSubject] = useState('K-5 Math & Logic');
  const [sessBranch, setSessBranch] = useState<LibraryBranch>('South Riding');
  const [sessDate, setSessDate] = useState('2027-01-23');
  const [sessTime, setSessTime] = useState('10:00 AM');
  const [busyAction, setBusyAction] = useState(false);

  // Service Hours form
  const [hourDate, setHourDate] = useState('2027-01-23');
  const [hourAmount, setHourAmount] = useState('2');
  const [hourBranch, setHourBranch] = useState<LibraryBranch>('South Riding');
  const [hourActivity, setHourActivity] = useState('');

  // Student Survey form
  const [surveyStudent, setSurveyStudent] = useState(
    isStudentView && auth.user ? auth.user.name : '',
  );
  const [surveyDate, setSurveyDate] = useState('2027-01-23');
  const [surveyMood, setSurveyMood] = useState<'sad' | 'neutral' | 'happy'>('happy');
  const [surveyImproved, setSurveyImproved] = useState('');
  const [surveyLacked, setSurveyLacked] = useState('');

  // Mentor Student Badge Awarder
  const [awardStudentName, setAwardStudentName] = useState('');
  const [awardBadgeId, setAwardBadgeId] = useState(STUDENT_BADGES[0].id);
  const [awardNote, setAwardNote] = useState('');

  // To-Do list
  const [todos, setTodos] = useState<TodoItem[]>(() => {
    try {
      const saved = localStorage.getItem('spark_dashboard_todos');
      if (saved) return JSON.parse(saved) as TodoItem[];
    } catch {
      // ignore
    }
    return DEFAULT_TODOS;
  });
  const [newTodoText, setNewTodoText] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('spark_dashboard_todos', JSON.stringify(todos));
    } catch {
      // ignore
    }
  }, [todos]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
      const [ovRes, svRes, bdRes, scRes] = await Promise.all([
        fetch('/api/dashboard/overview', { headers }),
        fetch('/api/surveys', { headers }),
        fetch('/api/badges'),
        fetch('/api/showcases', { headers }),
      ]);
      if (ovRes.ok) {
        const data = await ovRes.json();
        setSessions(data.sessions || []);
        setHours(data.serviceHours || []);
        setStudents(data.students || []);
        setAnnouncements(data.announcements || []);
      }
      if (svRes.ok) {
        const svData = await svRes.json();
        setSurveys(svData.surveys || []);
      }
      if (bdRes.ok) {
        const bdData = await bdRes.json();
        setBadgeAwards(bdData.awards || []);
      }
      if (scRes.ok) {
        const scData = await scRes.json();
        const list: StudentShowcase[] = scData.showcases || [];
        setPendingShowcases(list.filter((item) => item.status === 'pending_mentor'));
      }
    } finally {
      setLoading(false);
    }
  }, [auth.token]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    window.setTimeout(() => setStatusBanner(null), 3500);
  };

  const sessionsByDate = useMemo(() => groupSessionsByDate(sessions), [sessions]);
  const calendarBlockCounts = useMemo(
    () => computeCalendarBlockCounts(sessions, 3),
    [sessions],
  );
  const hourStats = useMemo(() => computeTotalServiceHours(hours), [hours]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.studentName || '').toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q) ||
        s.branch.toLowerCase().includes(q) ||
        s.mentorName.toLowerCase().includes(q),
    );
  }, [sessions, searchQuery]);

  const selectedDaySessions = useMemo(() => {
    if (searchQuery.trim()) return filteredSessions;
    const onDate = sessions.filter((s) => s.date.slice(0, 10) === selectedDate);
    return onDate.length > 0 ? onDate : sessions.slice(0, 5);
  }, [sessions, selectedDate, searchQuery, filteredSessions]);

  const monthCells = useMemo(() => getMonthGrid(calYear, calMonth), [calYear, calMonth]);
  const monthLabel = useMemo(
    () =>
      new Date(calYear, calMonth, 1).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [calYear, calMonth],
  );

  const completedSessionsCount = useMemo(
    () => sessions.filter((s) => s.status === 'completed').length,
    [sessions],
  );
  const scheduledSessionsCount = useMemo(
    () => sessions.filter((s) => s.status === 'scheduled').length,
    [sessions],
  );
  const completionPct = useMemo(() => {
    const active = completedSessionsCount + scheduledSessionsCount;
    if (active === 0) return 0;
    return Math.round(((completedSessionsCount + scheduledSessionsCount * 0.65) / active) * 100);
  }, [completedSessionsCount, scheduledSessionsCount]);

  const studentEarnedBadges = useMemo(() => {
    const nameLower = (auth.user?.name || '').toLowerCase();
    return badgeAwards.filter(
      (b) =>
        b.badgeTrack === 'student' &&
        (b.recipientKey === auth.user?.id ||
          b.recipientName.toLowerCase() === nameLower ||
          b.recipientKey.toLowerCase() === nameLower),
    );
  }, [badgeAwards, auth.user]);

  const handleSelectCalendarDay = (dateStr: string) => {
    setSelectedDate(dateStr);
    setSessDate(dateStr);
  };

  const handleShiftMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token) {
      onRequireSignIn();
      return;
    }
    setBusyAction(true);
    try {
      const cleanStudent = sessStudent.trim();
      const computedTitle =
        sessTitle.trim() ||
        (cleanStudent ? `${cleanStudent} · ${sessSubject}` : `${sessSubject} Session`);
      const res = await fetch('/api/dashboard/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          studentName: cleanStudent || undefined,
          title: computedTitle,
          branch: sessBranch,
          date: sessDate,
          timeSlot: sessTime,
          subject: sessSubject,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not schedule student session.');
      } else {
        setSessions((prev) => [data, ...prev]);
        setSelectedDate(sessDate);
        const parsed = new Date(`${sessDate}T12:00:00`);
        if (!Number.isNaN(parsed.getTime())) {
          setCalYear(parsed.getFullYear());
          setCalMonth(parsed.getMonth());
        }
        setSessStudent('');
        setSessTitle('');
        setShowAddSession(false);
        showToast(`Added "${data.studentName || data.title}" to ${formatMonthDayNoYear(sessDate)}!`);
        void refreshUnreadNotifications();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleSessionStatus = async (s: MentoringSession) => {
    if (!auth.token) return;
    const nextStatus = s.status === 'completed' ? 'scheduled' : 'completed';
    const res = await fetch(`/api/dashboard/sessions/${s.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.token}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const updated = await res.json();
      setSessions((prev) => prev.map((item) => (item.id === s.id ? updated : item)));
      if (updated.pointsAwarded) {
        showToast(`Session completed! You earned +${updated.pointsAwarded} SPARK points.`);
        void refreshUserPoints();
      }
    }
  };

  const handleMentorApproveShowcase = async (id: string, action: 'approve' | 'reject') => {
    if (!auth.token) return;
    setBusyAction(true);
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
        setPendingShowcases((prev) => prev.filter((item) => item.id !== id));
        showToast(
          action === 'approve'
            ? 'Stage-1 approved! Sent to Developer console for final publish.'
            : 'Marked showcase for student revisions.',
        );
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleLogHours = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token) return;
    setBusyAction(true);
    try {
      const res = await fetch('/api/dashboard/hours', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          date: hourDate,
          hours: Number(hourAmount),
          branch: hourBranch,
          activity: hourActivity,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not log hours.');
      } else {
        setHours((prev) => [data, ...prev]);
        setHourActivity('');
        showToast('Service hours logged!');
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleSubmitSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token) return;
    const err = validateSurveyInput({
      studentLabel: surveyStudent,
      mood: surveyMood,
      improved: surveyImproved,
      lacked: surveyLacked,
    });
    if (err) {
      showToast(err);
      return;
    }
    setBusyAction(true);
    try {
      const res = await fetch('/api/surveys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          studentLabel: surveyStudent,
          sessionTitle: 'Mentoring Session',
          date: surveyDate,
          mood: surveyMood,
          improved: surveyImproved,
          lacked: surveyLacked,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not save survey.');
      } else {
        setSurveys((prev) => [data, ...prev]);
        setSurveyImproved('');
        setSurveyLacked('');
        showToast('Student survey saved!');
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleMentorAwardStudentBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token) return;
    setBusyAction(true);
    try {
      const res = await fetch('/api/badges/award', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          badgeId: awardBadgeId,
          recipientKey: awardStudentName.trim(),
          recipientName: awardStudentName.trim(),
          note: awardNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not award badge.');
      } else {
        setBadgeAwards((prev) => [data, ...prev]);
        setAwardStudentName('');
        setAwardNote('');
        showToast(`Awarded student badge to ${data.recipientName}!`);
        void refreshUnreadNotifications();
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newTodoText.trim();
    if (!text) return;
    setTodos((prev) => [{ id: `todo-${Date.now()}`, text, tag: 'Task', done: false }, ...prev]);
    setNewTodoText('');
  };

  const firstName = auth.user ? auth.user.name.split(' ')[0] : 'Member';
  const initials = auth.user
    ? auth.user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'SL';

  const donutRadius = 46;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutOffset = donutCircumference - (completionPct / 100) * donutCircumference;

  // STUDENT-SPECIFIC DASHBOARD
  if (isStudentView) {
    return (
      <div
        data-testid="student-dashboard"
        className="min-h-[82vh] bg-[#fce7f3] py-8 text-[#111524] transition-colors dark:bg-[#1e0d1a] dark:text-[#fdf2f8]"
      >
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
          <div className="spark-card bg-[#fdf2f8] p-6 dark:bg-[#2a1324] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-extrabold tracking-widest text-[#db2777] uppercase">
                  Student &amp; Family Hub
                </div>
                <h1 className="font-display mt-1 text-2xl font-extrabold sm:text-3xl">
                  Welcome back, {firstName}!
                </h1>
                <p className="mt-1 text-sm text-[#831843] dark:text-[#f9a8d4]">
                  Check upcoming sessions, earn SPARK student badges, and share post-session feedback.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {onOpenCareer && (
                  <button
                    type="button"
                    onClick={onOpenCareer}
                    className="lego-btn lego-btn-blue px-4 py-2 text-xs"
                  >
                    <Compass className="h-4 w-4" />
                    <span>Career Discovery</span>
                  </button>
                )}
                {onOpenShowcases && (
                  <button
                    type="button"
                    onClick={onOpenShowcases}
                    className="lego-btn lego-btn-orange px-4 py-2 text-xs"
                  >
                    <Film className="h-4 w-4" />
                    <span>Showcases</span>
                  </button>
                )}
              </div>
            </div>

            {/* Student Points & 500-Pt Level Progress Bar */}
            {(() => {
              const stuPts = auth.user?.points ?? 0;
              const lv = computeLevelProgress(stuPts);
              return (
                <div className="mt-5 rounded-xl border-2 border-[#111524] bg-white p-4 dark:border-[#f472b6]/40 dark:bg-[#220f1e]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="text-[#db2777]">
                      Level {lv.level} · {stuPts.toLocaleString()} SPARK pts
                    </span>
                    <span className="font-mono-tabular text-[#831843] dark:text-[#f9a8d4]">
                      {lv.progressInLevel} / 500 pts to Level {lv.level + 1}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full border border-[#111524] bg-[#fce7f3] dark:bg-[#33162d]">
                    <div
                      className="h-full bg-gradient-to-r from-[#f26419] via-[#db2777] to-[#2563eb]"
                      style={{ width: `${lv.progressPct}%` }}
                    />
                  </div>
                </div>
              );
            })()}

            {statusBanner && (
              <div
                role="status"
                className="mt-4 rounded-lg border-2 border-[#111524] bg-[#db2777] px-4 py-2 text-xs font-extrabold text-white"
              >
                {statusBanner}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Upcoming Sessions (no year in dates) */}
              <section className="rounded-xl border-2 border-[#111524] bg-white p-5 dark:border-[#f472b6]/40 dark:bg-[#220f1e] lg:col-span-6">
                <h2 className="font-display text-lg font-extrabold">Upcoming Sessions</h2>
                <div className="mt-3 space-y-2.5">
                  {sessions.slice(0, 5).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#db2777]/30 bg-[#fdf2f8] px-3.5 py-2.5 text-xs dark:bg-[#2f1529]"
                    >
                      <div>
                        <div className="font-extrabold">{s.subject}</div>
                        <div className="text-[#831843] dark:text-[#f9a8d4]">
                          {formatMonthDayNoYear(s.date)} · {s.timeSlot} · {s.branch}
                        </div>
                      </div>
                      <span className="rounded bg-[#db2777] px-2 py-0.5 text-[10px] font-extrabold text-white">
                        {s.mentorName}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Post-Session Student Survey */}
              <section className="rounded-xl border-2 border-[#111524] bg-white p-5 dark:border-[#f472b6]/40 dark:bg-[#220f1e] lg:col-span-6">
                <h2 className="font-display text-lg font-extrabold">Session Check-In Survey</h2>
                <form onSubmit={handleSubmitSurvey} className="mt-3 space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['sad', 'Tough Day', Frown, '#f26419'],
                        ['neutral', 'Okay', Meh, '#eab308'],
                        ['happy', 'Great!', Smile, '#169c4b'],
                      ] as const
                    ).map(([m, label, Icon, col]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSurveyMood(m)}
                        className={`flex flex-col items-center gap-1 rounded-lg border-2 py-2.5 text-xs font-extrabold cursor-pointer ${
                          surveyMood === m
                            ? 'border-[#111524] bg-[#db2777] text-white'
                            : 'border-[#db2777]/30 bg-[#fdf2f8] text-[#111524] dark:bg-[#2f1529] dark:text-white'
                        }`}
                      >
                        <Icon className="h-5 w-5" style={{ color: surveyMood === m ? '#fff' : col }} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    required
                    value={surveyImproved}
                    onChange={(e) => setSurveyImproved(e.target.value)}
                    placeholder="What improved or clicked today?"
                    className="w-full rounded border-2 border-[#111524] bg-[#fdf2f8] px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#2f1529]"
                  />
                  <input
                    type="text"
                    required
                    value={surveyLacked}
                    onChange={(e) => setSurveyLacked(e.target.value)}
                    placeholder="What still felt tricky or needs more practice?"
                    className="w-full rounded border-2 border-[#111524] bg-[#fdf2f8] px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#2f1529]"
                  />
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="lego-btn lego-btn-pink w-full py-2 text-xs"
                  >
                    {busyAction ? 'Saving...' : 'Submit Session Feedback'}
                  </button>
                </form>
              </section>
            </div>

            {/* 10 Unique Student Badges Collection */}
            <section className="mt-6 rounded-xl border-2 border-[#111524] bg-white p-5 dark:border-[#f472b6]/40 dark:bg-[#220f1e]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-extrabold">
                  SPARK Student Badges ({studentEarnedBadges.length} / {STUDENT_BADGES.length})
                </h2>
                <span className="text-xs font-bold text-[#db2777]">Awarded by Mentors &amp; Devs</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {STUDENT_BADGES.map((badge) => {
                  const earned = studentEarnedBadges.some((a) => a.badgeId === badge.id);
                  return (
                    <div
                      key={badge.id}
                      className={`rounded-lg border-2 p-3 text-center transition-all ${
                        earned
                          ? 'border-[#111524] bg-[#fdf2f8] shadow-[2px_2px_0px_#111524] dark:bg-[#33162d]'
                          : 'border-dashed border-[#cbd5e1] opacity-60 dark:border-[#4b2242]'
                      }`}
                    >
                      <div className="flex justify-center">
                        <BadgeEmblem badgeId={badge.id} size={42} />
                      </div>
                      <div className="mt-1.5 text-xs font-extrabold">{badge.name}</div>
                      <div className="mt-0.5 text-[10px] text-[#5d647a] dark:text-[#f9a8d4]">
                        {earned ? 'Earned!' : badge.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  // MENTOR PINK DASHBOARD (EduQuest format, Calendar-Connected Block Chart [max 3 blocks], Year-Free Timetable, Student Survey Tab)
  const navItems: Array<{
    id: 'overview' | 'calendar' | 'students' | 'survey';
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutGrid className="h-4 w-4" /> },
    { id: 'calendar', label: 'Calendar & Sessions', icon: <CalendarDays className="h-4 w-4" /> },
    { id: 'students', label: 'Students & Hours', icon: <Users className="h-4 w-4" /> },
    { id: 'survey', label: 'Student Survey', icon: <ClipboardCheck className="h-4 w-4" /> },
  ];

  return (
    <div
      data-testid="mentor-dashboard"
      className="min-h-[82vh] bg-[#fce7f3] text-[#111524] transition-colors dark:bg-[#1e0d1a] dark:text-[#fdf2f8]"
    >
      <div className="mx-auto max-w-[1380px] px-3 py-6 sm:px-6 lg:py-8">
        <div className="overflow-hidden rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] shadow-[6px_6px_0px_#111524] dark:border-[#f472b6]/50 dark:bg-[#2a1324] dark:shadow-[6px_6px_0px_#080308]">
          <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr]">
            {/* LEFT PINK SIDEBAR */}
            <aside className="flex flex-col justify-between border-b-[2.5px] border-[#111524] bg-[#fbcfe8]/70 p-5 dark:border-[#f472b6]/40 dark:bg-[#38162f] lg:border-r-[2.5px] lg:border-b-0">
              <div>
                <div className="flex flex-col items-center rounded-lg border-2 border-[#111524] bg-[#fdf2f8] p-4 text-center shadow-[3px_3px_0px_#111524] dark:border-[#f472b6]/50 dark:bg-[#24101f]">
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-full border-[2.5px] border-[#111524] bg-[#db2777] font-display text-xl font-extrabold text-white shadow-[2px_2px_0px_#111524]">
                    {initials}
                    <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#111524] bg-[#169c4b]">
                      <Sparkles className="h-3 w-3 text-white" />
                    </span>
                  </div>
                  <div className="font-display mt-3 text-base font-extrabold">{auth.user?.name}</div>
                  <div className="mt-0.5 text-xs font-bold tracking-wide text-[#9d174d] uppercase dark:text-[#f9a8d4]">
                    {auth.user?.role} · {auth.user?.branch}
                  </div>
                  {(() => {
                    const pts = auth.user?.points ?? 0;
                    const lv = computeLevelProgress(pts);
                    return (
                      <div className="mt-2.5 w-full rounded-md border border-[#db2777]/35 bg-white/80 px-2.5 py-1.5 text-left dark:bg-[#190a16]">
                        <div className="flex items-center justify-between text-[10px] font-extrabold text-[#9d174d] dark:text-[#f9a8d4]">
                          <span>Level {lv.level}</span>
                          <span className="font-mono-tabular">{pts.toLocaleString()} pts</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#fbcfe8] dark:bg-[#3d1734]">
                          <div
                            className="h-full bg-[#db2777]"
                            style={{ width: `${lv.progressPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Sidebar Nav — Student Survey right next to Students & Hours */}
                <nav
                  aria-label="Dashboard sections"
                  className="mt-5 flex flex-row gap-1.5 overflow-x-auto lg:flex-col"
                >
                  {navItems.map((item) => {
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={`flex shrink-0 items-center gap-2.5 rounded-lg border-2 px-3.5 py-2.5 text-left text-xs font-extrabold transition-all cursor-pointer sm:text-sm ${
                          active
                            ? 'border-[#111524] bg-[#db2777] text-white shadow-[3px_3px_0px_#111524]'
                            : 'border-transparent text-[#4a1d35] hover:border-[#db2777]/40 hover:bg-[#fdf2f8] dark:text-[#fbcfe8] dark:hover:bg-[#2a1324]'
                        }`}
                      >
                        {item.icon}
                        <span className="whitespace-nowrap">{item.label}</span>
                      </button>
                    );
                  })}
                </nav>

                {/* Quick Cross-Hub Links */}
                <div className="mt-5 hidden border-t-2 border-[#db2777]/25 pt-4 lg:block">
                  <div className="mb-2 text-[11px] font-extrabold tracking-wider text-[#9d174d] uppercase dark:text-[#f9a8d4]">
                    Mentor Tools
                  </div>
                  <div className="space-y-1.5">
                    {onOpenNewsletterDocs && (
                      <button
                        type="button"
                        onClick={onOpenNewsletterDocs}
                        className="flex w-full items-center gap-2 rounded-lg border border-[#db2777]/30 bg-[#fdf2f8] px-3 py-2 text-xs font-bold hover:border-[#db2777] dark:bg-[#24101f] cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#db2777]" />
                        <span>Shared Docs &amp; Drive</span>
                      </button>
                    )}
                    {onOpenNotifications && (
                      <button
                        type="button"
                        onClick={onOpenNotifications}
                        className="flex w-full items-center justify-between rounded-lg border border-[#db2777]/30 bg-[#fdf2f8] px-3 py-2 text-xs font-bold hover:border-[#db2777] dark:bg-[#24101f] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Bell className="h-3.5 w-3.5 text-[#f26419]" />
                          <span>Notifications</span>
                        </span>
                        {unreadNotifications > 0 && (
                          <span className="rounded bg-[#db2777] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                            {unreadNotifications}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-6 hidden items-center gap-2 border-t-2 border-[#db2777]/25 pt-4 text-xs font-bold text-[#831843] dark:text-[#f9a8d4] lg:flex">
                <span className="inline-flex rounded bg-white/60 p-0.5 mix-blend-multiply dark:bg-transparent dark:mix-blend-screen">
                  <img
                    src="/assets/aistudio/image_ae098882.png"
                    alt=""
                    className="h-6 w-6 object-contain dark:invert"
                  />
                </span>
                <span>SPARK Labs Hub</span>
              </div>
            </aside>

            {/* RIGHT WORKSPACE */}
            <div className="bg-[#fce7f3]/65 p-4 dark:bg-[#220f1e] sm:p-6">
              {/* TOP BAR */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
                    Hello, {firstName}
                  </h1>
                  <p className="text-xs font-semibold text-[#831843] dark:text-[#f9a8d4] sm:text-sm">
                    Schedule students onto the calendar, award badges, and collect session surveys.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9d174d] dark:text-[#f9a8d4]" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search sessions, students..."
                      aria-label="Search dashboard"
                      className="w-44 rounded-lg border-2 border-[#111524] bg-[#fdf2f8] py-2 pr-3 pl-9 text-xs font-semibold text-[#111524] placeholder:text-[#9d174d]/60 focus:border-[#db2777] focus:outline-none dark:border-[#f472b6]/50 dark:bg-[#2f1529] dark:text-[#fdf2f8] sm:w-56"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowAddSession(true);
                      if (section !== 'overview' && section !== 'calendar') setSection('calendar');
                    }}
                    className="lego-btn lego-btn-pink px-3.5 py-2 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Schedule Student</span>
                  </button>
                </div>
              </div>

              {statusBanner && (
                <div
                  role="status"
                  className="mb-5 rounded-lg border-2 border-[#111524] bg-[#db2777] px-4 py-2.5 text-xs font-extrabold text-white shadow-[3px_3px_0px_#111524]"
                >
                  {statusBanner}
                </div>
              )}

              {/* INLINE ADD STUDENT SESSION FORM */}
              {showAddSession && (
                <form
                  onSubmit={handleCreateSession}
                  className="mb-6 rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 shadow-[4px_4px_0px_#111524] dark:border-[#f472b6]/60 dark:bg-[#31162b]"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-extrabold">
                        Schedule a Student Block on Calendar
                      </h2>
                      <p className="text-xs text-[#831843] dark:text-[#f9a8d4]">
                        Each student scheduled on a date adds a stacked block (up to 3 blocks in the daily load chart).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddSession(false)}
                      className="text-xs font-bold text-[#9d174d] underline cursor-pointer dark:text-[#f9a8d4]"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor="dash-student-name" className="mb-1 block text-xs font-bold">
                        Student Name / Code *
                      </label>
                      <input
                        id="dash-student-name"
                        type="text"
                        required
                        value={sessStudent}
                        onChange={(e) => setSessStudent(e.target.value)}
                        placeholder="e.g. Noah K. (Grade 4)"
                        className="w-full rounded border-2 border-[#111524] bg-white/80 px-3 py-2 text-xs font-semibold text-[#111524] dark:border-[#f472b6]/50 dark:bg-[#220f1e] dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="dash-session-date" className="mb-1 block text-xs font-bold">
                        Date *
                      </label>
                      <input
                        id="dash-session-date"
                        type="date"
                        required
                        value={sessDate}
                        onChange={(e) => setSessDate(e.target.value)}
                        className="w-full rounded border-2 border-[#111524] bg-white/80 px-3 py-2 text-xs font-semibold text-[#111524] dark:border-[#f472b6]/50 dark:bg-[#220f1e] dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="dash-session-time" className="mb-1 block text-xs font-bold">
                        Time Slot *
                      </label>
                      <input
                        id="dash-session-time"
                        type="text"
                        required
                        value={sessTime}
                        onChange={(e) => setSessTime(e.target.value)}
                        placeholder="10:00 AM"
                        className="w-full rounded border-2 border-[#111524] bg-white/80 px-3 py-2 text-xs font-semibold text-[#111524] dark:border-[#f472b6]/50 dark:bg-[#220f1e] dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="dash-session-subject" className="mb-1 block text-xs font-bold">
                        Subject Focus *
                      </label>
                      <input
                        id="dash-session-subject"
                        type="text"
                        required
                        value={sessSubject}
                        onChange={(e) => setSessSubject(e.target.value)}
                        className="w-full rounded border-2 border-[#111524] bg-white/80 px-3 py-2 text-xs font-semibold text-[#111524] dark:border-[#f472b6]/50 dark:bg-[#220f1e] dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="dash-session-branch" className="mb-1 block text-xs font-bold">
                        Library Branch
                      </label>
                      <select
                        id="dash-session-branch"
                        value={sessBranch}
                        onChange={(e) => setSessBranch(e.target.value as LibraryBranch)}
                        className="w-full rounded border-2 border-[#111524] bg-white/80 px-3 py-2 text-xs font-semibold text-[#111524] dark:border-[#f472b6]/50 dark:bg-[#220f1e] dark:text-white"
                      >
                        {LIBRARY_BRANCHES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="dash-session-title" className="mb-1 block text-xs font-bold">
                        Session Label (Optional)
                      </label>
                      <input
                        id="dash-session-title"
                        type="text"
                        value={sessTitle}
                        onChange={(e) => setSessTitle(e.target.value)}
                        placeholder="Auto-fills from student + subject"
                        className="w-full rounded border-2 border-[#111524] bg-white/80 px-3 py-2 text-xs font-semibold text-[#111524] dark:border-[#f472b6]/50 dark:bg-[#220f1e] dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex justify-end">
                    <button
                      type="submit"
                      disabled={busyAction}
                      className="lego-btn lego-btn-green px-4 py-2 text-xs disabled:opacity-60"
                    >
                      {busyAction ? 'Saving...' : 'Add Block to Calendar'}
                    </button>
                  </div>
                </form>
              )}

              {/* VIEW 1: OVERVIEW */}
              {section === 'overview' && (
                <div className="space-y-6">
                  {/* ROW 1: 4 KPI TILES */}
                  <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                    <div className="spark-card-hover rounded-xl border-[2.5px] border-[#111524] bg-gradient-to-br from-[#db2777] to-[#be185d] p-4 text-white shadow-[4px_4px_0px_#111524]">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-white/40 bg-white/20">
                          <CalendarDays className="h-5 w-5" />
                        </div>
                        <span className="font-display text-3xl font-extrabold tabular-nums">
                          {scheduledSessionsCount}
                        </span>
                      </div>
                      <div className="mt-3 text-xs font-extrabold tracking-wide text-pink-100 uppercase">
                        Scheduled Sessions
                      </div>
                    </div>

                    <div className="spark-card-hover rounded-xl border-[2.5px] border-[#111524] bg-gradient-to-br from-[#169c4b] to-[#15803d] p-4 text-white shadow-[4px_4px_0px_#111524]">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-white/40 bg-white/20">
                          <Users className="h-5 w-5" />
                        </div>
                        <span className="font-display text-3xl font-extrabold tabular-nums">
                          {students.length}
                        </span>
                      </div>
                      <div className="mt-3 text-xs font-extrabold tracking-wide text-emerald-100 uppercase">
                        Active K-8 Students
                      </div>
                    </div>

                    <div className="spark-card-hover rounded-xl border-[2.5px] border-[#111524] bg-gradient-to-br from-[#f26419] to-[#ea580c] p-4 text-white shadow-[4px_4px_0px_#111524]">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-white/40 bg-white/20">
                          <Clock className="h-5 w-5" />
                        </div>
                        <span className="font-display text-3xl font-extrabold tabular-nums">
                          {hourStats.totalHours}h
                        </span>
                      </div>
                      <div className="mt-3 text-xs font-extrabold tracking-wide text-orange-100 uppercase">
                        Mentor Hours Logged
                      </div>
                    </div>

                    <div className="spark-card-hover rounded-xl border-[2.5px] border-[#111524] bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] p-4 text-white shadow-[4px_4px_0px_#111524]">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border-2 border-white/40 bg-white/20">
                          <BookOpen className="h-5 w-5" />
                        </div>
                        <span className="font-display text-3xl font-extrabold tabular-nums">
                          {surveys.length}
                        </span>
                      </div>
                      <div className="mt-3 text-xs font-extrabold tracking-wide text-blue-100 uppercase">
                        Student Surveys
                      </div>
                    </div>
                  </div>

                  {/* ROW 2: CALENDAR-CONNECTED STACKED BLOCKS CHART (MAX 3 BLOCKS PER DAY) + MOMENTUM DONUT */}
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div
                      data-testid="calendar-blocks-chart"
                      className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 shadow-[4px_4px_0px_#111524] dark:border-[#f472b6]/50 dark:bg-[#2f1529] lg:col-span-8"
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-display text-lg font-extrabold">
                            Daily Student Load (Calendar Blocks)
                          </h2>
                          <p className="text-xs font-semibold text-[#831843] dark:text-[#f9a8d4]">
                            Connected to your calendar: 1 student = 1 block, 2 = 2 blocks, max 3 blocks per day.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSection('calendar')}
                          className="text-xs font-extrabold text-[#db2777] hover:underline cursor-pointer dark:text-[#f472b6]"
                        >
                          Manage Calendar &rarr;
                        </button>
                      </div>

                      {loading ? (
                        <div className="py-12 text-center text-xs font-bold text-[#9d174d]">
                          Loading calendar blocks...
                        </div>
                      ) : calendarBlockCounts.length === 0 ? (
                        <div className="py-10 text-center text-xs font-bold text-[#9d174d]">
                          No students scheduled yet — click &ldquo;Schedule Student&rdquo; to add blocks.
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-3 border-b-2 border-[#db2777]/25 pt-3 pb-3 sm:grid-cols-5">
                          {calendarBlockCounts.slice(0, 5).map((day) => {
                            const isSelected = day.date === selectedDate;
                            return (
                              <button
                                key={day.date}
                                type="button"
                                onClick={() => handleSelectCalendarDay(day.date)}
                                className={`flex flex-col items-center justify-end rounded-lg border-2 p-2.5 transition-all cursor-pointer ${
                                  isSelected
                                    ? 'border-[#111524] bg-[#fbcfe8]/70 shadow-[2px_2px_0px_#111524] dark:border-[#f472b6] dark:bg-[#461c3c]'
                                    : 'border-transparent hover:bg-[#fbcfe8]/35 dark:hover:bg-[#3a1832]'
                                }`}
                              >
                                {/* 3 block slots stacked bottom-up */}
                                <div className="flex h-[112px] w-full max-w-[68px] flex-col-reverse justify-start gap-1.5">
                                  {[0, 1, 2].map((slotIdx) => {
                                    const filled = slotIdx < day.blocks;
                                    return (
                                      <div
                                        key={slotIdx}
                                        data-block-filled={filled ? 'true' : 'false'}
                                        style={
                                          filled
                                            ? { backgroundColor: STACK_BLOCK_FILLS[slotIdx] }
                                            : undefined
                                        }
                                        className={`h-8 w-full rounded-md border-2 transition-all ${
                                          filled
                                            ? 'border-[#111524] shadow-[2px_2px_0px_#111524]'
                                            : 'border-dashed border-[#db2777]/30 bg-white/30 dark:bg-[#220f1e]/50'
                                        }`}
                                      />
                                    );
                                  })}
                                </div>
                                <div className="mt-2.5 text-xs font-extrabold">
                                  {formatMonthDayNoYear(day.date)}
                                </div>
                                <div className="text-[10px] font-bold text-[#9d174d] dark:text-[#f9a8d4]">
                                  {day.blocks} / 3 {day.blocks === 1 ? 'block' : 'blocks'}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* DONUT CARD */}
                    <div className="flex flex-col items-center justify-between rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 shadow-[4px_4px_0px_#111524] dark:border-[#f472b6]/50 dark:bg-[#2f1529] lg:col-span-4">
                      <div className="flex w-full items-center justify-between">
                        <h2 className="font-display text-lg font-extrabold">Cohort Momentum</h2>
                        <button
                          type="button"
                          onClick={() => setSection('survey')}
                          className="text-xs font-extrabold text-[#db2777] hover:underline cursor-pointer dark:text-[#f472b6]"
                        >
                          Survey &rarr;
                        </button>
                      </div>

                      <div className="relative my-3 flex items-center justify-center">
                        <svg width="124" height="124" viewBox="0 0 124 124" className="-rotate-90">
                          <circle
                            cx="62"
                            cy="62"
                            r={donutRadius}
                            fill="none"
                            stroke="#fbcfe8"
                            strokeWidth="14"
                            className="dark:stroke-[#4a1d3e]"
                          />
                          <circle
                            cx="62"
                            cy="62"
                            r={donutRadius}
                            fill="none"
                            stroke="#db2777"
                            strokeWidth="14"
                            strokeLinecap="round"
                            strokeDasharray={donutCircumference}
                            strokeDashoffset={donutOffset}
                          />
                        </svg>
                        <div className="absolute text-center">
                          <div className="font-display text-2xl font-extrabold">{sessions.length}</div>
                          <div className="text-[11px] font-bold text-[#9d174d] dark:text-[#f9a8d4]">
                            Sessions
                          </div>
                        </div>
                      </div>

                      <div className="flex w-full justify-around border-t border-[#db2777]/20 pt-3 text-xs font-bold">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#db2777]" />
                          {scheduledSessionsCount} Upcoming
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#169c4b]" />
                          {completedSessionsCount} Done
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ROW 3: STACKING CALENDAR | TO-DO LIST | YEAR-FREE TIMETABLE */}
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                    {/* 1. STACKING CALENDAR */}
                    <div
                      data-testid="stacking-calendar"
                      className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-4 shadow-[4px_4px_0px_#111524] dark:border-[#f472b6]/50 dark:bg-[#2f1529] xl:col-span-5"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-display text-base font-extrabold">
                            Student Schedule Calendar
                          </h2>
                          <p className="text-[11px] font-semibold text-[#9d174d] dark:text-[#f9a8d4]">
                            Multiple students stack as colored blocks.
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label="Previous month"
                            onClick={() => handleShiftMonth(-1)}
                            className="flex h-7 w-7 items-center justify-center rounded border-2 border-[#111524] bg-[#fbcfe8] text-[#111524] cursor-pointer dark:border-[#f472b6]/50 dark:bg-[#461c3c] dark:text-white"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <span className="min-w-[92px] text-center text-xs font-extrabold">
                            {monthLabel}
                          </span>
                          <button
                            type="button"
                            aria-label="Next month"
                            onClick={() => handleShiftMonth(1)}
                            className="flex h-7 w-7 items-center justify-center rounded border-2 border-[#111524] bg-[#fbcfe8] text-[#111524] cursor-pointer dark:border-[#f472b6]/50 dark:bg-[#461c3c] dark:text-white"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-extrabold text-[#9d174d] uppercase dark:text-[#f9a8d4]">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                          <div key={d} className="py-1">
                            {d}
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-1">
                        {monthCells.map((cell) => {
                          const daySessions = sessionsByDate[cell.dateStr] || [];
                          const isSelected = cell.dateStr === selectedDate;
                          return (
                            <button
                              key={cell.dateStr}
                              type="button"
                              onClick={() => handleSelectCalendarDay(cell.dateStr)}
                              className={`flex min-h-[56px] flex-col items-stretch rounded-md border p-1 text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-2 border-[#db2777] bg-[#fbcfe8] dark:bg-[#4e1d43]'
                                  : cell.inMonth
                                    ? 'border-[#db2777]/20 bg-white/80 hover:border-[#db2777] dark:bg-[#24101f]'
                                    : 'border-transparent bg-transparent opacity-40'
                              }`}
                            >
                              <span className="text-[10px] font-extrabold leading-none">
                                {cell.dayNum}
                              </span>
                              <div className="mt-1 flex flex-col gap-0.5">
                                {daySessions.slice(0, 3).map((ds, idx) => (
                                  <span
                                    key={ds.id}
                                    className={`truncate rounded px-1 py-[1px] text-[8px] font-extrabold leading-tight border ${
                                      BLOCK_COLORS[idx % BLOCK_COLORS.length]
                                    }`}
                                    title={`${ds.studentName || ds.title} (${ds.timeSlot})`}
                                  >
                                    {ds.studentName || ds.title}
                                  </span>
                                ))}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. TO-DO LIST */}
                    <div className="flex flex-col justify-between rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-4 shadow-[4px_4px_0px_#111524] dark:border-[#f472b6]/50 dark:bg-[#2f1529] xl:col-span-3">
                      <div>
                        <h2 className="font-display text-base font-extrabold">To-Do List</h2>
                        <div className="mt-3 space-y-2">
                          {todos.map((t) => (
                            <div
                              key={t.id}
                              className="flex items-start justify-between gap-2 rounded-lg border border-[#db2777]/25 bg-white/80 p-2.5 text-xs dark:bg-[#24101f]"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setTodos((prev) =>
                                    prev.map((item) =>
                                      item.id === t.id ? { ...item, done: !item.done } : item,
                                    ),
                                  )
                                }
                                className="flex items-start gap-2 text-left cursor-pointer"
                              >
                                {t.done ? (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#169c4b]" />
                                ) : (
                                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#db2777]" />
                                )}
                                <span
                                  className={`font-semibold leading-snug ${
                                    t.done ? 'line-through opacity-60' : ''
                                  }`}
                                >
                                  {t.text}
                                </span>
                              </button>
                              <button
                                type="button"
                                aria-label="Delete task"
                                onClick={() =>
                                  setTodos((prev) => prev.filter((item) => item.id !== t.id))
                                }
                                className="text-[#9d174d]/60 hover:text-[#db2777] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <form onSubmit={handleAddTodo} className="mt-3 flex gap-1.5">
                        <input
                          type="text"
                          value={newTodoText}
                          onChange={(e) => setNewTodoText(e.target.value)}
                          placeholder="Add checklist item..."
                          className="w-full rounded border-2 border-[#111524] bg-white px-2.5 py-1.5 text-xs dark:border-[#f472b6]/50 dark:bg-[#220f1e]"
                        />
                        <button
                          type="submit"
                          aria-label="Add task"
                          className="rounded border-2 border-[#111524] bg-[#db2777] px-2.5 text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>

                    {/* 3. TIMETABLE (NO YEAR IN DATES!) */}
                    <div
                      data-testid="timetable-panel"
                      className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-4 shadow-[4px_4px_0px_#111524] dark:border-[#f472b6]/50 dark:bg-[#2f1529] xl:col-span-4"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <h2 className="font-display text-base font-extrabold">Timetable</h2>
                          <p className="text-[11px] font-semibold text-[#9d174d] dark:text-[#f9a8d4]">
                            Showing {formatMonthDayNoYear(selectedDate)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAddSession(true)}
                          className="text-xs font-extrabold text-[#db2777] hover:underline cursor-pointer"
                        >
                          + Add
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {selectedDaySessions.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#111524]/80 bg-white/90 px-3 py-2.5 text-xs dark:border-[#f472b6]/40 dark:bg-[#24101f]"
                          >
                            <div className="min-w-0">
                              <div className="truncate font-extrabold">
                                {s.studentName || s.title}
                              </div>
                              <div className="text-[11px] font-semibold text-[#831843] dark:text-[#f9a8d4]">
                                {formatMonthDayNoYear(s.date)} · {s.timeSlot} · {s.branch}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleToggleSessionStatus(s)}
                              className={`shrink-0 rounded border border-[#111524] px-2 py-1 text-[10px] font-extrabold cursor-pointer ${
                                s.status === 'completed'
                                  ? 'bg-[#169c4b] text-white'
                                  : 'bg-[#fbcfe8] text-[#831843]'
                              }`}
                            >
                              {s.status === 'completed' ? 'Done ✓' : 'Mark Done'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 2: CALENDAR & SESSIONS */}
              {section === 'calendar' && (
                <div className="space-y-4">
                  <div className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 dark:border-[#f472b6]/50 dark:bg-[#2f1529]">
                    <h2 className="font-display text-lg font-extrabold">
                      All Scheduled Sessions ({filteredSessions.length})
                    </h2>
                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                      {filteredSessions.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between gap-3 rounded-lg border-2 border-[#111524] bg-white p-3.5 text-xs dark:border-[#f472b6]/40 dark:bg-[#24101f]"
                        >
                          <div>
                            <div className="font-extrabold">{s.studentName || s.title}</div>
                            <div className="text-[#831843] dark:text-[#f9a8d4]">
                              {formatMonthDayNoYear(s.date)} · {s.timeSlot} · {s.subject} · {s.branch}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleToggleSessionStatus(s)}
                            className={`rounded border border-[#111524] px-2.5 py-1 text-[11px] font-extrabold cursor-pointer ${
                              s.status === 'completed'
                                ? 'bg-[#169c4b] text-white'
                                : 'bg-[#db2777] text-white'
                            }`}
                          >
                            {s.status === 'completed' ? 'Completed' : 'Complete'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* VIEW 3: STUDENTS, HOURS & 10 STUDENT BADGES */}
              {section === 'students' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Log Mentor Hours */}
                  <div className="space-y-5 lg:col-span-6">
                    <form
                      onSubmit={handleLogHours}
                      className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 dark:border-[#f472b6]/50 dark:bg-[#2f1529]"
                    >
                      <h2 className="font-display text-lg font-extrabold">Log Mentor Service Hours</h2>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <input
                          type="date"
                          required
                          value={hourDate}
                          onChange={(e) => setHourDate(e.target.value)}
                          className="rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                        />
                        <input
                          type="number"
                          step="0.5"
                          min="0.5"
                          max="12"
                          required
                          value={hourAmount}
                          onChange={(e) => setHourAmount(e.target.value)}
                          placeholder="Hours"
                          className="rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                        />
                      </div>
                      <select
                        value={hourBranch}
                        onChange={(e) => setHourBranch(e.target.value as LibraryBranch)}
                        className="mt-3 w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                      >
                        {LIBRARY_BRANCHES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={hourActivity}
                        onChange={(e) => setHourActivity(e.target.value)}
                        placeholder="Session mentoring or prep summary"
                        className="mt-3 w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                      />
                      <button
                        type="submit"
                        disabled={busyAction}
                        className="lego-btn lego-btn-pink mt-3 w-full py-2 text-xs"
                      >
                        {busyAction ? 'Saving...' : 'Log Service Hours'}
                      </button>
                    </form>

                    {/* Recent Hours */}
                    <div className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 dark:border-[#f472b6]/50 dark:bg-[#2f1529]">
                      <h3 className="font-display text-base font-extrabold">
                        Recent Hours ({hourStats.totalHours}h total)
                      </h3>
                      <div className="mt-3 space-y-2">
                        {hours.slice(0, 6).map((h) => (
                          <div
                            key={h.id}
                            className="flex items-center justify-between rounded-lg border border-[#db2777]/30 bg-white px-3 py-2 text-xs dark:bg-[#24101f]"
                          >
                            <div>
                              <div className="font-extrabold">
                                {h.mentorName} · +{h.hours}h
                              </div>
                              <div className="text-[11px] text-[#831843] dark:text-[#f9a8d4]">
                                {formatMonthDayNoYear(h.date)} · {h.activity}
                              </div>
                            </div>
                            <span className="rounded bg-[#fce7f3] px-2 py-0.5 text-[10px] font-extrabold text-[#9d174d] uppercase">
                              {h.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Mentor Award 10 Unique Student Badges */}
                  <div className="space-y-5 lg:col-span-6">
                    <form
                      onSubmit={handleMentorAwardStudentBadge}
                      className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 dark:border-[#f472b6]/50 dark:bg-[#2f1529]"
                    >
                      <div className="flex items-center gap-2">
                        <Award className="h-5 w-5 text-[#db2777]" />
                        <h2 className="font-display text-lg font-extrabold">
                          Award Student Badge (10 Unique Badges)
                        </h2>
                      </div>
                      <div className="mt-3 space-y-3">
                        <input
                          type="text"
                          required
                          value={awardStudentName}
                          onChange={(e) => setAwardStudentName(e.target.value)}
                          placeholder="Student name or code (e.g. Maya R. or SPARK-001)"
                          className="w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                        />
                        <select
                          value={awardBadgeId}
                          onChange={(e) => setAwardBadgeId(e.target.value)}
                          className="w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                        >
                          {STUDENT_BADGES.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name} — {b.description}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={awardNote}
                          onChange={(e) => setAwardNote(e.target.value)}
                          placeholder="Short shoutout note (optional)"
                          className="w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                        />
                        <button
                          type="submit"
                          disabled={busyAction}
                          className="lego-btn lego-btn-blue w-full py-2 text-xs"
                        >
                          Award Student Badge
                        </button>
                      </div>
                    </form>

                    <div className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 dark:border-[#f472b6]/50 dark:bg-[#2f1529]">
                      <h3 className="font-display text-base font-extrabold">
                        Recently Awarded Student Badges
                      </h3>
                      <div className="mt-3 space-y-2">
                        {badgeAwards
                          .filter((a) => a.badgeTrack === 'student')
                          .slice(0, 6)
                          .map((aw) => {
                            const def = STUDENT_BADGES.find((b) => b.id === aw.badgeId);
                            return (
                              <div
                                key={aw.id}
                                className="flex items-center gap-2.5 rounded-lg border border-[#db2777]/30 bg-white px-3 py-2 text-xs dark:bg-[#24101f]"
                              >
                                <BadgeEmblem badgeId={aw.badgeId} size={32} />
                                <div>
                                  <div className="font-extrabold">
                                    {def?.name || aw.badgeId} &rarr; {aw.recipientName}
                                  </div>
                                  <div className="text-[11px] text-[#831843] dark:text-[#f9a8d4]">
                                    Awarded by {aw.awardedBy}
                                    {aw.note ? ` · "${aw.note}"` : ''}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>

                    {/* Stage-1 Mentor Showcase Approvals */}
                    {pendingShowcases.length > 0 && (
                      <div className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 dark:border-[#f472b6]/50 dark:bg-[#2f1529]">
                        <h3 className="font-display text-base font-extrabold">
                          Stage-1 Student Showcase Approvals ({pendingShowcases.length})
                        </h3>
                        <p className="mt-1 text-xs text-[#831843] dark:text-[#f9a8d4]">
                          Approve student showcase submissions to send them to the Developer Console for final publishing.
                        </p>
                        <div className="mt-3 space-y-2.5">
                          {pendingShowcases.map((sc) => (
                            <div
                              key={sc.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#db2777]/30 bg-white p-3 text-xs dark:bg-[#24101f]"
                            >
                              <div>
                                <div className="font-extrabold">{sc.title}</div>
                                <div className="text-[11px] text-[#831843] dark:text-[#f9a8d4]">
                                  By {sc.studentName} · {sc.gradeBand}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => void handleMentorApproveShowcase(sc.id, 'approve')}
                                  className="rounded border border-[#111524] bg-[#169c4b] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() => void handleMentorApproveShowcase(sc.id, 'reject')}
                                  className="rounded border border-[#111524] bg-[#f26419] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                                >
                                  Changes
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* VIEW 4: STUDENT SURVEY TAB (RIGHT NEXT TO STUDENTS & HOURS) */}
              {section === 'survey' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={handleSubmitSurvey}
                    className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 shadow-[4px_4px_0px_#111524] dark:border-[#f472b6]/50 dark:bg-[#2f1529] lg:col-span-5"
                  >
                    <h2 className="font-display text-lg font-extrabold">
                      Post-Session Student Survey
                    </h2>
                    <p className="mt-1 text-xs text-[#831843] dark:text-[#f9a8d4]">
                      Log how the student felt after their session, what improved, and what needs extra help next time.
                    </p>

                    <div className="mt-4 space-y-3.5">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="survey-student" className="mb-1 block text-xs font-bold">
                            Student Name / Code *
                          </label>
                          <input
                            id="survey-student"
                            type="text"
                            required
                            value={surveyStudent}
                            onChange={(e) => setSurveyStudent(e.target.value)}
                            placeholder="e.g. Maya R."
                            className="w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                          />
                        </div>
                        <div>
                          <label htmlFor="survey-date" className="mb-1 block text-xs font-bold">
                            Session Date
                          </label>
                          <input
                            id="survey-date"
                            type="date"
                            value={surveyDate}
                            onChange={(e) => setSurveyDate(e.target.value)}
                            className="w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                          />
                        </div>
                      </div>

                      {/* Sad / Neutral / Happy Mood Face Selector */}
                      <div>
                        <div className="mb-1.5 text-xs font-bold">How did the session feel? *</div>
                        <div role="radiogroup" aria-label="Session mood" className="grid grid-cols-3 gap-2">
                          {(
                            [
                              ['sad', 'Sad', Frown, '#f26419'],
                              ['neutral', 'Neutral', Meh, '#eab308'],
                              ['happy', 'Happy', Smile, '#169c4b'],
                            ] as const
                          ).map(([val, label, Icon, col]) => {
                            const active = surveyMood === val;
                            return (
                              <button
                                key={val}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setSurveyMood(val)}
                                className={`flex flex-col items-center gap-1 rounded-xl border-2 py-3 text-xs font-extrabold transition-all cursor-pointer ${
                                  active
                                    ? 'border-[#111524] bg-[#db2777] text-white shadow-[3px_3px_0px_#111524]'
                                    : 'border-[#111524]/40 bg-white text-[#111524] hover:border-[#db2777] dark:border-[#f472b6]/40 dark:bg-[#220f1e] dark:text-white'
                                }`}
                              >
                                <Icon
                                  className="h-6 w-6"
                                  style={{ color: active ? '#ffffff' : col }}
                                />
                                <span>{label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="survey-improved" className="mb-1 block text-xs font-bold">
                          What improved? *
                        </label>
                        <textarea
                          id="survey-improved"
                          rows={2}
                          required
                          value={surveyImproved}
                          onChange={(e) => setSurveyImproved(e.target.value)}
                          placeholder="e.g. Solved fraction word problems independently without hints"
                          className="w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                        />
                      </div>

                      <div>
                        <label htmlFor="survey-lacked" className="mb-1 block text-xs font-bold">
                          What lacked or needs practice next time? *
                        </label>
                        <textarea
                          id="survey-lacked"
                          rows={2}
                          required
                          value={surveyLacked}
                          onChange={(e) => setSurveyLacked(e.target.value)}
                          placeholder="e.g. Needs more practice pacing timed multiplication checks"
                          className="w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-xs dark:border-[#f472b6]/40 dark:bg-[#220f1e]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={busyAction}
                        className="lego-btn lego-btn-green w-full py-2.5 text-xs"
                      >
                        {busyAction ? 'Submitting...' : 'Save Student Survey'}
                      </button>
                    </div>
                  </form>

                  {/* Submitted Surveys List */}
                  <div className="rounded-xl border-[2.5px] border-[#111524] bg-[#fdf2f8] p-5 shadow-[4px_4px_0px_#111524] dark:border-[#f472b6]/50 dark:bg-[#2f1529] lg:col-span-7">
                    <h2 className="font-display text-lg font-extrabold">
                      Recent Student Surveys ({surveys.length})
                    </h2>
                    <div className="mt-4 space-y-3">
                      {surveys.map((sv) => (
                        <article
                          key={sv.id}
                          className="rounded-xl border-2 border-[#111524] bg-white p-4 text-xs dark:border-[#f472b6]/40 dark:bg-[#24101f]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {sv.mood === 'happy' && <Smile className="h-5 w-5 text-[#169c4b]" />}
                              {sv.mood === 'neutral' && <Meh className="h-5 w-5 text-[#eab308]" />}
                              {sv.mood === 'sad' && <Frown className="h-5 w-5 text-[#f26419]" />}
                              <span className="font-display text-sm font-extrabold">
                                {sv.studentLabel}
                              </span>
                            </div>
                            <span className="rounded border border-[#111524]/30 bg-[#fce7f3] px-2 py-0.5 text-[10px] font-extrabold text-[#9d174d] uppercase">
                              {sv.mood} · {formatMonthDayNoYear(sv.date)}
                            </span>
                          </div>
                          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="rounded bg-[#e8fdf5] p-2.5 dark:bg-[#102b22]">
                              <div className="text-[10px] font-extrabold text-[#169c4b] uppercase">
                                What Improved
                              </div>
                              <p className="mt-0.5 font-semibold">{sv.improved}</p>
                            </div>
                            <div className="rounded bg-[#fff3eb] p-2.5 dark:bg-[#2d1a10]">
                              <div className="text-[10px] font-extrabold text-[#f26419] uppercase">
                                Needs Focus Next
                              </div>
                              <p className="mt-0.5 font-semibold">{sv.lacked}</p>
                            </div>
                          </div>
                        </article>
                      ))}
                      {surveys.length === 0 && (
                        <p className="text-xs font-semibold text-[#831843] dark:text-[#f9a8d4]">
                          No surveys logged yet. Submit your first post-session check-in on the left!
                        </p>
                      )}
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
