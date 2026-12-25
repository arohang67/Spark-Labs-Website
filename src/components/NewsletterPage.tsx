import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Newspaper,
  Megaphone,
  FileText,
  Plus,
  Trash2,
  ExternalLink,
  Sparkles,
  FolderOpen,
  FileSpreadsheet,
  Pencil,
  Save,
  X,
} from 'lucide-react';
import { useSpark } from '../context/SparkContext';
import { LegoBrickDecor, PaperPlaneDecor } from './PlayfulOrnaments';
import type { NewsletterPost, TeamDocSourceType, TeamDocument } from '../types/spark';

export type NewsletterTab = 'briefings' | 'updates' | 'documents';

interface NewsletterPageProps {
  initialTab?: NewsletterTab;
  onRequireSignIn: () => void;
}

const SOURCE_META: Record<TeamDocSourceType, { label: string; bg: string; text: string }> = {
  'google-doc': { label: 'Google Doc', bg: 'bg-[#dbeafe]', text: 'text-[#1d4ed8]' },
  'google-drive': { label: 'Google Drive', bg: 'bg-[#dcfce7]', text: 'text-[#15803d]' },
  'pdf-link': { label: 'PDF / Link', bg: 'bg-[#fef3c7]', text: 'text-[#b45309]' },
  note: { label: 'Team Note', bg: 'bg-[#f3e8ff]', text: 'text-[#7e22ce]' },
};

export function NewsletterPage({ initialTab = 'briefings' }: NewsletterPageProps) {
  const { auth, refreshUnreadNotifications } = useSpark();
  const isStaff = Boolean(
    auth.isDeveloper || auth.user?.role === 'mentor' || auth.user?.role === 'admin',
  );

  const [tab, setTab] = useState<NewsletterTab>(
    initialTab === 'documents' && !isStaff ? 'briefings' : initialTab,
  );
  const [posts, setPosts] = useState<NewsletterPost[]>([]);
  const [docs, setDocs] = useState<TeamDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Publish post form (Developer only)
  const [showPostForm, setShowPostForm] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postSummary, setPostSummary] = useState('');
  const [postTag, setPostTag] = useState('');
  const [postBody, setPostBody] = useState('');

  // Share document form (Developers & Mentors) — with Google Docs & Google Drive support
  const [showDocForm, setShowDocForm] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<TeamDocument['category']>('Planning');
  const [docSourceType, setDocSourceType] = useState<TeamDocSourceType>('google-doc');
  const [docUrl, setDocUrl] = useState('');
  const [docContent, setDocContent] = useState('');
  const [busy, setBusy] = useState(false);

  // Double-click Document Viewer & Live Editor Modal
  const [editingDoc, setEditingDoc] = useState<TeamDocument | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<TeamDocument['category']>('Planning');
  const [editSourceType, setEditSourceType] = useState<TeamDocSourceType>('note');
  const [editUrl, setEditUrl] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    if (initialTab === 'documents' && !isStaff) {
      setTab('briefings');
    } else {
      setTab(initialTab);
    }
  }, [initialTab, isStaff]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const nlRes = await fetch('/api/newsletter');
      if (nlRes.ok) {
        const data = await nlRes.json();
        setPosts(data.posts || []);
      }

      if (auth.token && isStaff) {
        const docRes = await fetch('/api/docs', {
          headers: { Authorization: `Bearer ${auth.token}` },
        });
        if (docRes.ok) {
          const data = await docRes.json();
          setDocs(data.documents || []);
        }
      } else {
        setDocs([]);
      }
    } finally {
      setLoading(false);
    }
  }, [auth.token, isStaff]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const briefings = useMemo(() => posts.filter((p) => p.section === 'briefings'), [posts]);
  const updates = useMemo(() => posts.filter((p) => p.section === 'updates'), [posts]);

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token || !auth.isDeveloper) return;
    setBusy(true);
    try {
      const section = tab === 'updates' ? 'updates' : 'briefings';
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          section,
          title: postTitle,
          summary: postSummary,
          tag: postTag || (section === 'briefings' ? 'STEM Research' : 'Shoutout'),
          body: postBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Could not publish post.');
      } else {
        setPosts((prev) => [data, ...prev]);
        setPostTitle('');
        setPostSummary('');
        setPostTag('');
        setPostBody('');
        setShowPostForm(false);
        notify(section === 'briefings' ? 'STEM Briefing published!' : 'Update posted!');
        void refreshUnreadNotifications();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!auth.token || !auth.isDeveloper) return;
    const res = await fetch(`/api/newsletter/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
      notify('Post removed.');
    }
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token || !isStaff) return;
    setBusy(true);
    try {
      const res = await fetch('/api/docs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          title: docTitle,
          category: docCategory,
          sourceType: docSourceType,
          url: docUrl,
          content: docContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Could not save document.');
      } else {
        setDocs((prev) => [data, ...prev]);
        setDocTitle('');
        setDocUrl('');
        setDocContent('');
        setShowDocForm(false);
        notify('Saved to Team Documents!');
        void refreshUnreadNotifications();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    if (!auth.token) return;
    const res = await fetch(`/api/docs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      setDocs((prev) => prev.filter((d) => d.id !== id));
      if (editingDoc?.id === id) setEditingDoc(null);
      notify('Document deleted.');
    }
  };

  const openDocEditor = (doc: TeamDocument) => {
    const inferred: TeamDocSourceType =
      doc.sourceType ||
      (doc.url?.includes('docs.google.com')
        ? 'google-doc'
        : doc.url?.includes('drive.google.com')
          ? 'google-drive'
          : doc.url
            ? 'pdf-link'
            : 'note');
    setEditingDoc(doc);
    setEditTitle(doc.title);
    setEditCategory(doc.category);
    setEditSourceType(inferred);
    setEditUrl(doc.url || '');
    setEditContent(doc.content || '');
  };

  const handleUpdateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token || !editingDoc) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/docs/${editingDoc.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          title: editTitle,
          category: editCategory,
          sourceType: editSourceType,
          url: editUrl,
          content: editContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Could not update document.');
      } else {
        setDocs((prev) => prev.map((d) => (d.id === editingDoc.id ? data : d)));
        setEditingDoc(null);
        notify('Document updated!');
      }
    } finally {
      setBusy(false);
    }
  };

  const visibleTabs = isStaff
    ? ([
        ['briefings', 'STEM Briefings', <Newspaper key="b" className="h-4 w-4" />, briefings.length],
        ['updates', 'Updates & Shoutouts', <Megaphone key="u" className="h-4 w-4" />, updates.length],
        ['documents', 'Team Docs & Drive', <FileText key="d" className="h-4 w-4" />, docs.length],
      ] as const)
    : ([
        ['briefings', 'STEM Briefings', <Newspaper key="b" className="h-4 w-4" />, briefings.length],
        ['updates', 'Updates & Shoutouts', <Megaphone key="u" className="h-4 w-4" />, updates.length],
      ] as const);

  return (
    <div className="min-h-[78vh] bg-[#faf7f0] py-10 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc] sm:py-14">
      <div className="relative mx-auto max-w-[1160px] px-4 sm:px-6">
        <PaperPlaneDecor className="pointer-events-none absolute -top-2 right-6 hidden h-12 w-16 rotate-6 opacity-80 lg:block" />
        <LegoBrickDecor
          color="#db2777"
          className="pointer-events-none absolute top-8 right-28 hidden h-9 w-16 -rotate-6 opacity-75 lg:block"
        />

        {/* Header — Shows "Newsletter" for non-staff, "Newsletter & Docs" for mentors/developers */}
        <div className="mb-8 max-w-2xl">
          <div className="text-xs font-extrabold tracking-widest text-[#db2777] uppercase">
            SPARK Labs Dispatch
          </div>
          <h1 className="font-display mt-1 text-3xl font-extrabold sm:text-4xl">
            {isStaff ? 'Newsletter & Docs' : 'Newsletter'}
          </h1>
          <p className="mt-2 text-sm text-[#3c4359] dark:text-[#b7c0d9]">
            {isStaff
              ? 'STEM research briefings, community shoutouts, plus shared Google Docs, Google Drive folders, and team files.'
              : 'STEM research notes, upcoming events, and student & mentor shoutouts from SPARK Labs.'}
          </p>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Newsletter sections"
          className="mb-6 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap gap-2">
            {visibleTabs.map(([id, label, icon, count]) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setTab(id);
                    setShowPostForm(false);
                    setShowDocForm(false);
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg border-2 border-[#111524] px-4 py-2 text-xs font-extrabold transition-all cursor-pointer sm:text-sm dark:border-[#3c4666] ${
                    active
                      ? 'bg-[#111524] text-white shadow-[3px_3px_0px_#db2777] dark:bg-[#db2777] dark:text-white'
                      : 'bg-white text-[#111524] hover:-translate-y-0.5 dark:bg-[#161c2d] dark:text-[#e2e8f0]'
                  }`}
                >
                  {icon}
                  <span>{label}</span>
                  <span className="rounded bg-black/15 px-1.5 py-0.5 text-[10px]">{count}</span>
                </button>
              );
            })}
          </div>

          {tab !== 'documents' && auth.isDeveloper && (
            <button
              type="button"
              onClick={() => setShowPostForm((prev) => !prev)}
              className="lego-btn lego-btn-pink px-4 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{tab === 'briefings' ? 'Post STEM Briefing' : 'Post Update / Shoutout'}</span>
            </button>
          )}

          {tab === 'documents' && isStaff && (
            <button
              type="button"
              onClick={() => setShowDocForm((prev) => !prev)}
              className="lego-btn lego-btn-blue px-4 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Google Doc / Drive / Note</span>
            </button>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className="mb-5 rounded-lg border-2 border-[#111524] bg-[#169c4b] px-4 py-2.5 text-xs font-extrabold text-white"
          >
            {feedback}
          </div>
        )}

        {/* DEVELOPER POST COMPOSER */}
        {showPostForm && auth.isDeveloper && tab !== 'documents' && (
          <form
            onSubmit={handlePublishPost}
            className="spark-card mb-6 bg-white p-5 dark:bg-[#161c2d]"
          >
            <h2 className="font-display text-lg font-extrabold">
              {tab === 'briefings' ? 'Publish New STEM Briefing' : 'Post Upcoming Update or Shoutout'}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="Headline"
                className="rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
              />
              <input
                type="text"
                value={postTag}
                onChange={(e) => setPostTag(e.target.value)}
                placeholder={tab === 'briefings' ? 'Tag (e.g. Math Research)' : 'Tag (e.g. Shoutout / Event)'}
                className="rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
              />
            </div>
            <input
              type="text"
              value={postSummary}
              onChange={(e) => setPostSummary(e.target.value)}
              placeholder="One-line summary"
              className="mt-3 w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
            />
            <textarea
              required
              rows={4}
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder="Write your briefing or shoutout..."
              className="mt-3 w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPostForm(false)}
                className="lego-btn lego-btn-cream px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="lego-btn lego-btn-green px-4 py-2 text-xs"
              >
                {busy ? 'Publishing...' : 'Publish Publicly'}
              </button>
            </div>
          </form>
        )}

        {/* MENTOR/DEV DOCUMENT + GOOGLE DRIVE / GOOGLE DOCS COMPOSER */}
        {showDocForm && isStaff && tab === 'documents' && (
          <form
            onSubmit={handleSaveDoc}
            className="spark-card mb-6 bg-white p-5 dark:bg-[#161c2d]"
          >
            <h2 className="font-display text-lg font-extrabold">
              Add Google Doc, Google Drive Folder, or Team Document
            </h2>

            {/* Source Type Quick Selector */}
            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  ['google-doc', 'Google Doc', <FileSpreadsheet key="gd" className="h-3.5 w-3.5" />],
                  ['google-drive', 'Google Drive Folder', <FolderOpen key="gf" className="h-3.5 w-3.5" />],
                  ['pdf-link', 'PDF / External Link', <ExternalLink key="gl" className="h-3.5 w-3.5" />],
                  ['note', 'Internal Team Note', <FileText key="gn" className="h-3.5 w-3.5" />],
                ] as const
              ).map(([src, label, icon]) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setDocSourceType(src)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-[#111524] px-3 py-1.5 text-xs font-extrabold cursor-pointer dark:border-[#3c4666] ${
                    docSourceType === src
                      ? 'bg-[#2563eb] text-white'
                      : 'bg-[#faf7f0] text-[#111524] dark:bg-[#0d111c] dark:text-[#e2e8f0]'
                  }`}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Document title (e.g. Spring 2027 Shared Google Drive)"
                className="rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
              />
              <select
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value as TeamDocument['category'])}
                className="rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
              >
                <option value="Planning">Planning</option>
                <option value="Curriculum">Curriculum</option>
                <option value="Safety & Forms">Safety &amp; Forms</option>
                <option value="PTSA & Outreach">PTSA &amp; Outreach</option>
              </select>
            </div>
            <input
              type="url"
              required={docSourceType === 'google-doc' || docSourceType === 'google-drive'}
              value={docUrl}
              onChange={(e) => setDocUrl(e.target.value)}
              placeholder={
                docSourceType === 'google-doc'
                  ? 'Paste Google Docs link (https://docs.google.com/document/d/...)'
                  : docSourceType === 'google-drive'
                    ? 'Paste Google Drive folder link (https://drive.google.com/drive/folders/...)'
                    : 'Optional link (https://...)'
              }
              className="mt-3 w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
            />
            <textarea
              rows={3}
              value={docContent}
              onChange={(e) => setDocContent(e.target.value)}
              placeholder="Summary, key notes, or instructions for mentors & board members..."
              className="mt-3 w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDocForm(false)}
                className="lego-btn lego-btn-cream px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="lego-btn lego-btn-blue px-4 py-2 text-xs"
              >
                {busy ? 'Saving...' : 'Save to Team Docs'}
              </button>
            </div>
          </form>
        )}

        {/* TAB 1 & 2: STEM BRIEFINGS / UPDATES */}
        {tab !== 'documents' && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {loading ? (
              <div className="col-span-full py-12 text-center text-sm font-bold text-[#5d647a]">
                Loading articles...
              </div>
            ) : (tab === 'briefings' ? briefings : updates).length === 0 ? (
              <div className="spark-card col-span-full bg-white p-8 text-center text-sm text-[#5d647a] dark:bg-[#161c2d] dark:text-[#b7c0d9]">
                No posts in this section yet.
              </div>
            ) : (
              (tab === 'briefings' ? briefings : updates).map((post) => (
                <article
                  key={post.id}
                  className="spark-card spark-card-hover flex flex-col justify-between bg-white p-6 dark:bg-[#161c2d]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block rounded border-2 border-[#111524] px-2.5 py-0.5 text-[11px] font-extrabold text-white ${
                          tab === 'briefings' ? 'bg-[#2563eb]' : 'bg-[#f26419]'
                        }`}
                      >
                        {post.tag}
                      </span>
                      <span className="text-xs font-semibold text-[#5d647a] dark:text-[#9ca6c2]">
                        {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h2 className="font-display mt-3 text-xl font-extrabold leading-snug">
                      {post.title}
                    </h2>
                    <p className="mt-1.5 text-sm font-semibold text-[#3c4359] dark:text-[#cbd5e1]">
                      {post.summary}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-[#3c4359] dark:text-[#b7c0d9]">
                      {post.body}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#dcdde4] pt-3 text-xs font-bold text-[#5d647a] dark:border-[#2d3652] dark:text-[#9ca6c2]">
                    <span>By {post.author}</span>
                    {auth.isDeveloper && (
                      <button
                        type="button"
                        onClick={() => void handleDeletePost(post.id)}
                        className="inline-flex items-center gap-1 text-[#db2777] hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {/* TAB 3: MENTOR & DEVELOPER DOCUMENTS + GOOGLE DRIVE/DOCS VAULT */}
        {tab === 'documents' && isStaff && (
          <div>
            <p className="mb-4 text-xs font-bold text-[#5d647a] dark:text-[#9ca6c2]">
              Tip: Double-click any document card (or click Edit) to open and update its notes or link directly.
            </p>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {docs.map((doc) => {
                const inferredSource: TeamDocSourceType =
                  doc.sourceType ||
                  (doc.url?.includes('docs.google.com')
                    ? 'google-doc'
                    : doc.url?.includes('drive.google.com')
                      ? 'google-drive'
                      : doc.url
                        ? 'pdf-link'
                        : 'note');
                const meta = SOURCE_META[inferredSource];
                return (
                  <div
                    key={doc.id}
                    onDoubleClick={() => openDocEditor(doc)}
                    title="Double-click to open & edit document"
                    className="spark-card spark-card-hover flex cursor-pointer flex-col justify-between bg-white p-5 dark:bg-[#161c2d]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded border border-[#111524] bg-[#eef2ff] px-2 py-0.5 text-[11px] font-extrabold text-[#2563eb] dark:border-[#3c4666] dark:bg-[#1f2947] dark:text-[#93c5fd]">
                            <Sparkles className="h-3 w-3" />
                            {doc.category}
                          </span>
                          <span
                            className={`rounded border border-[#111524]/30 px-2 py-0.5 text-[10px] font-extrabold ${meta.bg} ${meta.text}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#5d647a] dark:text-[#9ca6c2]">
                          {new Date(doc.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="font-display mt-3 text-lg font-extrabold">{doc.title}</h3>
                      {doc.content && (
                        <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-[#3c4359] dark:text-[#b7c0d9]">
                          {doc.content}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#dcdde4] pt-3 dark:border-[#2d3652]">
                      <span className="text-[11px] font-bold text-[#5d647a] dark:text-[#9ca6c2]">
                        Saved by {doc.author}
                      </span>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => openDocEditor(doc)}
                          aria-label={`Edit ${doc.title}`}
                          className="inline-flex items-center gap-1 text-xs font-extrabold text-[#169c4b] hover:underline dark:text-[#4ade80] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        {doc.url && (
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#2563eb] hover:underline dark:text-[#60a5fa]"
                          >
                            <span>
                              {inferredSource === 'google-doc'
                                ? 'Open Doc'
                                : inferredSource === 'google-drive'
                                  ? 'Open Drive'
                                  : 'Open'}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {(auth.isDeveloper || doc.authorId === auth.user?.id) && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteDoc(doc.id)}
                            aria-label={`Delete ${doc.title}`}
                            className="text-[#db2777] hover:opacity-80 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Double-Click Document Viewer & Live Editor Modal */}
        {editingDoc && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Edit document ${editingDoc.title}`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            onClick={() => setEditingDoc(null)}
          >
            <form
              onSubmit={handleUpdateDoc}
              onClick={(e) => e.stopPropagation()}
              className="spark-card w-full max-w-2xl bg-white p-6 text-[#111524] dark:bg-[#161c2d] dark:text-[#f3f5fc]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#dcdde4] pb-3 dark:border-[#2a3352]">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#2563eb] dark:text-[#60a5fa]">
                    Team Document Viewer &amp; Editor
                  </div>
                  <h2 className="font-display text-xl font-extrabold">{editingDoc.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  aria-label="Close document editor"
                  className="rounded-lg border-2 border-[#111524] p-1.5 hover:bg-[#f4f4f6] dark:border-[#3c4666] dark:hover:bg-[#242e4d] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold">Document Title *</label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as TeamDocument['category'])}
                    className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                  >
                    <option value="Planning">Planning</option>
                    <option value="Curriculum">Curriculum</option>
                    <option value="Safety & Forms">Safety &amp; Forms</option>
                    <option value="PTSA & Outreach">PTSA &amp; Outreach</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Document Type</label>
                  <select
                    value={editSourceType}
                    onChange={(e) => setEditSourceType(e.target.value as TeamDocSourceType)}
                    className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                  >
                    <option value="google-doc">Google Doc</option>
                    <option value="google-drive">Google Drive</option>
                    <option value="pdf-link">PDF / External Link</option>
                    <option value="note">Team Note</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">External URL (Optional)</label>
                  <input
                    type="url"
                    value={editUrl}
                    onChange={(e) => setEditUrl(e.target.value)}
                    placeholder="https://docs.google.com/..."
                    className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-1 block text-xs font-bold">Document Content / Notes</label>
                <textarea
                  rows={7}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm leading-relaxed dark:border-[#3c4666] dark:bg-[#0d111c]"
                />
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  {editUrl && (
                    <a
                      href={editUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2563eb] hover:underline dark:text-[#93c5fd]"
                    >
                      <span>Open Linked Document</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingDoc(null)}
                    className="lego-btn lego-btn-cream px-4 py-2 text-xs"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="lego-btn lego-btn-green px-5 py-2 text-xs disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{busy ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
