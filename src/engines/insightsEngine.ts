import type { LockinWorkspaceData } from '../types/database';
import type { ActionableRecommendation, RealDataInsight } from '../types/intelligence';
import { daysBetween, getDateOffsetISO, getTodayISO } from '../lib/utils';

export function generateRealDataInsights(data: LockinWorkspaceData): RealDataInsight[] {
  const insights: RealDataInsight[] = [];
  const today = getTodayISO();
  const weekAgo = getDateOffsetISO(-7);

  // 1. DSA planned vs actual
  const recentDsaMinutes = data.activityLogs
    .filter((l) => l.logged_at.slice(0, 10) >= weekAgo && l.category.toLowerCase().includes('dsa'))
    .reduce((s, l) => s + l.duration_minutes, 0);
  const dsaTargetHours = data.preferences.weekly_dsa_target_hours || 10;
  const recentDsaHours = Math.round((recentDsaMinutes / 60) * 10) / 10;

  if (data.dsaProblems.length > 0 || data.activityLogs.length > 0) {
    if (recentDsaHours < dsaTargetHours * 0.5) {
      insights.push({
        id: 'dsa-gap',
        category: 'Career / DSA',
        observation: `You targeted ${dsaTargetHours}h of DSA this week but logged ${recentDsaHours}h.`,
        severity: 'warning',
        evidence: `${recentDsaMinutes}m logged in activity_logs over last 7 days`,
      });
    } else if (recentDsaHours >= dsaTargetHours) {
      insights.push({
        id: 'dsa-hit',
        category: 'Career / DSA',
        observation: `You hit your weekly DSA target (${recentDsaHours}h / ${dsaTargetHours}h).`,
        severity: 'positive',
        evidence: 'Verified from activity logs',
      });
    }
  }

  // 2. ML roadmap inactivity
  const mlLogs = data.activityLogs
    .filter((l) => l.category.toLowerCase().includes('ml'))
    .sort((a, b) => b.logged_at.localeCompare(a.logged_at));
  if (data.roadmaps.length > 0) {
    if (mlLogs.length === 0) {
      insights.push({
        id: 'ml-none',
        category: 'ML Roadmap',
        observation: 'You have an active ML roadmap but no ML study sessions logged yet.',
        severity: 'warning',
        evidence: `${data.roadmaps.length} roadmap(s) configured`,
      });
    } else {
      const gap = daysBetween(mlLogs[0].logged_at.slice(0, 10), today);
      if (gap >= 5) {
        insights.push({
          id: 'ml-stale',
          category: 'ML Roadmap',
          observation: `You have not logged work on your ML roadmap for ${gap} days.`,
          severity: 'warning',
          evidence: `Last ML session: ${mlLogs[0].logged_at.slice(0, 10)}`,
        });
      }
    }
  }

  // 3. Upcoming academic assessments
  const upcomingAssessments = data.assessments.filter(
    (a) => a.scheduled_date && daysBetween(today, a.scheduled_date) >= 0 && daysBetween(today, a.scheduled_date) <= 7
  );
  if (upcomingAssessments.length > 0) {
    insights.push({
      id: 'exam-soon',
      category: 'Academics',
      observation: `${upcomingAssessments.length} academic assessment(s) due within 7 days (${upcomingAssessments
        .map((a) => a.name)
        .slice(0, 2)
        .join(', ')}).`,
      severity: upcomingAssessments.length >= 2 ? 'critical' : 'info',
      evidence: 'From your configured assessment schedule',
    });
  }

  // 4. Repeatedly postponed tasks
  const postponed = data.tasks.filter((t) => t.postpone_count >= 2 && t.status !== 'completed');
  if (postponed.length > 0) {
    insights.push({
      id: 'postponed-pattern',
      category: 'Execution',
      observation: `"${postponed[0].title}" has been postponed ${postponed[0].postpone_count} times.`,
      severity: 'warning',
      evidence: 'Task postponement history',
    });
  }

  // 5. Overdue tasks
  const overdue = data.tasks.filter(
    (t) => t.due_date && daysBetween(today, t.due_date) < 0 && (t.status === 'pending' || t.status === 'in_progress')
  );
  if (overdue.length > 0) {
    insights.push({
      id: 'overdue-tasks',
      category: 'Deadlines',
      observation: `${overdue.length} task(s) are past their due date and need rescheduling or pruning.`,
      severity: 'critical',
      evidence: overdue.map((t) => t.title).slice(0, 2).join(', '),
    });
  }

  return insights;
}

export function generateActionableRecommendations(
  data: LockinWorkspaceData
): ActionableRecommendation[] {
  const recs: ActionableRecommendation[] = [];
  const today = getTodayISO();

  // Check low-confidence subjects
  const weakSubj = data.subjects.find((s) => s.confidence <= 2);
  if (weakSubj) {
    recs.push({
      id: `rec-subj-${weakSubj.id}`,
      what: `Review weak topics in ${weakSubj.name}`,
      why: `Your confidence is ${weakSubj.confidence}/5 on a ${weakSubj.credits}-credit subject.`,
      importance: 'High',
      estimatedMinutes: 60,
      consequenceIfPostponed: 'Low internal scores will drag down your semester SGPA.',
      supportingGoal: `Target CGPA ${data.profile.target_cgpa}`,
      category: 'Academics',
    });
  }

  // Check DSA revision queue
  const dsaRev = data.dsaProblems.filter((p) => p.needs_revision);
  if (dsaRev.length > 0) {
    recs.push({
      id: 'rec-dsa-rev',
      what: `Revise ${dsaRev.length} marked DSA problem(s) (${dsaRev[0].problem_name})`,
      why: 'Flagged for revision to solidify pattern recall.',
      importance: 'High',
      estimatedMinutes: 45,
      consequenceIfPostponed: 'Patterns fade before interviews and reduce problem-solving speed.',
      supportingGoal: `Target Role: ${data.profile.target_role}`,
      category: 'DSA',
    });
  }

  // Check approaching project deadline
  const urgentProject = data.projects.find(
    (p) =>
      p.status === 'In progress' &&
      p.deadline &&
      daysBetween(today, p.deadline) >= 0 &&
      daysBetween(today, p.deadline) <= 10
  );
  if (urgentProject) {
    recs.push({
      id: `rec-proj-${urgentProject.id}`,
      what: `Ship next milestone for "${urgentProject.name}"`,
      why: `Deadline is in ${daysBetween(today, urgentProject.deadline!)} day(s).`,
      importance: 'Critical',
      estimatedMinutes: 90,
      consequenceIfPostponed: 'Risks missing deployment deadline.',
      supportingGoal: 'Projects Portfolio',
      category: 'Projects',
    });
  }

  return recs;
}
