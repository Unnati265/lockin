import type { LockinWorkspaceData } from '../types/database';
import { DEFAULT_SCORING_WEIGHTS } from '../engines/analyticsEngine';
import { generateId } from '../lib/utils';

const STORAGE_KEY_PREFIX = 'lockin_workspace_v1_';

export function createEmptyWorkspace(userId: string, displayName = ''): LockinWorkspaceData {
  const now = new Date().toISOString();
  return {
    profile: {
      id: userId,
      display_name: displayName,
      education_stage: 'Undergraduate',
      college: '',
      degree: '',
      department: '',
      target_role: 'Software Engineer',
      target_companies: [],
      target_cgpa: 9.0,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
      onboarding_completed: false,
      created_at: now,
      updated_at: now,
    },
    preferences: {
      id: generateId(),
      user_id: userId,
      sleep_start: '23:30',
      sleep_end: '07:00',
      daily_study_target_hours: 6,
      weekly_dsa_target_hours: 10,
      weekly_ml_target_hours: 8,
      ai_tone: 'balanced',
      scoring_weights: DEFAULT_SCORING_WEIGHTS,
      notification_prefs: {
        deadlines: true,
        sessions: true,
        weeklyReview: true,
        missedMilestones: true,
      },
    },
    semesters: [],
    subjects: [],
    syllabusTopics: [],
    assessments: [],
    goals: [],
    milestones: [],
    tasks: [],
    schedules: [],
    calendarEvents: [],
    activityLogs: [],
    skills: [],
    roadmaps: [],
    learningMilestones: [],
    dsaProblems: [],
    projects: [],
    projectMilestones: [],
    hackathons: [],
    achievements: [
      {
        id: 'ach-dsa-50',
        user_id: userId,
        title: 'First 50 DSA Problems',
        description: 'Solve and log 50 DSA problems with recorded topics and confidence.',
        kind: 'digital',
        unlocked: false,
        reward_text: '',
        unlocked_at: null,
      },
      {
        id: 'ach-proj-1',
        user_id: userId,
        title: 'First Deployed Application',
        description: 'Take a project from idea to Deployed status.',
        kind: 'digital',
        unlocked: false,
        reward_text: '',
        unlocked_at: null,
      },
      {
        id: 'ach-streak-7',
        user_id: userId,
        title: 'Seven-Day Consistency',
        description: 'Log meaningful study or build activity on 7 consecutive days.',
        kind: 'digital',
        unlocked: false,
        reward_text: '',
        unlocked_at: null,
      },
    ],
    journalEntries: [],
    dailyCheckins: [],
    weeklyReviews: [],
    aiMessages: [],
    integrations: [
      { id: 'int-gcal', user_id: userId, provider: 'google_calendar', status: 'disconnected', last_synced_at: null },
      { id: 'int-gh', user_id: userId, provider: 'github', status: 'disconnected', last_synced_at: null },
      { id: 'int-lc', user_id: userId, provider: 'leetcode', status: 'disconnected', last_synced_at: null },
    ],
  };
}

export function loadLocalWorkspace(userId: string): LockinWorkspaceData {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${userId}`);
    if (!raw) {
      const empty = createEmptyWorkspace(userId);
      saveLocalWorkspace(userId, empty);
      return empty;
    }
    return JSON.parse(raw) as LockinWorkspaceData;
  } catch {
    return createEmptyWorkspace(userId);
  }
}

export function saveLocalWorkspace(userId: string, data: LockinWorkspaceData): void {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to persist local workspace:', err);
  }
}

export function clearLocalWorkspace(userId: string): void {
  localStorage.removeItem(`${STORAGE_KEY_PREFIX}${userId}`);
}
