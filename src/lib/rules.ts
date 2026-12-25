import type {
  AnalyticsEventRecord,
  AnalyticsSummary,
  CmsEntries,
  EnrollmentRecord,
  LibraryBranch,
  MentoringSession,
  QuestionRecord,
  ServiceHourLog,
  TimelineMilestone,
  UserAccount,
  UserRole,
} from '../types/spark';
import type { BudgetRow } from '../data/defaultContent';
import { DEFAULT_CMS_CONTENT, LIBRARY_BRANCHES } from '../data/defaultContent';
import type { CareerTrackId } from '../data/badgesAndExtras';

export interface AuditionEvaluation {
  total: number;
  maxScore: number;
  passes: boolean;
  label: string;
}

export function evaluateAuditionScore(scores: Record<string, number>): AuditionEvaluation {
  const values = Object.values(scores).map((n) => Math.max(1, Math.min(5, Math.round(Number(n) || 1))));
  const total = values.reduce((acc, v) => acc + v, 0);
  const maxScore = values.length * 5;
  const passes = total >= 14;
  return {
    total,
    maxScore,
    passes,
    label: passes
      ? '14+ Passes: Ready for Safety Briefing'
      : 'Under 14: Written Feedback & Re-Audition Welcome',
  };
}

export function filterBudgetItems(
  items: BudgetRow[],
  category: 'All' | 'Pantries' | 'Study Supplies' | 'Community Workshops',
): BudgetRow[] {
  if (category === 'All') return items;
  return items.filter((row) => row.category === category);
}

export function sumBudget(items: BudgetRow[]): number {
  return items.reduce((sum, row) => sum + row.amount, 0);
}

export interface HoursSummary {
  totalHours: number;
  verifiedHours: number;
  pendingHours: number;
}

export function computeTotalServiceHours(logs: ServiceHourLog[]): HoursSummary {
  let totalHours = 0;
  let verifiedHours = 0;
  let pendingHours = 0;
  for (const log of logs) {
    const h = Number(log.hours) || 0;
    totalHours += h;
    if (log.status === 'verified') {
      verifiedHours += h;
    } else {
      pendingHours += h;
    }
  }
  return {
    totalHours: Math.round(totalHours * 10) / 10,
    verifiedHours: Math.round(verifiedHours * 10) / 10,
    pendingHours: Math.round(pendingHours * 10) / 10,
  };
}

export function groupSessionsByDate(
  sessions: MentoringSession[],
): Record<string, MentoringSession[]> {
  const grouped: Record<string, MentoringSession[]> = {};
  for (const s of sessions) {
    if (s.status === 'cancelled') continue;
    const key = s.date.slice(0, 10);
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(s);
  }
  return grouped;
}

export interface CalendarDayBlockRow {
  date: string;
  shortLabel: string;
  totalStudents: number;
  blocks: number; // capped at 3 (1 student = 1 block, 2 = 2, 3+ = 3)
  sessions: MentoringSession[];
}

export function formatMonthDayNoYear(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day)) return isoDate;
  return `${months[monthIdx]} ${day}`;
}

export function computeCalendarBlockCounts(
  sessions: MentoringSession[],
  maxDays = 6,
): CalendarDayBlockRow[] {
  const grouped = groupSessionsByDate(sessions);
  const sortedDates = Object.keys(grouped).sort();
  return sortedDates.slice(0, maxDays).map((date) => {
    const daySessions = grouped[date];
    const totalStudents = daySessions.length;
    return {
      date,
      shortLabel: formatMonthDayNoYear(date),
      totalStudents,
      blocks: Math.min(3, totalStudents),
      sessions: daySessions,
    };
  });
}

export function scoreCareerDiscovery(
  selections: Record<string, CareerTrackId[]>,
): { top: CareerTrackId; runnerUp: CareerTrackId; scores: Record<CareerTrackId, number> } {
  const scores: Record<CareerTrackId, number> = {
    software: 0,
    robotics: 0,
    biomed: 0,
    aerospace: 0,
    data: 0,
    environment: 0,
  };
  for (const tracks of Object.values(selections)) {
    tracks.forEach((t, idx) => {
      scores[t] = (scores[t] || 0) + (idx === 0 ? 2 : 1);
    });
  }
  const ranked = (Object.keys(scores) as CareerTrackId[]).sort((a, b) => scores[b] - scores[a]);
  return {
    top: ranked[0],
    runnerUp: ranked[1],
    scores,
  };
}

export function validateEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 160;
}

export function validateRegistrationInput(input: {
  name: string;
  email: string;
  password: string;
  role: string;
}): string | null {
  if (!input.name || input.name.trim().length < 2) {
    return 'Please enter your full name (at least 2 characters).';
  }
  if (!validateEmail(input.email)) {
    return 'Please enter a valid email address.';
  }
  if (!input.password || input.password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!['student', 'parent', 'mentor'].includes(input.role)) {
    return 'Please select Student, Parent, or Mentor as your account role.';
  }
  return null;
}

export function validateSessionInput(input: {
  title: string;
  branch: string;
  date: string;
  timeSlot: string;
  subject: string;
}): string | null {
  if (!input.title || input.title.trim().length < 2) return 'Session title is required.';
  if (!LIBRARY_BRANCHES.includes(input.branch as LibraryBranch)) return 'Choose a valid library branch.';
  if (!input.date || input.date.trim().length < 4) return 'Choose a valid session date.';
  if (!input.timeSlot || input.timeSlot.trim().length < 2) return 'Enter a session time slot.';
  if (!input.subject || input.subject.trim().length < 2) return 'Enter a subject focus.';
  return null;
}

export function validateServiceHourInput(input: {
  date: string;
  hours: number;
  branch: string;
  activity: string;
}): string | null {
  if (!input.date || input.date.trim().length < 4) return 'Date is required.';
  if (Number.isNaN(input.hours) || input.hours <= 0 || input.hours > 24) {
    return 'Hours must be between 0.5 and 24.';
  }
  if (!LIBRARY_BRANCHES.includes(input.branch as LibraryBranch)) return 'Choose a valid library branch.';
  if (!input.activity || input.activity.trim().length < 3) return 'Describe the service activity.';
  return null;
}

export function validateEnrollmentInput(input: {
  roleType: string;
  fullName: string;
  contact: string;
}): string | null {
  if (!['k8-student', 'hs-mentor', 'sponsor', 'board-role'].includes(input.roleType)) {
    return 'Invalid enrollment category.';
  }
  if (!input.fullName || input.fullName.trim().length < 2) {
    return 'Please enter a full name.';
  }
  if (!input.contact || input.contact.trim().length < 4) {
    return 'Please provide a valid email address or phone number.';
  }
  return null;
}

export function validateQuestionInput(input: {
  name: string;
  email: string;
  question: string;
}): string | null {
  if (!input.name || input.name.trim().length < 2) return 'Please enter your name.';
  if (!validateEmail(input.email)) return 'Please enter a valid email address for our reply.';
  if (!input.question || input.question.trim().length < 5) {
    return 'Please enter a question (at least 5 characters).';
  }
  if (input.question.length > 1200) return 'Question must be under 1,200 characters.';
  return null;
}

export function validateSurveyInput(input: {
  studentLabel: string;
  mood: string;
  improved: string;
  lacked: string;
}): string | null {
  if (!input.studentLabel || input.studentLabel.trim().length < 2) {
    return 'Enter student name or code.';
  }
  if (!['sad', 'neutral', 'happy'].includes(input.mood)) {
    return 'Pick Sad, Neutral, or Happy.';
  }
  if ((!input.improved || input.improved.trim().length < 2) && (!input.lacked || input.lacked.trim().length < 2)) {
    return 'Share at least one note about what improved or what felt tricky.';
  }
  return null;
}

export function sanitizeCmsPatch(patch: Record<string, unknown>): CmsEntries {
  const allowedKeys = new Set(Object.keys(DEFAULT_CMS_CONTENT));
  const clean: CmsEntries = {};
  for (const [key, value] of Object.entries(patch)) {
    if (!allowedKeys.has(key)) continue;
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (trimmed.length === 0 || trimmed.length > 800) continue;
    clean[key] = trimmed;
  }
  return clean;
}

export function sanitizeTimelineList(input: unknown): TimelineMilestone[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > 30) return null;
  const phases = new Set(['Getting Ready', 'Spring 2027', 'Summer & Fall']);
  const colors = new Set(['orange', 'blue', 'pink', 'green', 'purple']);
  const clean: TimelineMilestone[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const id = String(item.id || '').trim().slice(0, 48);
    const when = String(item.when || '').trim().slice(0, 60);
    const title = String(item.title || '').trim().slice(0, 120);
    const details = String(item.details || '').trim().slice(0, 420);
    const owner = String(item.owner || '').trim().slice(0, 80);
    const phase = String(item.phase || 'Spring 2027');
    const color = String(item.color || 'blue');
    if (!id || !when || !title) continue;
    clean.push({
      id,
      phase: (phases.has(phase) ? phase : 'Spring 2027') as TimelineMilestone['phase'],
      when,
      title,
      details,
      owner: owner || 'SPARK Board',
      color: (colors.has(color) ? color : 'blue') as TimelineMilestone['color'],
    });
  }
  return clean.length > 0 ? clean : null;
}

export function buildWelcomeLetter(name: string, role: UserRole): { subject: string; body: string } {
  const first = name.trim().split(' ')[0] || 'Friend';
  return {
    subject: 'Welcome to SPARK Labs Virginia!',
    body: `Hi ${first},\n\nWelcome to SPARK Labs (sparklabsvirginia.com)! Your ${role} account is now active.\n\nWe're glad you're part of our student-run community in Loudoun and Fairfax. From your Dashboard you can view upcoming library sessions, track student schedules on the calendar, check team documents, and stay synced on PTSA pantry drives and club workshops.\n\nHave a question anytime? Reply directly to arohang6@gmail.com.\n\n— Arohan Gogoi, Ibrahim Khan & Aadarsh Anand\nSPARK Labs Virginia`,
  };
}

export function computeAnalyticsSummary(
  events: AnalyticsEventRecord[],
  accounts: UserAccount[],
  enrollments: EnrollmentRecord[],
  questions: QuestionRecord[],
  nowDate: Date = new Date(),
): AnalyticsSummary {
  const pageViewEvents = events.filter((e) => e.eventType === 'page_view');
  const visitors = new Set(events.map((e) => e.visitorId).filter(Boolean));

  const pageCounts = new Map<string, number>();
  for (const ev of pageViewEvents) {
    const key = ev.target || 'home';
    pageCounts.set(key, (pageCounts.get(key) || 0) + 1);
  }
  const viewsByPage = Array.from(pageCounts.entries())
    .map(([page, count]) => ({ page, count }))
    .sort((a, b) => b.count - a.count);

  const dailyMap = new Map<string, number>();
  const dayKeys: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(nowDate);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dayKeys.push(key);
    dailyMap.set(key, 0);
  }
  for (const ev of events) {
    const dayKey = ev.createdAt.slice(0, 10);
    if (dailyMap.has(dayKey)) {
      dailyMap.set(dayKey, (dailyMap.get(dayKey) || 0) + 1);
    }
  }
  const dailyTrend = dayKeys.map((day) => ({
    day: day.slice(5),
    count: dailyMap.get(day) || 0,
  }));

  return {
    totalViews: pageViewEvents.length,
    uniqueVisitors: visitors.size,
    totalAccounts: accounts.length,
    totalEnrollments: enrollments.length,
    totalQuestions: questions.length,
    viewsByPage,
    dailyTrend,
    recentEvents: [...events].slice(-12).reverse(),
  };
}

export function isValidFirestoreDocId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function isSelfRegistrationRoleAllowed(role: UserRole): boolean {
  return role === 'student' || role === 'parent' || role === 'mentor';
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeMediaOrUploadUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/uploads/') && /^\/uploads\/[a-zA-Z0-9._-]+$/.test(trimmed) && !trimmed.includes('..')) {
    return true;
  }
  return isSafeHttpUrl(trimmed);
}

export interface LevelProgress {
  points: number;
  level: number;
  pointsPerLevel: number;
  progressInLevel: number;
  pointsToNextLevel: number;
  progressPct: number;
}

export const POINTS_PER_LEVEL = 500;
export const MIN_POINTS_FOR_SHOWCASE = 250;

export function computeLevelProgress(rawPoints: number | undefined): LevelProgress {
  const points = Math.max(0, Math.floor(Number(rawPoints) || 0));
  const level = Math.floor(points / POINTS_PER_LEVEL) + 1;
  const progressInLevel = points % POINTS_PER_LEVEL;
  const pointsToNextLevel = POINTS_PER_LEVEL - progressInLevel;
  const progressPct = Math.round((progressInLevel / POINTS_PER_LEVEL) * 100);
  return {
    points,
    level,
    pointsPerLevel: POINTS_PER_LEVEL,
    progressInLevel,
    pointsToNextLevel,
    progressPct,
  };
}

export function computeMentorSessionPoints(
  mood: 'sad' | 'neutral' | 'happy' | null | undefined,
  randUnit: number = Math.random(),
): number {
  const clamped = Math.max(0, Math.min(0.9999, Number.isFinite(randUnit) ? randUnit : 0.5));
  let min = 380;
  let max = 520;
  if (mood === 'sad') {
    min = 300;
    max = 400;
  } else if (mood === 'neutral') {
    min = 400;
    max = 500;
  } else if (mood === 'happy') {
    min = 500;
    max = 600;
  }
  return Math.round((min + clamped * (max - min)) / 5) * 5;
}

export function canStudentSubmitShowcase(points: number | undefined): boolean {
  return (Number(points) || 0) >= MIN_POINTS_FOR_SHOWCASE;
}

export interface ParsedVideoEmbed {
  kind: 'youtube' | 'vimeo' | 'file' | 'external' | 'none';
  embedUrl: string;
  originalUrl: string;
}

export function parseVideoEmbed(url?: string): ParsedVideoEmbed {
  const trimmed = (url || '').trim();
  if (!trimmed || !isSafeMediaOrUploadUrl(trimmed)) {
    return { kind: 'none', embedUrl: '', originalUrl: '' };
  }

  if (trimmed.startsWith('/uploads/') || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)) {
    return { kind: 'file', embedUrl: trimmed, originalUrl: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      const shortsMatch = parsed.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{6,})/);
      const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,})/);
      const videoId = v || shortsMatch?.[1] || embedMatch?.[1];
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${videoId}`,
          originalUrl: trimmed,
        };
      }
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          kind: 'youtube',
          embedUrl: `https://www.youtube.com/embed/${videoId}`,
          originalUrl: trimmed,
        };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/\/(\d{6,12})/);
      if (match?.[1]) {
        return {
          kind: 'vimeo',
          embedUrl: `https://player.vimeo.com/video/${match[1]}`,
          originalUrl: trimmed,
        };
      }
    }
  } catch {
    return { kind: 'none', embedUrl: '', originalUrl: '' };
  }

  return { kind: 'external', embedUrl: trimmed, originalUrl: trimmed };
}

const VALID_BG_PRESETS = new Set([
  'default',
  'grass-bottom',
  'factory-gears',
  'wind-turbines-sunset',
  'topdown-beach',
  'starry-cosmos',
  'blueprint-grid',
  'polka-dots',
  'diagonal-stripes',
  'floating-blocks',
  'science-bubbles',
  'aurora-waves',
  'mountain-dusk',
  'checkerboard-play',
  'confetti-spark',
]);

export function isValidHexColor(hex?: string): boolean {
  return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

export function sanitizeSectionBackground(input: unknown): {
  presetId: string;
  color1?: string;
  color2?: string;
} | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  const presetId = String(obj.presetId || 'default').trim();
  if (!VALID_BG_PRESETS.has(presetId)) return null;
  const color1 = typeof obj.color1 === 'string' && isValidHexColor(obj.color1) ? obj.color1.trim() : undefined;
  const color2 = typeof obj.color2 === 'string' && isValidHexColor(obj.color2) ? obj.color2.trim() : undefined;
  return { presetId, color1, color2 };
}

