export type UserRole = 'student' | 'parent' | 'mentor' | 'admin';
export type AccountStatus = 'active' | 'pending' | 'suspended';
export type PageTab =
  | 'home'
  | 'team'
  | 'newsletter'
  | 'dashboard'
  | 'notifications'
  | 'signin'
  | 'showcases'
  | 'mentor-showcases'
  | 'points-shop'
  | 'challenges'
  | 'simulations'
  | 'career'
  | 'league'
  | 'resources'
  | 'events'
  | 'donate'
  | 'partner'
  | 'account';
export type LibraryBranch = 'South Riding' | 'Sterling' | 'Chantilly' | 'Herndon';
export type ThemePreference = 'auto' | 'light' | 'dark';

export interface UserAccount {
  id: string;
  username?: string;
  name: string;
  email: string;
  role: UserRole;
  branch: LibraryBranch;
  status: AccountStatus;
  authProvider: 'email' | 'google' | 'developer';
  points?: number;
  createdAt: string;
  lastActiveAt: string;
}

export interface PointsTransaction {
  id: string;
  userId: string;
  userName: string;
  delta: number;
  reason: string;
  category: 'session' | 'showcase' | 'challenge' | 'simulation' | 'shop' | 'admin';
  awardedBy: string;
  createdAt: string;
}

export interface PointsRedemption {
  id: string;
  userId: string;
  userName: string;
  rewardId: string;
  rewardTitle: string;
  cost: number;
  status: 'requested' | 'fulfilled';
  createdAt: string;
}

export type SectionBackgroundPresetId =
  | 'default'
  | 'grass-bottom'
  | 'factory-gears'
  | 'wind-turbines-sunset'
  | 'topdown-beach'
  | 'starry-cosmos'
  | 'blueprint-grid'
  | 'polka-dots'
  | 'diagonal-stripes'
  | 'floating-blocks'
  | 'science-bubbles'
  | 'aurora-waves'
  | 'mountain-dusk'
  | 'checkerboard-play'
  | 'confetti-spark';

export interface SectionBackgroundConfig {
  presetId: SectionBackgroundPresetId;
  color1?: string;
  color2?: string;
}

export type SectionBackgroundMap = Record<string, SectionBackgroundConfig>;

export interface TimelineMilestone {
  id: string;
  phase: 'Getting Ready' | 'Spring 2027' | 'Summer & Fall';
  when: string;
  title: string;
  details: string;
  owner: string;
  color: 'orange' | 'blue' | 'pink' | 'green' | 'purple';
}

export interface MentoringSession {
  id: string;
  ownerId: string;
  title: string;
  studentName?: string;
  branch: LibraryBranch;
  date: string;
  timeSlot: string;
  subject: string;
  mentorName: string;
  enrolledCount: number;
  capacity: number;
  status: 'scheduled' | 'completed' | 'cancelled';
  pointsAwarded?: boolean;
  notes?: string;
  createdAt: string;
}

export interface ServiceHourLog {
  id: string;
  ownerId: string;
  mentorName: string;
  date: string;
  hours: number;
  branch: LibraryBranch;
  activity: string;
  status: 'pending' | 'verified';
  assignedBy?: string;
  createdAt: string;
}

export interface StudentProgressRecord {
  id: string;
  studentCode: string;
  gradeBand: 'K-2' | '3-5' | '6-8';
  branch: LibraryBranch;
  readingWeek1: number;
  readingCurrent: number;
  mathWeek1: number;
  mathCurrent: number;
  mentorNote: string;
  updatedAt: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  category: 'Schedule' | 'PTSA Drive' | 'Mentors' | 'Community';
  author: string;
  createdAt: string;
}

export interface NewsletterPost {
  id: string;
  section: 'briefings' | 'updates';
  title: string;
  summary: string;
  body: string;
  tag: string;
  author: string;
  createdAt: string;
}

export type TeamDocSourceType = 'google-doc' | 'google-drive' | 'pdf-link' | 'note';

export interface TeamDocument {
  id: string;
  title: string;
  category: 'Planning' | 'Curriculum' | 'Safety & Forms' | 'PTSA & Outreach';
  sourceType?: TeamDocSourceType;
  url?: string;
  content: string;
  author: string;
  authorId: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string | 'mentors_and_devs';
  kind:
    | 'welcome'
    | 'enrollment'
    | 'document'
    | 'newsletter'
    | 'session'
    | 'broadcast'
    | 'question'
    | 'badge'
    | 'points'
    | 'showcase';
  title: string;
  message: string;
  emailStatus?: 'sent' | 'queued-in-app';
  readBy: string[];
  createdAt: string;
}

export interface StudentSurvey {
  id: string;
  studentLabel: string;
  sessionTitle: string;
  date: string;
  mood: 'sad' | 'neutral' | 'happy';
  improved: string;
  lacked: string;
  submittedBy: string;
  createdAt: string;
}

export type ShowcaseStatus = 'pending_mentor' | 'pending_developer' | 'published' | 'rejected';

export interface StudentShowcase {
  id: string;
  track: 'student' | 'mentor';
  status: ShowcaseStatus;
  title: string;
  studentName: string;
  creatorId?: string;
  gradeBand: string;
  mediaType: 'video' | 'project' | 'photo';
  mediaUrl?: string;
  description: string;
  addedBy: string;
  approvedByMentor?: string;
  approvedByDeveloper?: string;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  category: 'Mentoring' | 'PTSA Drive' | 'Workshop' | 'Club Event';
  description: string;
  color: 'orange' | 'blue' | 'pink' | 'green' | 'purple';
}

export interface BadgeAward {
  id: string;
  badgeId: string;
  badgeTrack: 'student' | 'developer';
  recipientKey: string;
  recipientName: string;
  awardedBy: string;
  note?: string;
  awardedAt: string;
}

export interface EnrollmentRecord {
  id: string;
  roleType: 'k8-student' | 'hs-mentor' | 'sponsor' | 'board-role';
  fullName: string;
  contact: string;
  gradeBand: string;
  branch: string;
  notes: string;
  status: 'submitted' | 'reviewed' | 'accepted';
  createdAt: string;
}

export interface QuestionRecord {
  id: string;
  name: string;
  email: string;
  topic: string;
  question: string;
  status: 'open' | 'answered';
  createdAt: string;
}

export type AnalyticsEventType =
  | 'page_view'
  | 'directory_jump'
  | 'signup'
  | 'question'
  | 'session_created'
  | 'account_created';

export interface AnalyticsEventRecord {
  id: string;
  eventType: AnalyticsEventType;
  target: string;
  visitorId: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalViews: number;
  uniqueVisitors: number;
  totalAccounts: number;
  totalEnrollments: number;
  totalQuestions: number;
  viewsByPage: { page: string; count: number }[];
  dailyTrend: { day: string; count: number }[];
  recentEvents: AnalyticsEventRecord[];
}

export type CmsEntries = Record<string, string>;

export interface AuthState {
  token: string | null;
  user: UserAccount | null;
  isDeveloper: boolean;
}
