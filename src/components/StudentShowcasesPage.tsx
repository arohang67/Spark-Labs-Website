import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  Lock,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Video,
  XCircle,
} from 'lucide-react';
import { useSpark } from '../context/SparkContext';
import { canStudentSubmitShowcase, parseVideoEmbed } from '../lib/rules';
import type { StudentShowcase } from '../types/spark';
import { LegoBrickDecor, PaperPlaneDecor, ScienceFlaskDecor } from './PlayfulOrnaments';

interface StudentShowcasesPageProps {
  mode?: 'student' | 'mentor';
  onSwitchMode?: (mode: 'student' | 'mentor') => void;
  onRequireSignIn?: () => void;
}

const STATUS_BADGE: Record<
  StudentShowcase['status'],
  { label: string; cls: string }
> = {
  published: {
    label: 'Published',
    cls: 'bg-[#169c4b] text-white border-[#111524]',
  },
  pending_mentor: {
    label: 'Stage 1: Mentor Review',
    cls: 'bg-[#facc15] text-[#111524] border-[#111524]',
  },
  pending_developer: {
    label: 'Stage 2: Developer Publish',
    cls: 'bg-[#2563eb] text-white border-[#111524]',
  },
  rejected: {
    label: 'Changes Requested',
    cls: 'bg-[#f26419] text-white border-[#111524]',
  },
};

function EmbeddedShowcasePlayer({
  mediaUrl,
  title,
  large = false,
}: {
  mediaUrl: string;
  title: string;
  large?: boolean;
}) {
  const parsed = useMemo(() => parseVideoEmbed(mediaUrl), [mediaUrl]);
  const heightCls = large ? 'h-[320px] sm:h-[440px]' : 'h-[190px]';

  if (parsed.kind === 'youtube' || parsed.kind === 'vimeo') {
    return (
      <div className={`relative w-full overflow-hidden bg-[#0c0f1a] ${heightCls}`}>
        <iframe
          src={parsed.embedUrl}
          title={title}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  if (parsed.kind === 'file') {
    return (
      <div className={`relative w-full overflow-hidden bg-[#0c0f1a] ${heightCls}`}>
        <video
          src={parsed.embedUrl}
          controls
          playsInline
          preload="metadata"
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  if (parsed.kind === 'external' && parsed.embedUrl) {
    return (
      <div
        className={`relative flex w-full flex-col items-center justify-center bg-gradient-to-br from-[#172554] via-[#1e1b4b] to-[#3b0764] p-5 text-center text-white ${heightCls}`}
      >
        <PlayCircle className="h-10 w-10 text-[#38bdf8]" />
        <div className="mt-2 text-xs font-extrabold uppercase tracking-wider text-[#93c5fd]">
          Interactive Web Program / External Video
        </div>
        <div className="mt-1 max-w-xs truncate text-xs text-white/80">{parsed.embedUrl}</div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center bg-gradient-to-br from-[#faf7f0] to-[#eef2ff] p-5 text-center dark:from-[#12182b] dark:to-[#1e1b4b] ${heightCls}`}
    >
      <Film className="h-9 w-9 text-[#2563eb] dark:text-[#60a5fa]" />
      <div className="mt-2 text-xs font-extrabold text-[#3c4359] dark:text-[#c7cde0]">
        SPARK Project Spotlight
      </div>
    </div>
  );
}

export function StudentShowcasesPage({
  mode = 'student',
  onSwitchMode,
  onRequireSignIn,
}: StudentShowcasesPageProps) {
  const { auth, refreshUserPoints } = useSpark();
  const [activeTrack, setActiveTrack] = useState<'student' | 'mentor'>(mode);
  const [showcases, setShowcases] = useState<StudentShowcase[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedShowcase, setSelectedShowcase] = useState<StudentShowcase | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  // Hover-intent timer so hovering triggers the digital pop-out animation & opens the detail view smoothly
  const hoverTimerRef = useRef<number | null>(null);
  const backCooldownUntilRef = useRef<number>(0);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);

  // Form state
  const [studentName, setStudentName] = useState('');
  const [gradeBand, setGradeBand] = useState(mode === 'mentor' ? 'High School Mentor' : 'Grades 3-5');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mediaType, setMediaType] = useState<'video' | 'project'>('video');
  const [sourceMode, setSourceMode] = useState<'url' | 'upload'>('url');
  const [mediaUrl, setMediaUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');

  useEffect(() => {
    setActiveTrack(mode);
    setSelectedShowcase(null);
    setGradeBand(mode === 'mentor' ? 'High School Mentor' : 'Grades 3-5');
  }, [mode]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const loadShowcases = useCallback(async () => {
    setLoading(true);
    try {
      const headers: HeadersInit = {};
      if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
      const res = await fetch('/api/showcases', { headers });
      if (res.ok) {
        const data = await res.json();
        setShowcases(data.showcases || []);
      }
    } finally {
      setLoading(false);
    }
  }, [auth.token]);

  useEffect(() => {
    void loadShowcases();
  }, [loadShowcases]);

  const userPoints = auth.user?.points ?? 0;
  const isStudent = auth.user?.role === 'student';
  const isMentor = auth.user?.role === 'mentor';
  const studentUnlocked = canStudentSubmitShowcase(userPoints);

  const canCreateHere = useMemo(() => {
    if (auth.isDeveloper) return true;
    if (activeTrack === 'mentor') return isMentor;
    if (activeTrack === 'student') return isStudent && studentUnlocked;
    return false;
  }, [auth.isDeveloper, activeTrack, isMentor, isStudent, studentUnlocked]);

  const trackShowcases = useMemo(
    () => showcases.filter((item) => (item.track || 'student') === activeTrack),
    [showcases, activeTrack],
  );

  const publishedShowcases = useMemo(
    () => trackShowcases.filter((item) => (item.status || 'published') === 'published'),
    [trackShowcases],
  );

  const pendingShowcases = useMemo(
    () => trackShowcases.filter((item) => (item.status || 'published') !== 'published'),
    [trackShowcases],
  );

  const handleTrackChange = (next: 'student' | 'mentor') => {
    setActiveTrack(next);
    setSelectedShowcase(null);
    setShowForm(false);
    setGradeBand(next === 'mentor' ? 'High School Mentor' : 'Grades 3-5');
    if (onSwitchMode) onSwitchMode(next);
  };

  const openDetail = (item: StudentShowcase) => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoveredCardId(null);
    setSelectedShowcase(item);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeDetail = () => {
    backCooldownUntilRef.current = Date.now() + 900;
    setSelectedShowcase(null);
  };

  const handleCardMouseEnter = (item: StudentShowcase) => {
    setHoveredCardId(item.id);
    if (Date.now() < backCooldownUntilRef.current) return;
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      openDetail(item);
    }, 680);
  };

  const handleCardMouseLeave = () => {
    setHoveredCardId(null);
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const handleFileUpload = async (file: File | null) => {
    if (!file || !auth.token) return;
    if (file.size > 18 * 1024 * 1024) {
      setBanner({ ok: false, text: 'Video file must be under 18 MB.' });
      return;
    }
    setUploadingFile(true);
    setBanner(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/showcases/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type,
          dataUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ ok: false, text: data.error || 'Could not upload video file.' });
      } else {
        setMediaUrl(data.url);
        setMediaType('video');
        setUploadedFileName(file.name);
        setBanner({ ok: true, text: `Uploaded "${file.name}"! Finish filling in details to submit.` });
      }
    } catch {
      setBanner({ ok: false, text: 'Could not upload video file.' });
    } finally {
      setUploadingFile(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/showcases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          studentName: studentName.trim() || auth.user?.name || 'SPARK Member',
          gradeBand,
          title,
          description,
          mediaType,
          mediaUrl,
          track: activeTrack,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ ok: false, text: data.error || 'Could not submit showcase.' });
      } else {
        setShowcases((prev) => [data, ...prev]);
        setStudentName('');
        setTitle('');
        setDescription('');
        setMediaUrl('');
        setUploadedFileName('');
        setShowForm(false);
        setBanner({
          ok: true,
          text:
            data.status === 'published'
              ? 'Showcase published live!'
              : 'Submitted! Stage 1: A mentor will review it next, followed by Developer publish (+75 pts).',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleApproval = async (id: string, action: 'approve' | 'reject') => {
    if (!auth.token) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/showcases/${id}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ ok: false, text: data.error || 'Could not update approval status.' });
      } else {
        setShowcases((prev) => prev.map((item) => (item.id === id ? data : item)));
        if (selectedShowcase?.id === id) setSelectedShowcase(data);
        if (data.status === 'published') {
          setBanner({ ok: true, text: 'Published live! Student creator awarded +75 pts.' });
          void refreshUserPoints();
        } else if (data.status === 'pending_developer') {
          setBanner({ ok: true, text: 'Mentor approved! Sent to Developer console for final publish.' });
        } else {
          setBanner({ ok: true, text: 'Marked as changes requested.' });
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!auth.token) return;
    const res = await fetch(`/api/showcases/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      setShowcases((prev) => prev.filter((item) => item.id !== id));
      if (selectedShowcase?.id === id) closeDetail();
      setBanner({ ok: true, text: 'Showcase deleted.' });
    }
  };

  // SEPARATE FULL DETAIL VIEW PAGE
  if (selectedShowcase) {
    const statusInfo = STATUS_BADGE[selectedShowcase.status || 'published'];
    const canDelete =
      auth.isDeveloper ||
      (auth.user?.id && selectedShowcase.creatorId === auth.user.id);

    return (
      <div className="min-h-[82vh] bg-[#faf7f0] py-10 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc] sm:py-14">
        <div className="mx-auto max-w-[1040px] px-4 sm:px-6">
          <button
            type="button"
            onClick={closeDetail}
            className="lego-btn lego-btn-cream px-4 py-2 text-xs sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>
              Back to {activeTrack === 'mentor' ? 'Mentor Showcase' : 'Student Showcases'}
            </span>
          </button>

          <article className="spark-card animate-rise-in mt-6 overflow-hidden bg-white dark:bg-[#161c2d]">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0c0f1a] px-6 py-4 text-white">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-white/25 bg-[#db2777] px-2.5 py-0.5 text-[11px] font-extrabold uppercase">
                  {selectedShowcase.track === 'mentor' ? 'Mentor Demo' : 'Student Showcase'}
                </span>
                <span className="rounded border border-white/25 bg-[#2563eb] px-2.5 py-0.5 text-[11px] font-extrabold">
                  {selectedShowcase.gradeBand}
                </span>
                <span className={`rounded border px-2.5 py-0.5 text-[11px] font-extrabold ${statusInfo.cls}`}>
                  {statusInfo.label}
                </span>
              </div>
              <span className="font-mono-tabular text-xs text-[#94a3b8]">
                Posted {new Date(selectedShowcase.createdAt).toLocaleDateString()}
              </span>
            </div>

            <EmbeddedShowcasePlayer
              mediaUrl={selectedShowcase.mediaUrl || ''}
              title={selectedShowcase.title}
              large
            />

            <div className="p-6 sm:p-8">
              <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
                {selectedShowcase.title}
              </h1>
              <div className="mt-1.5 text-sm font-extrabold text-[#f26419]">
                Created by {selectedShowcase.studentName}
              </div>

              <p className="mt-4 text-sm leading-relaxed whitespace-pre-line text-[#3c4359] sm:text-base dark:text-[#cbd5e1]">
                {selectedShowcase.description}
              </p>

              {/* 2-Stage Approval Trail */}
              {(selectedShowcase.approvedByMentor || selectedShowcase.approvedByDeveloper) && (
                <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold">
                  {selectedShowcase.approvedByMentor && (
                    <span className="inline-flex items-center gap-1 rounded border border-[#169c4b] bg-[#e8fdf5] px-2.5 py-1 text-[#0f5132] dark:bg-[#112a24] dark:text-[#86efac]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mentor Approved: {selectedShowcase.approvedByMentor}
                    </span>
                  )}
                  {selectedShowcase.approvedByDeveloper && (
                    <span className="inline-flex items-center gap-1 rounded border border-[#2563eb] bg-[#eff6ff] px-2.5 py-1 text-[#1d4ed8] dark:bg-[#1e2d4f] dark:text-[#93c5fd]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Developer Published: {selectedShowcase.approvedByDeveloper}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#dcdde4] pt-5 dark:border-[#2a3352]">
                <div className="flex flex-wrap items-center gap-3">
                  {selectedShowcase.mediaUrl && (
                    <a
                      href={selectedShowcase.mediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lego-btn lego-btn-blue px-4 py-2 text-xs sm:text-sm"
                    >
                      <span>Open Original Source</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}

                  {isMentor && selectedShowcase.status === 'pending_mentor' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleApproval(selectedShowcase.id, 'approve')}
                        className="lego-btn lego-btn-green px-4 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Approve &rarr; Send to Developer</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleApproval(selectedShowcase.id, 'reject')}
                        className="lego-btn lego-btn-orange px-4 py-2 text-xs"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Request Changes</span>
                      </button>
                    </>
                  )}

                  {auth.isDeveloper && selectedShowcase.status !== 'published' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleApproval(selectedShowcase.id, 'approve')}
                      className="lego-btn lego-btn-green px-4 py-2 text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve &amp; Publish (+75 pts)</span>
                    </button>
                  )}
                </div>

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(selectedShowcase.id)}
                    className="inline-flex items-center gap-1.5 rounded border-2 border-[#db2777] px-3 py-1.5 text-xs font-extrabold text-[#db2777] hover:bg-[#fdf2f8] dark:hover:bg-[#2a1226] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Submission</span>
                  </button>
                )}
              </div>
            </div>
          </article>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[78vh] bg-[#faf7f0] py-12 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc] sm:py-16">
      <LegoBrickDecor
        color="#f26419"
        className="pointer-events-none hidden lg:block absolute top-14 right-8 h-10 w-16 rotate-6 opacity-85"
      />
      <ScienceFlaskDecor className="pointer-events-none hidden xl:block absolute top-32 left-6 h-14 w-14 -rotate-6 opacity-85" />
      <PaperPlaneDecor className="pointer-events-none hidden lg:block absolute bottom-16 left-6 h-12 w-16 -rotate-6 opacity-80" />

      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-xs font-extrabold tracking-widest text-[#f26419] uppercase">
              {activeTrack === 'mentor' ? 'High School Mentor Gallery' : 'Student Video & Project Gallery'}
            </div>
            <h1 className="font-display mt-1 text-3xl font-extrabold sm:text-4xl">
              {activeTrack === 'mentor' ? 'Mentor Showcase' : 'Student Showcases'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#3c4359] dark:text-[#b7c0d9] sm:text-base">
              {activeTrack === 'mentor'
                ? 'Live demos, mini-lessons, and STEM walkthroughs recorded by SPARK Labs high school mentors.'
                : 'Watch student builds and demo videos right below. Hover or click any card to launch its full project spotlight.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canCreateHere && (
              <button
                type="button"
                onClick={() => setShowForm((p) => !p)}
                className="lego-btn lego-btn-orange px-4 py-2 text-xs sm:text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>
                  {showForm
                    ? 'Close Form'
                    : activeTrack === 'mentor'
                      ? 'Add Mentor Showcase'
                      : auth.isDeveloper
                        ? 'Add Student Showcase'
                        : 'Submit My Showcase'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Track Switcher */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Showcase tracks" className="inline-flex gap-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTrack === 'student'}
              onClick={() => handleTrackChange('student')}
              className={`rounded-lg border-2 border-[#111524] px-4 py-2 text-xs font-extrabold transition-all cursor-pointer dark:border-[#3c4666] ${
                activeTrack === 'student'
                  ? 'bg-[#111524] text-white dark:bg-[#db2777]'
                  : 'bg-white text-[#111524] hover:-translate-y-0.5 dark:bg-[#161c2d] dark:text-[#e2e8f0]'
              }`}
            >
              Student Showcases
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTrack === 'mentor'}
              onClick={() => handleTrackChange('mentor')}
              className={`rounded-lg border-2 border-[#111524] px-4 py-2 text-xs font-extrabold transition-all cursor-pointer dark:border-[#3c4666] ${
                activeTrack === 'mentor'
                  ? 'bg-[#111524] text-white dark:bg-[#2563eb]'
                  : 'bg-white text-[#111524] hover:-translate-y-0.5 dark:bg-[#161c2d] dark:text-[#e2e8f0]'
              }`}
            >
              Mentor Showcase
            </button>
          </div>

          {/* Student 250-pt submission threshold indicator */}
          {activeTrack === 'student' && isStudent && (
            <div className="inline-flex items-center gap-2.5 rounded-lg border-2 border-[#111524] bg-white px-3.5 py-2 text-xs font-bold dark:border-[#3c4666] dark:bg-[#161c2d]">
              {studentUnlocked ? (
                <>
                  <Sparkles className="h-4 w-4 text-[#169c4b]" />
                  <span>
                    Unlocked ({userPoints} pts)! Submit a showcase for Mentor + Developer review (+75 pts on publish).
                  </span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 text-[#f26419]" />
                  <span>
                    Student Showcase unlocks at 250 pts (you have {userPoints} / 250 pts).
                  </span>
                </>
              )}
            </div>
          )}

          {activeTrack === 'student' && !auth.user && onRequireSignIn && (
            <button
              type="button"
              onClick={onRequireSignIn}
              className="text-xs font-extrabold text-[#2563eb] hover:underline dark:text-[#93c5fd] cursor-pointer"
            >
              Sign in (250+ pts) to submit your own showcase &rarr;
            </button>
          )}
        </div>

        {banner && (
          <div
            role="status"
            className={`mt-5 rounded-lg border-2 border-[#111524] px-4 py-2.5 text-xs font-extrabold text-white ${
              banner.ok ? 'bg-[#169c4b]' : 'bg-[#f26419]'
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* Composer Form (Video URL OR File Upload) */}
        {showForm && canCreateHere && (
          <form
            onSubmit={handleAdd}
            className="spark-card mt-6 bg-white p-6 dark:bg-[#161c2d]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold">
                {activeTrack === 'mentor'
                  ? 'Publish Mentor Video or Demo'
                  : auth.isDeveloper
                    ? 'Publish Student Showcase'
                    : 'Submit Student Showcase (2-Stage Review)'}
              </h2>
              {isStudent && !auth.isDeveloper && (
                <span className="rounded border border-[#2563eb] bg-[#eff6ff] px-2.5 py-1 text-[11px] font-extrabold text-[#1d4ed8] dark:bg-[#1e2d4f] dark:text-[#93c5fd]">
                  Stage 1: Mentor Review &rarr; Stage 2: Developer Publish (+75 pts)
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold">
                  {activeTrack === 'mentor' ? 'Mentor Name *' : 'Student Name / Initials *'}
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder={auth.user?.name || 'e.g. Maya R.'}
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Grade Band / Role</label>
                <select
                  value={gradeBand}
                  onChange={(e) => setGradeBand(e.target.value)}
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                >
                  {activeTrack === 'mentor' ? (
                    <>
                      <option>High School Mentor</option>
                      <option>Student Board</option>
                    </>
                  ) : (
                    <>
                      <option>Grades K-2</option>
                      <option>Grades 3-5</option>
                      <option>Grades 6-8</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Format</label>
                <select
                  value={mediaType}
                  onChange={(e) => setMediaType(e.target.value as 'video' | 'project')}
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                >
                  <option value="video">Video Demo</option>
                  <option value="project">Interactive Program / Project</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-bold">Showcase Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Paper Truss Bridge Load Test"
                className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
              />
            </div>

            {/* Video Website URL OR Local Video File Upload */}
            <div className="mt-4 rounded-lg border-2 border-[#dcdde4] bg-[#faf7f0] p-4 dark:border-[#2a3352] dark:bg-[#0d111c]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSourceMode('url')}
                  className={`inline-flex items-center gap-1.5 rounded border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                    sourceMode === 'url'
                      ? 'border-[#111524] bg-[#2563eb] text-white'
                      : 'border-[#cbd5e1] bg-white text-[#111524] dark:border-[#3c4666] dark:bg-[#161c2d] dark:text-[#e2e8f0]'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>YouTube / Vimeo / Video URL</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('upload')}
                  className={`inline-flex items-center gap-1.5 rounded border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                    sourceMode === 'upload'
                      ? 'border-[#111524] bg-[#db2777] text-white'
                      : 'border-[#cbd5e1] bg-white text-[#111524] dark:border-[#3c4666] dark:bg-[#161c2d] dark:text-[#e2e8f0]'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Video File (.mp4 / .webm)</span>
                </button>
              </div>

              {sourceMode === 'url' ? (
                <div className="mt-3">
                  <label className="mb-1 block text-xs font-bold">
                    Video or Program Website URL
                  </label>
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or Vimeo / Scratch / project URL"
                    className="w-full rounded border-2 border-[#111524] bg-white px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#161c2d]"
                  />
                </div>
              ) : (
                <div className="mt-3">
                  <label className="mb-1 block text-xs font-bold">
                    Choose a Video File (MP4, WebM, MOV — max 18 MB)
                  </label>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/ogg"
                    disabled={uploadingFile}
                    onChange={(e) => void handleFileUpload(e.target.files?.[0] || null)}
                    className="block w-full text-xs font-bold file:mr-3 file:rounded file:border-2 file:border-[#111524] file:bg-[#facc15] file:px-3 file:py-1.5 file:text-xs file:font-extrabold file:text-[#111524] cursor-pointer"
                  />
                  {uploadingFile && (
                    <div className="mt-2 text-xs font-bold text-[#2563eb]">Uploading video...</div>
                  )}
                  {uploadedFileName && mediaUrl && (
                    <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#169c4b]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Uploaded: {uploadedFileName}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-bold">Description *</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What did you build, code, or demonstrate?"
                className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
              />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="lego-btn lego-btn-cream px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || uploadingFile}
                className="lego-btn lego-btn-green px-5 py-2 text-xs disabled:opacity-60"
              >
                {busy
                  ? 'Saving...'
                  : auth.isDeveloper || activeTrack === 'mentor'
                    ? 'Publish Showcase'
                    : 'Submit for Mentor Review'}
              </button>
            </div>
          </form>
        )}

        {/* Pending Approval Queue (visible to author, mentors, and developers) */}
        {pendingShowcases.length > 0 && (
          <section className="mt-8">
            <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#2563eb] dark:text-[#60a5fa]">
              <Clock className="h-4 w-4" />
              <span>Pending Review &amp; Approval Pipeline ({pendingShowcases.length})</span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pendingShowcases.map((item) => {
                const badge = STATUS_BADGE[item.status || 'pending_mentor'];
                return (
                  <div
                    key={item.id}
                    className="spark-card-sm flex flex-col justify-between bg-white p-5 dark:bg-[#161c2d]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`rounded border px-2 py-0.5 text-[10px] font-extrabold ${badge.cls}`}>
                          {badge.label}
                        </span>
                        <span className="text-xs font-bold text-[#5d647a] dark:text-[#9ca6c2]">
                          By {item.studentName}
                        </span>
                      </div>
                      <h3 className="font-display mt-2 text-lg font-extrabold">{item.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#3c4359] dark:text-[#cbd5e1]">
                        {item.description}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#dcdde4] pt-3 dark:border-[#2a3352]">
                      <button
                        type="button"
                        onClick={() => openDetail(item)}
                        className="text-xs font-extrabold text-[#2563eb] hover:underline dark:text-[#93c5fd] cursor-pointer"
                      >
                        Inspect Submission &rarr;
                      </button>
                      <div className="flex flex-wrap items-center gap-2">
                        {isMentor && item.status === 'pending_mentor' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleApproval(item.id, 'approve')}
                            className="rounded border-2 border-[#111524] bg-[#169c4b] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                          >
                            Approve (Stage 1)
                          </button>
                        )}
                        {auth.isDeveloper && item.status !== 'published' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleApproval(item.id, 'approve')}
                            className="rounded border-2 border-[#111524] bg-[#169c4b] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                          >
                            Publish (+75 pts)
                          </button>
                        )}
                        {auth.isDeveloper && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id)}
                            className="rounded border border-[#db2777] px-2 py-1 text-[11px] font-extrabold text-[#db2777] cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Published Showcases Grid with Embedded Videos & Digital Pop-Out Hover */}
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <div className="col-span-full py-12 text-center text-sm font-bold text-[#5d647a]">
              Loading showcases...
            </div>
          ) : publishedShowcases.length === 0 ? (
            <div className="spark-card col-span-full bg-white p-10 text-center dark:bg-[#161c2d]">
              <Sparkles className="mx-auto h-8 w-8 text-[#f26419]" />
              <h2 className="font-display mt-3 text-xl font-extrabold">
                {activeTrack === 'mentor'
                  ? 'Mentor Demos Coming Soon'
                  : 'First Cohort Showcases Coming Soon'}
              </h2>
              <p className="mt-2 text-sm text-[#3c4359] dark:text-[#b7c0d9]">
                Upload a video or link a STEM project to feature it here.
              </p>
            </div>
          ) : (
            publishedShowcases.map((item) => {
              const isHovered = hoveredCardId === item.id;
              return (
                <article
                  key={item.id}
                  onMouseEnter={() => handleCardMouseEnter(item)}
                  onMouseLeave={handleCardMouseLeave}
                  className="spark-card showcase-pop-card group flex flex-col justify-between overflow-hidden bg-white dark:bg-[#161c2d]"
                >
                  {/* Digital Pop-Out Neon Corner Brackets on Hover */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-2 left-2 z-20 h-4 w-4 border-t-[3px] border-l-[3px] border-[#22d3ee] transition-opacity duration-200 ${
                      isHovered ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute right-2 bottom-2 z-20 h-4 w-4 border-r-[3px] border-b-[3px] border-[#db2777] transition-opacity duration-200 ${
                      isHovered ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  <div>
                    <div
                      className={`flex items-center justify-between px-4 py-2.5 text-xs font-extrabold text-white ${
                        item.track === 'mentor'
                          ? 'bg-[#2563eb]'
                          : item.mediaType === 'video'
                            ? 'bg-[#db2777]'
                            : 'bg-[#7c3aed]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {item.mediaType === 'video' ? (
                          <PlayCircle className="h-4 w-4" />
                        ) : (
                          <Film className="h-4 w-4" />
                        )}
                        {item.track === 'mentor'
                          ? 'Mentor Demo'
                          : item.mediaType === 'video'
                            ? 'Video Showcase'
                            : 'Program Showcase'}
                      </span>
                      <span>{item.gradeBand}</span>
                    </div>

                    {/* Real Embedded Playable Video / Program inside the Card */}
                    <EmbeddedShowcasePlayer mediaUrl={item.mediaUrl || ''} title={item.title} />

                    <div className="p-5">
                      <h2 className="font-display text-lg font-extrabold leading-snug">
                        {item.title}
                      </h2>
                      <div className="mt-1 text-xs font-bold text-[#f26419]">
                        Created by {item.studentName}
                      </div>
                      <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#dcdde4] px-5 py-3 text-xs dark:border-[#2a3352]">
                    <button
                      type="button"
                      onClick={() => openDetail(item)}
                      className="inline-flex items-center gap-1.5 font-extrabold text-[#2563eb] hover:underline dark:text-[#93c5fd] cursor-pointer"
                    >
                      <span>{isHovered ? 'Opening Spotlight...' : 'Inspect Full Project'}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>

                    {auth.isDeveloper && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDelete(item.id);
                        }}
                        aria-label={`Remove ${item.title}`}
                        className="inline-flex items-center gap-1 font-bold text-[#db2777] hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
