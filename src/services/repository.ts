import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { LockinWorkspaceData } from '../types/database';
import { createEmptyWorkspace, loadLocalWorkspace, saveLocalWorkspace } from './localStore';

export async function loadWorkspaceData(userId: string): Promise<LockinWorkspaceData> {
  if (!isSupabaseConfigured || !supabase) {
    return loadLocalWorkspace(userId);
  }

  const base = createEmptyWorkspace(userId);

  const [
    profileRes,
    prefsRes,
    semestersRes,
    subjectsRes,
    topicsRes,
    assessmentsRes,
    goalsRes,
    milestonesRes,
    tasksRes,
    schedulesRes,
    eventsRes,
    logsRes,
    skillsRes,
    roadmapsRes,
    learnMilestonesRes,
    dsaRes,
    projectsRes,
    projMilestonesRes,
    hackathonsRes,
    achievementsRes,
    journalRes,
    checkinsRes,
    reviewsRes,
    aiRes,
    integrationsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('academic_semesters').select('*').eq('user_id', userId),
    supabase.from('subjects').select('*').eq('user_id', userId),
    supabase.from('syllabus_topics').select('*').eq('user_id', userId),
    supabase.from('assessments').select('*').eq('user_id', userId),
    supabase.from('goals').select('*').eq('user_id', userId),
    supabase.from('milestones').select('*').eq('user_id', userId),
    supabase.from('tasks').select('*').eq('user_id', userId),
    supabase.from('schedules').select('*').eq('user_id', userId),
    supabase.from('calendar_events').select('*').eq('user_id', userId),
    supabase.from('activity_logs').select('*').eq('user_id', userId).order('logged_at', { ascending: false }),
    supabase.from('skills').select('*').eq('user_id', userId),
    supabase.from('learning_roadmaps').select('*').eq('user_id', userId),
    supabase.from('learning_milestones').select('*').eq('user_id', userId),
    supabase.from('dsa_problems').select('*').eq('user_id', userId).order('solved_at', { ascending: false }),
    supabase.from('projects').select('*').eq('user_id', userId),
    supabase.from('project_milestones').select('*').eq('user_id', userId),
    supabase.from('hackathons').select('*').eq('user_id', userId),
    supabase.from('achievements').select('*').eq('user_id', userId),
    supabase.from('journal_entries').select('*').eq('user_id', userId).order('entry_date', { ascending: false }),
    supabase.from('daily_checkins').select('*').eq('user_id', userId).order('checkin_date', { ascending: false }),
    supabase.from('weekly_reviews').select('*').eq('user_id', userId).order('week_start', { ascending: false }),
    supabase.from('ai_conversations').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('integrations').select('*').eq('user_id', userId),
  ]);

  if (!profileRes.data) {
    await supabase.from('profiles').upsert(base.profile);
    await supabase.from('user_preferences').upsert(base.preferences);
  }

  return {
    profile: profileRes.data ?? base.profile,
    preferences: prefsRes.data ?? base.preferences,
    semesters: semestersRes.data ?? [],
    subjects: subjectsRes.data ?? [],
    syllabusTopics: topicsRes.data ?? [],
    assessments: assessmentsRes.data ?? [],
    goals: goalsRes.data ?? [],
    milestones: milestonesRes.data ?? [],
    tasks: tasksRes.data ?? [],
    schedules: schedulesRes.data ?? [],
    calendarEvents: eventsRes.data ?? [],
    activityLogs: logsRes.data ?? [],
    skills: skillsRes.data ?? [],
    roadmaps: roadmapsRes.data ?? [],
    learningMilestones: learnMilestonesRes.data ?? [],
    dsaProblems: dsaRes.data ?? [],
    projects: projectsRes.data ?? [],
    projectMilestones: projMilestonesRes.data ?? [],
    hackathons: hackathonsRes.data ?? [],
    achievements: achievementsRes.data?.length ? achievementsRes.data : base.achievements,
    journalEntries: journalRes.data ?? [],
    dailyCheckins: checkinsRes.data ?? [],
    weeklyReviews: reviewsRes.data ?? [],
    aiMessages: aiRes.data ?? [],
    integrations: integrationsRes.data?.length ? integrationsRes.data : base.integrations,
  };
}

export async function persistWorkspaceSnapshot(
  userId: string,
  data: LockinWorkspaceData
): Promise<void> {
  // Always keep local cache updated for fast recovery
  saveLocalWorkspace(userId, data);

  if (!isSupabaseConfigured || !supabase) return;

  // Upsert profile & preferences cleanly; individual table mutations also sync directly
  await Promise.all([
    supabase.from('profiles').upsert(data.profile),
    supabase.from('user_preferences').upsert(data.preferences),
  ]);
}

export async function syncTableUpsert<T extends object>(
  table: string,
  record: T
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.from(table).upsert(record);
  if (error) console.error(`Supabase upsert error on ${table}:`, error.message);
}

export async function syncTableDelete(table: string, id: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) console.error(`Supabase delete error on ${table}:`, error.message);
}
