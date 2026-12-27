import type {
  ActivityLog,
  Goal,
  ScoringWeights,
  Task,
} from '../types/database';
import type { ProductivityBreakdown } from '../types/intelligence';
import { getDateOffsetISO, getTodayISO } from '../lib/utils';

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  plannedVsCompleted: 0.25,
  goalProgress: 0.20,
  timeAllocation: 0.15,
  consistency: 0.15,
  priorityCompletion: 0.15,
  followThrough: 0.10,
};

export function computeProductivityBreakdown(
  tasks: Task[],
  goals: Goal[],
  logs: ActivityLog[],
  dailyTargetHours: number,
  weights: ScoringWeights = DEFAULT_SCORING_WEIGHTS
): ProductivityBreakdown {
  const hasData = tasks.length > 0 || logs.length > 0 || goals.length > 0;
  if (!hasData) {
    return {
      overallScore: null,
      hasData: false,
      factors: [],
      categoryScores: [],
      behavioralInsights: [],
    };
  }

  const last7Dates = new Set(Array.from({ length: 7 }, (_, i) => getDateOffsetISO(-i)));
  const recentLogs = logs.filter((l) => last7Dates.has(l.logged_at.slice(0, 10)));
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const activeOrCompleted = tasks.filter((t) => t.status !== 'cancelled');

  // 1. Planned vs Completed (weighted by importance/estimated_minutes to avoid easy-task inflation)
  const totalPlannedWeight = activeOrCompleted.reduce(
    (s, t) => s + t.importance * Math.max(15, t.estimated_minutes),
    0
  );
  const completedWeight = completedTasks.reduce(
    (s, t) => s + t.importance * Math.max(15, t.estimated_minutes),
    0
  );
  const plannedScore =
    totalPlannedWeight > 0 ? Math.min(100, Math.round((completedWeight / totalPlannedWeight) * 100)) : 0;

  // 2. Goal progress
  const activeGoals = goals.filter((g) => g.status === 'active' || g.status === 'completed');
  const goalAvg =
    activeGoals.length > 0
      ? Math.round(
          activeGoals.reduce((s, g) => {
            if (g.status === 'completed') return s + 100;
            const pct = g.estimated_hours_required > 0 ? (g.hours_invested / g.estimated_hours_required) * 100 : 0;
            return s + Math.min(100, pct);
          }, 0) / activeGoals.length
        )
      : 0;

  // 3. Time allocation vs weekly target
  const weeklyHoursLogged = recentLogs.reduce((s, l) => s + l.duration_minutes, 0) / 60;
  const weeklyTarget = Math.max(1, dailyTargetHours * 7);
  const timeScore = Math.min(100, Math.round((weeklyHoursLogged / weeklyTarget) * 100));

  // 4. Consistency (active days in last 7 days)
  const activeDays = new Set(recentLogs.map((l) => l.logged_at.slice(0, 10)));
  for (const t of completedTasks) {
    if (t.completed_at && last7Dates.has(t.completed_at.slice(0, 10))) {
      activeDays.add(t.completed_at.slice(0, 10));
    }
  }
  const consistencyScore = Math.min(100, Math.round((activeDays.size / 7) * 100));

  // 5. Priority-task completion (high/critical tasks)
  const highImpactTasks = activeOrCompleted.filter(
    (t) => t.priority === 'critical' || t.priority === 'high' || t.importance >= 4
  );
  const highImpactCompleted = highImpactTasks.filter((t) => t.status === 'completed');
  const priorityScore =
    highImpactTasks.length > 0
      ? Math.round((highImpactCompleted.length / highImpactTasks.length) * 100)
      : plannedScore;

  // 6. Follow-through (inverse of postponement rate)
  const totalPostpones = tasks.reduce((s, t) => s + t.postpone_count, 0);
  const followThroughScore =
    tasks.length > 0 ? Math.max(0, Math.round(100 - (totalPostpones / tasks.length) * 35)) : 100;

  const factors = [
    {
      label: 'Impact-Weighted Completion',
      score: plannedScore,
      weight: weights.plannedVsCompleted,
      detail: `${completedTasks.length}/${activeOrCompleted.length} tasks completed (weighted by importance & duration)`,
    },
    {
      label: 'Goal Advancement',
      score: goalAvg,
      weight: weights.goalProgress,
      detail: `${activeGoals.length} tracked goal(s) averaged`,
    },
    {
      label: 'Time Allocation',
      score: timeScore,
      weight: weights.timeAllocation,
      detail: `${weeklyHoursLogged.toFixed(1)}h logged vs ${weeklyTarget.toFixed(1)}h weekly target`,
    },
    {
      label: '7-Day Consistency',
      score: consistencyScore,
      weight: weights.consistency,
      detail: `Active on ${activeDays.size} of the last 7 days`,
    },
    {
      label: 'High-Priority Execution',
      score: priorityScore,
      weight: weights.priorityCompletion,
      detail: `${highImpactCompleted.length}/${highImpactTasks.length} critical/high tasks completed`,
    },
    {
      label: 'Follow-Through',
      score: followThroughScore,
      weight: weights.followThrough,
      detail: `${totalPostpones} total postponement(s) recorded`,
    },
  ];

  const overallScore = Math.round(
    factors.reduce((sum, f) => sum + f.score * f.weight, 0)
  );

  // Category scores
  const categories = ['Academics', 'DSA', 'ML', 'Development', 'Projects', 'Career', 'Personal'];
  const categoryScores = categories.map((cat) => {
    const catLogs = recentLogs.filter((l) => l.category.toLowerCase().includes(cat.toLowerCase()));
    const catTasks = activeOrCompleted.filter((t) =>
      t.category.toLowerCase().includes(cat.toLowerCase())
    );
    const catDone = catTasks.filter((t) => t.status === 'completed').length;
    const hoursLogged = Math.round((catLogs.reduce((s, l) => s + l.duration_minutes, 0) / 60) * 10) / 10;
    const taskRate = catTasks.length > 0 ? (catDone / catTasks.length) * 100 : 0;
    const score =
      catTasks.length > 0 || hoursLogged > 0
        ? Math.min(100, Math.round(taskRate * 0.65 + Math.min(100, hoursLogged * 15) * 0.35))
        : 0;
    return { category: cat, score, hoursLogged, tasksCompleted: catDone };
  });

  // Behavioral insights
  const behavioralInsights: string[] = [];
  const easyTasks = activeOrCompleted.filter((t) => t.importance <= 2);
  const easyDone = easyTasks.filter((t) => t.status === 'completed').length;
  if (
    easyTasks.length >= 2 &&
    highImpactTasks.length >= 2 &&
    easyDone / easyTasks.length > highImpactCompleted.length / highImpactTasks.length + 0.25
  ) {
    behavioralInsights.push(
      'Easy-task bias detected: you are completing low-importance tasks at a significantly higher rate than high-impact tasks.'
    );
  }

  const repeatedlyPostponed = tasks.filter((t) => t.postpone_count >= 2 && t.status !== 'completed');
  if (repeatedlyPostponed.length > 0) {
    behavioralInsights.push(
      `Procrastination pattern: "${repeatedlyPostponed[0].title}" has been postponed ${repeatedlyPostponed[0].postpone_count} times.`
    );
  }

  if (activeDays.size <= 2 && recentLogs.length > 0) {
    behavioralInsights.push(
      `Low consistency: activity was recorded on only ${activeDays.size} day(s) in the last week.`
    );
  }

  const today = getTodayISO();
  const neglectedGoals = goals.filter((g) => {
    if (g.status !== 'active') return false;
    const ref = g.last_activity_at ? g.last_activity_at.slice(0, 10) : g.created_at.slice(0, 10);
    const diff = Math.round(
      (new Date(`${today}T00:00:00`).getTime() - new Date(`${ref}T00:00:00`).getTime()) / 86400000
    );
    return diff >= 5;
  });
  if (neglectedGoals.length > 0) {
    behavioralInsights.push(
      `Neglected goal: "${neglectedGoals[0].title}" has had no recorded progress for 5+ days.`
    );
  }

  return {
    overallScore,
    hasData: true,
    factors,
    categoryScores,
    behavioralInsights,
  };
}
