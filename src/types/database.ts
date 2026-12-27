export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';
export type EnergyLevel = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'postponed' | 'cancelled';
export type GoalHorizon = 'long' | 'medium' | 'short';
export type GoalStatus = 'active' | 'completed' | 'paused' | 'abandoned';
export type ProjectStatus = 'Idea' | 'Planning' | 'In progress' | 'Completed' | 'Deployed' | 'Archived';
export type HackathonStatus = 'Registered' | 'Participated' | 'Finalist' | 'Winner' | 'Completed';
export type DsaDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface GradeRule {
  grade: string;
  min: number;
  points: number;
}

export interface ScoringWeights {
  plannedVsCompleted: number;
  goalProgress: number;
  timeAllocation: number;
  consistency: number;
  priorityCompletion: number;
  followThrough: number;
}

export interface NotificationPrefs {
  deadlines: boolean;
  sessions: boolean;
  weeklyReview: boolean;
  missedMilestones: boolean;
}

export interface Profile {
  id: string;
  display_name: string;
  education_stage: string;
  college: string;
  degree: string;
  department: string;
  target_role: string;
  target_companies: string[];
  target_cgpa: number;
  timezone: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  sleep_start: string;
  sleep_end: string;
  daily_study_target_hours: number;
  weekly_dsa_target_hours: number;
  weekly_ml_target_hours: number;
  ai_tone: 'balanced' | 'direct' | 'supportive';
  scoring_weights: ScoringWeights;
  notification_prefs: NotificationPrefs;
}

export interface AcademicSemester {
  id: string;
  user_id: string;
  name: string;
  academic_year: string;
  is_current: boolean;
  target_sgpa: number;
  grading_scale: GradeRule[];
  created_at: string;
}

export interface Subject {
  id: string;
  user_id: string;
  semester_id: string;
  name: string;
  code: string;
  credits: number;
  difficulty: number;
  confidence: number;
  study_hours: number;
  internal_max: number;
  external_max: number;
  expected_external: number | null;
  actual_external: number | null;
  created_at: string;
}

export interface SyllabusTopic {
  id: string;
  user_id: string;
  subject_id: string;
  unit_name: string;
  title: string;
  completed: boolean;
  confidence: number;
  needs_revision: boolean;
}

export interface Assessment {
  id: string;
  user_id: string;
  subject_id: string;
  name: string;
  kind: string;
  max_marks: number;
  weightage: number;
  obtained_marks: number | null;
  scheduled_date: string | null;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  description: string;
  horizon: GoalHorizon;
  category: string;
  priority: PriorityLevel;
  target_date: string | null;
  estimated_hours_required: number;
  hours_invested: number;
  status: GoalStatus;
  last_activity_at: string | null;
  created_at: string;
}

export interface Milestone {
  id: string;
  user_id: string;
  goal_id: string;
  title: string;
  target_date: string | null;
  completed: boolean;
  completed_at: string | null;
}

export interface Task {
  id: string;
  user_id: string;
  goal_id: string | null;
  subject_id: string | null;
  title: string;
  description: string;
  category: string;
  priority: PriorityLevel;
  importance: number;
  difficulty: number;
  energy_requirement: EnergyLevel;
  estimated_minutes: number;
  actual_minutes: number;
  due_date: string | null;
  scheduled_start: string | null;
  scheduled_end: string | null;
  is_locked: boolean;
  status: TaskStatus;
  postpone_count: number;
  postpone_reason: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface ScheduleBlock {
  id: string;
  user_id: string;
  day_of_week: number; // 0 = Sunday .. 6 = Saturday
  start_time: string; // HH:mm
  end_time: string;   // HH:mm
  title: string;
  kind: 'class' | 'commitment' | 'study' | 'rest';
  is_locked: boolean;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  category: string;
  start_at: string;
  end_at: string;
  is_locked: boolean;
  notes: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  task_id: string | null;
  goal_id: string | null;
  category: string;
  title: string;
  duration_minutes: number;
  focus_rating: number | null;
  notes: string;
  logged_at: string;
}

export interface Skill {
  id: string;
  user_id: string;
  name: string;
  category: string;
  proficiency: number;
  hours_logged: number;
  target_proficiency: number;
  last_practiced_at: string | null;
}

export interface LearningRoadmap {
  id: string;
  user_id: string;
  title: string;
  domain: string;
  target_date: string | null;
  hours_logged: number;
}

export interface LearningMilestone {
  id: string;
  user_id: string;
  roadmap_id: string;
  title: string;
  resource_url: string;
  estimated_hours: number;
  completed: boolean;
  needs_revision: boolean;
  confidence: number;
  completed_at: string | null;
}

export interface DsaProblem {
  id: string;
  user_id: string;
  problem_name: string;
  platform: string;
  topic: string;
  difficulty: DsaDifficulty;
  time_taken_minutes: number;
  attempts: number;
  confidence: number;
  needs_revision: boolean;
  notes: string;
  solved_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string;
  problem_solved: string;
  tech_stack: string[];
  status: ProjectStatus;
  start_date: string | null;
  deadline: string | null;
  github_url: string;
  deployment_url: string;
  challenges: string;
  learnings: string;
  created_at: string;
}

export interface ProjectMilestone {
  id: string;
  user_id: string;
  project_id: string;
  title: string;
  completed: boolean;
  due_date: string | null;
}

export interface Hackathon {
  id: string;
  user_id: string;
  name: string;
  organizer: string;
  problem_statement: string;
  team_members: string;
  role: string;
  event_date: string | null;
  submission_deadline: string | null;
  status: HackathonStatus;
  result: string;
  lessons_learned: string;
}

export interface Achievement {
  id: string;
  user_id: string;
  title: string;
  description: string;
  kind: 'digital' | 'reward';
  unlocked: boolean;
  reward_text: string;
  unlocked_at: string | null;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  entry_date: string;
  category: string;
  content: string;
  mood: number | null;
  tags: string[];
  created_at: string;
}

export interface DailyCheckin {
  id: string;
  user_id: string;
  checkin_date: string;
  accomplishments: string;
  study_hours: number;
  distractions: string;
  what_went_wrong: string;
  learnings: string;
  tomorrow_priority: string;
  feeling_score: number;
  created_at: string;
}

export interface WeeklyReview {
  id: string;
  user_id: string;
  week_start: string;
  week_end: string;
  summary: WeeklyReviewSummary;
  next_week_priorities: string[];
  created_at: string;
}

export interface WeeklyReviewSummary {
  overallScore: number;
  goalsPlanned: number;
  goalsAchieved: number;
  actualStudyHours: number;
  dsaSolvedCount: number;
  mlHours: number;
  projectProgressNotes: string;
  academicProgressNotes: string;
  mostProductiveDay: string;
  leastProductiveDay: string;
  biggestAchievement: string;
  biggestMiss: string;
  mostPostponedTask: string;
  unexpectedChallenges: string;
  areasRequiringAttention: string[];
  candidAssessment: string;
}

export interface AiMessage {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  provider?: string;
}

export interface IntegrationConfig {
  id: string;
  user_id: string;
  provider: 'google_calendar' | 'github' | 'leetcode';
  status: 'connected' | 'disconnected' | 'error';
  username_or_email?: string;
  last_synced_at: string | null;
}

export interface LockinWorkspaceData {
  profile: Profile;
  preferences: UserPreferences;
  semesters: AcademicSemester[];
  subjects: Subject[];
  syllabusTopics: SyllabusTopic[];
  assessments: Assessment[];
  goals: Goal[];
  milestones: Milestone[];
  tasks: Task[];
  schedules: ScheduleBlock[];
  calendarEvents: CalendarEvent[];
  activityLogs: ActivityLog[];
  skills: Skill[];
  roadmaps: LearningRoadmap[];
  learningMilestones: LearningMilestone[];
  dsaProblems: DsaProblem[];
  projects: Project[];
  projectMilestones: ProjectMilestone[];
  hackathons: Hackathon[];
  achievements: Achievement[];
  journalEntries: JournalEntry[];
  dailyCheckins: DailyCheckin[];
  weeklyReviews: WeeklyReview[];
  aiMessages: AiMessage[];
  integrations: IntegrationConfig[];
}
