import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  Play,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { calculateTopPriorities } from '../engines/priorityEngine';
import { buildAdaptiveSchedule } from '../engines/plannerEngine';
import { computeProductivityBreakdown } from '../engines/analyticsEngine';
import { generateRealDataInsights } from '../engines/insightsEngine';
import { calculateCgpa } from '../engines/academicEngine';
import { computeCareerReadiness } from '../engines/careerEngine';
import {
  daysBetween,
  formatMinutes,
  formatReadableDate,
  getDateOffsetISO,
  getTimeGreeting,
  getTodayISO,
} from '../lib/utils';
import { Badge, Button, Card, EmptyState, ProgressBar } from '../components/ui/Primitives';
import type { NavRoute } from '../components/layout/AppShell';

export function OverviewPage({ onNavigate }: { onNavigate: (r: NavRoute) => void }) {
  const { data, completeTask, startTimer, updateTask } = useLockin();

  const metrics = useMemo(() => {
    if (!data) return null;
    const today = getTodayISO();
    const schedule = buildAdaptiveSchedule(
      data.tasks,
      data.schedules,
      data.calendarEvents,
      data.preferences,
      5
    );
    const priorities = calculateTopPriorities(
      data.tasks,
      data.goals,
      data.subjects,
      data.assessments,
      schedule.freeMinutesToday,
      3
    );
    const productivity = computeProductivityBreakdown(
      data.tasks,
      data.goals,
      data.activityLogs,
      data.preferences.daily_study_target_hours,
      data.preferences.scoring_weights
    );
    const insights = generateRealDataInsights(data);
    const cgpa = calculateCgpa(data.semesters, data.subjects, data.assessments, data.syllabusTopics);
    const readiness = computeCareerReadiness(
      data.dsaProblems,
      data.learningMilestones,
      data.skills,
      data.projects,
      data.hackathons,
      cgpa
    );

    const todayLogs = data.activityLogs.filter((l) => l.logged_at.slice(0, 10) === today);
    const studyMinutesToday = todayLogs.reduce((s, l) => s + l.duration_minutes, 0);
    const skillMinutesToday = todayLogs
      .filter((l) => ['DSA', 'ML', 'Development', 'Skills'].some((c) => l.category.includes(c)))
      .reduce((s, l) => s + l.duration_minutes, 0);
    const projectMinutesToday = todayLogs
      .filter((l) => l.category.includes('Project'))
      .reduce((s, l) => s + l.duration_minutes, 0);

    const todayTasks = data.tasks.filter(
      (t) => t.due_date === today || (t.completed_at && t.completed_at.slice(0, 10) === today)
    );
    const completedToday = todayTasks.filter((t) => t.status === 'completed').length;
    const remainingTasks = data.tasks.filter(
      (t) => t.status === 'pending' || t.status === 'in_progress'
    ).length;

    const upcomingDeadlines = data.tasks.filter(
      (t) =>
        (t.status === 'pending' || t.status === 'in_progress') &&
        t.due_date &&
        daysBetween(today, t.due_date) >= 0 &&
        daysBetween(today, t.due_date) <= 5
    ).length;

    // Real consecutive day streak from activityLogs
    let streak = 0;
    const activeDates = new Set(data.activityLogs.map((l) => l.logged_at.slice(0, 10)));
    for (let i = 0; i < 60; i++) {
      if (activeDates.has(getDateOffsetISO(-i))) streak++;
      else if (i === 0) continue; // allow today not logged yet
      else break;
    }

    const todayTimeline = schedule.scheduledTasks.filter((s) => s.date === today);

    return {
      schedule,
      priorities,
      productivity,
      insights,
      cgpa,
      readiness,
      studyMinutesToday,
      skillMinutesToday,
      projectMinutesToday,
      todayTasksCount: todayTasks.length,
      completedToday,
      remainingTasks,
      upcomingDeadlines,
      streak,
      todayTimeline,
    };
  }, [data]);

  if (!data || !metrics) return null;

  const activeGoalFocus = data.goals.find((g) => g.status === 'active')?.title;

  return (
    <div className="space-y-6">
      {/* A. Personal Greeting */}
      <Card dark className="p-6 sm:p-7">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs uppercase tracking-widest text-[#B69A55] font-semibold">
              {formatReadableDate()}
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl text-[#F5F0E5]">
              {getTimeGreeting()}, {data.profile.display_name || 'Founder'}.
            </h1>
            <p className="text-sm text-[#E9DFC9]/80 max-w-2xl">
              {metrics.insights[0]?.observation ??
                (metrics.remainingTasks > 0
                  ? `You have ${metrics.remainingTasks} active task(s) and ${formatMinutes(
                      metrics.schedule.freeMinutesToday
                    )} of open focus capacity today.`
                  : 'Your slate is clear. Add your priorities or log a study session to build momentum.')}
            </p>
          </div>
          <div className="flex flex-col items-start md:items-end gap-2">
            {activeGoalFocus && (
              <Badge variant="gold" className="text-xs">
                <Target className="w-3 h-3" /> Focus: {activeGoalFocus}
              </Badge>
            )}
            <div className="flex items-center gap-2">
              <Button variant="gold" size="sm" onClick={() => onNavigate('my-day')}>
                Open My Day <ArrowUpRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* B. Today's Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card className="p-4">
          <div className="text-xs text-[#102E27]/60">Productivity Score</div>
          <div className="text-2xl font-semibold mt-1 font-tabular">
            {metrics.productivity.overallScore !== null
              ? `${metrics.productivity.overallScore}%`
              : '—'}
          </div>
          <div className="text-[11px] text-[#102E27]/55 mt-1">
            {metrics.productivity.hasData ? '7-day weighted model' : 'Log work to compute'}
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-[#102E27]/60">Tasks (Today / Open)</div>
          <div className="text-2xl font-semibold mt-1 font-tabular">
            {metrics.completedToday}/{metrics.todayTasksCount}{' '}
            <span className="text-sm font-normal text-[#102E27]/55">
              ({metrics.remainingTasks} open)
            </span>
          </div>
          <div className="text-[11px] text-[#102E27]/55 mt-1">
            {metrics.upcomingDeadlines} deadline(s) in 5 days
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-[#102E27]/60">Logged Today</div>
          <div className="text-2xl font-semibold mt-1 font-tabular">
            {formatMinutes(metrics.studyMinutesToday)}
          </div>
          <div className="text-[11px] text-[#102E27]/55 mt-1">
            Skills {formatMinutes(metrics.skillMinutesToday)} · Projects{' '}
            {formatMinutes(metrics.projectMinutesToday)}
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-[#102E27]/60">Free Time & Streak</div>
          <div className="text-2xl font-semibold mt-1 font-tabular flex items-center gap-2">
            {formatMinutes(metrics.schedule.freeMinutesToday)}
            {metrics.streak > 0 && (
              <Badge variant="emerald">
                <Flame className="w-3 h-3" /> {metrics.streak}d
              </Badge>
            )}
          </div>
          <div className="text-[11px] text-[#102E27]/55 mt-1">
            Available capacity today
          </div>
        </Card>
      </div>

      {/* C. Today's Top 3 Priorities + D. Today's Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Today&apos;s Top 3 Priorities</h2>
              <p className="text-xs text-[#102E27]/60">
                Ranked by deadline urgency, goal impact, academic risk, and past delays.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('my-day')}>
              All Tasks
            </Button>
          </div>

          {metrics.priorities.length === 0 ? (
            <EmptyState
              icon={<Target className="w-5 h-5" />}
              title="No active priorities yet"
              description="Add tasks via Quick Add (Ctrl+K) or My Day to let LOCKIN rank your highest-impact actions."
            />
          ) : (
            <div className="space-y-3">
              {metrics.priorities.map((p, idx) => (
                <div
                  key={p.task.id}
                  className="p-4 rounded-xl bg-[#F5F0E5]/70 border border-[#123C32]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#123C32] text-[#F5F0E5] text-xs font-semibold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-medium text-sm">{p.task.title}</span>
                      <Badge variant="neutral">{p.task.category}</Badge>
                      <span className="text-xs text-[#102E27]/55">{p.task.estimated_minutes}m</span>
                    </div>
                    <p className="text-xs text-[#102E27]/75 pl-7">{p.impactSummary}</p>
                  </div>
                  <div className="flex items-center gap-2 pl-7 sm:pl-0">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        startTimer({
                          title: p.task.title,
                          category: p.task.category,
                          taskId: p.task.id,
                          goalId: p.task.goal_id,
                        });
                        onNavigate('my-day');
                      }}
                    >
                      <Play className="w-3.5 h-3.5" /> Start
                    </Button>
                    <Button size="sm" variant="primary" onClick={() => completeTask(p.task.id)}>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Done
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Today&apos;s Adaptive Timeline</h2>
              <p className="text-xs text-[#102E27]/60">
                Respects your sleep, timetable & locked sessions.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('planner')}>
              Planner
            </Button>
          </div>

          {metrics.schedule.capacityWarning && (
            <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{metrics.schedule.capacityWarning}</span>
            </div>
          )}

          {metrics.todayTimeline.length === 0 ? (
            <EmptyState
              icon={<Clock className="w-5 h-5" />}
              title="No sessions scheduled today"
              description="Add pending tasks or configure your weekly timetable in AI Planner."
            />
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {metrics.todayTimeline.map((slot) => (
                <div
                  key={slot.task.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#123C32]/10"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono text-[#123C32] font-medium">
                      {slot.startTime} – {slot.endTime}
                    </div>
                    <div className="text-sm font-medium truncate">{slot.task.title}</div>
                  </div>
                  <button
                    onClick={() =>
                      updateTask(slot.task.id, { is_locked: !slot.task.is_locked })
                    }
                    title={slot.isLocked ? 'Unlock session' : 'Lock session'}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      slot.isLocked
                        ? 'bg-[#123C32] text-[#F5F0E5]'
                        : 'bg-[#E9DFC9]/60 text-[#102E27]/60'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* E. Progress Overview & F. Real-Data AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#123C32]" /> Progress Overview
            </h2>
            <Button variant="ghost" size="sm" onClick={() => onNavigate('analytics')}>
              Deep Dive
            </Button>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Academics (Est. CGPA)</span>
                <span className="font-mono">
                  {metrics.cgpa !== null ? `${metrics.cgpa.toFixed(2)} / 10` : 'No marks entered'}
                </span>
              </div>
              <ProgressBar value={metrics.cgpa ? metrics.cgpa * 10 : 0} />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Career Readiness</span>
                <span className="font-mono">
                  {metrics.readiness.overallScore !== null
                    ? `${metrics.readiness.overallScore}%`
                    : 'No career data yet'}
                </span>
              </div>
              <ProgressBar value={metrics.readiness.overallScore ?? 0} color="gold" />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>DSA Problems Solved</span>
                <span className="font-mono">{data.dsaProblems.length}</span>
              </div>
              <ProgressBar value={Math.min(100, data.dsaProblems.length * 2)} />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>ML & Skill Milestones</span>
                <span className="font-mono">
                  {data.learningMilestones.filter((m) => m.completed).length}/
                  {data.learningMilestones.length}
                </span>
              </div>
              <ProgressBar
                value={
                  data.learningMilestones.length > 0
                    ? (data.learningMilestones.filter((m) => m.completed).length /
                        data.learningMilestones.length) *
                      100
                    : 0
                }
              />
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-6 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B69A55]" /> Evidence-Based Insights
            </h2>
            <Badge variant="neutral">Live Data</Badge>
          </div>

          {metrics.insights.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="w-5 h-5" />}
              title="No anomalies or gaps detected yet"
              description="As you log study sessions, DSA problems, and academic marks, LOCKIN will surface honest patterns here."
            />
          ) : (
            <div className="space-y-2.5">
              {metrics.insights.map((ins) => (
                <div
                  key={ins.id}
                  className="p-3.5 rounded-xl bg-[#F5F0E5]/75 border border-[#123C32]/10 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <Badge
                      variant={
                        ins.severity === 'critical'
                          ? 'danger'
                          : ins.severity === 'warning'
                          ? 'warning'
                          : ins.severity === 'positive'
                          ? 'emerald'
                          : 'neutral'
                      }
                    >
                      {ins.category}
                    </Badge>
                    <span className="text-[11px] text-[#102E27]/50">{ins.evidence}</span>
                  </div>
                  <p className="text-sm text-[#102E27]">{ins.observation}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
