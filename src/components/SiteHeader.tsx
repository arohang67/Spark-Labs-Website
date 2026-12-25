import { useState } from 'react';
import { Menu, X, ShieldCheck, Bell, Sun, Moon, Monitor, PanelLeft } from 'lucide-react';
import type { PageTab, ThemePreference } from '../types/spark';
import { useSpark } from '../context/SparkContext';

interface SiteHeaderProps {
  activeTab: PageTab;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  onSelectTab: (tab: PageTab) => void;
  onJumpToSection: (sectionId: string) => void;
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'auto', label: 'Auto', icon: Monitor },
  { value: 'dark', label: 'Dark', icon: Moon },
];

export function SiteHeader({
  activeTab,
  drawerOpen,
  onToggleDrawer,
  onSelectTab,
  onJumpToSection,
}: SiteHeaderProps) {
  const { auth, unreadNotifications, themePreference, setThemePreference, trackEvent } = useSpark();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaff = Boolean(
    auth.isDeveloper || auth.user?.role === 'mentor' || auth.user?.role === 'admin',
  );
  const newsletterLabel = isStaff ? 'Newsletter & Docs' : 'Newsletter';
  const showDashboard = Boolean(auth.user);

  const handleDirectoryClick = (sectionId: string) => {
    setMobileOpen(false);
    trackEvent('directory_jump', sectionId);
    onJumpToSection(sectionId);
  };

  const handleNavClick = (tab: PageTab) => {
    setMobileOpen(false);
    onSelectTab(tab);
  };

  const handleNotificationClick = () => {
    setMobileOpen(false);
    if (auth.user) {
      onSelectTab('notifications');
    } else {
      onSelectTab('signin');
    }
  };

  const navLinkClass = (isActive: boolean) =>
    `whitespace-nowrap shrink-0 text-sm font-semibold transition-colors cursor-pointer pb-0.5 ${
      isActive
        ? 'border-b-[2.5px] border-[#db2777] text-[#111524] dark:text-white'
        : 'text-[#3c4359] hover:text-[#111524] dark:text-[#b7c0d9] dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b-[2.5px] border-[#111524] bg-white/95 backdrop-blur-sm transition-colors dark:border-[#2d3652] dark:bg-[#0d111c]/95">
      <div className="mx-auto flex max-w-[1340px] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6">
        {/* Zone 1: Building Block + Side Panel Trigger next to SPARK LABS + Notification Bell */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            data-testid="open-side-panel-btn"
            onClick={onToggleDrawer}
            aria-label={drawerOpen ? 'Close SPARK Labs navigation panel' : 'Open SPARK Labs navigation panel'}
            aria-expanded={drawerOpen}
            className="group flex items-center gap-2 rounded-lg border-2 border-transparent px-1.5 py-1 whitespace-nowrap transition-colors hover:border-[#111524] hover:bg-[#faf7f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] dark:hover:border-[#3c4666] dark:hover:bg-[#161c2d] cursor-pointer"
          >
            {/* Shaded Building Block with Side-Panel Icon */}
            <span className="flex flex-col items-center" aria-hidden="true">
              <span className="mb-[-1.5px] flex gap-1">
                <span className="h-[3.5px] w-[7px] rounded-t-[2px] bg-[#fb923c]" />
                <span className="h-[3.5px] w-[7px] rounded-t-[2px] bg-[#fb923c]" />
              </span>
              <span className="flex h-7 w-8 items-center justify-center rounded-[5px] bg-[#f26419] text-white shadow-[0_3px_0_#c2410c] transition-transform group-hover:-translate-y-0.5">
                <PanelLeft className="h-4 w-4" />
              </span>
            </span>

            <span className="font-display text-sm font-extrabold tracking-tight text-[#111524] dark:text-white sm:text-base">
              SPARK <span className="text-[#db2777]">LABS</span>
            </span>
          </button>

          {/* Notification Bell directly next to SPARK LABS */}
          <button
            type="button"
            onClick={handleNotificationClick}
            aria-label={
              unreadNotifications > 0
                ? `Notifications (${unreadNotifications} unread)`
                : 'Notifications'
            }
            title={auth.user ? 'Open Notifications' : 'Sign in to view Notifications'}
            className={`relative flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#111524] transition-transform hover:-translate-y-0.5 cursor-pointer sm:h-9 sm:w-9 dark:border-[#3c4666] ${
              activeTab === 'notifications'
                ? 'bg-[#db2777] text-white'
                : 'bg-[#fdf2f8] text-[#db2777] hover:bg-[#fce7f3] dark:bg-[#231325] dark:text-[#f472b6]'
            }`}
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full border border-[#111524] bg-[#f26419] px-1 text-[10px] font-extrabold leading-none text-white">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>
        </div>

        {/* Zone 2: Clean Single-Line Tab Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-5 lg:flex xl:gap-6">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className={navLinkClass(activeTab === 'home')}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('team')}
            className={navLinkClass(activeTab === 'team')}
          >
            Our Team
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('newsletter')}
            className={navLinkClass(activeTab === 'newsletter')}
          >
            {newsletterLabel}
          </button>
          {showDashboard && (
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className={navLinkClass(activeTab === 'dashboard')}
            >
              Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => handleNavClick(auth.user ? 'account' : 'signin')}
            className={`inline-flex items-center gap-1.5 ${navLinkClass(
              activeTab === 'signin' || activeTab === 'account',
            )}`}
          >
            {auth.isDeveloper && (
              <ShieldCheck className="h-4 w-4 text-[#169c4b]" aria-hidden="true" />
            )}
            {auth.user ? auth.user.name.split(' ')[0] : 'Sign In'}
          </button>
        </nav>

        {/* Zone 3: 3-Setting Theme Toggle Switch + Join Cohort 1 + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div
            role="radiogroup"
            aria-label="Color theme mode"
            className="inline-flex items-center rounded-lg border-2 border-[#111524] bg-[#faf7f0] p-0.5 dark:border-[#3c4666] dark:bg-[#141928]"
          >
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = themePreference === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={`${opt.label} theme`}
                  title={`${opt.label} mode`}
                  onClick={() => setThemePreference(opt.value)}
                  className={`flex items-center gap-1 rounded-[5px] px-1.5 py-1 text-[11px] font-extrabold transition-all cursor-pointer sm:px-2 ${
                    active
                      ? 'bg-[#111524] text-white shadow-sm dark:bg-[#db2777] dark:text-white'
                      : 'text-[#5d647a] hover:text-[#111524] dark:text-[#9ca6c2] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline-flex">
            <button
              type="button"
              onClick={() => handleDirectoryClick('join')}
              className="lego-btn lego-btn-blue px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm"
            >
              <span>Join Cohort 1</span>
            </button>
          </span>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded border-2 border-[#111524] bg-[#faf7f0] text-[#111524] dark:border-[#3c4666] dark:bg-[#161c2d] dark:text-white sm:h-9 sm:w-9 lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Quick Menu */}
      {mobileOpen && (
        <div className="border-t-2 border-[#111524] bg-[#faf7f0] px-4 py-4 dark:border-[#2d3652] dark:bg-[#0d111c] lg:hidden">
          <div className="flex flex-col gap-2">
            {(
              [
                ['home', 'Home'],
                ['team', 'Our Team'],
                ['newsletter', newsletterLabel],
                ...(showDashboard ? ([['dashboard', 'Dashboard']] as [PageTab, string][]) : []),
                ['points-shop', 'Points Shop'],
                ['showcases', 'Student Showcases'],
                ['career', 'Student Career Discovery'],
                ['events', 'Event Calendar'],
                ['partner', 'Partner With Us'],
                ['account', auth.user ? `My Account (${auth.user.name.split(' ')[0]})` : 'Sign In'],
              ] as [PageTab, string][]
            ).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleNavClick(tab)}
                className={`rounded border-2 border-[#111524] px-3 py-2 text-left text-sm font-bold dark:border-[#3c4666] ${
                  activeTab === tab
                    ? 'bg-[#db2777] text-white'
                    : 'bg-white text-[#111524] dark:bg-[#161c2d] dark:text-[#f3f5fc]'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleDirectoryClick('join')}
              className="lego-btn lego-btn-blue w-full py-2 text-sm"
            >
              Join Cohort 1
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onToggleDrawer();
              }}
              className="rounded border-2 border-[#111524] bg-[#eef2ff] px-3 py-2 text-left text-xs font-extrabold text-[#2563eb] dark:border-[#3c4666] dark:bg-[#18223d] dark:text-[#93c5fd]"
            >
              Open Full Side Panel &amp; Directory &rarr;
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
