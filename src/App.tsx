import { useCallback, useEffect, useState } from 'react';
import { Mail, X } from 'lucide-react';
import { SparkProvider, useSpark } from './context/SparkContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { IntroSplash } from './components/IntroSplash';
import { SiteHeader } from './components/SiteHeader';
import { SideDrawer } from './components/SideDrawer';
import { LandingPage } from './components/LandingPage';
import { TeamPage } from './components/TeamPage';
import { NewsletterPage, type NewsletterTab } from './components/NewsletterPage';
import { NotificationsPage } from './components/NotificationsPage';
import { DashboardPage, type DashboardSection } from './components/DashboardPage';
import { SignInPage } from './components/SignInPage';
import { StudentShowcasesPage } from './components/StudentShowcasesPage';
import { WipPage } from './components/WipPage';
import { CareerDiscoveryPage } from './components/CareerDiscoveryPage';
import { EventCalendarPage } from './components/EventCalendarPage';
import { PointsShopPage } from './components/PointsShopPage';
import { PartnerWithUsPage } from './components/PartnerWithUsPage';
import { MyAccountPage } from './components/MyAccountPage';
import { SiteFooter } from './components/SiteFooter';
import { DeveloperBar } from './components/DeveloperBar';
import type { PageTab } from './types/spark';

function SparkAppShell() {
  const { trackEvent, welcomeBanner, clearWelcomeBanner } = useSpark();
  const [activeTab, setActiveTab] = useState<PageTab>('home');
  const [dashboardSection, setDashboardSection] = useState<DashboardSection>('overview');
  const [newsletterTab, setNewsletterTab] = useState<NewsletterTab>('briefings');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'register'>('signin');
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  useEffect(() => {
    trackEvent('page_view', activeTab);
  }, [activeTab, trackEvent]);

  const handleSelectTab = useCallback((tab: PageTab) => {
    if (tab === 'signin') {
      setAuthInitialMode('signin');
    }
    setActiveTab(tab);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenSignUp = useCallback(() => {
    setAuthInitialMode('register');
    setActiveTab('signin');
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToSection = useCallback((sectionId: string) => {
    setActiveTab('home');
    setDrawerOpen(false);
    window.setTimeout(() => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
  }, []);

  const handleOpenDashboard = useCallback((subtab?: string) => {
    if (subtab) {
      setDashboardSection(subtab as DashboardSection);
    } else {
      setDashboardSection('overview');
    }
    setActiveTab('dashboard');
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenNewsletter = useCallback((subtab: NewsletterTab = 'briefings') => {
    setNewsletterTab(subtab);
    setActiveTab('newsletter');
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#faf7f0] text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc]">
      <IntroSplash />

      {/* Smooth Slide-In Left Navigation Drawer */}
      <SideDrawer
        open={drawerOpen}
        activeTab={activeTab}
        onClose={() => setDrawerOpen(false)}
        onSelectTab={handleSelectTab}
        onJumpToSection={handleJumpToSection}
      />

      {/* Smooth, Slower Entire-Page Push Shift to the Right when Drawer Opens */}
      <div
        data-testid="page-push-wrapper"
        data-drawer-open={drawerOpen ? 'true' : 'false'}
        className="flex min-h-screen flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
        style={{
          transform: drawerOpen ? 'translateX(310px)' : 'translateX(0px)',
        }}
      >
        {/* Google Maps Platform Demo Key Quota Banner */}
        {gmpQuotaExceeded && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 bg-amber-600 px-4 py-2 text-xs font-medium text-white shadow-sm"
          >
            <span>
              Google Maps demo key quota limit reached. To use your own Google Cloud project key, update{' '}
              <code className="rounded bg-black/20 px-1 py-0.5 font-mono">VITE_GOOGLE_MAPS_API_KEY</code> in AI Studio
              Settings &rarr; Secrets and rebuild.
            </span>
            <a
              href="https://console.cloud.google.com/google/maps-apis/credentials"
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap underline hover:text-amber-100"
            >
              Get your own API key &rarr;
            </a>
          </div>
        )}

        <SiteHeader
          activeTab={activeTab}
          drawerOpen={drawerOpen}
          onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
          onSelectTab={handleSelectTab}
          onJumpToSection={handleJumpToSection}
        />

        {/* Welcome Letter Notification Banner */}
        {welcomeBanner && (
          <div
            role="status"
            className="border-b-2 border-[#111524] bg-[#db2777] px-4 py-2.5 text-xs font-bold text-white"
          >
            <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <span>{welcomeBanner}</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    clearWelcomeBanner();
                    handleSelectTab('notifications');
                  }}
                  className="rounded border border-white/60 bg-white/15 px-2.5 py-1 text-[11px] font-extrabold hover:bg-white/25 cursor-pointer"
                >
                  Read Welcome Letter
                </button>
                <button
                  type="button"
                  onClick={clearWelcomeBanner}
                  aria-label="Dismiss welcome banner"
                  className="p-0.5 hover:opacity-80 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1">
          {activeTab === 'home' && (
            <LandingPage
              onOpenTeam={() => handleSelectTab('team')}
              onOpenDashboard={() => handleOpenDashboard('overview')}
              onJumpToSection={handleJumpToSection}
            />
          )}
          {activeTab === 'team' && <TeamPage />}
          {activeTab === 'newsletter' && (
            <NewsletterPage
              initialTab={newsletterTab}
              onRequireSignIn={() => handleSelectTab('signin')}
            />
          )}
          {activeTab === 'notifications' && (
            <NotificationsPage onRequireSignIn={() => handleSelectTab('signin')} />
          )}
          {activeTab === 'dashboard' && (
            <DashboardPage
              initialSection={dashboardSection}
              onRequireSignIn={() => handleSelectTab('signin')}
              onOpenNotifications={() => handleSelectTab('notifications')}
              onOpenNewsletterDocs={() => handleOpenNewsletter('documents')}
              onOpenCareer={() => handleSelectTab('career')}
              onOpenShowcases={() => handleSelectTab('showcases')}
              onOpenEvents={() => handleSelectTab('events')}
            />
          )}
          {activeTab === 'showcases' && (
            <StudentShowcasesPage
              mode="student"
              onSwitchMode={(m) => handleSelectTab(m === 'mentor' ? 'mentor-showcases' : 'showcases')}
              onRequireSignIn={() => handleSelectTab('signin')}
            />
          )}
          {activeTab === 'mentor-showcases' && (
            <StudentShowcasesPage
              mode="mentor"
              onSwitchMode={(m) => handleSelectTab(m === 'mentor' ? 'mentor-showcases' : 'showcases')}
              onRequireSignIn={() => handleSelectTab('signin')}
            />
          )}
          {activeTab === 'points-shop' && (
            <PointsShopPage
              onRequireSignIn={() => handleSelectTab('signin')}
              onRequireSignUp={handleOpenSignUp}
            />
          )}
          {activeTab === 'challenges' && (
            <WipPage
              title="Challenges"
              subtitle="Weekly math, logic, and engineering build challenges for K-8 students are currently in the works. Check back soon!"
              accent="#db2777"
              onBackHome={() => handleSelectTab('home')}
            />
          )}
          {activeTab === 'simulations' && (
            <WipPage
              title="Simulations"
              subtitle="Interactive physics, circuit, and probability sandboxes are being crafted by our student engineering team. Check back soon!"
              accent="#7c3aed"
              onBackHome={() => handleSelectTab('home')}
            />
          )}
          {activeTab === 'league' && (
            <WipPage
              title="League Tournament"
              subtitle="Friendly multi-branch STEM & problem-solving league brackets for SPARK Labs members are currently being designed. Stay tuned!"
              accent="#f26419"
              onBackHome={() => handleSelectTab('home')}
            />
          )}
          {activeTab === 'career' && (
            <CareerDiscoveryPage onJoinCohort={() => handleJumpToSection('join')} />
          )}
          {activeTab === 'resources' && (
            <WipPage
              title="Parent and Educator Resource Hub"
              subtitle="Printable practice sheets, Loudoun & Fairfax study guides, and caregiver mentoring tips are currently being assembled."
              accent="#169c4b"
              onBackHome={() => handleSelectTab('home')}
            />
          )}
          {activeTab === 'events' && <EventCalendarPage />}
          {activeTab === 'donate' && (
            <WipPage
              title="Donate"
              subtitle="Online contribution links supporting free Loudoun & Fairfax study binders and PTSA pantry drives are being finalized. In the meantime, reach out via Partner With Us!"
              accent="#db2777"
              onBackHome={() => handleSelectTab('home')}
            />
          )}
          {activeTab === 'partner' && <PartnerWithUsPage />}
          {activeTab === 'account' && (
            <MyAccountPage
              onOpenDashboard={handleOpenDashboard}
              onBackHome={() => handleSelectTab('home')}
            />
          )}
          {activeTab === 'signin' && (
            <SignInPage
              initialMode={authInitialMode}
              onSuccessDashboard={handleOpenDashboard}
              onSuccessHome={() => handleSelectTab('home')}
            />
          )}
        </main>

        <SiteFooter
          onSelectTab={handleSelectTab}
          onJumpToSection={handleJumpToSection}
        />

        <DeveloperBar onOpenAdminSection={(sec) => handleOpenDashboard(sec)} />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SparkProvider>
        <SparkAppShell />
      </SparkProvider>
    </ErrorBoundary>
  );
}
