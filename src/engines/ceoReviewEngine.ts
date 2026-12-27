import type {
  ActivityLog,
  DailyCheckin,
  DsaProblem,
  Goal,
  Task,
  WeeklyReviewSummary,
} from '../types/database';

export function generateWeeklyCeoReview(
  weekStart: string,
  weekEnd: string,
  tasks: Task[],
  goals: Goal[],
  logs: ActivityLog[],
  dsaProblems: DsaProblem[],
  checkins: DailyCheckin[]
): { summary: WeeklyReviewSummary; nextWeekPriorities: string[] } {
  const inRange = (iso: string | null | undefined) => {
    if (!iso) return false;
    const d = iso.slice(0, 10);
    return d >= weekStart && d <= weekEnd;
  };

  const weekLogs = logs.filter((l) => inRange(l.logged_at));
  const weekDsa = dsaProblems.filter((p) => inRange(p.solved_at));
  const weekCheckins = checkins.filter((c) => inRange(c.checkin_date));

  const completedThisWeek = tasks.filter((t) => t.status === 'completed' && inRange(t.completed_at));
  const dueThisWeek = tasks.filter((t) => inRange(t.due_date) || inRange(t.completed_at));

  const actualStudyHours =
    Math.round((weekLogs.reduce((s, l) => s + l.duration_minutes, 0) / 60) * 10) / 10;
  const mlHours =
    Math.round(
      (weekLogs
        .filter((l) => l.category.toLowerCase().includes('ml'))
        .reduce((s, l) => s + l.duration_minutes, 0) /
        60) *
        10
    ) / 10;

  // Group minutes by day
  const dayMinutes = new Map<string, number>();
  for (const l of weekLogs) {
    const d = l.logged_at.slice(0, 10);
    dayMinutes.set(d, (dayMinutes.get(d) ?? 0) + l.duration_minutes);
  }
  const sortedDays = Array.from(dayMinutes.entries()).sort((a, b) => b[1] - a[1]);
  const mostProductiveDay = sortedDays[0]
    ? `${sortedDays[0][0]} (${(sortedDays[0][1] / 60).toFixed(1)}h)`
    : 'No logged sessions';
  const leastProductiveDay =
    sortedDays.length > 1
      ? `${sortedDays[sortedDays.length - 1][0]} (${(sortedDays[sortedDays.length - 1][1] / 60).toFixed(1)}h)`
      : 'Insufficient daily logs';

  const postponed = tasks
    .filter((t) => t.postpone_count > 0 && t.status !== 'completed')
    .sort((a, b) => b.postpone_count - a.postpone_count);

  const mostPostponedTask = postponed[0]
    ? `${postponed[0].title} (${postponed[0].postpone_count}x postponed)`
    : 'None';

  const activeGoals = goals.filter((g) => g.status === 'active' || g.status === 'completed');
  const goalsAchieved = goals.filter((g) => g.status === 'completed').length;

  const taskRate = dueThisWeek.length > 0 ? Math.round((completedThisWeek.length / dueThisWeek.length) * 100) : 0;
  const overallScore =
    weekLogs.length === 0 && completedThisWeek.length === 0
      ? 0
      : Math.min(100, Math.round(taskRate * 0.6 + Math.min(100, actualStudyHours * 3) * 0.4));

  const areasRequiringAttention: string[] = [];
  if (weekDsa.length < 3) areasRequiringAttention.push('DSA volume is below 3 problems this week.');
  if (mlHours < 2) areasRequiringAttention.push('ML learning hours are under 2h this week.');
  if (postponed.length > 0) areasRequiringAttention.push(`Recurring postponement on "${postponed[0].title}".`);
  if (weekCheckins.length < 3) areasRequiringAttention.push('Daily check-ins were sparse — reflection consistency needs work.');

  const biggestAchievement = completedThisWeek[0]
    ? `Completed "${completedThisWeek[0].title}"${weekDsa.length > 0 ? ` and solved ${weekDsa.length} DSA problem(s)` : ''}.`
    : weekDsa.length > 0
    ? `Solved ${weekDsa.length} DSA problem(s).`
    : 'No completed tasks logged this week.';

  const biggestMiss = postponed[0]
    ? `Repeatedly postponed "${postponed[0].title}".`
    : dueThisWeek.length > completedThisWeek.length
    ? `${dueThisWeek.length - completedThisWeek.length} planned task(s) remained unfinished.`
    : 'No major misses recorded.';

  const unexpectedChallenges =
    weekCheckins.map((c) => c.what_went_wrong).filter(Boolean).slice(0, 2).join('; ') ||
    'None recorded in check-ins.';

  let candidAssessment = '';
  if (weekLogs.length === 0 && completedThisWeek.length === 0) {
    candidAssessment =
      'No activity logs or completed tasks were recorded for this week. Open My Day and log your actual sessions so LOCKIN can evaluate your execution.';
  } else if (overallScore >= 75) {
    candidAssessment = `Strong execution week (${overallScore}/100) with ${actualStudyHours}h logged and ${completedThisWeek.length} task(s) completed. ${
      areasRequiringAttention.length > 0
        ? `Watch out for: ${areasRequiringAttention[0]}`
        : 'Maintain this pace without overcommitting.'
    }`;
  } else {
    candidAssessment = `Execution was uneven (${overallScore}/100). You logged ${actualStudyHours}h, but ${
      areasRequiringAttention[0] ?? 'planned tasks slipped'
    } Next week, protect non-negotiable 45-minute blocks for your highest-leverage work before taking on low-priority tasks.`;
  }

  const nextWeekPriorities = [
    postponed[0] ? `Resolve or cut: ${postponed[0].title}` : 'Lock top 3 daily priorities every morning',
    weekDsa.length < 5 ? 'Schedule 4 non-negotiable 45m DSA sessions' : 'Maintain DSA consistency & clear revision queue',
    mlHours < 3 ? 'Complete at least 1 ML roadmap milestone' : 'Continue ML & project execution',
  ];

  return {
    summary: {
      overallScore,
      goalsPlanned: activeGoals.length,
      goalsAchieved,
      actualStudyHours,
      dsaSolvedCount: weekDsa.length,
      mlHours,
      projectProgressNotes: `${completedThisWeek.filter((t) => t.category === 'Project').length} project task(s) completed.`,
      academicProgressNotes: `${completedThisWeek.filter((t) => t.category === 'Academics' || t.category === 'Study').length} academic task(s) completed.`,
      mostProductiveDay,
      leastProductiveDay,
      biggestAchievement,
      biggestMiss,
      mostPostponedTask,
      unexpectedChallenges,
      areasRequiringAttention,
      candidAssessment,
    },
    nextWeekPriorities,
  };
}
