import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Mail, CheckCheck, Send, Lock, Sparkles, FileText, CalendarDays, Users } from 'lucide-react';
import { useSpark } from '../context/SparkContext';
import type { NotificationItem } from '../types/spark';

interface NotificationsPageProps {
  onRequireSignIn: () => void;
}

export function NotificationsPage({ onRequireSignIn }: NotificationsPageProps) {
  const { auth, refreshUnreadNotifications } = useSpark();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!auth.token) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data.notifications || []);
      }
    } finally {
      setLoading(false);
    }
  }, [auth.token]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id: string) => {
    if (!auth.token) return;
    const res = await fetch(`/api/notifications/${id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      const updated = await res.json();
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
      void refreshUnreadNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    if (!auth.token) return;
    const res = await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      const uid = auth.user?.id || '';
      setItems((prev) =>
        prev.map((n) => (n.readBy.includes(uid) ? n : { ...n, readBy: [...n.readBy, uid] })),
      );
      void refreshUnreadNotifications();
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token || !auth.isDeveloper) return;
    setSending(true);
    try {
      const res = await fetch('/api/notifications/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          title: broadcastTitle,
          message: broadcastMsg,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setItems((prev) => [data, ...prev]);
        setBroadcastTitle('');
        setBroadcastMsg('');
        setFeedback('Notification sent to all mentors and developers!');
        window.setTimeout(() => setFeedback(null), 3500);
        void refreshUnreadNotifications();
      } else {
        setFeedback(data.error || 'Could not send broadcast.');
      }
    } finally {
      setSending(false);
    }
  };

  if (!auth.user) {
    return (
      <div className="min-h-[72vh] bg-[#faf7f0] py-16 text-[#111524] dark:bg-[#0d111c] dark:text-[#f3f5fc]">
        <div className="mx-auto max-w-md px-4">
          <div className="spark-card bg-white p-8 text-center dark:bg-[#161c2d]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border-2 border-[#111524] bg-[#fce7f3] text-[#db2777]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="font-display mt-4 text-2xl font-extrabold">Notifications Inbox</h1>
            <p className="mt-2 text-sm text-[#3c4359] dark:text-[#b7c0d9]">
              Sign in to read your SPARK Labs Welcome Letter, mentor alerts, and shared document updates.
            </p>
            <button
              type="button"
              onClick={onRequireSignIn}
              className="lego-btn lego-btn-pink mt-5 px-5 py-2.5 text-sm"
            >
              Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  const uid = auth.user.id;
  const unreadCount = items.filter((n) => !n.readBy.includes(uid)).length;

  const iconForKind = (kind: NotificationItem['kind']) => {
    switch (kind) {
      case 'welcome':
        return <Mail className="h-4 w-4 text-[#db2777]" />;
      case 'document':
        return <FileText className="h-4 w-4 text-[#2563eb]" />;
      case 'session':
        return <CalendarDays className="h-4 w-4 text-[#169c4b]" />;
      case 'enrollment':
        return <Users className="h-4 w-4 text-[#f26419]" />;
      default:
        return <Sparkles className="h-4 w-4 text-[#7c3aed]" />;
    }
  };

  return (
    <div className="min-h-[78vh] bg-[#faf7f0] py-10 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc] sm:py-14">
      <div className="mx-auto max-w-[960px] px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-extrabold tracking-widest text-[#db2777] uppercase">
              <Bell className="h-3.5 w-3.5" />
              <span>Mentor & Developer Alerts</span>
            </div>
            <h1 className="font-display mt-1 text-3xl font-extrabold">
              Notifications {unreadCount > 0 && `(${unreadCount} unread)`}
            </h1>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              className="lego-btn lego-btn-cream px-3.5 py-2 text-xs"
            >
              <CheckCheck className="h-4 w-4" />
              <span>Mark All Read</span>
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

        {/* Developer Broadcast Form */}
        {auth.isDeveloper && (
          <form
            onSubmit={handleBroadcast}
            className="spark-card mb-6 bg-white p-5 dark:bg-[#161c2d]"
          >
            <div className="text-xs font-extrabold tracking-wide text-[#f26419] uppercase">
              Developer Broadcast
            </div>
            <h2 className="font-display mt-0.5 text-lg font-extrabold">
              Send Alert to All Mentors & Board Members
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3">
              <input
                type="text"
                required
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                placeholder="Alert title (e.g. Saturday Room Moved to Study Room B)"
                className="rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
              />
              <textarea
                required
                rows={2}
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder="Write a quick note for the mentor team..."
                className="rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
              />
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={sending}
                className="lego-btn lego-btn-orange px-4 py-2 text-xs"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sending ? 'Sending...' : 'Send Team Notification'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Notifications List */}
        {loading ? (
          <div className="py-12 text-center text-sm font-bold text-[#5d647a]">Loading inbox...</div>
        ) : items.length === 0 ? (
          <div className="spark-card bg-white p-8 text-center text-sm text-[#5d647a] dark:bg-[#161c2d] dark:text-[#b7c0d9]">
            You are all caught up!
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map((n) => {
              const isRead = n.readBy.includes(uid);
              return (
                <div
                  key={n.id}
                  className={`spark-card p-5 transition-colors ${
                    n.kind === 'welcome'
                      ? 'bg-[#fdf2f8] dark:bg-[#2a1324]'
                      : 'bg-white dark:bg-[#161c2d]'
                  } ${!isRead ? 'ring-2 ring-[#db2777]' : 'opacity-90'}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#111524] bg-white dark:border-[#3c4666] dark:bg-[#0d111c]">
                        {iconForKind(n.kind)}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-base font-extrabold">{n.title}</h2>
                          {!isRead && (
                            <span className="rounded bg-[#db2777] px-1.5 py-0.5 text-[10px] font-extrabold text-white uppercase">
                              New
                            </span>
                          )}
                          {n.kind === 'welcome' && (
                            <span className="rounded border border-[#111524] bg-white px-2 py-0.5 text-[10px] font-bold text-[#111524] dark:bg-[#0d111c] dark:text-[#f9a8d4]">
                              {n.emailStatus === 'sent' ? 'Emailed + In-App' : 'Welcome Letter'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold text-[#5d647a] dark:text-[#9ca6c2]">
                          {new Date(n.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => void handleMarkRead(n.id)}
                        className="rounded border-2 border-[#111524] bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#111524] hover:bg-[#fce7f3] dark:border-[#3c4666] dark:bg-[#0d111c] dark:text-white cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-[#2a3147] dark:text-[#d5dcef]">
                    {n.message}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
