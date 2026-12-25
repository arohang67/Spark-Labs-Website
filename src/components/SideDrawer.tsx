import { useEffect } from 'react';
import {
  X,
  Menu,
  Film,
  Trophy,
  Cpu,
  Compass,
  BookOpen,
  CalendarDays,
  UserCircle2,
  ArrowRight,
  ShoppingBag,
  HeartHandshake,
  HandHeart,
  Swords,
  Presentation,
  Zap,
} from 'lucide-react';
import type { PageTab } from '../types/spark';
import { useSpark } from '../context/SparkContext';
import { computeLevelProgress } from '../lib/rules';

interface SideDrawerProps {
  open: boolean;
  activeTab: PageTab;
  onClose: () => void;
  onSelectTab: (tab: PageTab) => void;
  onJumpToSection: (sectionId: string) => void;
}

const MAIN_PAGE_DIRECTORY = [
  { id: 'context', label: 'Context', color: '#db2777' },
  { id: 'approach', label: 'Model', color: '#f26419' },
  { id: 'programs', label: 'Planning & Scheduling', color: '#2563eb' },
  { id: 'budget', label: 'Budget', color: '#7c3aed' },
  { id: 'join', label: 'Sign Up', color: '#169c4b' },
  { id: 'questions', label: 'Questions', color: '#2563eb' },
];

interface DrawerNavItem {
  tab: PageTab;
  label: string;
  wip?: boolean;
  icon: typeof Film;
  color: string;
}

export function SideDrawer({
  open,
  activeTab,
  onClose,
  onSelectTab,
  onJumpToSection,
}: SideDrawerProps) {
  const { auth, trackEvent } = useSpark();
  const isLoggedIn = Boolean(auth.user);
  const levelInfo = computeLevelProgress(auth.user?.points);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleDirClick = (sectionId: string) => {
    trackEvent('directory_jump', sectionId);
    onClose();
    onJumpToSection(sectionId);
  };

  const handlePageClick = (tab: PageTab) => {
    onClose();
    onSelectTab(tab);
  };

  const studentInvolvementItems: DrawerNavItem[] = [
    { tab: 'showcases', label: 'Student Showcases', icon: Film, color: '#f26419' },
    { tab: 'mentor-showcases', label: 'Mentor Showcase', icon: Presentation, color: '#db2777' },
    { tab: 'challenges', label: 'Challenges', wip: true, icon: Trophy, color: '#eab308' },
    { tab: 'simulations', label: 'Simulations', wip: true, icon: Cpu, color: '#7c3aed' },
    { tab: 'career', label: 'Student Career Discovery', icon: Compass, color: '#2563eb' },
    ...(isLoggedIn
      ? [{ tab: 'league' as PageTab, label: 'League Tournament', wip: true, icon: Swords, color: '#dc2626' }]
      : []),
  ];

  const informationItems: DrawerNavItem[] = [
    {
      tab: 'resources',
      label: 'Parent and Educator Resource Hub',
      wip: true,
      icon: BookOpen,
      color: '#169c4b',
    },
    { tab: 'events', label: 'Event Calendar', icon: CalendarDays, color: '#f26419' },
  ];

  const supportUsItems: DrawerNavItem[] = [
    { tab: 'donate', label: 'Donate', wip: true, icon: HandHeart, color: '#db2777' },
    { tab: 'partner', label: 'Partner With Us', icon: HeartHandshake, color: '#2563eb' },
  ];

  const renderCategoryList = (items: DrawerNavItem[]) => (
    <div className="flex flex-col gap-1.5">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.tab;
        return (
          <button
            key={item.tab}
            type="button"
            onClick={() => handlePageClick(item.tab)}
            className={`flex w-full items-center justify-between gap-2 rounded-lg border-[2px] border-[#111524] px-3 py-2 text-left text-xs font-extrabold transition-all cursor-pointer dark:border-[#344061] ${
              isActive
                ? 'bg-[#db2777] text-white shadow-[3px_3px_0px_#111524]'
                : 'bg-white text-[#111524] hover:translate-x-0.5 hover:bg-[#fdf2f8] dark:bg-[#161c2d] dark:text-[#f3f5fc] dark:hover:bg-[#1f2947]'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon
                className="h-4 w-4 shrink-0"
                style={{ color: isActive ? '#ffffff' : item.color }}
                aria-hidden="true"
              />
              <span className="leading-snug">{item.label}</span>
            </span>
            {item.wip && (
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'border border-[#111524] bg-[#fef3c7] text-[#92400e] dark:border-[#526085] dark:bg-[#2a2210] dark:text-[#fde68a]'
                }`}
              >
                WIP
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Soft click-away backdrop that lets the shifted page remain visible */}
      <div
        aria-hidden={!open}
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-[#0c0f1a]/25 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Smooth Slower Push Left Panel */}
      <aside
        role="dialog"
        aria-modal={open}
        aria-hidden={!open}
        aria-label="SPARK Labs Navigation Panel"
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-[310px] max-w-[85vw] flex-col border-r-[2.5px] border-[#111524] bg-[#faf7f0] text-[#111524] shadow-[10px_0px_32px_rgba(17,21,36,0.22)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-[#344061] dark:bg-[#0d111c] dark:text-[#f3f5fc] ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Bar — Three Lines next to Navigation & Hub (no star) */}
        <div className="flex items-center justify-between border-b-[2px] border-[#111524] bg-white px-4 py-3.5 dark:border-[#2d3652] dark:bg-[#141928]">
          <button
            type="button"
            onClick={() => handlePageClick('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded border-2 border-[#111524] bg-[#db2777] text-white shadow-[2px_2px_0px_#111524]">
              <Menu className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="font-display text-sm font-extrabold leading-tight">SPARK LABS</div>
              <div className="text-[10px] font-bold text-[#5d647a] dark:text-[#9ca6c2]">
                Navigation &amp; Hub
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation panel"
            className="flex h-8 w-8 items-center justify-center rounded border-2 border-[#111524] bg-[#faf7f0] text-[#111524] hover:bg-[#fce7f3] dark:border-[#3c4666] dark:bg-[#161c2d] dark:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* 1. Main Page Directory */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-extrabold tracking-widest text-[#5d647a] uppercase dark:text-[#9ca6c2]">
                Main Page
              </span>
              <button
                type="button"
                onClick={() => handlePageClick('home')}
                className="text-[11px] font-bold text-[#db2777] hover:underline cursor-pointer"
              >
                Top
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {MAIN_PAGE_DIRECTORY.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleDirClick(item.id)}
                  className="group flex w-full items-center justify-between rounded-lg border-[2px] border-[#111524] bg-white px-3 py-2 text-left text-xs font-extrabold text-[#111524] transition-transform hover:translate-x-0.5 hover:bg-[#fdf2f8] dark:border-[#344061] dark:bg-[#161c2d] dark:text-[#f3f5fc] dark:hover:bg-[#1f2947] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-[2px]"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.label}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#5d647a] transition-transform group-hover:translate-x-0.5 dark:text-[#9ca6c2]" />
                </button>
              ))}
            </div>
          </div>

          {/* 2. Points (Guests) / Points Shop (Signed-In) directly above Student Involvement */}
          <div className="border-t-2 border-[#dcdde4] pt-4 dark:border-[#26304b]">
            <button
              type="button"
              onClick={() => handlePageClick('points-shop')}
              className={`flex w-full items-center justify-between gap-2 rounded-lg border-[2px] border-[#111524] px-3 py-2.5 text-left text-xs font-extrabold transition-all cursor-pointer dark:border-[#344061] ${
                activeTab === 'points-shop'
                  ? 'bg-[#f26419] text-white shadow-[3px_3px_0px_#111524]'
                  : 'bg-gradient-to-r from-[#fff7ed] to-[#fdf2f8] text-[#111524] hover:translate-x-0.5 dark:from-[#261a14] dark:to-[#241326] dark:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                {isLoggedIn ? (
                  <ShoppingBag
                    className="h-4 w-4 shrink-0"
                    style={{ color: activeTab === 'points-shop' ? '#ffffff' : '#f26419' }}
                    aria-hidden="true"
                  />
                ) : (
                  <Zap
                    className="h-4 w-4 shrink-0"
                    style={{ color: activeTab === 'points-shop' ? '#ffffff' : '#f26419' }}
                    aria-hidden="true"
                  />
                )}
                <span>{isLoggedIn ? 'Points Shop' : 'Points'}</span>
              </span>
              {isLoggedIn ? (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                    activeTab === 'points-shop'
                      ? 'bg-white/25 text-white'
                      : 'bg-[#f26419] text-white'
                  }`}
                >
                  {!auth.isDeveloper ? `${levelInfo.points} pts` : 'Preview'}
                </span>
              ) : (
                <ArrowRight
                  className={`h-3.5 w-3.5 shrink-0 ${
                    activeTab === 'points-shop' ? 'text-white' : 'text-[#f26419]'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          </div>

          {/* 3. Student Involvement */}
          <div className="border-t-2 border-[#dcdde4] pt-4 dark:border-[#26304b]">
            <div className="mb-2 text-[11px] font-extrabold tracking-widest text-[#5d647a] uppercase dark:text-[#9ca6c2]">
              Student Involvement
            </div>
            {renderCategoryList(studentInvolvementItems)}
          </div>

          {/* 4. Information */}
          <div className="border-t-2 border-[#dcdde4] pt-4 dark:border-[#26304b]">
            <div className="mb-2 text-[11px] font-extrabold tracking-widest text-[#5d647a] uppercase dark:text-[#9ca6c2]">
              Information
            </div>
            {renderCategoryList(informationItems)}
          </div>

          {/* 5. Support Us */}
          <div className="border-t-2 border-[#dcdde4] pt-4 dark:border-[#26304b]">
            <div className="mb-2 text-[11px] font-extrabold tracking-widest text-[#5d647a] uppercase dark:text-[#9ca6c2]">
              Support Us
            </div>
            {renderCategoryList(supportUsItems)}
          </div>
        </div>

        {/* Footer My Account Button — Automatically displays Points & Level when logged in */}
        <div className="border-t-2 border-[#111524] bg-white px-4 py-3 text-xs dark:border-[#2d3652] dark:bg-[#141928]">
          {auth.user ? (
            <button
              type="button"
              data-testid="drawer-my-account-btn"
              onClick={() => handlePageClick('account')}
              className="flex w-full items-center justify-between gap-2 rounded-lg border-2 border-[#111524] bg-[#fdf2f8] px-3 py-2.5 text-left transition-colors hover:bg-[#fce7f3] dark:border-[#3c4666] dark:bg-[#251324] cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 font-extrabold text-[#111524] dark:text-white">
                  <UserCircle2 className="h-4 w-4 shrink-0 text-[#db2777]" />
                  <span className="truncate">My Account · {auth.user.name}</span>
                </div>
                {auth.isDeveloper ? (
                  <div className="mt-1 text-[10px] font-extrabold tracking-wide text-[#169c4b] uppercase">
                    Developer Command · View Impact
                  </div>
                ) : (
                  <div className="mt-1.5">
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-[#db2777] dark:text-[#f9a8d4]">
                      <span className="inline-flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        Lv. {levelInfo.level} · {levelInfo.points} pts
                      </span>
                      <span className="text-[10px] opacity-80">
                        {levelInfo.progressInLevel}/500
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#fbcfe8] dark:bg-[#4a1c3f]">
                      <div
                        className="h-full rounded-full bg-[#db2777] transition-all duration-300"
                        style={{ width: `${levelInfo.progressPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#db2777]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handlePageClick('signin')}
              className="lego-btn lego-btn-pink w-full py-2 text-xs"
            >
              My Account / Sign In
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
