import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import type { LockinWorkspaceData } from '../../types/database';
import { calculateTopPriorities } from '../../engines/priorityEngine';
import { computeProductivityBreakdown } from '../../engines/analyticsEngine';
import { generateRealDataInsights } from '../../engines/insightsEngine';
import { getDateOffsetISO, getTodayISO } from '../../lib/utils';

export interface AiReply {
  content: string;
  provider: 'supabase-edge' | 'deterministic-engine';
}

function buildContextSummary(data: LockinWorkspaceData) {
  const today = getTodayISO();
  const weekAgo = getDateOffsetISO(-7);
  const recentLogs = data.activityLogs.filter((l) => l.logged_at.slice(0, 10) >= weekAgo);
  const hours7d = Math.round((recentLogs.reduce((s, l) => s + l.duration_minutes, 0) / 60) * 10) / 10;
  const pendingTasks = data.tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
  const priorities = calculateTopPriorities(data.tasks, data.goals, data.subjects, data.assessments, 180, 3);
  const productivity = computeProductivityBreakdown(
    data.tasks,
    data.goals,
    data.activityLogs,
    data.preferences.daily_study_target_hours,
    data.preferences.scoring_weights
  );

  return {
    today,
    targetRole: data.profile.target_role,
    targetCgpa: data.profile.target_cgpa,
    hoursLoggedLast7Days: hours7d,
    dailyStudyTargetHours: data.preferences.daily_study_target_hours,
    pendingTaskCount: pendingTasks.length,
    top3Priorities: priorities.map((p) => ({
      title: p.task.title,
      due: p.task.due_date,
      reasons: p.reasons,
    })),
    dsaSolvedTotal: data.dsaProblems.length,
    mlMilestonesDone: data.learningMilestones.filter((m) => m.completed).length,
    mlMilestonesTotal: data.learningMilestones.length,
    activeGoals: data.goals.filter((g) => g.status === 'active').map((g) => g.title),
    productivityScore: productivity.overallScore,
  };
}

function deterministicMentorReply(userMessage: string, data: LockinWorkspaceData): string {
  const q = userMessage.toLowerCase();
  const ctx = buildContextSummary(data);
  const insights = generateRealDataInsights(data);
  const priorities = calculateTopPriorities(data.tasks, data.goals, data.subjects, data.assessments, 180, 3);

  if (q.includes("don't feel like") || q.includes('unmotivated') || q.includes('tired') || q.includes('burnt')) {
    const smallest = priorities[0];
    if (!smallest) {
      return `Understood. You currently have no pending tasks scheduled. Take a genuine rest, or if you want a 15-minute win, log one small skill or DSA review in My Day—no need to force a 4-hour marathon today.`;
    }
    return `Let's be realistic rather than forcing a full schedule. If energy is low, don't attempt a 3-hour block. Commit to a **15-minute minimum action** on "${smallest.task.title}" (${smallest.impactSummary}). If you still want to stop after 15 minutes, stop guilt-free. What's draining your energy right now—sleep, workload, or feeling stuck?`;
  }

  if (q.includes('postpon') && q.includes('dsa')) {
    const weekAgo = getDateOffsetISO(-7);
    const dsa7d = data.dsaProblems.filter((p) => p.solved_at >= weekAgo).length;
    return `Looking at your actual records: you've solved **${dsa7d} DSA problem(s)** in the last 7 days (${data.dsaProblems.length} total), against a weekly target of ${data.preferences.weekly_dsa_target_hours}h. Postponing DSA compounds silently because pattern recall decays and interview readiness compresses. Instead of aiming for 2 hours tomorrow, lock one **non-negotiable 35-minute block** for a single Medium problem on your weakest topic.`;
  }

  if (q.includes('wasted') || q.includes('ruined') || q.includes('did nothing')) {
    const todayLogs = data.activityLogs.filter((l) => l.logged_at.slice(0, 10) === ctx.today);
    const minsToday = todayLogs.reduce((s, l) => s + l.duration_minutes, 0);
    return `Let's look at the facts without sugarcoating: you have **${minsToday} minutes** logged today. A wasted day happens, and pretending it was productive doesn't help. What matters is preventing a 1-day slip from becoming a 3-day slide. Pick one 25-minute recovery task tonight—or do a quick 2-minute Daily Check-in noting what distracted you, and lock tomorrow's first morning block right now.`;
  }

  if (q.includes('ml') && (q.includes('month') || q.includes('finish') || q.includes('roadmap'))) {
    const remaining = data.learningMilestones.filter((m) => !m.completed);
    const remainingHours = remaining.reduce((s, m) => s + m.estimated_hours, 0);
    const weeklyHours = data.preferences.weekly_ml_target_hours || 8;
    if (remaining.length === 0) {
      return `You don't have incomplete ML milestones in your roadmap yet. Add your ML topics and estimated hours in **Career Hub → ML Tracker**, and I'll calculate exact feasibility against your ${weeklyHours}h/week target.`;
    }
    const weeksNeeded = Math.ceil(remainingHours / weeklyHours);
    return `Honest feasibility check from your ML roadmap: you have **${remaining.length} incomplete milestone(s)** totaling **~${remainingHours} estimated hours**. At your configured ${weeklyHours}h/week ML pace, that takes **~${weeksNeeded} week(s)** (assuming no missed weeks). ${
      weeksNeeded <= 8
        ? 'Yes, finishing within 2 months is realistic if you protect your weekly ML blocks.'
        : 'Two months is tight—you would need to raise your weekly ML hours or trim lower-priority milestones.'
    }`;
  }

  if (q.includes('priority') || q.includes('what should i do') || q.includes('focus')) {
    if (priorities.length === 0) {
      return `You have no pending tasks right now. Add your upcoming deadlines, study blocks, or career tasks via **Quick Add (Ctrl/Cmd+K)** so I can rank your highest-impact moves.`;
    }
    return `Based on deadlines, goal alignment, academic urgency, and past delays, your top moves right now are:\n${priorities
      .map((p, i) => `${i + 1}. **${p.task.title}** (${p.task.estimated_minutes}m) — ${p.impactSummary}`)
      .join('\n')}`;
  }

  // Default evidence-based summary response
  const insightLine =
    insights.length > 0
      ? `\n\n**Key observation from your data:** ${insights[0].observation}`
      : '';
  return `Here is your current verified snapshot:\n- **7-day logged work:** ${ctx.hoursLoggedLast7Days}h (target: ${(ctx.dailyStudyTargetHours * 7).toFixed(0)}h/wk)\n- **Pending tasks:** ${ctx.pendingTaskCount}\n- **DSA solved:** ${ctx.dsaSolvedTotal} · **ML milestones:** ${ctx.mlMilestonesDone}/${ctx.mlMilestonesTotal}\n- **Productivity score:** ${ctx.productivityScore !== null ? `${ctx.productivityScore}/100` : 'Not enough data yet'}${insightLine}\n\nAsk me about your priorities, academic predictions, ML timeline feasibility, or how to recover from an off day.`;
}

export async function askAiMentor(
  message: string,
  data: LockinWorkspaceData
): Promise<AiReply> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: fnData, error } = await supabase.functions.invoke('ai-mentor', {
        body: {
          message,
          contextSummary: buildContextSummary(data),
        },
      });
      if (!error && fnData?.reply) {
        return { content: fnData.reply, provider: 'supabase-edge' };
      }
    } catch {
      // Fall through cleanly to deterministic engine
    }
  }

  return {
    content: deterministicMentorReply(message, data),
    provider: 'deterministic-engine',
  };
}
