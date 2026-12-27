import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarClock,
  ChevronRight,
  Compass,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Plus,
  Search,
  Settings,
  Sun,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { cn, daysBetween, getTodayISO } from '../../lib/utils';
import { useLockin } from '../../context/LockinContext';
import { useAuth } from '../../context/AuthContext';
import { Badge, Button } from '../ui/Primitives';

export type NavRoute =
  | 'overview'
  | 'my-day'
  | 'planner'
  | 'academics'
  | 'career'
  | 'goals'
  | 'journal'
  | 'analytics'
  | 'weekly-review'
  | 'timeline'
  | 'settings';

const NAV_ITEMS: { id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'my-day', label: 'My Day', icon: Sun },
  { id: 'planner', label: 'AI Planner', icon: CalendarClock },
  { id: 'academics', label: 'Academics', icon: GraduationCap },
  { id: 'career', label: 'Career Hub', icon: Briefcase },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'journal', label: 'Journal', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'weekly-review', label: 'Weekly Review', icon: FileCheck2 },
  { id: 'timeline', label: 'Growth Timeline', icon: Award },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  activeRoute,
  onNavigate,
  onOpenQuickAdd,
  onOpenSearch,
  onOpenMentor,
  children,
}: {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onOpenQuickAdd: () => void;
  onOpenSearch: () => void;
  onOpenMentor: () => void;
  children: React.ReactNode;
}) {
  const { data, timer } = useLockin();
  const { isLocalMode } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenQuickAdd();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenQuickAdd]);

  const today = getTodayISO();
  const urgentAlerts =
    data?.tasks.filter(
      (t) =>
        (t.status === 'pending' || t.status === 'in_progress') &&
        t.due_date &&
        daysBetween(today, t.due_date) <= 2
    ).length ?? 0;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen flex bg-[#F5F0E5] text-[#102E27]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#102E27] text-[#F5F0E5] border-r border-[#123C32]">
        <div className="px-5 py-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#B69A55] text-[#102E27] flex items-center justify-center font-bold text-sm tracking-tight">
              LI
            </div>
            <div>
              <div className="font-semibold tracking-wide text-sm">LOCKIN</div>
              <div className="text-[11px] text-[#E9DFC9]/65">Personal Operating System</div>
            </div>
          </div>
        </div>

        <div className="px-3 py-3 border-b border-white/10">
          <button
            onClick={onOpenQuickAdd}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#123C32] hover:bg-[#194d40] text-sm text-[#F5F0E5] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 font-medium">
              <Plus className="w-4 h-4 text-[#B69A55]" /> Quick Add
            </span>
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-black/25 text-[#E9DFC9]/75">
              Ctrl K
            </kbd>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-[#B69A55] text-[#102E27]'
                    : 'text-[#E9DFC9]/80 hover:bg-white/8 hover:text-[#F5F0E5]'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.id === 'my-day' && urgentAlerts > 0 && (
                  <span
                    className={cn(
                      'text-[10px] px-1.5 py-0.5 rounded-full font-semibold',
                      active ? 'bg-[#102E27] text-[#F5F0E5]' : 'bg-[#B69A55]/25 text-[#E9DFC9]'
                    )}
                  >
                    {urgentAlerts}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            onClick={onOpenMentor}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#123C32] hover:bg-[#194d40] text-sm font-medium text-[#F5F0E5] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <MessageSquareText className="w-4 h-4 text-[#B69A55]" />
              AI Mentor
            </span>
            <ChevronRight className="w-4 h-4 text-[#E9DFC9]/60" />
          </button>

          <div className="px-2 py-1.5 flex items-center justify-between text-[11px] text-[#E9DFC9]/65">
            <span className="truncate max-w-[140px]">
              {data?.profile.display_name || 'Founder Workspace'}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px]">
              {isLocalMode ? 'Local' : 'Cloud'}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-[#102E27] text-[#F5F0E5] flex flex-col h-full z-10">
            <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
              <span className="font-semibold">LOCKIN</span>
              <button onClick={() => setMobileOpen(false)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer',
                      active ? 'bg-[#B69A55] text-[#102E27]' : 'text-[#E9DFC9]/85 hover:bg-white/10'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Context Bar */}
        <header className="sticky top-0 z-30 bg-[#F5F0E5]/90 backdrop-blur-md border-b border-[#123C32]/10 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-[#123C32]/8 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={onOpenSearch}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/80 border border-[#123C32]/12 text-sm text-[#102E27]/65 hover:text-[#102E27] hover:border-[#123C32]/25 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">Search tasks, goals, journal, skills...</span>
              <span className="sm:hidden">Search</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {timer && (
              <button
                onClick={() => onNavigate('my-day')}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#123C32] text-[#F5F0E5] text-xs font-medium cursor-pointer"
              >
                <Timer className="w-3.5 h-3.5 text-[#B69A55] animate-pulse" />
                <span className="font-mono font-tabular">{formatTimer(timer.elapsedSeconds)}</span>
                <span className="hidden md:inline max-w-[120px] truncate">{timer.title}</span>
              </button>
            )}

            {isLocalMode && (
              <Badge variant="gold" className="hidden sm:inline-flex">
                <Activity className="w-3 h-3" /> Local Mode
              </Badge>
            )}

            <Button size="sm" variant="secondary" onClick={onOpenQuickAdd} className="lg:hidden">
              <Plus className="w-4 h-4" /> Add
            </Button>

            <Button size="sm" variant="primary" onClick={onOpenMentor}>
              <Compass className="w-4 h-4 text-[#B69A55]" />
              <span className="hidden sm:inline">Mentor</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
