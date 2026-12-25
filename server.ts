import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_TIMELINE_MILESTONES } from './src/data/defaultContent';
import {
  DEFAULT_CALENDAR_EVENTS,
  DEFAULT_SHOWCASES,
  DEVELOPER_RANK_BADGES,
  POINTS_SHOP_REWARDS,
  STUDENT_BADGES,
} from './src/data/badgesAndExtras';
import {
  buildWelcomeLetter,
  canStudentSubmitShowcase,
  computeAnalyticsSummary,
  computeLevelProgress,
  computeMentorSessionPoints,
  isSafeHttpUrl,
  isSafeMediaOrUploadUrl,
  sanitizeCmsPatch,
  sanitizeSectionBackground,
  sanitizeTimelineList,
  validateEmail,
  validateEnrollmentInput,
  validateQuestionInput,
  validateRegistrationInput,
  validateServiceHourInput,
  validateSessionInput,
  validateSurveyInput,
} from './src/lib/rules';
import type {
  AccountStatus,
  AnalyticsEventRecord,
  AnalyticsEventType,
  AnnouncementItem,
  BadgeAward,
  CalendarEvent,
  CmsEntries,
  EnrollmentRecord,
  LibraryBranch,
  MentoringSession,
  NewsletterPost,
  NotificationItem,
  PointsRedemption,
  PointsTransaction,
  QuestionRecord,
  SectionBackgroundMap,
  ServiceHourLog,
  StudentProgressRecord,
  StudentShowcase,
  StudentSurvey,
  TeamDocSourceType,
  TeamDocument,
  TimelineMilestone,
  UserAccount,
  UserRole,
} from './src/types/spark';

interface StoredUser extends UserAccount {
  passwordHash?: string;
}

interface SparkStore {
  cms: {
    entries: CmsEntries;
    updatedAt: string;
    updatedBy: string;
  };
  sectionBackgrounds: SectionBackgroundMap;
  timeline: TimelineMilestone[];
  devAuth: {
    email: string;
    claimedHash: string | null;
    claimedAt: string | null;
  };
  users: StoredUser[];
  sessions: MentoringSession[];
  serviceHours: ServiceHourLog[];
  students: StudentProgressRecord[];
  announcements: AnnouncementItem[];
  newsletterPosts: NewsletterPost[];
  documents: TeamDocument[];
  notifications: NotificationItem[];
  surveys: StudentSurvey[];
  showcases: StudentShowcase[];
  events: CalendarEvent[];
  badgeAwards: BadgeAward[];
  pointsTransactions: PointsTransaction[];
  pointsRedemptions: PointsRedemption[];
  enrollments: EnrollmentRecord[];
  questions: QuestionRecord[];
  analyticsEvents: AnalyticsEventRecord[];
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'spark-store.json');
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DEV_EMAIL = (process.env.SPARK_DEV_EMAIL || 'arohang6@gmail.com').trim().toLowerCase();
const ADMIN_GOOGLE_EMAILS = new Set([DEV_EMAIL, 'arohang6@gmail.com', 'partha.60601@gmail.com']);

const SEED_JOE_HASH =
  '2d17b25c7890f1e3d9ec760e548dbb71:19502b2cb57afd9373a878a48bf1aa608fcb5bae6d39816ba964434a6850ad7897ef5c24ba6f67ad95bb960b41b97a6baab622be8d627477355ac24d44da9ec2';
const SEED_JAKE_HASH =
  '46d66513d5ebbc8499b581254bee7a07:6236e4745b81898e785ee91b17ae1069b8a3379c66d852173d8d155f164399e9826bae8f6d88c4f20ad2cbafcdbb69a1c10bd4f41683e769921ff43493d6239c';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface TokenPayload {
  uid: string;
  email: string;
  role: UserRole;
  isDeveloper: boolean;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!timingSafeStringMatch(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function dispatchWelcomeEmail(
  toEmail: string,
  name: string,
  role: UserRole,
): Promise<{ status: 'sent' | 'queued-in-app'; subject: string; body: string }> {
  const letter = buildWelcomeLetter(name, role);
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.SPARK_FROM_EMAIL?.trim() || 'SPARK Labs <onboarding@resend.dev>';

  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          subject: letter.subject,
          text: letter.body,
        }),
      });
      if (resp.ok) {
        return { status: 'sent', ...letter };
      }
    } catch {
      // Fall back to in-app notification delivery
    }
  }
  return { status: 'queued-in-app', ...letter };
}

function createInitialStore(): SparkStore {
  const now = new Date().toISOString();
  const yesterday = new Date(Date.now() - 86400000).toISOString();
  const twoDaysAgo = new Date(Date.now() - 86400000 * 2).toISOString();

  return {
    cms: {
      entries: {},
      updatedAt: now,
      updatedBy: 'SPARK Labs',
    },
    sectionBackgrounds: {
      context: { presetId: 'grass-bottom', color1: '#22c55e', color2: '#15803d' },
    },
    timeline: [...DEFAULT_TIMELINE_MILESTONES],
    devAuth: {
      email: DEV_EMAIL,
      claimedHash: null,
      claimedAt: null,
    },
    users: [
      {
        id: 'dev-arohan',
        name: 'Arohan Gogoi',
        email: DEV_EMAIL,
        role: 'admin',
        branch: 'South Riding',
        status: 'active',
        authProvider: 'developer',
        points: 0,
        createdAt: twoDaysAgo,
        lastActiveAt: now,
      },
      {
        id: 'seed-ibrahim',
        name: 'Ibrahim Khan',
        email: 'ibrahim.khan@sparklabsvirginia.com',
        role: 'mentor',
        branch: 'South Riding',
        status: 'active',
        authProvider: 'email',
        points: 620,
        createdAt: twoDaysAgo,
        lastActiveAt: yesterday,
      },
      {
        id: 'mentor-joe',
        username: 'Joe',
        name: 'Joe',
        email: 'joe@sparklabsvirginia.com',
        role: 'mentor',
        branch: 'South Riding',
        status: 'active',
        authProvider: 'email',
        points: 540,
        passwordHash: SEED_JOE_HASH,
        createdAt: twoDaysAgo,
        lastActiveAt: now,
      },
      {
        id: 'student-jake',
        username: 'Jake',
        name: 'Jake',
        email: 'jake@sparklabsvirginia.com',
        role: 'student',
        branch: 'South Riding',
        status: 'active',
        authProvider: 'email',
        points: 350,
        passwordHash: SEED_JAKE_HASH,
        createdAt: twoDaysAgo,
        lastActiveAt: now,
      },
      {
        id: 'seed-aadarsh',
        name: 'Aadarsh Anand',
        email: 'aadarsh.anand@sparklabsvirginia.com',
        role: 'mentor',
        branch: 'Chantilly',
        status: 'active',
        authProvider: 'email',
        points: 480,
        createdAt: twoDaysAgo,
        lastActiveAt: yesterday,
      },
    ],
    sessions: [
      {
        id: 'sess-1',
        ownerId: 'dev-arohan',
        title: 'Fractions & Reading Comprehension',
        studentName: 'Maya R. (Gr 4)',
        branch: 'South Riding',
        date: '2027-01-23',
        timeSlot: '10:00 AM',
        subject: 'SOL Math + Reading',
        mentorName: 'Arohan Gogoi',
        enrolledCount: 1,
        capacity: 3,
        status: 'scheduled',
        notes: 'Binder setup and Virginia SOL word problems.',
        createdAt: twoDaysAgo,
      },
      {
        id: 'sess-1b',
        ownerId: 'dev-arohan',
        title: 'Pre-Algebra Word Problems',
        studentName: 'Lucas T. (Gr 7)',
        branch: 'South Riding',
        date: '2027-01-23',
        timeSlot: '11:00 AM',
        subject: 'Pre-Algebra',
        mentorName: 'Arohan Gogoi',
        enrolledCount: 1,
        capacity: 3,
        status: 'scheduled',
        notes: 'Stacked second session on kickoff day.',
        createdAt: twoDaysAgo,
      },
      {
        id: 'sess-2',
        ownerId: 'seed-ibrahim',
        title: 'Logic Puzzles & Scratch Lab',
        studentName: 'Amina K. (Gr 5)',
        branch: 'Sterling',
        date: '2027-01-30',
        timeSlot: '10:30 AM',
        subject: 'Logic & Scratch',
        mentorName: 'Ibrahim Khan',
        enrolledCount: 2,
        capacity: 4,
        status: 'scheduled',
        notes: 'Joint Freedom HS STEM Club activity.',
        createdAt: yesterday,
      },
      {
        id: 'sess-3',
        ownerId: 'seed-aadarsh',
        title: 'Middle School Study Clinic',
        studentName: 'Ethan P. (Gr 6)',
        branch: 'Chantilly',
        date: '2027-02-06',
        timeSlot: '10:00 AM',
        subject: 'Math & Study Habits',
        mentorName: 'Aadarsh Anand',
        enrolledCount: 1,
        capacity: 3,
        status: 'scheduled',
        notes: 'Q1 Freedom HS PTSA pantry drive begins.',
        createdAt: yesterday,
      },
    ],
    serviceHours: [
      {
        id: 'hrs-1',
        ownerId: 'seed-ibrahim',
        mentorName: 'Ibrahim Khan',
        date: '2027-01-11',
        hours: 3,
        branch: 'South Riding',
        activity: 'MSA & STEM Club Mentor Outreach & Auditions',
        status: 'verified',
        createdAt: yesterday,
      },
      {
        id: 'hrs-2',
        ownerId: 'seed-aadarsh',
        mentorName: 'Aadarsh Anand',
        date: '2027-01-16',
        hours: 2.5,
        branch: 'Chantilly',
        activity: 'Library Room Bookings & Study Binder Prep',
        status: 'verified',
        createdAt: yesterday,
      },
    ],
    students: [
      {
        id: 'stu-1',
        studentCode: 'SPARK-001',
        gradeBand: '3-5',
        branch: 'South Riding',
        readingWeek1: 64,
        readingCurrent: 78,
        mathWeek1: 60,
        mathCurrent: 76,
        mentorNote: 'Strong improvement on multi-step fraction word problems.',
        updatedAt: yesterday,
      },
      {
        id: 'stu-2',
        studentCode: 'SPARK-002',
        gradeBand: '6-8',
        branch: 'Sterling',
        readingWeek1: 62,
        readingCurrent: 74,
        mathWeek1: 58,
        mathCurrent: 72,
        mentorNote: 'Consistent binder organization and active questions at the table.',
        updatedAt: yesterday,
      },
      {
        id: 'stu-3',
        studentCode: 'SPARK-003',
        gradeBand: 'K-2',
        branch: 'Herndon',
        readingWeek1: 68,
        readingCurrent: 82,
        mathWeek1: 65,
        mathCurrent: 80,
        mentorNote: 'Reading aloud with steady confidence every session.',
        updatedAt: now,
      },
    ],
    announcements: [
      {
        id: 'ann-1',
        title: 'High School Mentor Auditions: Jan 7 – Jan 11',
        body: 'Bring a 10-minute K-8 teaching demo. No GPA cutoff — 14/20 passes.',
        category: 'Mentors',
        author: 'Arohan Gogoi',
        createdAt: twoDaysAgo,
      },
      {
        id: 'ann-2',
        title: 'Q1 Freedom HS PTSA Pantry Drive (Feb 6 – 19)',
        body: 'Arohan is coordinating our 50/50 PTSA fundraiser for Dulles South Food Pantry and Loudoun Hunger Relief.',
        category: 'PTSA Drive',
        author: 'Arohan Gogoi',
        createdAt: yesterday,
      },
    ],
    newsletterPosts: [
      {
        id: 'nl-1',
        section: 'briefings',
        title: 'Why Near-Peer Explanations Stick Better in K-8 Math',
        summary: 'Research digest on how high school mentors lower math anxiety and improve conceptual recall.',
        body: 'Studies on cross-age peer tutoring show elementary and middle school students ask up to twice as many clarifying questions when coached by a high schooler rather than in a large classroom. At SPARK Labs, mentors model thinking aloud step by step instead of jumping straight to answers.',
        tag: 'STEM Research',
        author: 'Arohan Gogoi',
        createdAt: twoDaysAgo,
      },
      {
        id: 'nl-2',
        section: 'briefings',
        title: 'Building Number Sense Without Memorization Drills',
        summary: 'Visual fraction bars and everyday estimation games help close Virginia SOL math gaps.',
        body: 'Pairing visual fraction models with 10-minute estimation warmups helps Grade 3–6 learners connect arithmetic rules to real-world measurements. Our mentors use simple graph paper and pencil visuals at every library table.',
        tag: 'Math Pedagogy',
        author: 'Arohan Gogoi',
        createdAt: yesterday,
      },
      {
        id: 'nl-3',
        section: 'updates',
        title: 'Cohort 1 Kickoff Set for January 23, 2027',
        summary: 'Library room requests are underway and mentor sign-ups are officially open.',
        body: 'Shoutout to Aadarsh for locking down our tracking sheet and room request calendar, and to Ibrahim for opening outreach with Freedom High School MSA and STEM Club! If you want to volunteer or join the board, head to Sign Up or Our Team.',
        tag: 'Launch Update',
        author: 'Arohan Gogoi',
        createdAt: now,
      },
    ],
    documents: [
      {
        id: 'doc-1',
        title: 'SPARK Plan & 2026–2027 Master Schedule',
        category: 'Planning',
        url: '/assets/aistudio/Planning_Document_34fd0a5a.pdf',
        content: 'Master schedule covering Getting Ready (Dec–Jan), Spring Pop-Ups & PTSA Fundraisers (Jan–May), and Summer/Fall restart. Note: dates are bound to adjust as library rooms confirm.',
        author: 'Arohan Gogoi',
        authorId: 'dev-arohan',
        updatedAt: twoDaysAgo,
      },
      {
        id: 'doc-2',
        title: 'Open-Table Youth Safety & LCPL Policy Checklist',
        category: 'Safety & Forms',
        content: '1. All mentoring happens in open public library tables.\n2. Zero private texting or DMs with K-8 students.\n3. Caregiver (13+) remains inside the library building for students age 9 and under.\n4. Log arrival and sign-out using anonymous student codes (SPARK-001).',
        author: 'Arohan Gogoi',
        authorId: 'dev-arohan',
        updatedAt: yesterday,
      },
      {
        id: 'doc-3',
        title: 'MSA & STEM Club Joint Workshop Ideas',
        category: 'PTSA & Outreach',
        content: 'Scratch games, binary bracelets, logic puzzles, and volunteer sign-up sheet links coordinated through Freedom HS MSA and STEM Club.',
        author: 'Ibrahim Khan',
        authorId: 'seed-ibrahim',
        updatedAt: now,
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        recipientId: 'mentors_and_devs',
        kind: 'broadcast',
        title: 'Welcome to the SPARK Mentor & Dev Hub',
        message: 'Check the Newsletter -> Documents tab for the 2026–2027 Master Schedule and LCPL Safety Checklist before January auditions.',
        readBy: [],
        createdAt: yesterday,
      },
    ],
    surveys: [
      {
        id: 'surv-1',
        studentLabel: 'SPARK-001 (Maya R.)',
        sessionTitle: 'Fractions & Reading Comprehension',
        date: '2027-01-23',
        mood: 'happy',
        improved: 'Visual fraction bars made comparing 3/4 and 5/8 click!',
        lacked: 'Still want more practice with two-step word problems.',
        submittedBy: 'Joe',
        createdAt: yesterday,
      },
    ],
    showcases: [...DEFAULT_SHOWCASES],
    events: [...DEFAULT_CALENDAR_EVENTS],
    badgeAwards: [
      {
        id: 'bwd-1',
        badgeId: 'stu-first-spark',
        badgeTrack: 'student',
        recipientKey: 'student-jake',
        recipientName: 'Jake',
        awardedBy: 'Joe',
        note: 'Great first session energy!',
        awardedAt: yesterday,
      },
      {
        id: 'bwd-1b',
        badgeId: 'stu-math-explorer',
        badgeTrack: 'student',
        recipientKey: 'student-jake',
        recipientName: 'Jake',
        awardedBy: 'Arohan Gogoi',
        note: 'Crushed multi-step fraction challenges.',
        awardedAt: now,
      },
      {
        id: 'bwd-2',
        badgeId: 'dev-rank-5',
        badgeTrack: 'developer',
        recipientKey: 'dev-arohan',
        recipientName: 'Arohan Gogoi',
        awardedBy: 'SPARK Labs',
        note: 'Founder & Lead Platform Architect',
        awardedAt: twoDaysAgo,
      },
    ],
    pointsTransactions: [
      {
        id: 'pts-1',
        userId: 'mentor-joe',
        userName: 'Joe',
        delta: 540,
        reason: 'Completed South Riding mentoring session (Happy survey)',
        category: 'session',
        awardedBy: 'SPARK System',
        createdAt: yesterday,
      },
      {
        id: 'pts-2',
        userId: 'student-jake',
        userName: 'Jake',
        delta: 100,
        reason: 'Attended Fractions & Reading session',
        category: 'session',
        awardedBy: 'Joe',
        createdAt: twoDaysAgo,
      },
      {
        id: 'pts-3',
        userId: 'student-jake',
        userName: 'Jake',
        delta: 250,
        reason: 'Completed Weekly Logic Challenge & Simulation bonus',
        category: 'challenge',
        awardedBy: 'Arohan Gogoi',
        createdAt: yesterday,
      },
    ],
    pointsRedemptions: [],
    enrollments: [],
    questions: [],
    analyticsEvents: [
      { id: 'ev-1', eventType: 'page_view', target: 'home', visitorId: 'seed-v1', createdAt: twoDaysAgo },
      { id: 'ev-2', eventType: 'page_view', target: 'team', visitorId: 'seed-v1', createdAt: twoDaysAgo },
      { id: 'ev-3', eventType: 'page_view', target: 'newsletter', visitorId: 'seed-v2', createdAt: yesterday },
      { id: 'ev-4', eventType: 'page_view', target: 'dashboard', visitorId: 'seed-v2', createdAt: yesterday },
    ],
  };
}

function loadStore(): SparkStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<SparkStore>;
      const base = createInitialStore();
      const users = Array.isArray(parsed.users) ? parsed.users : base.users;

      // Ensure Joe has the requested password hash & points
      const existingJoe = users.find((u) => u.id === 'mentor-joe' || (u.username || '').toLowerCase() === 'joe');
      if (!existingJoe) {
        const joe = base.users.find((u) => u.id === 'mentor-joe');
        if (joe) users.push(joe);
      } else {
        existingJoe.passwordHash = SEED_JOE_HASH;
        if (typeof existingJoe.points !== 'number') existingJoe.points = 540;
      }

      // Ensure student Jake exists with the requested password hash & points
      const existingJake = users.find((u) => u.id === 'student-jake' || (u.username || '').toLowerCase() === 'jake');
      if (!existingJake) {
        const jake = base.users.find((u) => u.id === 'student-jake');
        if (jake) users.push(jake);
      } else {
        existingJake.passwordHash = SEED_JAKE_HASH;
        if (typeof existingJake.points !== 'number') existingJake.points = 350;
      }

      for (const u of users) {
        if (typeof u.points !== 'number') u.points = u.role === 'admin' ? 0 : 100;
      }

      const rawShowcases = Array.isArray(parsed.showcases) ? parsed.showcases : base.showcases;
      const migratedShowcases: StudentShowcase[] = rawShowcases.map((s) => {
        const seedMatch = base.showcases.find((b) => b.id === s.id);
        const needsSeedMedia =
          seedMatch &&
          seedMatch.mediaUrl &&
          (!s.mediaUrl || s.mediaUrl === 'https://scratch.mit.edu/');
        return {
          ...s,
          track: s.track === 'mentor' ? 'mentor' : 'student',
          status: s.status || 'published',
          mediaUrl: needsSeedMedia ? seedMatch.mediaUrl : s.mediaUrl,
        };
      });
      if (!migratedShowcases.some((s) => s.track === 'mentor')) {
        const seedMentorShow = base.showcases.find((s) => s.track === 'mentor');
        if (seedMentorShow) migratedShowcases.push(seedMentorShow);
      }

      const loaded: SparkStore = {
        ...base,
        ...parsed,
        users,
        cms: { ...base.cms, ...(parsed.cms || {}) },
        sectionBackgrounds: { ...base.sectionBackgrounds, ...(parsed.sectionBackgrounds || {}) },
        timeline: Array.isArray(parsed.timeline) && parsed.timeline.length > 0 ? parsed.timeline : base.timeline,
        newsletterPosts: Array.isArray(parsed.newsletterPosts) ? parsed.newsletterPosts : base.newsletterPosts,
        documents: Array.isArray(parsed.documents) ? parsed.documents : base.documents,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : base.notifications,
        surveys: Array.isArray(parsed.surveys) ? parsed.surveys : base.surveys,
        showcases: migratedShowcases,
        events: Array.isArray(parsed.events) && parsed.events.length > 0 ? parsed.events : base.events,
        badgeAwards: Array.isArray(parsed.badgeAwards) ? parsed.badgeAwards : base.badgeAwards,
        pointsTransactions: Array.isArray(parsed.pointsTransactions)
          ? parsed.pointsTransactions
          : base.pointsTransactions,
        pointsRedemptions: Array.isArray(parsed.pointsRedemptions)
          ? parsed.pointsRedemptions
          : base.pointsRedemptions,
        devAuth: { ...base.devAuth, ...(parsed.devAuth || {}), email: DEV_EMAIL },
      };
      saveStore(loaded);
      return loaded;
    }
  } catch {
    // Fall back to fresh store
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(store: SparkStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

let store: SparkStore = loadStore();

function toPublicUser(u: StoredUser): UserAccount {
  const { passwordHash: _omit, ...pub } = u;
  return pub;
}

function getAuthFromReq(req: express.Request): TokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return verifyToken(token);
}

function requireAuth(req: express.Request, res: express.Response): TokenPayload | null {
  const auth = getAuthFromReq(req);
  if (!auth) {
    res.status(401).json({ error: 'Authentication required.' });
    return null;
  }
  const user = store.users.find((u) => u.id === auth.uid);
  if (!user || user.status === 'suspended') {
    res.status(403).json({ error: 'Account is inactive or suspended.' });
    return null;
  }
  return auth;
}

function requireMentorOrDeveloper(req: express.Request, res: express.Response): TokenPayload | null {
  const auth = requireAuth(req, res);
  if (!auth) return null;
  const user = store.users.find((u) => u.id === auth.uid);
  if (!auth.isDeveloper && user?.role !== 'admin' && user?.role !== 'mentor') {
    res.status(403).json({ error: 'Mentor or developer access required.' });
    return null;
  }
  return auth;
}

function requireDeveloper(req: express.Request, res: express.Response): TokenPayload | null {
  const auth = requireAuth(req, res);
  if (!auth) return null;
  const user = store.users.find((u) => u.id === auth.uid);
  if (!auth.isDeveloper && user?.role !== 'admin') {
    res.status(403).json({ error: 'Developer or administrator access required.' });
    return null;
  }
  return auth;
}

function pushNotification(notif: Omit<NotificationItem, 'id' | 'readBy' | 'createdAt'>): NotificationItem {
  const created: NotificationItem = {
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    ...notif,
    readBy: [],
    createdAt: new Date().toISOString(),
  };
  store.notifications.unshift(created);
  if (store.notifications.length > 150) {
    store.notifications = store.notifications.slice(0, 150);
  }
  return created;
}

function awardPoints(
  userId: string,
  delta: number,
  reason: string,
  category: PointsTransaction['category'],
  awardedBy: string,
): { user: StoredUser; transaction: PointsTransaction } | null {
  const target = store.users.find((u) => u.id === userId);
  if (!target) return null;
  const roundedDelta = Math.round(delta);
  target.points = Math.max(0, (Number(target.points) || 0) + roundedDelta);
  const tx: PointsTransaction = {
    id: `pts-${crypto.randomUUID().slice(0, 8)}`,
    userId: target.id,
    userName: target.name,
    delta: roundedDelta,
    reason: reason.slice(0, 220),
    category,
    awardedBy: awardedBy.slice(0, 80),
    createdAt: new Date().toISOString(),
  };
  store.pointsTransactions.unshift(tx);
  if (store.pointsTransactions.length > 300) {
    store.pointsTransactions = store.pointsTransactions.slice(0, 300);
  }
  if (roundedDelta > 0) {
    pushNotification({
      recipientId: target.id,
      kind: 'points',
      title: `+${roundedDelta} SPARK Points Earned!`,
      message: `${reason} · Total balance: ${target.points} pts.`,
    });
  }
  return { user: target, transaction: tx };
}

async function startServer() {
  const app = express();
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  app.use('/uploads', express.static(UPLOADS_DIR));
  app.use('/api/showcases/upload', express.json({ limit: '26mb' }));
  app.use(express.json({ limit: '1mb' }));

  // --- Public Section Backgrounds (Developer-Customizable) ---
  app.get('/api/section-backgrounds', (_req, res) => {
    res.json({ backgrounds: store.sectionBackgrounds });
  });

  app.put('/api/section-backgrounds', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const sectionId = String(req.body?.sectionId || '').trim();
    if (!/^[a-z0-9_-]{2,40}$/.test(sectionId)) {
      res.status(400).json({ error: 'Invalid section identifier.' });
      return;
    }
    const clean = sanitizeSectionBackground(req.body?.config);
    if (!clean) {
      res.status(400).json({ error: 'Invalid background preset or colors.' });
      return;
    }
    store.sectionBackgrounds[sectionId] = clean as SectionBackgroundMap[string];
    saveStore(store);
    res.json({ backgrounds: store.sectionBackgrounds });
  });

  // --- Public CMS ---
  app.get('/api/cms', (_req, res) => {
    res.json(store.cms);
  });

  app.put('/api/cms', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const rawEntries = req.body?.entries;
    if (!rawEntries || typeof rawEntries !== 'object' || Array.isArray(rawEntries)) {
      res.status(400).json({ error: 'Invalid CMS payload.' });
      return;
    }
    const clean = sanitizeCmsPatch(rawEntries as Record<string, unknown>);
    store.cms = {
      entries: { ...store.cms.entries, ...clean },
      updatedAt: new Date().toISOString(),
      updatedBy: dev.email,
    };
    saveStore(store);
    res.json(store.cms);
  });

  app.delete('/api/cms', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    store.cms = {
      entries: {},
      updatedAt: new Date().toISOString(),
      updatedBy: dev.email,
    };
    saveStore(store);
    res.json(store.cms);
  });

  // --- Public & Developer-Editable Timeline ---
  app.get('/api/timeline', (_req, res) => {
    res.json({ milestones: store.timeline });
  });

  app.put('/api/timeline', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const clean = sanitizeTimelineList(req.body?.milestones);
    if (!clean) {
      res.status(400).json({ error: 'Provide at least one valid timeline milestone.' });
      return;
    }
    store.timeline = clean;
    saveStore(store);
    res.json({ milestones: store.timeline });
  });

  // --- Newsletter (Public STEM Briefings & Updates) ---
  app.get('/api/newsletter', (_req, res) => {
    res.json({ posts: store.newsletterPosts });
  });

  app.post('/api/newsletter', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const user = store.users.find((u) => u.id === dev.uid);
    const section = req.body?.section === 'updates' ? 'updates' : 'briefings';
    const title = String(req.body?.title || '').trim();
    const summary = String(req.body?.summary || '').trim();
    const body = String(req.body?.body || '').trim();
    const tag = String(req.body?.tag || (section === 'briefings' ? 'STEM Research' : 'Update')).trim();

    if (title.length < 3 || body.length < 10) {
      res.status(400).json({ error: 'Title (3+ chars) and article body (10+ chars) are required.' });
      return;
    }

    const post: NewsletterPost = {
      id: `nl-${crypto.randomUUID().slice(0, 8)}`,
      section,
      title: title.slice(0, 140),
      summary: (summary || body.slice(0, 140)).slice(0, 260),
      body: body.slice(0, 4000),
      tag: tag.slice(0, 40),
      author: user?.name || dev.email,
      createdAt: new Date().toISOString(),
    };
    store.newsletterPosts.unshift(post);
    pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'newsletter',
      title: `New ${section === 'briefings' ? 'STEM Briefing' : 'Update'}: ${post.title}`,
      message: post.summary,
    });
    saveStore(store);
    res.status(201).json(post);
  });

  app.delete('/api/newsletter/:id', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const before = store.newsletterPosts.length;
    store.newsletterPosts = store.newsletterPosts.filter((p) => p.id !== req.params.id);
    if (store.newsletterPosts.length === before) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    saveStore(store);
    res.json({ deleted: true });
  });

  // --- Shared Documents Vault (Developers & Mentors) ---
  app.get('/api/docs', (req, res) => {
    const auth = requireMentorOrDeveloper(req, res);
    if (!auth) return;
    res.json({ documents: store.documents });
  });

  app.post('/api/docs', (req, res) => {
    const auth = requireMentorOrDeveloper(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const title = String(req.body?.title || '').trim();
    const category = String(req.body?.category || 'Planning') as TeamDocument['category'];
    const sourceType = String(req.body?.sourceType || 'note') as TeamDocSourceType;
    const url = String(req.body?.url || '').trim();
    const content = String(req.body?.content || '').trim();

    if (title.length < 3) {
      res.status(400).json({ error: 'Document title is required (3+ characters).' });
      return;
    }
    if (url && !url.startsWith('/') && !isSafeHttpUrl(url)) {
      res.status(400).json({ error: 'Document link must start with https:// or http://.' });
      return;
    }
    if (!url && content.length < 5) {
      res.status(400).json({ error: 'Add document notes or a Google Drive / Docs link.' });
      return;
    }

    const allowedCats: TeamDocument['category'][] = ['Planning', 'Curriculum', 'Safety & Forms', 'PTSA & Outreach'];
    const allowedSources: TeamDocSourceType[] = ['google-doc', 'google-drive', 'pdf-link', 'note'];
    const doc: TeamDocument = {
      id: `doc-${crypto.randomUUID().slice(0, 8)}`,
      title: title.slice(0, 140),
      category: allowedCats.includes(category) ? category : 'Planning',
      sourceType: allowedSources.includes(sourceType) ? sourceType : url.includes('docs.google.com') ? 'google-doc' : url.includes('drive.google.com') ? 'google-drive' : 'note',
      url: url ? url.slice(0, 400) : undefined,
      content: content.slice(0, 5000),
      author: user.name,
      authorId: user.id,
      updatedAt: new Date().toISOString(),
    };
    store.documents.unshift(doc);
    pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'document',
      title: `Shared Doc Added: ${doc.title}`,
      message: `${user.name} saved "${doc.title}" under ${doc.category}.`,
    });
    saveStore(store);
    res.status(201).json(doc);
  });

  app.put('/api/docs/:id', (req, res) => {
    const auth = requireMentorOrDeveloper(req, res);
    if (!auth) return;
    const doc = store.documents.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    const title = String(req.body?.title ?? doc.title).trim();
    const category = String(req.body?.category ?? doc.category) as TeamDocument['category'];
    const sourceType = String(req.body?.sourceType ?? doc.sourceType ?? 'note') as TeamDocSourceType;
    const url = String(req.body?.url ?? doc.url ?? '').trim();
    const content = String(req.body?.content ?? doc.content).trim();

    if (title.length < 3) {
      res.status(400).json({ error: 'Document title must be at least 3 characters.' });
      return;
    }
    if (url && !url.startsWith('/') && !isSafeHttpUrl(url)) {
      res.status(400).json({ error: 'Document link must start with https:// or http://.' });
      return;
    }

    const allowedCats: TeamDocument['category'][] = ['Planning', 'Curriculum', 'Safety & Forms', 'PTSA & Outreach'];
    const allowedSources: TeamDocSourceType[] = ['google-doc', 'google-drive', 'pdf-link', 'note'];
    doc.title = title.slice(0, 140);
    doc.category = allowedCats.includes(category) ? category : doc.category;
    doc.sourceType = allowedSources.includes(sourceType) ? sourceType : doc.sourceType;
    doc.url = url ? url.slice(0, 400) : undefined;
    doc.content = content.slice(0, 5000);
    doc.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json(doc);
  });

  app.delete('/api/docs/:id', (req, res) => {
    const auth = requireMentorOrDeveloper(req, res);
    if (!auth) return;
    const doc = store.documents.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    if (doc.authorId !== auth.uid && !auth.isDeveloper && auth.role !== 'admin') {
      res.status(403).json({ error: 'Only the author or developer can delete this document.' });
      return;
    }
    store.documents = store.documents.filter((d) => d.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  // --- Notifications (Developers & Mentors + Personal Welcome Letters) ---
  app.get('/api/notifications', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid);
    const isStaff = auth.isDeveloper || user?.role === 'admin' || user?.role === 'mentor';
    const items = store.notifications.filter(
      (n) => n.recipientId === auth.uid || (isStaff && n.recipientId === 'mentors_and_devs'),
    );
    const unreadCount = items.filter((n) => !n.readBy.includes(auth.uid)).length;
    res.json({ notifications: items, unreadCount });
  });

  app.patch('/api/notifications/:id/read', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const item = store.notifications.find((n) => n.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    if (!item.readBy.includes(auth.uid)) {
      item.readBy.push(auth.uid);
      saveStore(store);
    }
    res.json(item);
  });

  app.post('/api/notifications/read-all', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid);
    const isStaff = auth.isDeveloper || user?.role === 'admin' || user?.role === 'mentor';
    for (const n of store.notifications) {
      if (n.recipientId === auth.uid || (isStaff && n.recipientId === 'mentors_and_devs')) {
        if (!n.readBy.includes(auth.uid)) n.readBy.push(auth.uid);
      }
    }
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/notifications/broadcast', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const title = String(req.body?.title || '').trim();
    const message = String(req.body?.message || '').trim();
    if (title.length < 3 || message.length < 5) {
      res.status(400).json({ error: 'Notification title and message are required.' });
      return;
    }
    const created = pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'broadcast',
      title: title.slice(0, 120),
      message: message.slice(0, 800),
    });
    saveStore(store);
    res.status(201).json(created);
  });

  // --- Auth & Developer Setup ---
  app.get('/api/auth/dev-status', (_req, res) => {
    const envConfigured = Boolean(process.env.SPARK_DEV_PASSWORD && process.env.SPARK_DEV_PASSWORD.trim().length > 0);
    const claimed = Boolean(store.devAuth.claimedHash);
    res.json({
      devEmail: DEV_EMAIL,
      configured: envConfigured || claimed,
      needsFirstRunClaim: !envConfigured && !claimed,
    });
  });

  app.post('/api/auth/dev-claim', async (req, res) => {
    const envConfigured = Boolean(process.env.SPARK_DEV_PASSWORD && process.env.SPARK_DEV_PASSWORD.trim().length > 0);
    if (envConfigured || store.devAuth.claimedHash) {
      res.status(409).json({ error: 'Developer password is already configured.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (email !== DEV_EMAIL) {
      res.status(400).json({ error: `Developer setup must use ${DEV_EMAIL}.` });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Developer password must be at least 8 characters.' });
      return;
    }

    store.devAuth.claimedHash = hashPassword(password);
    store.devAuth.claimedAt = new Date().toISOString();
    let devUser = store.users.find((u) => u.email.toLowerCase() === DEV_EMAIL);
    if (!devUser) {
      devUser = {
        id: 'dev-arohan',
        name: 'Arohan Gogoi',
        email: DEV_EMAIL,
        role: 'admin',
        branch: 'South Riding',
        status: 'active',
        authProvider: 'developer',
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      };
      store.users.unshift(devUser);
    } else {
      devUser.role = 'admin';
      devUser.status = 'active';
      devUser.lastActiveAt = new Date().toISOString();
    }

    const welcome = await dispatchWelcomeEmail(devUser.email, devUser.name, 'admin');
    pushNotification({
      recipientId: devUser.id,
      kind: 'welcome',
      title: welcome.subject,
      message: welcome.body,
      emailStatus: welcome.status,
    });
    saveStore(store);

    const token = signToken({
      uid: devUser.id,
      email: devUser.email,
      role: 'admin',
      isDeveloper: true,
    });
    res.json({ token, user: toPublicUser(devUser), isDeveloper: true, welcomeStatus: welcome.status });
  });

  app.post('/api/auth/dev-login', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (email !== DEV_EMAIL) {
      res.status(401).json({ error: 'Invalid developer email or password.' });
      return;
    }

    const envPass = process.env.SPARK_DEV_PASSWORD?.trim();
    let valid = false;
    if (envPass) {
      valid = timingSafeStringMatch(password, envPass);
    } else if (store.devAuth.claimedHash) {
      valid = verifyPassword(password, store.devAuth.claimedHash);
    } else {
      res.status(409).json({ error: 'Developer password has not been claimed yet. Complete first-run setup.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid developer email or password.' });
      return;
    }

    let devUser = store.users.find((u) => u.email.toLowerCase() === DEV_EMAIL);
    if (!devUser) {
      devUser = {
        id: 'dev-arohan',
        name: 'Arohan Gogoi',
        email: DEV_EMAIL,
        role: 'admin',
        branch: 'South Riding',
        status: 'active',
        authProvider: 'developer',
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      };
      store.users.unshift(devUser);
    } else {
      devUser.lastActiveAt = new Date().toISOString();
    }
    saveStore(store);

    const token = signToken({
      uid: devUser.id,
      email: devUser.email,
      role: 'admin',
      isDeveloper: true,
    });
    res.json({ token, user: toPublicUser(devUser), isDeveloper: true });
  });

  app.post('/api/auth/register', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const role = String(req.body?.role || 'mentor') as UserRole;
    const branch = String(req.body?.branch || 'South Riding') as LibraryBranch;

    const err = validateRegistrationInput({ name, email, password, role });
    if (err) {
      res.status(400).json({ error: err });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const now = new Date().toISOString();
    const newUser: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 10)}`,
      name: name.slice(0, 120),
      email,
      role: role === 'admin' ? 'mentor' : role,
      branch: ['South Riding', 'Sterling', 'Chantilly', 'Herndon'].includes(branch) ? branch : 'South Riding',
      status: 'active',
      authProvider: 'email',
      points: 50,
      passwordHash: hashPassword(password),
      createdAt: now,
      lastActiveAt: now,
    };
    store.users.unshift(newUser);
    store.analyticsEvents.push({
      id: `ev-${crypto.randomUUID().slice(0, 8)}`,
      eventType: 'account_created',
      target: newUser.role,
      visitorId: newUser.id,
      createdAt: now,
    });

    const welcome = await dispatchWelcomeEmail(newUser.email, newUser.name, newUser.role);
    pushNotification({
      recipientId: newUser.id,
      kind: 'welcome',
      title: welcome.subject,
      message: welcome.body,
      emailStatus: welcome.status,
    });
    pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'enrollment',
      title: `New ${newUser.role} account: ${newUser.name}`,
      message: `${newUser.name} (${newUser.email}) joined SPARK Labs at ${newUser.branch}.`,
    });
    saveStore(store);

    const token = signToken({
      uid: newUser.id,
      email: newUser.email,
      role: newUser.role,
      isDeveloper: false,
    });
    res.status(201).json({
      token,
      user: toPublicUser(newUser),
      isDeveloper: false,
      welcomeStatus: welcome.status,
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const identifier = String(req.body?.email || req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!identifier || !password) {
      res.status(400).json({ error: 'Enter your email or username and password.' });
      return;
    }

    if (identifier === DEV_EMAIL) {
      const envPass = process.env.SPARK_DEV_PASSWORD?.trim();
      const devValid = envPass
        ? timingSafeStringMatch(password, envPass)
        : store.devAuth.claimedHash
          ? verifyPassword(password, store.devAuth.claimedHash)
          : false;
      if (devValid) {
        const devUser = store.users.find((u) => u.email.toLowerCase() === DEV_EMAIL);
        if (devUser) {
          devUser.lastActiveAt = new Date().toISOString();
          const welcome = await dispatchWelcomeEmail(devUser.email, devUser.name, 'admin');
          if (!store.notifications.some((n) => n.recipientId === devUser.id && n.kind === 'welcome')) {
            pushNotification({
              recipientId: devUser.id,
              kind: 'welcome',
              title: welcome.subject,
              message: welcome.body,
              emailStatus: welcome.status,
            });
          }
          saveStore(store);
          const token = signToken({
            uid: devUser.id,
            email: devUser.email,
            role: 'admin',
            isDeveloper: true,
          });
          res.json({ token, user: toPublicUser(devUser), isDeveloper: true, welcomeStatus: welcome.status });
          return;
        }
      }
    }

    const user = store.users.find(
      (u) =>
        u.email.toLowerCase() === identifier ||
        (u.username && u.username.toLowerCase() === identifier),
    );
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid username/email or password.' });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'This account has been suspended by an administrator.' });
      return;
    }
    user.lastActiveAt = new Date().toISOString();

    const welcome = await dispatchWelcomeEmail(user.email, user.name, user.role);
    if (!store.notifications.some((n) => n.recipientId === user.id && n.kind === 'welcome')) {
      pushNotification({
        recipientId: user.id,
        kind: 'welcome',
        title: welcome.subject,
        message: welcome.body,
        emailStatus: welcome.status,
      });
    }
    saveStore(store);

    const isDev = user.role === 'admin';
    const token = signToken({
      uid: user.id,
      email: user.email,
      role: user.role,
      isDeveloper: isDev,
    });
    res.json({ token, user: toPublicUser(user), isDeveloper: isDev, welcomeStatus: welcome.status });
  });

  app.post('/api/auth/google-sync', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const name = String(req.body?.name || '').trim();
    const firebaseUid = String(req.body?.uid || '').trim();
    if (!validateEmail(email) || !firebaseUid) {
      res.status(400).json({ error: 'Valid Google profile required.' });
      return;
    }
    const now = new Date().toISOString();
    let user = store.users.find((u) => u.email.toLowerCase() === email);
    const isAdminEmail = ADMIN_GOOGLE_EMAILS.has(email);
    const isNew = !user;
    if (!user) {
      user = {
        id: `ggl-${firebaseUid.slice(0, 12)}`,
        name: (name || email.split('@')[0]).slice(0, 120),
        email,
        role: isAdminEmail ? 'admin' : 'mentor',
        branch: 'South Riding',
        status: 'active',
        authProvider: 'google',
        createdAt: now,
        lastActiveAt: now,
      };
      store.users.unshift(user);
      store.analyticsEvents.push({
        id: `ev-${crypto.randomUUID().slice(0, 8)}`,
        eventType: 'account_created',
        target: 'google',
        visitorId: user.id,
        createdAt: now,
      });
    } else {
      user.lastActiveAt = now;
      if (isAdminEmail) user.role = 'admin';
    }

    const welcome = await dispatchWelcomeEmail(user.email, user.name, user.role);
    if (isNew || !store.notifications.some((n) => n.recipientId === user!.id && n.kind === 'welcome')) {
      pushNotification({
        recipientId: user.id,
        kind: 'welcome',
        title: welcome.subject,
        message: welcome.body,
        emailStatus: welcome.status,
      });
    }
    saveStore(store);

    const isDeveloper = user.role === 'admin';
    const token = signToken({
      uid: user.id,
      email: user.email,
      role: user.role,
      isDeveloper,
    });
    res.json({ token, user: toPublicUser(user), isDeveloper, welcomeStatus: welcome.status });
  });

  app.get('/api/auth/me', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: toPublicUser(user), isDeveloper: auth.isDeveloper || user.role === 'admin' });
  });

  // --- Dashboard API ---
  app.get('/api/dashboard/overview', (req, res) => {
    const auth = getAuthFromReq(req);
    const sessions = store.sessions;
    const announcements = store.announcements;
    const students = store.students;
    const serviceHours = auth
      ? auth.isDeveloper || auth.role === 'admin'
        ? store.serviceHours
        : store.serviceHours.filter((h) => h.ownerId === auth.uid || h.status === 'verified')
      : store.serviceHours.slice(0, 2);

    res.json({
      sessions,
      serviceHours,
      students,
      announcements,
    });
  });

  app.post('/api/dashboard/sessions', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const title = String(req.body?.title || '').trim();
    const studentName = String(req.body?.studentName || '').trim().slice(0, 80);
    const branch = String(req.body?.branch || 'South Riding') as LibraryBranch;
    const date = String(req.body?.date || '').trim();
    const timeSlot = String(req.body?.timeSlot || '10:00 AM').trim();
    const subject = String(req.body?.subject || '').trim();
    const capacity = Math.max(1, Math.min(30, Number(req.body?.capacity) || 3));
    const notes = String(req.body?.notes || '').trim().slice(0, 400);

    const err = validateSessionInput({ title, branch, date, timeSlot, subject });
    if (err) {
      res.status(400).json({ error: err });
      return;
    }

    const now = new Date().toISOString();
    const created: MentoringSession = {
      id: `sess-${crypto.randomUUID().slice(0, 8)}`,
      ownerId: user.id,
      title: title.slice(0, 140),
      studentName: studentName || undefined,
      branch,
      date: date.slice(0, 32),
      timeSlot: timeSlot.slice(0, 32),
      subject: subject.slice(0, 80),
      mentorName: user.name,
      enrolledCount: 1,
      capacity,
      status: 'scheduled',
      notes,
      createdAt: now,
    };
    store.sessions.unshift(created);
    store.analyticsEvents.push({
      id: `ev-${crypto.randomUUID().slice(0, 8)}`,
      eventType: 'session_created',
      target: branch,
      visitorId: user.id,
      createdAt: now,
    });
    pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'session',
      title: `Session Scheduled: ${studentName || created.title}`,
      message: `${user.name} scheduled ${created.title} on ${created.date} (${created.timeSlot}) at ${branch}.`,
    });
    saveStore(store);
    res.status(201).json(created);
  });

  app.patch('/api/dashboard/sessions/:id', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const item = store.sessions.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    if (item.ownerId !== auth.uid && !auth.isDeveloper && auth.role !== 'admin') {
      res.status(403).json({ error: 'Only the session creator or an admin can update this session.' });
      return;
    }
    const nextStatus = req.body?.status;
    let mentorPointsEarned = 0;
    if (nextStatus && ['scheduled', 'completed', 'cancelled'].includes(nextStatus)) {
      item.status = nextStatus;
      if (nextStatus === 'completed' && !item.pointsAwarded) {
        item.pointsAwarded = true;
        // Award 300-600 randomized points to mentor weighted by latest student survey mood
        const matchingSurvey = store.surveys.find(
          (sv) =>
            sv.date === item.date ||
            (item.studentName && sv.studentLabel.toLowerCase().includes(item.studentName.toLowerCase().split(' ')[0])),
        );
        const mentorUser = store.users.find(
          (u) => u.id === item.ownerId || u.name.toLowerCase() === item.mentorName.toLowerCase(),
        );
        if (mentorUser && mentorUser.role !== 'admin') {
          mentorPointsEarned = computeMentorSessionPoints(matchingSurvey?.mood);
          awardPoints(
            mentorUser.id,
            mentorPointsEarned,
            `Completed mentoring session "${item.title}" (${matchingSurvey ? `${matchingSurvey.mood} survey` : 'standard rating'})`,
            'session',
            'SPARK System',
          );
        }
        // Award +100 pts to matching student account if found
        if (item.studentName) {
          const firstToken = item.studentName.toLowerCase().split(' ')[0];
          const studentUser = store.users.find(
            (u) =>
              u.role === 'student' &&
              (u.name.toLowerCase().includes(firstToken) || (u.username || '').toLowerCase() === firstToken),
          );
          if (studentUser) {
            awardPoints(
              studentUser.id,
              100,
              `Completed mentoring session "${item.title}"`,
              'session',
              item.mentorName,
            );
          }
        }
      }
    }
    saveStore(store);
    res.json({ ...item, mentorPointsEarned });
  });

  app.post('/api/dashboard/hours', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const date = String(req.body?.date || '').trim();
    const hours = Number(req.body?.hours);
    const branch = String(req.body?.branch || 'South Riding') as LibraryBranch;
    const activity = String(req.body?.activity || '').trim();

    const err = validateServiceHourInput({ date, hours, branch, activity });
    if (err) {
      res.status(400).json({ error: err });
      return;
    }

    const log: ServiceHourLog = {
      id: `hrs-${crypto.randomUUID().slice(0, 8)}`,
      ownerId: user.id,
      mentorName: user.name,
      date: date.slice(0, 32),
      hours: Math.round(hours * 10) / 10,
      branch,
      activity: activity.slice(0, 160),
      status: auth.isDeveloper ? 'verified' : 'pending',
      createdAt: new Date().toISOString(),
    };
    store.serviceHours.unshift(log);
    saveStore(store);
    res.status(201).json(log);
  });

  app.patch('/api/dashboard/hours/:id', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const log = store.serviceHours.find((h) => h.id === req.params.id);
    if (!log) {
      res.status(404).json({ error: 'Service hour log not found.' });
      return;
    }
    const nextStatus = req.body?.status;
    if (nextStatus === 'verified' || nextStatus === 'pending') {
      log.status = nextStatus;
    }
    saveStore(store);
    res.json(log);
  });

  app.post('/api/dashboard/students', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const studentCode = String(req.body?.studentCode || '').trim().toUpperCase().slice(0, 24);
    const gradeBand = String(req.body?.gradeBand || '3-5') as 'K-2' | '3-5' | '6-8';
    const branch = String(req.body?.branch || 'South Riding') as LibraryBranch;
    const readingWeek1 = Math.max(0, Math.min(100, Number(req.body?.readingWeek1) || 60));
    const readingCurrent = Math.max(0, Math.min(100, Number(req.body?.readingCurrent) || readingWeek1));
    const mathWeek1 = Math.max(0, Math.min(100, Number(req.body?.mathWeek1) || 60));
    const mathCurrent = Math.max(0, Math.min(100, Number(req.body?.mathCurrent) || mathWeek1));
    const mentorNote = String(req.body?.mentorNote || '').trim().slice(0, 300);

    if (!studentCode || !/^SPARK-\d{3,}$/.test(studentCode)) {
      res.status(400).json({ error: 'Use an anonymous student code like SPARK-004.' });
      return;
    }
    const record: StudentProgressRecord = {
      id: `stu-${crypto.randomUUID().slice(0, 8)}`,
      studentCode,
      gradeBand: ['K-2', '3-5', '6-8'].includes(gradeBand) ? gradeBand : '3-5',
      branch: ['South Riding', 'Sterling', 'Chantilly', 'Herndon'].includes(branch) ? branch : 'South Riding',
      readingWeek1,
      readingCurrent,
      mathWeek1,
      mathCurrent,
      mentorNote,
      updatedAt: new Date().toISOString(),
    };
    store.students.unshift(record);
    saveStore(store);
    res.status(201).json(record);
  });

  app.post('/api/dashboard/announcements', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const user = store.users.find((u) => u.id === dev.uid);
    const title = String(req.body?.title || '').trim();
    const body = String(req.body?.body || '').trim();
    const category = String(req.body?.category || 'Schedule') as AnnouncementItem['category'];
    if (title.length < 3 || body.length < 5) {
      res.status(400).json({ error: 'Announcement title and message are required.' });
      return;
    }
    const item: AnnouncementItem = {
      id: `ann-${crypto.randomUUID().slice(0, 8)}`,
      title: title.slice(0, 140),
      body: body.slice(0, 600),
      category: ['Schedule', 'PTSA Drive', 'Mentors', 'Community'].includes(category) ? category : 'Schedule',
      author: user?.name || dev.email,
      createdAt: new Date().toISOString(),
    };
    store.announcements.unshift(item);
    saveStore(store);
    res.status(201).json(item);
  });

  // --- Public Enrollments, Questions & Analytics ---
  app.post('/api/enrollments', (req, res) => {
    const roleType = String(req.body?.roleType || 'k8-student') as EnrollmentRecord['roleType'];
    const fullName = String(req.body?.fullName || '').trim();
    const contact = String(req.body?.contact || '').trim();
    const gradeBand = String(req.body?.gradeBand || '').trim().slice(0, 64);
    const branch = String(req.body?.branch || '').trim().slice(0, 64);
    const notes = String(req.body?.notes || '').trim().slice(0, 800);

    const err = validateEnrollmentInput({ roleType, fullName, contact });
    if (err) {
      res.status(400).json({ error: err });
      return;
    }
    const now = new Date().toISOString();
    const record: EnrollmentRecord = {
      id: `enr-${crypto.randomUUID().slice(0, 8)}`,
      roleType,
      fullName: fullName.slice(0, 120),
      contact: contact.slice(0, 160),
      gradeBand,
      branch,
      notes,
      status: 'submitted',
      createdAt: now,
    };
    store.enrollments.unshift(record);
    store.analyticsEvents.push({
      id: `ev-${crypto.randomUUID().slice(0, 8)}`,
      eventType: 'signup',
      target: roleType,
      visitorId: String(req.body?.visitorId || 'web-visitor').slice(0, 64),
      createdAt: now,
    });
    pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'enrollment',
      title: `New ${roleType} submission: ${record.fullName}`,
      message: `${record.fullName} (${record.contact}) signed up for ${record.branch || 'SPARK Labs'}.`,
    });
    saveStore(store);
    res.status(201).json(record);
  });

  app.post('/api/questions', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim();
    const topic = String(req.body?.topic || 'General').trim().slice(0, 120);
    const question = String(req.body?.question || '').trim();

    const err = validateQuestionInput({ name, email, question });
    if (err) {
      res.status(400).json({ error: err });
      return;
    }
    const now = new Date().toISOString();
    const record: QuestionRecord = {
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      name: name.slice(0, 120),
      email: email.slice(0, 160),
      topic,
      question: question.slice(0, 1200),
      status: 'open',
      createdAt: now,
    };
    store.questions.unshift(record);
    store.analyticsEvents.push({
      id: `ev-${crypto.randomUUID().slice(0, 8)}`,
      eventType: 'question',
      target: topic,
      visitorId: String(req.body?.visitorId || 'web-visitor').slice(0, 64),
      createdAt: now,
    });
    pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'question',
      title: `New Question from ${record.name}`,
      message: `[${record.topic}] ${record.question} (Reply: ${record.email})`,
    });
    saveStore(store);
    res.status(201).json(record);
  });

  // --- Points & Shop API ---
  app.get('/api/points/me', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const points = Number(user.points) || 0;
    const history = store.pointsTransactions.filter((t) => t.userId === user.id).slice(0, 40);
    const redemptions = store.pointsRedemptions.filter((r) => r.userId === user.id);
    res.json({
      points,
      levelInfo: computeLevelProgress(points),
      history,
      transactions: history,
      redemptions,
    });
  });

  app.post('/api/points/redeem', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    if (auth.isDeveloper || user.role === 'admin') {
      res.status(400).json({ error: 'Developer accounts use Rank Badges instead of Points Shop rewards.' });
      return;
    }
    const rewardId = String(req.body?.rewardId || '').trim();
    const reward = POINTS_SHOP_REWARDS.find((r) => r.id === rewardId);
    if (!reward) {
      res.status(404).json({ error: 'Reward not found in Points Shop.' });
      return;
    }
    const currentPoints = Number(user.points) || 0;
    if (currentPoints < reward.cost) {
      res.status(400).json({
        error: `You need ${reward.cost - currentPoints} more points to redeem "${reward.title}".`,
      });
      return;
    }
    awardPoints(user.id, -reward.cost, `Redeemed "${reward.title}" from Points Shop`, 'shop', user.name);
    const redemption: PointsRedemption = {
      id: `red-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      userName: user.name,
      rewardId: reward.id,
      rewardTitle: reward.title,
      cost: reward.cost,
      status: 'requested',
      createdAt: new Date().toISOString(),
    };
    store.pointsRedemptions.unshift(redemption);
    pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'points',
      title: `Points Shop Redemption: ${user.name}`,
      message: `${user.name} redeemed "${reward.title}" for ${reward.cost} pts.`,
    });
    saveStore(store);
    const remaining = Number(user.points) || 0;
    res.status(201).json({
      points: remaining,
      remainingPoints: remaining,
      levelInfo: computeLevelProgress(remaining),
      redemption,
    });
  });

  app.post('/api/admin/points', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const devUser = store.users.find((u) => u.id === dev.uid);
    const userId = String(req.body?.userId || '').trim();
    const delta = Number(req.body?.delta);
    const reason = String(req.body?.reason || '').trim();
    const category = (['session', 'showcase', 'challenge', 'simulation', 'admin'].includes(req.body?.category)
      ? req.body.category
      : 'admin') as PointsTransaction['category'];

    if (!userId || !Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 5000) {
      res.status(400).json({ error: 'Choose an account and enter a valid point adjustment (-5000 to +5000).' });
      return;
    }
    if (reason.length < 3) {
      res.status(400).json({ error: 'Provide a short reason for this point update.' });
      return;
    }
    const result = awardPoints(userId, delta, reason, category, devUser?.name || dev.email);
    if (!result) {
      res.status(404).json({ error: 'Target account not found.' });
      return;
    }
    saveStore(store);
    res.status(201).json({
      user: toPublicUser(result.user),
      transaction: result.transaction,
    });
  });

  // --- Student & Mentor Showcases (2-Stage Approval + Safe Video File Upload) ---
  app.post('/api/showcases/upload', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const isStaff = auth.isDeveloper || user.role === 'admin' || user.role === 'mentor';
    if (!isStaff && !canStudentSubmitShowcase(user.points)) {
      res.status(403).json({ error: 'Students need at least 250 points to upload showcase videos.' });
      return;
    }

    const mimeType = String(req.body?.mimeType || '').toLowerCase();
    const dataBase64 = String(req.body?.dataBase64 || '');
    const extMap: Record<string, string> = {
      'video/mp4': '.mp4',
      'video/webm': '.webm',
      'video/quicktime': '.mov',
    };
    const ext = extMap[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Upload an MP4, WebM, or MOV video file.' });
      return;
    }
    const cleanB64 = dataBase64.includes(',') ? dataBase64.split(',').pop() || '' : dataBase64;
    if (!cleanB64) {
      res.status(400).json({ error: 'Video file data is empty.' });
      return;
    }
    const buf = Buffer.from(cleanB64, 'base64');
    if (buf.length === 0 || buf.length > 18 * 1024 * 1024) {
      res.status(400).json({ error: 'Video file must be under 18 MB.' });
      return;
    }
    const fileName = `showcase-${crypto.randomUUID().slice(0, 12)}${ext}`;
    const resolvedPath = path.resolve(UPLOADS_DIR, fileName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(resolvedPath, buf);
    res.status(201).json({ url: `/uploads/${fileName}` });
  });

  app.get('/api/showcases', (req, res) => {
    const auth = getAuthFromReq(req);
    const user = auth ? store.users.find((u) => u.id === auth.uid) : null;
    const isDev = Boolean(auth?.isDeveloper || user?.role === 'admin');
    const isMentor = user?.role === 'mentor';

    const visible = store.showcases.filter((s) => {
      if (s.status === 'published') return true;
      if (isDev) return true;
      if (isMentor && (s.status === 'pending_mentor' || s.status === 'pending_developer' || s.creatorId === user?.id)) {
        return true;
      }
      if (user && s.creatorId === user.id) return true;
      return false;
    });
    res.json({ showcases: visible });
  });

  app.post('/api/showcases', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const isDev = auth.isDeveloper || user.role === 'admin';
    const isMentor = user.role === 'mentor';
    const requestedTrack = req.body?.track === 'mentor' ? 'mentor' : 'student';

    if (requestedTrack === 'mentor' && !isMentor && !isDev) {
      res.status(403).json({ error: 'Only mentors and developers can post to the Mentor Showcase.' });
      return;
    }
    if (!isDev && !isMentor && !canStudentSubmitShowcase(user.points)) {
      res.status(403).json({
        error: `Earn at least 250 points to submit to Student Showcases (you have ${user.points || 0} pts).`,
      });
      return;
    }

    const title = String(req.body?.title || '').trim();
    const studentName = String(req.body?.studentName || user.name).trim();
    const gradeBand = String(req.body?.gradeBand || (requestedTrack === 'mentor' ? 'Mentor Demo' : 'Grades 3–5'))
      .trim()
      .slice(0, 40);
    const mediaType = (['video', 'project', 'photo'].includes(req.body?.mediaType)
      ? req.body.mediaType
      : 'video') as StudentShowcase['mediaType'];
    const mediaUrl = String(req.body?.mediaUrl || '').trim();
    const description = String(req.body?.description || '').trim();

    if (title.length < 3 || studentName.length < 2 || description.length < 5) {
      res.status(400).json({ error: 'Title, creator name/code, and description are required.' });
      return;
    }
    if (mediaUrl && !isSafeMediaOrUploadUrl(mediaUrl)) {
      res.status(400).json({ error: 'Media link must be a valid https:// URL or uploaded video.' });
      return;
    }

    let status: StudentShowcase['status'] = 'pending_mentor';
    if (isDev) {
      status = 'published';
    } else if (isMentor) {
      status = requestedTrack === 'mentor' ? 'published' : 'pending_developer';
    }

    const item: StudentShowcase = {
      id: `show-${crypto.randomUUID().slice(0, 8)}`,
      track: requestedTrack,
      status,
      title: title.slice(0, 120),
      studentName: studentName.slice(0, 80),
      creatorId: user.id,
      gradeBand,
      mediaType,
      mediaUrl: mediaUrl ? mediaUrl.slice(0, 400) : undefined,
      description: description.slice(0, 800),
      addedBy: user.name,
      approvedByMentor: isMentor || isDev ? user.name : undefined,
      approvedByDeveloper: isDev ? user.name : undefined,
      createdAt: new Date().toISOString(),
    };
    store.showcases.unshift(item);

    if (status === 'pending_mentor') {
      pushNotification({
        recipientId: 'mentors_and_devs',
        kind: 'showcase',
        title: `Student Showcase Pending Mentor Review: ${item.title}`,
        message: `${user.name} submitted "${item.title}". A mentor must approve first, followed by a developer.`,
      });
    } else if (status === 'pending_developer') {
      pushNotification({
        recipientId: 'mentors_and_devs',
        kind: 'showcase',
        title: `Showcase Ready for Developer Publish: ${item.title}`,
        message: `${user.name} submitted "${item.title}" for final developer publication.`,
      });
    }

    saveStore(store);
    res.status(201).json(item);
  });

  app.patch('/api/showcases/:id/approve', (req, res) => {
    const auth = requireMentorOrDeveloper(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const isDev = auth.isDeveloper || user.role === 'admin';
    const item = store.showcases.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Showcase submission not found.' });
      return;
    }

    const decision = req.body?.decision === 'reject' ? 'reject' : 'approve';
    if (decision === 'reject') {
      item.status = 'rejected';
      if (item.creatorId) {
        pushNotification({
          recipientId: item.creatorId,
          kind: 'showcase',
          title: `Showcase Update: "${item.title}"`,
          message: `${user.name} requested revisions before publishing "${item.title}".`,
        });
      }
      saveStore(store);
      res.json(item);
      return;
    }

    if (isDev) {
      const wasPublished = item.status === 'published';
      item.status = 'published';
      item.approvedByDeveloper = user.name;
      if (!item.approvedByMentor) item.approvedByMentor = user.name;
      if (!wasPublished && item.creatorId && item.track === 'student') {
        const creator = store.users.find((u) => u.id === item.creatorId);
        if (creator && creator.role !== 'admin') {
          awardPoints(creator.id, 75, `Showcase "${item.title}" approved and published!`, 'showcase', user.name);
        }
      }
      saveStore(store);
      res.json(item);
      return;
    }

    // Mentor Stage 1 Approval -> moves to pending_developer
    if (item.status !== 'pending_mentor') {
      res.status(400).json({ error: 'This submission is already past mentor review.' });
      return;
    }
    item.status = 'pending_developer';
    item.approvedByMentor = user.name;
    pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'showcase',
      title: `Mentor Approved Showcase: ${item.title}`,
      message: `${user.name} approved "${item.title}". Ready for final developer approval & publish!`,
    });
    if (item.creatorId) {
      pushNotification({
        recipientId: item.creatorId,
        kind: 'showcase',
        title: `Stage 1 Approved: "${item.title}"`,
        message: `${user.name} approved your showcase! Now awaiting final developer publish.`,
      });
    }
    saveStore(store);
    res.json(item);
  });

  app.delete('/api/showcases/:id', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const item = store.showcases.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Showcase not found.' });
      return;
    }
    if (!auth.isDeveloper && auth.role !== 'admin' && item.creatorId !== auth.uid) {
      res.status(403).json({ error: 'Only a developer or the submission creator can delete this showcase.' });
      return;
    }
    store.showcases = store.showcases.filter((s) => s.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  // --- Event Calendar (Public Read, Developer Editable) ---
  app.get('/api/events', (_req, res) => {
    res.json({ events: store.events });
  });

  app.post('/api/events', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const title = String(req.body?.title || '').trim();
    const date = String(req.body?.date || '').trim();
    const time = String(req.body?.time || '10:00 AM').trim();
    const location = String(req.body?.location || 'South Riding Library').trim();
    const category = (['Mentoring', 'PTSA Drive', 'Workshop', 'Club Event'].includes(req.body?.category)
      ? req.body.category
      : 'Mentoring') as CalendarEvent['category'];
    const color = (['orange', 'blue', 'pink', 'green', 'purple'].includes(req.body?.color)
      ? req.body.color
      : 'pink') as CalendarEvent['color'];
    const description = String(req.body?.description || '').trim();

    if (title.length < 3 || date.length < 8) {
      res.status(400).json({ error: 'Event title and date (YYYY-MM-DD) are required.' });
      return;
    }

    const created: CalendarEvent = {
      id: `evt-${crypto.randomUUID().slice(0, 8)}`,
      title: title.slice(0, 120),
      date: date.slice(0, 16),
      time: time.slice(0, 60),
      location: location.slice(0, 120),
      category,
      description: description.slice(0, 600),
      color,
    };
    store.events.push(created);
    store.events.sort((a, b) => a.date.localeCompare(b.date));
    saveStore(store);
    res.status(201).json(created);
  });

  app.put('/api/events/:id', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const target = store.events.find((e) => e.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    if (req.body?.title) target.title = String(req.body.title).trim().slice(0, 120);
    if (req.body?.date) target.date = String(req.body.date).trim().slice(0, 16);
    if (req.body?.time) target.time = String(req.body.time).trim().slice(0, 60);
    if (req.body?.location) target.location = String(req.body.location).trim().slice(0, 120);
    if (req.body?.description !== undefined) target.description = String(req.body.description).trim().slice(0, 600);
    if (['Mentoring', 'PTSA Drive', 'Workshop', 'Club Event'].includes(req.body?.category)) {
      target.category = req.body.category;
    }
    if (['orange', 'blue', 'pink', 'green', 'purple'].includes(req.body?.color)) {
      target.color = req.body.color;
    }
    store.events.sort((a, b) => a.date.localeCompare(b.date));
    saveStore(store);
    res.json(target);
  });

  app.delete('/api/events/:id', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    store.events = store.events.filter((e) => e.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  // --- Post-Session Student Surveys (Sad / Neutral / Happy) ---
  app.get('/api/surveys', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    res.json({ surveys: store.surveys });
  });

  app.post('/api/surveys', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const studentLabel = String(req.body?.studentLabel || user.name).trim();
    const sessionTitle = String(req.body?.sessionTitle || 'Mentoring Session').trim();
    const date = String(req.body?.date || new Date().toISOString().slice(0, 10)).trim();
    const mood = String(req.body?.mood || 'happy') as StudentSurvey['mood'];
    const improved = String(req.body?.improved || '').trim();
    const lacked = String(req.body?.lacked || '').trim();

    const err = validateSurveyInput({ studentLabel, mood, improved, lacked });
    if (err) {
      res.status(400).json({ error: err });
      return;
    }

    const created: StudentSurvey = {
      id: `surv-${crypto.randomUUID().slice(0, 8)}`,
      studentLabel: studentLabel.slice(0, 80),
      sessionTitle: sessionTitle.slice(0, 120),
      date: date.slice(0, 16),
      mood,
      improved: improved.slice(0, 500),
      lacked: lacked.slice(0, 500),
      submittedBy: user.name,
      createdAt: new Date().toISOString(),
    };
    store.surveys.unshift(created);
    saveStore(store);
    res.status(201).json(created);
  });

  // --- Student Badges (10) & Developer Rank Badges (5) ---
  app.get('/api/badges', (_req, res) => {
    res.json({ awards: store.badgeAwards });
  });

  app.post('/api/badges/award', (req, res) => {
    const auth = requireMentorOrDeveloper(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const badgeId = String(req.body?.badgeId || '').trim();
    const recipientKey = String(req.body?.recipientKey || '').trim();
    const recipientName = String(req.body?.recipientName || recipientKey).trim();
    const note = String(req.body?.note || '').trim().slice(0, 240);

    const stuDef = STUDENT_BADGES.find((b) => b.id === badgeId);
    const devDef = DEVELOPER_RANK_BADGES.find((b) => b.id === badgeId);
    if (!stuDef && !devDef) {
      res.status(400).json({ error: 'Invalid badge selection.' });
      return;
    }
    if (devDef && !auth.isDeveloper && user.role !== 'admin') {
      res.status(403).json({ error: 'Only developers can assign Developer Rank Badges.' });
      return;
    }
    if (recipientKey.length < 2) {
      res.status(400).json({ error: 'Choose a valid recipient.' });
      return;
    }

    const track = devDef ? 'developer' : 'student';
    const existing = store.badgeAwards.find(
      (a) => a.badgeId === badgeId && a.recipientKey.toLowerCase() === recipientKey.toLowerCase(),
    );
    if (existing) {
      res.status(409).json({ error: 'This recipient already holds that badge.' });
      return;
    }

    const award: BadgeAward = {
      id: `bwd-${crypto.randomUUID().slice(0, 8)}`,
      badgeId,
      badgeTrack: track,
      recipientKey: recipientKey.slice(0, 80),
      recipientName: recipientName.slice(0, 80),
      awardedBy: user.name,
      note: note || undefined,
      awardedAt: new Date().toISOString(),
    };
    store.badgeAwards.unshift(award);
    pushNotification({
      recipientId: 'mentors_and_devs',
      kind: 'badge',
      title: `Badge Awarded: ${(stuDef || devDef)!.name}`,
      message: `${user.name} awarded "${(stuDef || devDef)!.name}" to ${award.recipientName}.`,
    });
    saveStore(store);
    res.status(201).json(award);
  });

  app.delete('/api/badges/:id', (req, res) => {
    const auth = requireMentorOrDeveloper(req, res);
    if (!auth) return;
    const target = store.badgeAwards.find((b) => b.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Badge award not found.' });
      return;
    }
    if (target.badgeTrack === 'developer' && !auth.isDeveloper && auth.role !== 'admin') {
      res.status(403).json({ error: 'Only developers can remove Developer Rank Badges.' });
      return;
    }
    store.badgeAwards = store.badgeAwards.filter((b) => b.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  // --- Personal Account Impact (My Account page) ---
  app.get('/api/account/impact', (req, res) => {
    const auth = requireAuth(req, res);
    if (!auth) return;
    const user = store.users.find((u) => u.id === auth.uid)!;
    const myHours = store.serviceHours.filter(
      (h) => h.ownerId === user.id || h.mentorName.toLowerCase() === user.name.toLowerCase(),
    );
    const mySessions = store.sessions.filter(
      (s) =>
        s.ownerId === user.id ||
        s.mentorName.toLowerCase() === user.name.toLowerCase() ||
        (s.studentName || '').toLowerCase().includes(user.name.toLowerCase()),
    );
    const myBadges = store.badgeAwards.filter(
      (b) =>
        b.recipientKey === user.id ||
        b.recipientName.toLowerCase() === user.name.toLowerCase() ||
        b.recipientKey.toLowerCase() === user.email.toLowerCase(),
    );
    const points = Number(user.points) || 0;
    const pointsHistory = store.pointsTransactions.filter((t) => t.userId === user.id).slice(0, 25);
    const redemptions = store.pointsRedemptions.filter((r) => r.userId === user.id);
    res.json({
      user: toPublicUser(user),
      hours: myHours,
      sessions: mySessions,
      badges: myBadges,
      points,
      levelInfo: computeLevelProgress(points),
      pointsHistory,
      redemptions,
    });
  });

  app.post('/api/analytics/event', (req, res) => {
    const eventType = String(req.body?.eventType || '') as AnalyticsEventType;
    const allowed: AnalyticsEventType[] = [
      'page_view',
      'directory_jump',
      'signup',
      'question',
      'session_created',
      'account_created',
    ];
    if (!allowed.includes(eventType)) {
      res.status(400).json({ error: 'Invalid event type.' });
      return;
    }
    const target = String(req.body?.target || 'home').trim().slice(0, 120);
    const visitorId = String(req.body?.visitorId || 'anon').trim().slice(0, 64);
    store.analyticsEvents.push({
      id: `ev-${crypto.randomUUID().slice(0, 8)}`,
      eventType,
      target,
      visitorId,
      createdAt: new Date().toISOString(),
    });
    if (store.analyticsEvents.length > 500) {
      store.analyticsEvents = store.analyticsEvents.slice(-500);
    }
    saveStore(store);
    res.status(201).json({ ok: true });
  });

  // --- Developer Admin & Analytics API ---
  app.get('/api/admin/overview', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const publicUsers = store.users.map(toPublicUser);
    const analytics = computeAnalyticsSummary(
      store.analyticsEvents,
      publicUsers,
      store.enrollments,
      store.questions,
    );
    res.json({
      accounts: publicUsers,
      enrollments: store.enrollments,
      questions: store.questions,
      sessions: store.sessions,
      serviceHours: store.serviceHours,
      students: store.students,
      surveys: store.surveys,
      events: store.events,
      badgeAwards: store.badgeAwards,
      showcases: store.showcases,
      pointsTransactions: store.pointsTransactions.slice(0, 60),
      pointsRedemptions: store.pointsRedemptions.slice(0, 40),
      analytics,
    });
  });

  app.post('/api/admin/hours/assign', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const devUser = store.users.find((u) => u.id === dev.uid);
    const targetUserId = String(req.body?.ownerId || '').trim();
    const targetUser = store.users.find((u) => u.id === targetUserId);
    const mentorName = String(req.body?.mentorName || targetUser?.name || '').trim();
    const date = String(req.body?.date || new Date().toISOString().slice(0, 10)).trim();
    const hours = Number(req.body?.hours);
    const branch = String(req.body?.branch || targetUser?.branch || 'South Riding') as LibraryBranch;
    const activity = String(req.body?.activity || '').trim();

    if (!mentorName) {
      res.status(400).json({ error: 'Select a mentor or enter a name.' });
      return;
    }
    const err = validateServiceHourInput({ date, hours, branch, activity });
    if (err) {
      res.status(400).json({ error: err });
      return;
    }

    const log: ServiceHourLog = {
      id: `hrs-${crypto.randomUUID().slice(0, 8)}`,
      ownerId: targetUser?.id || `assigned-${mentorName.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      mentorName: mentorName.slice(0, 100),
      date: date.slice(0, 16),
      hours: Math.round(hours * 10) / 10,
      branch,
      activity: activity.slice(0, 160),
      status: 'verified',
      assignedBy: devUser?.name || dev.email,
      createdAt: new Date().toISOString(),
    };
    store.serviceHours.unshift(log);
    saveStore(store);
    res.status(201).json(log);
  });

  app.delete('/api/admin/hours/:id', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const before = store.serviceHours.length;
    store.serviceHours = store.serviceHours.filter((h) => h.id !== req.params.id);
    if (store.serviceHours.length === before) {
      res.status(404).json({ error: 'Service hour entry not found.' });
      return;
    }
    saveStore(store);
    res.json({ deleted: true });
  });

  app.patch('/api/admin/accounts/:id', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const target = store.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const role = req.body?.role as UserRole | undefined;
    const status = req.body?.status as AccountStatus | undefined;
    if (role && ['student', 'parent', 'mentor', 'admin'].includes(role)) {
      target.role = role;
    }
    if (status && ['active', 'pending', 'suspended'].includes(status)) {
      if (target.email.toLowerCase() === DEV_EMAIL && status === 'suspended') {
        res.status(400).json({ error: 'Cannot suspend the primary developer account.' });
        return;
      }
      target.status = status;
    }
    saveStore(store);
    res.json(toPublicUser(target));
  });

  app.delete('/api/admin/accounts/:id', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const target = store.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    if (target.email.toLowerCase() === DEV_EMAIL) {
      res.status(400).json({ error: 'Cannot delete the primary developer account.' });
      return;
    }
    store.users = store.users.filter((u) => u.id !== req.params.id);
    saveStore(store);
    res.json({ deleted: true });
  });

  app.patch('/api/admin/enrollments/:id', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const item = store.enrollments.find((e) => e.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Enrollment not found.' });
      return;
    }
    const status = req.body?.status;
    if (status && ['submitted', 'reviewed', 'accepted'].includes(status)) {
      item.status = status;
    }
    saveStore(store);
    res.json(item);
  });

  app.patch('/api/admin/questions/:id', (req, res) => {
    const dev = requireDeveloper(req, res);
    if (!dev) return;
    const item = store.questions.find((q) => q.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }
    const status = req.body?.status;
    if (status && ['open', 'answered'].includes(status)) {
      item.status = status;
    }
    saveStore(store);
    res.json(item);
  });

  // --- Vite / Static Frontend ---
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SPARK Labs server running at http://localhost:${PORT}`);
  });
}

void startServer();
