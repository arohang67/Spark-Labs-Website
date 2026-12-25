import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_CMS_CONTENT, DEFAULT_TIMELINE_MILESTONES } from '../data/defaultContent';
import {
  readPublicCmsFromFirestore,
  signInWithGoogleFirebase,
  signOutFirebase,
  writePublicCmsToFirestore,
} from '../lib/firebase';
import type {
  AnalyticsEventType,
  AuthState,
  CmsEntries,
  LibraryBranch,
  SectionBackgroundConfig,
  SectionBackgroundMap,
  ThemePreference,
  TimelineMilestone,
  UserRole,
} from '../types/spark';

interface SparkContextValue {
  themePreference: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  setThemePreference: (pref: ThemePreference) => void;
  cms: CmsEntries;
  drafts: CmsEntries;
  dirtyCount: number;
  devEditMode: boolean;
  setDevEditMode: (v: boolean) => void;
  setDraftValue: (key: string, value: string) => void;
  getText: (key: string) => string;
  saveDrafts: () => Promise<{ ok: boolean; error?: string }>;
  discardDrafts: () => void;
  resetAllCmsDefaults: () => Promise<void>;
  savingCms: boolean;
  cmsUpdatedAt: string | null;
  timeline: TimelineMilestone[];
  saveTimeline: (milestones: TimelineMilestone[]) => Promise<{ ok: boolean; error?: string }>;
  sectionBackgrounds: SectionBackgroundMap;
  saveSectionBackground: (
    sectionId: string,
    config: SectionBackgroundConfig,
  ) => Promise<{ ok: boolean; error?: string }>;
  auth: AuthState;
  refreshUserPoints: () => Promise<void>;
  devStatus: { devEmail: string; configured: boolean; needsFirstRunClaim: boolean };
  refreshDevStatus: () => Promise<void>;
  unreadNotifications: number;
  refreshUnreadNotifications: () => Promise<void>;
  welcomeBanner: string | null;
  clearWelcomeBanner: () => void;
  loginWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerAccount: (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    branch: LibraryBranch;
  }) => Promise<{ ok: boolean; error?: string }>;
  claimDeveloperPassword: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginDeveloper: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  trackEvent: (eventType: AnalyticsEventType, target: string) => void;
  visitorId: string;
}

const SparkContext = createContext<SparkContextValue | null>(null);

function makeVisitorId(): string {
  try {
    const existing = sessionStorage.getItem('spark_visitor_id');
    if (existing) return existing;
    const id = `vis-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem('spark_visitor_id', id);
    return id;
  } catch {
    return `vis-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getStoredTheme(): ThemePreference {
  try {
    const raw = localStorage.getItem('spark_theme_pref');
    if (raw === 'light' || raw === 'dark' || raw === 'auto') return raw;
  } catch {
    // Ignore storage error
  }
  return 'auto';
}

export function SparkProvider({ children }: { children: React.ReactNode }) {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(getStoredTheme);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)').matches : false,
  );
  const [cmsOverrides, setCmsOverrides] = useState<CmsEntries>({});
  const [cmsUpdatedAt, setCmsUpdatedAt] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<TimelineMilestone[]>(DEFAULT_TIMELINE_MILESTONES);
  const [sectionBackgrounds, setSectionBackgrounds] = useState<SectionBackgroundMap>({
    context: { presetId: 'grass-bottom', color1: '#22c55e', color2: '#15803d' },
  });
  const [drafts, setDrafts] = useState<CmsEntries>({});
  const [devEditMode, setDevEditMode] = useState(false);
  const [savingCms, setSavingCms] = useState(false);
  const [auth, setAuth] = useState<AuthState>({ token: null, user: null, isDeveloper: false });
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);
  const [devStatus, setDevStatus] = useState({
    devEmail: 'arohang6@gmail.com',
    configured: false,
    needsFirstRunClaim: true,
  });
  const visitorIdRef = useRef<string>(makeVisitorId());

  const resolvedTheme: 'light' | 'dark' =
    themePreference === 'auto' ? (systemDark ? 'dark' : 'light') : themePreference;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [resolvedTheme]);

  const setThemePreference = useCallback((pref: ThemePreference) => {
    setThemePreferenceState(pref);
    try {
      localStorage.setItem('spark_theme_pref', pref);
    } catch {
      // Ignore storage error
    }
  }, []);

  const refreshDevStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/dev-status');
      if (res.ok) {
        const data = await res.json();
        setDevStatus(data);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  const refreshUnreadNotifications = useCallback(async () => {
    if (!auth.token) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUnreadNotifications(Number(data.unreadCount) || 0);
      }
    } catch {
      // Ignore transient errors
    }
  }, [auth.token]);

  useEffect(() => {
    void refreshUnreadNotifications();
  }, [refreshUnreadNotifications]);

  const refreshUserPoints = useCallback(async () => {
    if (!auth.token) return;
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setAuth((prev) => (prev.token ? { ...prev, user: data.user } : prev));
        }
      }
    } catch {
      // ignore
    }
  }, [auth.token]);

  useEffect(() => {
    let active = true;
    async function hydratePublicContent() {
      try {
        const [apiRes, timelineRes, bgRes, fbEntries] = await Promise.all([
          fetch('/api/cms').then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch('/api/timeline').then((r) => (r.ok ? r.json() : null)).catch(() => null),
          fetch('/api/section-backgrounds').then((r) => (r.ok ? r.json() : null)).catch(() => null),
          readPublicCmsFromFirestore().catch(() => null),
        ]);
        if (!active) return;
        const merged: CmsEntries = {
          ...(fbEntries || {}),
          ...(apiRes?.entries || {}),
        };
        setCmsOverrides(merged);
        if (apiRes?.updatedAt) setCmsUpdatedAt(apiRes.updatedAt);
        if (Array.isArray(timelineRes?.milestones) && timelineRes.milestones.length > 0) {
          setTimeline(timelineRes.milestones);
        }
        if (bgRes?.backgrounds && typeof bgRes.backgrounds === 'object') {
          setSectionBackgrounds(bgRes.backgrounds);
        }
      } catch {
        // Defaults remain active
      }
    }
    void hydratePublicContent();
    void refreshDevStatus();
    return () => {
      active = false;
    };
  }, [refreshDevStatus]);

  const cms = useMemo<CmsEntries>(
    () => ({ ...DEFAULT_CMS_CONTENT, ...cmsOverrides }),
    [cmsOverrides],
  );

  const getText = useCallback(
    (key: string) => {
      if (key in drafts) return drafts[key];
      return cms[key] ?? DEFAULT_CMS_CONTENT[key] ?? '';
    },
    [cms, drafts],
  );

  const setDraftValue = useCallback((key: string, value: string) => {
    setDrafts((prev) => ({ ...prev, [key]: value }));
  }, []);

  const dirtyCount = useMemo(() => {
    let count = 0;
    for (const [k, v] of Object.entries(drafts)) {
      if (v.trim() !== (cms[k] ?? '').trim()) count += 1;
    }
    return count;
  }, [drafts, cms]);

  const saveDrafts = useCallback(async () => {
    if (!auth.token || !auth.isDeveloper) {
      return { ok: false, error: 'Sign in with Developer Mode to save public text changes.' };
    }
    setSavingCms(true);
    try {
      const res = await fetch('/api/cms', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({ entries: drafts }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not save changes.' };
      }
      setCmsOverrides(data.entries || {});
      setCmsUpdatedAt(data.updatedAt || new Date().toISOString());
      setDrafts({});
      void writePublicCmsToFirestore(data.entries || {}, auth.user?.email || 'developer').catch(() => {});
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error saving public changes.' };
    } finally {
      setSavingCms(false);
    }
  }, [auth, drafts]);

  const saveTimeline = useCallback(
    async (milestones: TimelineMilestone[]) => {
      if (!auth.token || !auth.isDeveloper) {
        return { ok: false, error: 'Developer Mode required to edit the timeline.' };
      }
      try {
        const res = await fetch('/api/timeline', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${auth.token}`,
          },
          body: JSON.stringify({ milestones }),
        });
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data.error || 'Could not save timeline.' };
        setTimeline(data.milestones || milestones);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error saving timeline.' };
      }
    },
    [auth],
  );

  const saveSectionBackground = useCallback(
    async (sectionId: string, config: SectionBackgroundConfig) => {
      if (!auth.token || !auth.isDeveloper) {
        return { ok: false, error: 'Developer Mode required to customize section backgrounds.' };
      }
      try {
        const res = await fetch('/api/section-backgrounds', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${auth.token}`,
          },
          body: JSON.stringify({ sectionId, config }),
        });
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data.error || 'Could not save background.' };
        if (data.backgrounds) setSectionBackgrounds(data.backgrounds);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error saving background.' };
      }
    },
    [auth],
  );

  const discardDrafts = useCallback(() => {
    setDrafts({});
  }, []);

  const resetAllCmsDefaults = useCallback(async () => {
    if (!auth.token || !auth.isDeveloper) return;
    setSavingCms(true);
    try {
      const res = await fetch('/api/cms', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${auth.token}` },
      });
      if (res.ok) {
        setCmsOverrides({});
        setDrafts({});
        setCmsUpdatedAt(new Date().toISOString());
      }
    } finally {
      setSavingCms(false);
    }
  }, [auth]);

  const trackEvent = useCallback((eventType: AnalyticsEventType, target: string) => {
    void fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType, target, visitorId: visitorIdRef.current }),
    }).catch(() => {});
  }, []);

  const showWelcomeNotice = useCallback((email: string, status?: string) => {
    if (status === 'sent') {
      setWelcomeBanner(`Welcome letter emailed to ${email} and saved in your Notifications inbox!`);
    } else {
      setWelcomeBanner(`Welcome to SPARK Labs! Your welcome letter is waiting in Notifications.`);
    }
  }, []);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Sign-in failed.' };
      setAuth({ token: data.token, user: data.user, isDeveloper: Boolean(data.isDeveloper) });
      showWelcomeNotice(data.user.email, data.welcomeStatus);
      return { ok: true };
    },
    [showWelcomeNotice],
  );

  const registerAccount = useCallback(
    async (input: { name: string; email: string; password: string; role: UserRole; branch: LibraryBranch }) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Registration failed.' };
      setAuth({ token: data.token, user: data.user, isDeveloper: Boolean(data.isDeveloper) });
      showWelcomeNotice(data.user.email, data.welcomeStatus);
      return { ok: true };
    },
    [showWelcomeNotice],
  );

  const claimDeveloperPassword = useCallback(
    async (email: string, password: string) => {
      const res = await fetch('/api/auth/dev-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Could not claim developer password.' };
      setAuth({ token: data.token, user: data.user, isDeveloper: true });
      setDevEditMode(true);
      await refreshDevStatus();
      showWelcomeNotice(data.user.email, data.welcomeStatus);
      return { ok: true };
    },
    [refreshDevStatus, showWelcomeNotice],
  );

  const loginDeveloper = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/dev-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Developer sign-in failed.' };
    setAuth({ token: data.token, user: data.user, isDeveloper: true });
    setDevEditMode(true);
    return { ok: true };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      const fbUser = await signInWithGoogleFirebase();
      if (!fbUser || !fbUser.email) {
        return { ok: false, error: 'Google sign-in did not return an email.' };
      }
      const res = await fetch('/api/auth/google-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: fbUser.uid,
          email: fbUser.email,
          name: fbUser.displayName || fbUser.email.split('@')[0],
        }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Account sync failed.' };
      setAuth({ token: data.token, user: data.user, isDeveloper: Boolean(data.isDeveloper) });
      showWelcomeNotice(data.user.email, data.welcomeStatus);
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign-in cancelled.';
      return { ok: false, error: message };
    }
  }, [showWelcomeNotice]);

  const logout = useCallback(async () => {
    await signOutFirebase();
    setAuth({ token: null, user: null, isDeveloper: false });
    setDevEditMode(false);
    setDrafts({});
    setUnreadNotifications(0);
    setWelcomeBanner(null);
  }, []);

  const value: SparkContextValue = {
    themePreference,
    resolvedTheme,
    setThemePreference,
    cms,
    drafts,
    dirtyCount,
    devEditMode,
    setDevEditMode,
    setDraftValue,
    getText,
    saveDrafts,
    discardDrafts,
    resetAllCmsDefaults,
    savingCms,
    cmsUpdatedAt,
    timeline,
    saveTimeline,
    sectionBackgrounds,
    saveSectionBackground,
    auth,
    refreshUserPoints,
    devStatus,
    refreshDevStatus,
    unreadNotifications,
    refreshUnreadNotifications,
    welcomeBanner,
    clearWelcomeBanner: () => setWelcomeBanner(null),
    loginWithEmail,
    registerAccount,
    claimDeveloperPassword,
    loginDeveloper,
    loginWithGoogle,
    logout,
    trackEvent,
    visitorId: visitorIdRef.current,
  };

  return <SparkContext.Provider value={value}>{children}</SparkContext.Provider>;
}

export function useSpark() {
  const ctx = useContext(SparkContext);
  if (!ctx) throw new Error('useSpark must be used inside SparkProvider');
  return ctx;
}
