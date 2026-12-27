import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LockinProvider, useLockin } from './context/LockinContext';
import { AppShell, type NavRoute } from './components/layout/AppShell';
import { QuickAddModal } from './components/layout/QuickAddModal';
import { GlobalSearchModal } from './components/layout/GlobalSearchModal';
import { AiMentorDrawer } from './components/layout/AiMentorDrawer';
import { OnboardingPage } from './pages/OnboardingPage';
import { LandingPage } from './pages/LandingPage';
import { OverviewPage } from './pages/OverviewPage';
import { MyDayPage } from './pages/MyDayPage';
import { PlannerPage } from './pages/PlannerPage';
import { AcademicsPage } from './pages/AcademicsPage';
import { CareerHubPage } from './pages/CareerHubPage';
import { GoalsPage } from './pages/GoalsPage';
import { JournalPage } from './pages/JournalPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { WeeklyReviewPage } from './pages/WeeklyReviewPage';
import { GrowthTimelinePage } from './pages/GrowthTimelinePage';
import { SettingsPage } from './pages/SettingsPage';

function LockinWorkspace() {
  const { loading: authLoading } = useAuth();
  const { data, loading: dataLoading } = useLockin();

  const [route, setRoute] = useState<NavRoute>('overview');
  const [showLanding, setShowLanding] = useState<boolean>(() => {
    return localStorage.getItem('lockin_entered_workspace') !== '1';
  });
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mentorOpen, setMentorOpen] = useState(false);

  const enterWorkspace = () => {
    localStorage.setItem('lockin_entered_workspace', '1');
    setShowLanding(false);
  };

  if (authLoading || dataLoading) {
    return (
      <div className="min-h-screen bg-[#F5F0E5] flex items-center justify-center text-sm text-[#102E27]/70">
        Loading LOCKIN Personal Operating System...
      </div>
    );
  }

  if (showLanding) {
    return <LandingPage onEnterWorkspace={enterWorkspace} />;
  }

  if (data && !data.profile.onboarding_completed) {
    return <OnboardingPage />;
  }

  return (
    <>
      <AppShell
        activeRoute={route}
        onNavigate={setRoute}
        onOpenLanding={() => setShowLanding(true)}
        onOpenQuickAdd={() => setQuickAddOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenMentor={() => setMentorOpen(true)}
      >
        {route === 'overview' && <OverviewPage onNavigate={setRoute} />}
        {route === 'my-day' && <MyDayPage />}
        {route === 'planner' && <PlannerPage />}
        {route === 'academics' && <AcademicsPage />}
        {route === 'career' && <CareerHubPage />}
        {route === 'goals' && <GoalsPage />}
        {route === 'journal' && <JournalPage />}
        {route === 'analytics' && <AnalyticsPage />}
        {route === 'weekly-review' && <WeeklyReviewPage />}
        {route === 'timeline' && <GrowthTimelinePage />}
        {route === 'settings' && <SettingsPage />}
      </AppShell>

      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={setRoute}
      />
      <AiMentorDrawer open={mentorOpen} onClose={() => setMentorOpen(false)} />
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <LockinProvider>
        <LockinWorkspace />
      </LockinProvider>
    </AuthProvider>
  );
}

export default App;
