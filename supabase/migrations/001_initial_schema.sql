-- LOCKIN Personal Operating System — Initial Normalized PostgreSQL Schema
-- Covers all 12 modules with strict user_id ownership for Row Level Security.

create extension if not exists "pgcrypto";

-- 1. Profiles & Preferences
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  education_stage text not null default 'Undergraduate',
  college text not null default '',
  degree text not null default '',
  department text not null default '',
  target_role text not null default 'Software Engineer',
  target_companies text[] not null default '{}',
  target_cgpa numeric(4,2) default 9.0,
  timezone text not null default 'Asia/Kolkata',
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  sleep_start text not null default '23:30',
  sleep_end text not null default '07:00',
  daily_study_target_hours numeric(4,2) not null default 6.0,
  weekly_dsa_target_hours numeric(5,2) not null default 10.0,
  weekly_ml_target_hours numeric(5,2) not null default 8.0,
  ai_tone text not null default 'balanced',
  scoring_weights jsonb not null default '{"plannedVsCompleted": 0.25, "goalProgress": 0.20, "timeAllocation": 0.15, "consistency": 0.15, "priorityCompletion": 0.15, "followThrough": 0.10}'::jsonb,
  notification_prefs jsonb not null default '{"deadlines": true, "sessions": true, "weeklyReview": true, "missedMilestones": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Academic Intelligence
create table if not exists public.academic_semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  academic_year text not null default '',
  is_current boolean not null default false,
  target_sgpa numeric(4,2) default 9.0,
  grading_scale jsonb not null default '[{"grade":"O","min":90,"points":10},{"grade":"A+","min":80,"points":9},{"grade":"A","min":70,"points":8},{"grade":"B+","min":60,"points":7},{"grade":"B","min":50,"points":6},{"grade":"C","min":40,"points":5},{"grade":"F","min":0,"points":0}]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid not null references public.academic_semesters(id) on delete cascade,
  name text not null,
  code text not null default '',
  credits numeric(3,1) not null default 4.0,
  difficulty integer not null default 3 check (difficulty between 1 and 5),
  confidence integer not null default 3 check (confidence between 1 and 5),
  study_hours numeric(6,2) not null default 0,
  internal_max numeric(5,2) not null default 50,
  external_max numeric(5,2) not null default 50,
  expected_external numeric(5,2),
  actual_external numeric(5,2),
  created_at timestamptz not null default now()
);

create table if not exists public.syllabus_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  unit_name text not null default 'Unit 1',
  title text not null,
  completed boolean not null default false,
  confidence integer not null default 3 check (confidence between 1 and 5),
  needs_revision boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name text not null,
  kind text not null default 'CIE',
  max_marks numeric(5,2) not null,
  weightage numeric(5,2) not null default 10,
  obtained_marks numeric(5,2),
  scheduled_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.academic_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid not null references public.academic_semesters(id) on delete cascade,
  sgpa numeric(4,2) not null,
  total_credits numeric(5,1) not null,
  is_official boolean not null default false,
  recorded_at timestamptz not null default now()
);

-- 3. Goals & Execution
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  horizon text not null default 'medium' check (horizon in ('long', 'medium', 'short')),
  category text not null default 'Career',
  priority text not null default 'high' check (priority in ('critical', 'high', 'medium', 'low')),
  target_date date,
  estimated_hours_required numeric(6,1) not null default 40,
  hours_invested numeric(6,1) not null default 0,
  status text not null default 'active' check (status in ('active', 'completed', 'paused', 'abandoned')),
  last_activity_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null,
  target_date date,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  description text not null default '',
  category text not null default 'Study',
  priority text not null default 'medium' check (priority in ('critical', 'high', 'medium', 'low')),
  importance integer not null default 3 check (importance between 1 and 5),
  difficulty integer not null default 3 check (difficulty between 1 and 5),
  energy_requirement text not null default 'medium' check (energy_requirement in ('high', 'medium', 'low')),
  estimated_minutes integer not null default 60,
  actual_minutes integer not null default 0,
  due_date date,
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  is_locked boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'postponed', 'cancelled')),
  postpone_count integer not null default 0,
  postpone_reason text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.task_dependencies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  depends_on_task_id uuid not null references public.tasks(id) on delete cascade
);

create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6),
  start_time text not null,
  end_time text not null,
  title text not null,
  kind text not null default 'class' check (kind in ('class', 'commitment', 'study', 'rest')),
  is_locked boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'Event',
  start_at timestamptz not null,
  end_at timestamptz not null,
  is_locked boolean not null default true,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  goal_id uuid references public.goals(id) on delete set null,
  category text not null,
  title text not null,
  duration_minutes integer not null,
  focus_rating integer check (focus_rating between 1 and 5),
  notes text not null default '',
  logged_at timestamptz not null default now()
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  topic text not null,
  planned_minutes integer not null default 60,
  actual_minutes integer not null default 0,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'completed' check (status in ('active', 'completed', 'interrupted'))
);

-- 4. Career Development Hub
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'Web Development',
  proficiency integer not null default 1 check (proficiency between 1 and 5),
  hours_logged numeric(6,1) not null default 0,
  target_proficiency integer not null default 4 check (target_proficiency between 1 and 5),
  last_practiced_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  domain text not null default 'ML',
  target_date date,
  hours_logged numeric(6,1) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  roadmap_id uuid not null references public.learning_roadmaps(id) on delete cascade,
  title text not null,
  resource_url text not null default '',
  estimated_hours numeric(5,1) not null default 5,
  completed boolean not null default false,
  needs_revision boolean not null default false,
  confidence integer not null default 3 check (confidence between 1 and 5),
  completed_at timestamptz
);

create table if not exists public.dsa_problems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  problem_name text not null,
  platform text not null default 'LeetCode',
  topic text not null,
  difficulty text not null check (difficulty in ('Easy', 'Medium', 'Hard')),
  time_taken_minutes integer not null default 30,
  attempts integer not null default 1,
  confidence integer not null default 3 check (confidence between 1 and 5),
  needs_revision boolean not null default false,
  notes text not null default '',
  solved_at date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  problem_solved text not null default '',
  tech_stack text[] not null default '{}',
  status text not null default 'In progress' check (status in ('Idea', 'Planning', 'In progress', 'Completed', 'Deployed', 'Archived')),
  start_date date,
  deadline date,
  github_url text not null default '',
  deployment_url text not null default '',
  challenges text not null default '',
  learnings text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  due_date date
);

create table if not exists public.hackathons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  organizer text not null default '',
  problem_statement text not null default '',
  team_members text not null default '',
  role text not null default '',
  event_date date,
  submission_deadline date,
  status text not null default 'Registered' check (status in ('Registered', 'Participated', 'Finalist', 'Winner', 'Completed')),
  result text not null default '',
  lessons_learned text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  kind text not null default 'digital' check (kind in ('digital', 'reward')),
  unlocked boolean not null default false,
  reward_text text not null default '',
  unlocked_at timestamptz,
  created_at timestamptz not null default now()
);

-- 5. Journal, Analytics, CEO Review & AI
create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  category text not null default 'Reflection',
  content text not null,
  mood integer check (mood between 1 and 5),
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.daily_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  checkin_date date not null default current_date,
  accomplishments text not null default '',
  study_hours numeric(4,2) not null default 0,
  distractions text not null default '',
  what_went_wrong text not null default '',
  learnings text not null default '',
  tomorrow_priority text not null default '',
  feeling_score integer not null default 3 check (feeling_score between 1 and 5),
  created_at timestamptz not null default now(),
  unique(user_id, checkin_date)
);

create table if not exists public.productivity_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  snapshot_date date not null default current_date,
  overall_score numeric(5,2) not null,
  category_scores jsonb not null default '{}'::jsonb,
  planned_minutes integer not null default 0,
  completed_minutes integer not null default 0,
  created_at timestamptz not null default now(),
  unique(user_id, snapshot_date)
);

create table if not exists public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  week_end date not null,
  summary jsonb not null,
  next_week_priorities text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique(user_id, week_start)
);

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  observation text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical', 'positive')),
  dismissed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  status text not null default 'disconnected' check (status in ('connected', 'disconnected', 'error')),
  config jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz,
  unique(user_id, provider)
);
