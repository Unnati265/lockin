import type { Assessment, Goal, Subject, Task } from '../types/database';
import type { PrioritizedTask } from '../types/intelligence';
import { daysBetween, getTodayISO } from '../lib/utils';

const PRIORITY_BASE: Record<Task['priority'], number> = {
  critical: 40,
  high: 28,
  medium: 16,
  low: 6,
};

export function calculateTopPriorities(
  tasks: Task[],
  goals: Goal[],
  subjects: Subject[],
  assessments: Assessment[],
  availableMinutesToday: number,
  limit = 3
): PrioritizedTask[] {
  const today = getTodayISO();
  const activeTasks = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');

  const scored: PrioritizedTask[] = activeTasks.map((task) => {
    let score = PRIORITY_BASE[task.priority] + task.importance * 6;
    const reasons: string[] = [];

    // 1. Deadline proximity
    if (task.due_date) {
      const diff = daysBetween(today, task.due_date);
      if (diff < 0) {
        score += 35;
        reasons.push(`Overdue by ${Math.abs(diff)} day(s)`);
      } else if (diff === 0) {
        score += 30;
        reasons.push('Due today');
      } else if (diff <= 2) {
        score += 20;
        reasons.push(`Due in ${diff} day(s)`);
      } else if (diff <= 7) {
        score += 10;
        reasons.push(`Due within this week`);
      }
    }

    // 2. Goal alignment
    const linkedGoal = task.goal_id ? goals.find((g) => g.id === task.goal_id) : undefined;
    if (linkedGoal) {
      if (linkedGoal.priority === 'critical' || linkedGoal.priority === 'high') {
        score += 16;
        reasons.push(`Directly advances high-priority goal "${linkedGoal.title}"`);
      } else {
        score += 8;
        reasons.push(`Supports goal "${linkedGoal.title}"`);
      }
    }

    // 3. Academic urgency
    if (task.subject_id) {
      const subj = subjects.find((s) => s.id === task.subject_id);
      const upcomingExam = assessments.find(
        (a) =>
          a.subject_id === task.subject_id &&
          a.scheduled_date &&
          daysBetween(today, a.scheduled_date) >= 0 &&
          daysBetween(today, a.scheduled_date) <= 7
      );
      if (upcomingExam) {
        score += 22;
        reasons.push(`Upcoming ${upcomingExam.name} in ${subj?.name ?? 'subject'}`);
      } else if (subj && subj.confidence <= 2) {
        score += 14;
        reasons.push(`Low confidence (${subj.confidence}/5) in ${subj.name}`);
      }
    }

    // 4. Career importance
    if (['DSA', 'ML', 'Career', 'Project', 'Hackathon'].includes(task.category)) {
      score += 10;
      if (reasons.length === 0) reasons.push(`High-leverage ${task.category} execution`);
    }

    // 5. Previous delays (anti-procrastination boost)
    if (task.postpone_count > 0) {
      score += Math.min(24, task.postpone_count * 8);
      reasons.push(`Postponed ${task.postpone_count} time(s) previously`);
    }

    // 6. Fit within available time today
    if (availableMinutesToday > 0 && task.estimated_minutes <= availableMinutesToday) {
      score += 5;
    } else if (availableMinutesToday > 0 && task.estimated_minutes > availableMinutesToday) {
      reasons.push(`Requires ${task.estimated_minutes}m (tight for today's ${availableMinutesToday}m free)`);
    }

    if (reasons.length === 0) {
      reasons.push(`Importance ${task.importance}/5 · ${task.category}`);
    }

    const impactSummary = reasons.slice(0, 2).join(' · ');
    const consequenceIfPostponed =
      task.due_date && daysBetween(today, task.due_date) <= 1
        ? 'Risks missing an immediate deadline and compressing tomorrow.'
        : linkedGoal
        ? `Delays progress on "${linkedGoal.title}" and increases backlog.`
        : 'Adds to accumulated carry-over workload.';

    return {
      task,
      score,
      reasons,
      impactSummary,
      consequenceIfPostponed,
    };
  });

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
