import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWelcomeLetter,
  canStudentSubmitShowcase,
  computeAnalyticsSummary,
  computeCalendarBlockCounts,
  computeLevelProgress,
  computeMentorSessionPoints,
  computeTotalServiceHours,
  evaluateAuditionScore,
  filterBudgetItems,
  formatMonthDayNoYear,
  groupSessionsByDate,
  isSafeHttpUrl,
  isSafeMediaOrUploadUrl,
  isSelfRegistrationRoleAllowed,
  isValidFirestoreDocId,
  parseVideoEmbed,
  sanitizeCmsPatch,
  sanitizeSectionBackground,
  sanitizeTimelineList,
  scoreCareerDiscovery,
  sumBudget,
  validateEnrollmentInput,
  validateQuestionInput,
  validateRegistrationInput,
  validateSurveyInput,
} from './rules.ts';
import { BUDGET_ROWS } from '../data/defaultContent.ts';
import type { MentoringSession } from '../types/spark.ts';

test('audition rubric passes at 14 and fails below 14', () => {
  const pass = evaluateAuditionScore({ math: 4, reading: 4, patience: 3, clarity: 3 });
  assert.equal(pass.total, 14);
  assert.equal(pass.passes, true);

  const fail = evaluateAuditionScore({ math: 3, reading: 3, patience: 3, clarity: 4 });
  assert.equal(fail.total, 13);
  assert.equal(fail.passes, false);
});

test('budget filter and sum compute exact Spring 2027 allocations without STEM kits', () => {
  assert.equal(sumBudget(BUDGET_ROWS), 2000);
  const pantries = filterBudgetItems(BUDGET_ROWS, 'Pantries');
  assert.equal(sumBudget(pantries), 750);
  const supplies = filterBudgetItems(BUDGET_ROWS, 'Study Supplies');
  assert.equal(sumBudget(supplies), 800);
});

test('service hours summary separates verified vs pending hours accurately', () => {
  const summary = computeTotalServiceHours([
    {
      id: '1',
      ownerId: 'u1',
      mentorName: 'Arohan',
      date: '2027-01-23',
      hours: 2.5,
      branch: 'South Riding',
      activity: 'Math coaching',
      status: 'verified',
      createdAt: '2027-01-23T12:00:00Z',
    },
    {
      id: '2',
      ownerId: 'u1',
      mentorName: 'Arohan',
      date: '2027-01-30',
      hours: 1.5,
      branch: 'Sterling',
      activity: 'PTSA prep',
      status: 'pending',
      createdAt: '2027-01-30T12:00:00Z',
    },
  ]);
  assert.equal(summary.totalHours, 4);
  assert.equal(summary.verifiedHours, 2.5);
  assert.equal(summary.pendingHours, 1.5);
});

test('groupSessionsByDate and computeCalendarBlockCounts cap blocks at 3 per day and remove year', () => {
  const mk = (id: string, date: string, status: MentoringSession['status'] = 'scheduled'): MentoringSession => ({
    id,
    ownerId: 'u1',
    title: 'Math',
    studentName: `Student ${id}`,
    branch: 'South Riding',
    date,
    timeSlot: '10:00 AM',
    subject: 'Math',
    mentorName: 'Joe',
    enrolledCount: 1,
    capacity: 3,
    status,
    createdAt: '2027-01-01T00:00:00Z',
  });

  const sessions = [
    mk('s1', '2027-01-23'),
    mk('s2', '2027-01-23'),
    mk('s3', '2027-01-23'),
    mk('s4', '2027-01-23'),
    mk('s5', '2027-02-06'),
    mk('s6', '2027-01-23', 'cancelled'),
  ];
  const grouped = groupSessionsByDate(sessions);
  assert.equal(grouped['2027-01-23'].length, 4);

  const blockRows = computeCalendarBlockCounts(sessions);
  assert.equal(blockRows.length, 2);
  assert.equal(blockRows[0].shortLabel, 'Jan 23');
  assert.equal(blockRows[0].blocks, 3);
  assert.equal(blockRows[1].shortLabel, 'Feb 6');
  assert.equal(blockRows[1].blocks, 1);
  assert.equal(formatMonthDayNoYear('2027-03-14'), 'Mar 14');
});

test('scoreCareerDiscovery ranks top and runner-up STEM tracks deterministically', () => {
  const result = scoreCareerDiscovery({
    q1: ['robotics', 'aerospace'],
    q2: ['robotics', 'environment'],
    q3: ['aerospace', 'robotics'],
  });
  assert.equal(result.top, 'robotics');
  assert.equal(result.runnerUp, 'aerospace');
});

test('validateSurveyInput enforces mood and feedback fields', () => {
  assert.ok(validateSurveyInput({ studentLabel: '', mood: 'happy', improved: 'Fractions', lacked: '' }));
  assert.ok(validateSurveyInput({ studentLabel: 'SPARK-001', mood: 'angry', improved: 'Math', lacked: '' }));
  assert.equal(
    validateSurveyInput({ studentLabel: 'SPARK-001', mood: 'happy', improved: 'Long division', lacked: 'Word problems' }),
    null,
  );
});

test('timeline sanitizer validates phases, colors, and drops empty rows', () => {
  const clean = sanitizeTimelineList([
    { id: 't1', phase: 'Spring 2027', when: 'Sat, Jan 23', title: 'Kickoff', details: 'Go', owner: 'All', color: 'pink' },
    { id: '', phase: 'Bad', when: '', title: '', details: '', owner: '', color: 'bad' },
  ]);
  assert.ok(clean);
  assert.equal(clean!.length, 1);
  assert.equal(clean![0].color, 'pink');
});

test('welcome letter generator and URL validator enforce safe behavior', () => {
  const letter = buildWelcomeLetter('Maya Chen', 'mentor');
  assert.match(letter.subject, /SPARK Labs/);
  assert.match(letter.body, /Hi Maya/);
  assert.equal(isSafeHttpUrl('https://docs.google.com/document/d/123'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
});

test('registration blocks self-assigned admin role and short passwords', () => {
  assert.equal(isSelfRegistrationRoleAllowed('admin'), false);
  assert.equal(isSelfRegistrationRoleAllowed('mentor'), true);
  assert.ok(
    validateRegistrationInput({
      name: 'Test',
      email: 'test@example.com',
      password: '123',
      role: 'mentor',
    }),
  );
  assert.equal(
    validateRegistrationInput({
      name: 'Maya Chen',
      email: 'maya@example.com',
      password: 'StrongPassword!2027',
      role: 'mentor',
    }),
    null,
  );
});

test('CMS patch sanitizer, analytics summary, and form validators work cleanly', () => {
  const clean = sanitizeCmsPatch({
    'hero.title.main': '  Updated Youth Title  ',
    'unknown.key': 'Should be dropped',
  });
  assert.equal(clean['hero.title.main'], 'Updated Youth Title');
  assert.equal('unknown.key' in clean, false);

  const summary = computeAnalyticsSummary(
    [{ id: '1', eventType: 'page_view', target: 'home', visitorId: 'v1', createdAt: '2026-12-20T10:00:00Z' }],
    [],
    [],
    [],
    new Date('2026-12-20T18:00:00Z'),
  );
  assert.equal(summary.totalViews, 1);
  assert.equal(isValidFirestoreDocId('public_v1'), true);
  assert.equal(isValidFirestoreDocId('../evil'), false);
  assert.equal(validateEnrollmentInput({ roleType: 'k8-student', fullName: 'Sam', contact: '555-1234' }), null);
  assert.equal(validateQuestionInput({ name: 'Sam', email: 'sam@example.com', question: 'When do we start?' }), null);
});

test('500-point leveling, mentor survey-weighted session points, and 250-pt showcase unlock work accurately', () => {
  const lv1 = computeLevelProgress(300);
  assert.equal(lv1.level, 1);
  assert.equal(lv1.progressInLevel, 300);
  assert.equal(lv1.pointsToNextLevel, 200);
  assert.equal(lv1.progressPct, 60);

  const lv3 = computeLevelProgress(1050);
  assert.equal(lv3.level, 3);
  assert.equal(lv3.progressInLevel, 50);

  assert.equal(canStudentSubmitShowcase(249), false);
  assert.equal(canStudentSubmitShowcase(250), true);

  const sadPts = computeMentorSessionPoints('sad', 0.5);
  assert.ok(sadPts >= 300 && sadPts <= 400);
  const neutralPts = computeMentorSessionPoints('neutral', 0.5);
  assert.ok(neutralPts >= 400 && neutralPts <= 500);
  const happyPts = computeMentorSessionPoints('happy', 0.5);
  assert.ok(happyPts >= 500 && happyPts <= 600);
});

test('video embed parser and section background sanitizer reject unsafe inputs', () => {
  const yt = parseVideoEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt.kind, 'youtube');
  assert.equal(yt.embedUrl, 'https://www.youtube.com/embed/dQw4w9WgXcQ');

  const shortYt = parseVideoEmbed('https://youtu.be/dQw4w9WgXcQ');
  assert.equal(shortYt.kind, 'youtube');

  const vimeo = parseVideoEmbed('https://vimeo.com/123456789');
  assert.equal(vimeo.kind, 'vimeo');

  const upload = parseVideoEmbed('/uploads/demo-clip.mp4');
  assert.equal(upload.kind, 'file');

  assert.equal(isSafeMediaOrUploadUrl('/uploads/../etc/passwd'), false);
  assert.equal(parseVideoEmbed('javascript:alert(1)').kind, 'none');

  const validBg = sanitizeSectionBackground({ presetId: 'grass-bottom', color1: '#22c55e', color2: '#15803d' });
  assert.ok(validBg);
  assert.equal(validBg!.presetId, 'grass-bottom');
  assert.equal(sanitizeSectionBackground({ presetId: 'evil-script' }), null);
});

