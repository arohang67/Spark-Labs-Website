import React, { useEffect, useState } from 'react';
import { ShieldCheck, LogOut, LayoutDashboard, KeyRound, UserCheck, Mail } from 'lucide-react';
import { LIBRARY_BRANCHES } from '../data/defaultContent';
import { useSpark } from '../context/SparkContext';
import type { LibraryBranch, UserRole } from '../types/spark';

interface SignInPageProps {
  initialMode?: 'signin' | 'register' | 'developer';
  onSuccessDashboard: (subtab?: string) => void;
  onSuccessHome: () => void;
}

export function SignInPage({
  initialMode = 'signin',
  onSuccessDashboard,
  onSuccessHome,
}: SignInPageProps) {
  const {
    auth,
    devStatus,
    devEditMode,
    setDevEditMode,
    loginWithEmail,
    registerAccount,
    claimDeveloperPassword,
    loginDeveloper,
    loginWithGoogle,
    logout,
  } = useSpark();

  const [mode, setMode] = useState<'signin' | 'register' | 'developer'>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Sign-In state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('mentor');
  const [regBranch, setRegBranch] = useState<LibraryBranch>('South Riding');

  // Developer state
  const [devEmail, setDevEmail] = useState(devStatus.devEmail || 'arohang6@gmail.com');
  const [devPassword, setDevPassword] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const inputClass =
    'w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3.5 py-2 text-sm text-[#111524] focus:border-[#db2777] focus:bg-white focus:outline-none dark:border-[#3c4666] dark:bg-[#0d111c] dark:text-[#f3f5fc] dark:focus:border-[#f472b6]';

  const handleGoogle = async () => {
    setErrorMsg(null);
    setBusy(true);
    const res = await loginWithGoogle();
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Google sign-in failed.');
    } else {
      onSuccessDashboard();
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    const res = await loginWithEmail(email, password);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Sign-in failed.');
    } else {
      onSuccessDashboard();
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setBusy(true);
    const res = await registerAccount({
      name: regName,
      email: regEmail,
      password: regPassword,
      role: regRole,
      branch: regBranch,
    });
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not create account.');
    } else {
      onSuccessDashboard();
    }
  };

  const handleDeveloperAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    const res = devStatus.needsFirstRunClaim
      ? await claimDeveloperPassword(devEmail, devPassword)
      : await loginDeveloper(devEmail, devPassword);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Developer authentication failed.');
    } else {
      setSuccessMsg(
        'Developer Mode unlocked! Edit page copy or the timeline publicly, post newsletters, and manage accounts.',
      );
      setDevPassword('');
      onSuccessDashboard();
    }
  };

  if (auth.user) {
    return (
      <div className="min-h-[72vh] bg-[#faf7f0] py-14 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc]">
        <div className="mx-auto max-w-xl px-4">
          <div className="spark-card bg-white p-8 dark:bg-[#161c2d]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-[#169c4b]">Signed In</div>
                <h1 className="font-display mt-1 text-3xl font-extrabold">{auth.user.name}</h1>
                <p className="mt-1 text-sm text-[#3c4359] dark:text-[#b7c0d9]">
                  {auth.user.email} · {auth.user.role.toUpperCase()} · {auth.user.branch}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded border-2 border-[#111524] bg-[#e8fdf5] text-[#169c4b]">
                {auth.isDeveloper ? <ShieldCheck className="h-6 w-6" /> : <UserCheck className="h-6 w-6" />}
              </div>
            </div>

            {auth.isDeveloper && (
              <div className="mt-6 rounded border-2 border-[#111524] bg-[#faf7f0] p-4 dark:border-[#3c4666] dark:bg-[#0d111c]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold">Developer Mode Controls</div>
                    <p className="text-xs text-[#3c4359] dark:text-[#b7c0d9]">
                      Toggle inline editing to update text or the 2026–2027 timeline live.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDevEditMode(!devEditMode);
                      if (!devEditMode) onSuccessHome();
                    }}
                    className={`rounded border-2 border-[#111524] px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                      devEditMode ? 'bg-[#169c4b] text-white' : 'bg-[#2563eb] text-white'
                    }`}
                  >
                    {devEditMode ? 'Edit Mode: ON' : 'Enable Edit Mode'}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onSuccessDashboard()}
                className="lego-btn lego-btn-pink px-5 py-2.5 text-sm"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Open Dashboard</span>
              </button>
              {auth.isDeveloper && (
                <>
                  <button
                    type="button"
                    onClick={() => onSuccessDashboard('accounts')}
                    className="lego-btn lego-btn-orange px-4 py-2.5 text-sm"
                  >
                    Manage Accounts
                  </button>
                  <button
                    type="button"
                    onClick={() => onSuccessDashboard('analytics')}
                    className="lego-btn lego-btn-purple px-4 py-2.5 text-sm"
                  >
                    View Analytics
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => void logout()}
                className="lego-btn lego-btn-cream px-4 py-2.5 text-sm"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[78vh] bg-[#faf7f0] py-12 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc] sm:py-16">
      <div className="mx-auto max-w-md px-4">
        <div className="mb-6 text-center">
          <div className="font-display text-2xl font-extrabold">SPARK Labs Portal</div>
          <p className="mt-1 text-sm text-[#3c4359] dark:text-[#b7c0d9]">
            Access your pink mentoring dashboard, shared docs, and welcome letter.
          </p>
        </div>

        <div className="spark-card bg-white p-6 dark:bg-[#161c2d] sm:p-8">
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mb-6 grid grid-cols-3 gap-1 rounded border-2 border-[#111524] bg-[#faf7f0] p-1 dark:border-[#3c4666] dark:bg-[#0d111c]"
          >
            {(
              [
                ['signin', 'Sign In'],
                ['register', 'Create Account'],
                ['developer', 'Developer'],
              ] as const
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={mode === tab}
                onClick={() => {
                  setMode(tab);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`rounded px-2 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === tab
                    ? 'bg-[#db2777] text-white'
                    : 'text-[#3c4359] hover:text-[#111524] dark:text-[#b7c0d9] dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded border-2 border-[#f26419] bg-[#fff3eb] px-3.5 py-2.5 text-xs font-semibold text-[#111524]"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 rounded border-2 border-[#169c4b] bg-[#e8fdf5] px-3.5 py-2.5 text-xs font-semibold text-[#111524]"
            >
              {successMsg}
            </div>
          )}

          {mode === 'signin' && (
            <div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogle()}
                className="flex w-full items-center justify-center gap-2.5 rounded border-2 border-[#111524] bg-white px-4 py-2.5 text-sm font-bold text-[#111524] shadow-[3px_3px_0px_#111524] transition-transform hover:-translate-y-0.5 dark:border-[#3c4666] dark:bg-[#0d111c] dark:text-white cursor-pointer disabled:opacity-60"
              >
                <span className="font-display text-base font-extrabold text-[#2563eb]">G</span>
                <span>Continue with Google</span>
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-[#5d647a] dark:text-[#9ca6c2]">
                <span className="h-px flex-1 bg-[#dcdde4] dark:bg-[#2d3652]" />
                <span>or sign in with username or email</span>
                <span className="h-px flex-1 bg-[#dcdde4] dark:bg-[#2d3652]" />
              </div>

              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label htmlFor="signin-email" className="mb-1 block text-xs font-bold">
                    Username or Email
                  </label>
                  <input
                    id="signin-email"
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Joe or you@example.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="signin-password" className="mb-1 block text-xs font-bold">
                    Password
                  </label>
                  <input
                    id="signin-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="lego-btn lego-btn-blue w-full py-2.5 text-sm disabled:opacity-60"
                >
                  {busy ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-[#5d647a] dark:text-[#9ca6c2]">
                New to SPARK Labs?{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="font-bold text-[#db2777] underline underline-offset-2 cursor-pointer"
                >
                  Create an Account
                </button>
              </p>
            </div>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="flex items-start gap-2 rounded border border-[#db2777]/40 bg-[#fdf2f8] p-2.5 text-[11px] font-semibold text-[#831843] dark:bg-[#2a1324] dark:text-[#fbcfe8]">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#db2777]" />
                <span>You&apos;ll automatically receive a SPARK Welcome Letter when your account is created.</span>
              </div>
              <div>
                <label htmlFor="reg-name" className="mb-1 block text-xs font-bold">
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Maya Chen"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="mb-1 block text-xs font-bold">
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="reg-password" className="mb-1 block text-xs font-bold">
                  Password (8+ characters)
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={8}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reg-role" className="mb-1 block text-xs font-bold">
                    Account Role
                  </label>
                  <select
                    id="reg-role"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserRole)}
                    className={inputClass}
                  >
                    <option value="mentor">High School Mentor</option>
                    <option value="parent">Parent / Caregiver</option>
                    <option value="student">K-8 Student</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="reg-branch" className="mb-1 block text-xs font-bold">
                    Library Hub
                  </label>
                  <select
                    id="reg-branch"
                    value={regBranch}
                    onChange={(e) => setRegBranch(e.target.value as LibraryBranch)}
                    className={inputClass}
                  >
                    {LIBRARY_BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="lego-btn lego-btn-green w-full py-2.5 text-sm disabled:opacity-60"
              >
                {busy ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          {mode === 'developer' && (
            <div>
              <div className="mb-4 flex items-start gap-2.5 rounded border-2 border-[#111524] bg-[#faf7f0] p-3 text-xs text-[#3c4359] dark:border-[#3c4666] dark:bg-[#0d111c] dark:text-[#b7c0d9]">
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#f26419]" />
                <div>
                  <div className="font-bold text-[#111524] dark:text-white">
                    {devStatus.needsFirstRunClaim
                      ? 'First-Run Developer Password Setup'
                      : 'Developer Mode Sign-In'}
                  </div>
                  <p className="mt-0.5 leading-relaxed">
                    {devStatus.needsFirstRunClaim
                      ? `Claim your one-time developer password for ${devStatus.devEmail} (stored securely with scrypt hashing).`
                      : `Sign in as ${devStatus.devEmail} to edit public copy, edit the timeline, post newsletters, and manage accounts.`}
                  </p>
                </div>
              </div>

              <form onSubmit={handleDeveloperAuth} className="space-y-4">
                <div>
                  <label htmlFor="dev-email" className="mb-1 block text-xs font-bold">
                    Developer Email
                  </label>
                  <input
                    id="dev-email"
                    type="email"
                    required
                    value={devEmail}
                    onChange={(e) => setDevEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="dev-password" className="mb-1 block text-xs font-bold">
                    {devStatus.needsFirstRunClaim ? 'Choose Developer Password (8+ chars)' : 'Developer Password'}
                  </label>
                  <input
                    id="dev-password"
                    type="password"
                    required
                    minLength={8}
                    value={devPassword}
                    onChange={(e) => setDevPassword(e.target.value)}
                    placeholder="Enter developer password"
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="lego-btn lego-btn-orange w-full py-2.5 text-sm disabled:opacity-60"
                >
                  {busy
                    ? 'Verifying...'
                    : devStatus.needsFirstRunClaim
                      ? 'Set Developer Password & Enter Dev Mode'
                      : 'Enter Developer Mode'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
