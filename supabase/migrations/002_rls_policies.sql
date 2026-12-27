-- LOCKIN Personal Operating System — Row Level Security Policies
-- Guarantees strict per-user data isolation: a user can never access another user's records.

alter table public.profiles enable row level security;
create policy "Users own their profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare
  tbl text;
  tables text[] := array[
    'user_preferences', 'academic_semesters', 'subjects', 'syllabus_topics',
    'assessments', 'academic_results', 'goals', 'milestones', 'tasks',
    'task_dependencies', 'schedules', 'calendar_events', 'activity_logs',
    'study_sessions', 'skills', 'learning_roadmaps', 'learning_milestones',
    'dsa_problems', 'projects', 'project_milestones', 'hackathons',
    'achievements', 'journal_entries', 'daily_checkins',
    'productivity_snapshots', 'weekly_reviews', 'ai_conversations',
    'ai_insights', 'integrations'
  ];
begin
  foreach tbl in array tables loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format(
      'create policy "Users manage own %I" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      tbl, tbl
    );
  end loop;
end $$;
