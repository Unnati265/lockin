import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AcademicSemester,
  Achievement,
  ActivityLog,
  AiMessage,
  Assessment,
  CalendarEvent,
  DailyCheckin,
  DsaProblem,
  Goal,
  Hackathon,
  JournalEntry,
  LearningMilestone,
  LearningRoadmap,
  LockinWorkspaceData,
  Milestone,
  Profile,
  Project,
  ProjectMilestone,
  ScheduleBlock,
  Skill,
  Subject,
  SyllabusTopic,
  Task,
  UserPreferences,
  WeeklyReview,
} from '../types/database';
import { useAuth } from './AuthContext';
import {
  loadWorkspaceData,
  persistWorkspaceSnapshot,
  syncTableDelete,
  syncTableUpsert,
} from '../services/repository';
import { clearLocalWorkspace, createEmptyWorkspace } from '../services/localStore';
import { generateId, getDateOffsetISO } from '../lib/utils';
import { askAiMentor } from '../services/ai/aiProvider';

export interface ActiveTimer {
  title: string;
  category: string;
  taskId: string | null;
  goalId: string | null;
  startedAt: number;
  elapsedSeconds: number;
  running: boolean;
}

interface LockinContextValue {
  data: LockinWorkspaceData | null;
  loading: boolean;
  timer: ActiveTimer | null;
  startTimer: (opts: { title: string; category: string; taskId?: string | null; goalId?: string | null }) => void;
  toggleTimer: () => void;
  stopAndLogTimer: (notes?: string, focusRating?: number) => Promise<void>;
  discardTimer: () => void;

  // Profile & Preferences
  updateProfile: (patch: Partial<Profile>) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;

  // Tasks
  addTask: (task: Omit<Task, 'id' | 'user_id' | 'created_at' | 'postpone_count' | 'postpone_reason' | 'completed_at' | 'actual_minutes'>) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  completeTask: (id: string) => void;
  postponeTask: (id: string, reason: string, newDueDate?: string | null) => void;
  deleteTask: (id: string) => void;

  // Goals & Milestones
  addGoal: (goal: Omit<Goal, 'id' | 'user_id' | 'created_at' | 'hours_invested' | 'last_activity_at'>) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  addMilestone: (m: Omit<Milestone, 'id' | 'user_id' | 'completed_at'>) => void;
  toggleMilestone: (id: string) => void;

  // Academics
  addSemester: (sem: Omit<AcademicSemester, 'id' | 'user_id' | 'created_at'>) => string;
  addSubject: (subj: Omit<Subject, 'id' | 'user_id' | 'created_at'>) => void;
  updateSubject: (id: string, patch: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;
  addAssessment: (a: Omit<Assessment, 'id' | 'user_id'>) => void;
  updateAssessment: (id: string, patch: Partial<Assessment>) => void;
  deleteAssessment: (id: string) => void;
  addSyllabusTopic: (t: Omit<SyllabusTopic, 'id' | 'user_id'>) => void;
  toggleSyllabusTopic: (id: string) => void;

  // Schedule & Events
  addScheduleBlock: (b: Omit<ScheduleBlock, 'id' | 'user_id'>) => void;
  deleteScheduleBlock: (id: string) => void;
  addCalendarEvent: (e: Omit<CalendarEvent, 'id' | 'user_id'>) => void;
  deleteCalendarEvent: (id: string) => void;

  // Activity Logs
  logActivity: (log: Omit<ActivityLog, 'id' | 'user_id' | 'logged_at'> & { logged_at?: string }) => void;

  // Career Hub
  addDsaProblem: (p: Omit<DsaProblem, 'id' | 'user_id'>) => void;
  updateDsaProblem: (id: string, patch: Partial<DsaProblem>) => void;
  deleteDsaProblem: (id: string) => void;
  addSkill: (s: Omit<Skill, 'id' | 'user_id'>) => void;
  updateSkill: (id: string, patch: Partial<Skill>) => void;
  addRoadmap: (r: Omit<LearningRoadmap, 'id' | 'user_id'>) => string;
  addLearningMilestone: (m: Omit<LearningMilestone, 'id' | 'user_id' | 'completed_at'>) => void;
  toggleLearningMilestone: (id: string) => void;
  addProject: (p: Omit<Project, 'id' | 'user_id' | 'created_at'>) => void;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addProjectMilestone: (m: Omit<ProjectMilestone, 'id' | 'user_id'>) => void;
  toggleProjectMilestone: (id: string) => void;
  addHackathon: (h: Omit<Hackathon, 'id' | 'user_id'>) => void;
  updateHackathon: (id: string, patch: Partial<Hackathon>) => void;
  deleteHackathon: (id: string) => void;

  // Achievements & Rewards
  addAchievementReward: (a: Omit<Achievement, 'id' | 'user_id' | 'unlocked' | 'unlocked_at'>) => void;
  toggleAchievementUnlocked: (id: string) => void;

  // Journal, Check-ins & Weekly Review
  addJournalEntry: (j: Omit<JournalEntry, 'id' | 'user_id' | 'created_at'>) => void;
  saveDailyCheckin: (c: Omit<DailyCheckin, 'id' | 'user_id' | 'created_at'>) => void;
  saveWeeklyReview: (r: Omit<WeeklyReview, 'id' | 'user_id' | 'created_at'>) => void;

  // AI Mentor
  sendAiMessage: (content: string) => Promise<void>;
  aiLoading: boolean;

  // Export & Reset
  exportWorkspaceJson: () => void;
  resetWorkspace: () => void;
}

const LockinContext = createContext<LockinContextValue | null>(null);

function evaluateAutoAchievements(next: LockinWorkspaceData): LockinWorkspaceData {
  const now = new Date().toISOString();
  const last7 = Array.from({ length: 7 }, (_, i) => getDateOffsetISO(-i));
  const activeDays = new Set(next.activityLogs.map((l) => l.logged_at.slice(0, 10)));
  const has7DayStreak = last7.every((d) => activeDays.has(d));
  const hasDeployed = next.projects.some((p) => p.status === 'Deployed');
  const has50Dsa = next.dsaProblems.length >= 50;

  let changed = false;
  const achievements = next.achievements.map((a) => {
    if (a.unlocked) return a;
    if (a.id === 'ach-dsa-50' && has50Dsa) {
      changed = true;
      return { ...a, unlocked: true, unlocked_at: now };
    }
    if (a.id === 'ach-proj-1' && hasDeployed) {
      changed = true;
      return { ...a, unlocked: true, unlocked_at: now };
    }
    if (a.id === 'ach-streak-7' && has7DayStreak) {
      changed = true;
      return { ...a, unlocked: true, unlocked_at: now };
    }
    return a;
  });

  return changed ? { ...next, achievements } : next;
}

export function LockinProvider({ children }: { children: React.ReactNode }) {
  const { userId, isAuthenticated } = useAuth();
  const [data, setData] = useState<LockinWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timer, setTimer] = useState<ActiveTimer | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    loadWorkspaceData(userId)
      .then((loaded) => setData(loaded))
      .finally(() => setLoading(false));
  }, [userId, isAuthenticated]);

  useEffect(() => {
    if (!timer || !timer.running) return;
    const id = window.setInterval(() => {
      setTimer((prev) => (prev && prev.running ? { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 } : prev));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer?.running]);

  const mutate = useCallback(
    (updater: (prev: LockinWorkspaceData) => LockinWorkspaceData) => {
      setData((prev) => {
        if (!prev || !userId) return prev;
        const next = evaluateAutoAchievements(updater(prev));
        void persistWorkspaceSnapshot(userId, next);
        return next;
      });
    },
    [userId]
  );

  const startTimer = useCallback(
    (opts: { title: string; category: string; taskId?: string | null; goalId?: string | null }) => {
      setTimer({
        title: opts.title,
        category: opts.category,
        taskId: opts.taskId ?? null,
        goalId: opts.goalId ?? null,
        startedAt: Date.now(),
        elapsedSeconds: 0,
        running: true,
      });
    },
    []
  );

  const toggleTimer = useCallback(() => {
    setTimer((prev) => (prev ? { ...prev, running: !prev.running } : prev));
  }, []);

  const discardTimer = useCallback(() => setTimer(null), []);

  const logActivity = useCallback(
    (log: Omit<ActivityLog, 'id' | 'user_id' | 'logged_at'> & { logged_at?: string }) => {
      const record: ActivityLog = {
        ...log,
        id: generateId(),
        user_id: userId,
        logged_at: log.logged_at ?? new Date().toISOString(),
      };
      void syncTableUpsert('activity_logs', record);
      mutate((prev) => {
        const goals = prev.goals.map((g) =>
          g.id === record.goal_id
            ? {
                ...g,
                hours_invested: Math.round((g.hours_invested + record.duration_minutes / 60) * 10) / 10,
                last_activity_at: record.logged_at,
              }
            : g
        );
        const tasks = prev.tasks.map((t) =>
          t.id === record.task_id
            ? { ...t, actual_minutes: t.actual_minutes + record.duration_minutes }
            : t
        );
        return { ...prev, activityLogs: [record, ...prev.activityLogs], goals, tasks };
      });
    },
    [userId, mutate]
  );

  const stopAndLogTimer = useCallback(
    async (notes = '', focusRating = 4) => {
      if (!timer) return;
      const mins = Math.max(1, Math.round(timer.elapsedSeconds / 60));
      logActivity({
        task_id: timer.taskId,
        goal_id: timer.goalId,
        category: timer.category,
        title: timer.title,
        duration_minutes: mins,
        focus_rating: focusRating,
        notes,
      });
      setTimer(null);
    },
    [timer, logActivity]
  );

  const updateProfile = useCallback(
    (patch: Partial<Profile>) => {
      mutate((prev) => {
        const profile = { ...prev.profile, ...patch, updated_at: new Date().toISOString() };
        void syncTableUpsert('profiles', profile);
        return { ...prev, profile };
      });
    },
    [mutate]
  );

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      mutate((prev) => {
        const preferences = { ...prev.preferences, ...patch };
        void syncTableUpsert('user_preferences', preferences);
        return { ...prev, preferences };
      });
    },
    [mutate]
  );

  const addTask: LockinContextValue['addTask'] = useCallback(
    (task) => {
      const record: Task = {
        ...task,
        id: generateId(),
        user_id: userId,
        actual_minutes: 0,
        postpone_count: 0,
        postpone_reason: null,
        completed_at: null,
        created_at: new Date().toISOString(),
      };
      void syncTableUpsert('tasks', record);
      mutate((prev) => ({ ...prev, tasks: [record, ...prev.tasks] }));
    },
    [userId, mutate]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      mutate((prev) => {
        const tasks = prev.tasks.map((t) => {
          if (t.id !== id) return t;
          const updated = { ...t, ...patch };
          void syncTableUpsert('tasks', updated);
          return updated;
        });
        return { ...prev, tasks };
      });
    },
    [mutate]
  );

  const completeTask = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutate((prev) => {
        const target = prev.tasks.find((t) => t.id === id);
        if (!target) return prev;
        const updatedTask: Task = {
          ...target,
          status: 'completed',
          completed_at: now,
          actual_minutes: target.actual_minutes || target.estimated_minutes,
        };
        void syncTableUpsert('tasks', updatedTask);

        const newLog: ActivityLog = {
          id: generateId(),
          user_id: userId,
          task_id: target.id,
          goal_id: target.goal_id,
          category: target.category,
          title: `Completed: ${target.title}`,
          duration_minutes: target.actual_minutes || target.estimated_minutes,
          focus_rating: 4,
          notes: 'Logged upon task completion',
          logged_at: now,
        };
        void syncTableUpsert('activity_logs', newLog);

        const goals = prev.goals.map((g) =>
          g.id === target.goal_id
            ? {
                ...g,
                hours_invested: Math.round((g.hours_invested + newLog.duration_minutes / 60) * 10) / 10,
                last_activity_at: now,
              }
            : g
        );

        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? updatedTask : t)),
          activityLogs: [newLog, ...prev.activityLogs],
          goals,
        };
      });
    },
    [userId, mutate]
  );

  const postponeTask = useCallback(
    (id: string, reason: string, newDueDate?: string | null) => {
      mutate((prev) => {
        const tasks = prev.tasks.map((t) => {
          if (t.id !== id) return t;
          const updated: Task = {
            ...t,
            status: 'pending',
            postpone_count: t.postpone_count + 1,
            postpone_reason: reason,
            due_date: newDueDate !== undefined ? newDueDate : t.due_date,
            scheduled_start: null,
            scheduled_end: null,
          };
          void syncTableUpsert('tasks', updated);
          return updated;
        });
        return { ...prev, tasks };
      });
    },
    [mutate]
  );

  const deleteTask = useCallback(
    (id: string) => {
      void syncTableDelete('tasks', id);
      mutate((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    },
    [mutate]
  );

  const addGoal: LockinContextValue['addGoal'] = useCallback(
    (goal) => {
      const record: Goal = {
        ...goal,
        id: generateId(),
        user_id: userId,
        hours_invested: 0,
        last_activity_at: null,
        created_at: new Date().toISOString(),
      };
      void syncTableUpsert('goals', record);
      mutate((prev) => ({ ...prev, goals: [record, ...prev.goals] }));
    },
    [userId, mutate]
  );

  const updateGoal = useCallback(
    (id: string, patch: Partial<Goal>) => {
      mutate((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== id) return g;
          const u = { ...g, ...patch };
          void syncTableUpsert('goals', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      void syncTableDelete('goals', id);
      mutate((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== id),
        milestones: prev.milestones.filter((m) => m.goal_id !== id),
      }));
    },
    [mutate]
  );

  const addMilestone: LockinContextValue['addMilestone'] = useCallback(
    (m) => {
      const record: Milestone = { ...m, id: generateId(), user_id: userId, completed_at: null };
      void syncTableUpsert('milestones', record);
      mutate((prev) => ({ ...prev, milestones: [...prev.milestones, record] }));
    },
    [userId, mutate]
  );

  const toggleMilestone = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        milestones: prev.milestones.map((m) => {
          if (m.id !== id) return m;
          const completed = !m.completed;
          const u = { ...m, completed, completed_at: completed ? new Date().toISOString() : null };
          void syncTableUpsert('milestones', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const addSemester: LockinContextValue['addSemester'] = useCallback(
    (sem) => {
      const id = generateId();
      const record: AcademicSemester = { ...sem, id, user_id: userId, created_at: new Date().toISOString() };
      void syncTableUpsert('academic_semesters', record);
      mutate((prev) => ({
        ...prev,
        semesters: [
          ...prev.semesters.map((s) => (sem.is_current ? { ...s, is_current: false } : s)),
          record,
        ],
      }));
      return id;
    },
    [userId, mutate]
  );

  const addSubject: LockinContextValue['addSubject'] = useCallback(
    (subj) => {
      const record: Subject = { ...subj, id: generateId(), user_id: userId, created_at: new Date().toISOString() };
      void syncTableUpsert('subjects', record);
      mutate((prev) => ({ ...prev, subjects: [...prev.subjects, record] }));
    },
    [userId, mutate]
  );

  const updateSubject = useCallback(
    (id: string, patch: Partial<Subject>) => {
      mutate((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => {
          if (s.id !== id) return s;
          const u = { ...s, ...patch };
          void syncTableUpsert('subjects', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const deleteSubject = useCallback(
    (id: string) => {
      void syncTableDelete('subjects', id);
      mutate((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        assessments: prev.assessments.filter((a) => a.subject_id !== id),
        syllabusTopics: prev.syllabusTopics.filter((t) => t.subject_id !== id),
      }));
    },
    [mutate]
  );

  const addAssessment: LockinContextValue['addAssessment'] = useCallback(
    (a) => {
      const record: Assessment = { ...a, id: generateId(), user_id: userId };
      void syncTableUpsert('assessments', record);
      mutate((prev) => ({ ...prev, assessments: [...prev.assessments, record] }));
    },
    [userId, mutate]
  );

  const updateAssessment = useCallback(
    (id: string, patch: Partial<Assessment>) => {
      mutate((prev) => ({
        ...prev,
        assessments: prev.assessments.map((a) => {
          if (a.id !== id) return a;
          const u = { ...a, ...patch };
          void syncTableUpsert('assessments', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const deleteAssessment = useCallback(
    (id: string) => {
      void syncTableDelete('assessments', id);
      mutate((prev) => ({ ...prev, assessments: prev.assessments.filter((a) => a.id !== id) }));
    },
    [mutate]
  );

  const addSyllabusTopic: LockinContextValue['addSyllabusTopic'] = useCallback(
    (t) => {
      const record: SyllabusTopic = { ...t, id: generateId(), user_id: userId };
      void syncTableUpsert('syllabus_topics', record);
      mutate((prev) => ({ ...prev, syllabusTopics: [...prev.syllabusTopics, record] }));
    },
    [userId, mutate]
  );

  const toggleSyllabusTopic = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        syllabusTopics: prev.syllabusTopics.map((t) => {
          if (t.id !== id) return t;
          const u = { ...t, completed: !t.completed };
          void syncTableUpsert('syllabus_topics', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const addScheduleBlock: LockinContextValue['addScheduleBlock'] = useCallback(
    (b) => {
      const record: ScheduleBlock = { ...b, id: generateId(), user_id: userId };
      void syncTableUpsert('schedules', record);
      mutate((prev) => ({ ...prev, schedules: [...prev.schedules, record] }));
    },
    [userId, mutate]
  );

  const deleteScheduleBlock = useCallback(
    (id: string) => {
      void syncTableDelete('schedules', id);
      mutate((prev) => ({ ...prev, schedules: prev.schedules.filter((s) => s.id !== id) }));
    },
    [mutate]
  );

  const addCalendarEvent: LockinContextValue['addCalendarEvent'] = useCallback(
    (e) => {
      const record: CalendarEvent = { ...e, id: generateId(), user_id: userId };
      void syncTableUpsert('calendar_events', record);
      mutate((prev) => ({ ...prev, calendarEvents: [...prev.calendarEvents, record] }));
    },
    [userId, mutate]
  );

  const deleteCalendarEvent = useCallback(
    (id: string) => {
      void syncTableDelete('calendar_events', id);
      mutate((prev) => ({ ...prev, calendarEvents: prev.calendarEvents.filter((e) => e.id !== id) }));
    },
    [mutate]
  );

  const addDsaProblem: LockinContextValue['addDsaProblem'] = useCallback(
    (p) => {
      const record: DsaProblem = { ...p, id: generateId(), user_id: userId };
      void syncTableUpsert('dsa_problems', record);
      mutate((prev) => ({ ...prev, dsaProblems: [record, ...prev.dsaProblems] }));
    },
    [userId, mutate]
  );

  const updateDsaProblem = useCallback(
    (id: string, patch: Partial<DsaProblem>) => {
      mutate((prev) => ({
        ...prev,
        dsaProblems: prev.dsaProblems.map((p) => {
          if (p.id !== id) return p;
          const u = { ...p, ...patch };
          void syncTableUpsert('dsa_problems', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const deleteDsaProblem = useCallback(
    (id: string) => {
      void syncTableDelete('dsa_problems', id);
      mutate((prev) => ({ ...prev, dsaProblems: prev.dsaProblems.filter((p) => p.id !== id) }));
    },
    [mutate]
  );

  const addSkill: LockinContextValue['addSkill'] = useCallback(
    (s) => {
      const record: Skill = { ...s, id: generateId(), user_id: userId };
      void syncTableUpsert('skills', record);
      mutate((prev) => ({ ...prev, skills: [...prev.skills, record] }));
    },
    [userId, mutate]
  );

  const updateSkill = useCallback(
    (id: string, patch: Partial<Skill>) => {
      mutate((prev) => ({
        ...prev,
        skills: prev.skills.map((s) => {
          if (s.id !== id) return s;
          const u = { ...s, ...patch };
          void syncTableUpsert('skills', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const addRoadmap: LockinContextValue['addRoadmap'] = useCallback(
    (r) => {
      const id = generateId();
      const record: LearningRoadmap = { ...r, id, user_id: userId };
      void syncTableUpsert('learning_roadmaps', record);
      mutate((prev) => ({ ...prev, roadmaps: [...prev.roadmaps, record] }));
      return id;
    },
    [userId, mutate]
  );

  const addLearningMilestone: LockinContextValue['addLearningMilestone'] = useCallback(
    (m) => {
      const record: LearningMilestone = { ...m, id: generateId(), user_id: userId, completed_at: null };
      void syncTableUpsert('learning_milestones', record);
      mutate((prev) => ({ ...prev, learningMilestones: [...prev.learningMilestones, record] }));
    },
    [userId, mutate]
  );

  const toggleLearningMilestone = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        learningMilestones: prev.learningMilestones.map((m) => {
          if (m.id !== id) return m;
          const completed = !m.completed;
          const u = { ...m, completed, completed_at: completed ? new Date().toISOString() : null };
          void syncTableUpsert('learning_milestones', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const addProject: LockinContextValue['addProject'] = useCallback(
    (p) => {
      const record: Project = { ...p, id: generateId(), user_id: userId, created_at: new Date().toISOString() };
      void syncTableUpsert('projects', record);
      mutate((prev) => ({ ...prev, projects: [record, ...prev.projects] }));
    },
    [userId, mutate]
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<Project>) => {
      mutate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== id) return p;
          const u = { ...p, ...patch };
          void syncTableUpsert('projects', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const deleteProject = useCallback(
    (id: string) => {
      void syncTableDelete('projects', id);
      mutate((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
        projectMilestones: prev.projectMilestones.filter((m) => m.project_id !== id),
      }));
    },
    [mutate]
  );

  const addProjectMilestone: LockinContextValue['addProjectMilestone'] = useCallback(
    (m) => {
      const record: ProjectMilestone = { ...m, id: generateId(), user_id: userId };
      void syncTableUpsert('project_milestones', record);
      mutate((prev) => ({ ...prev, projectMilestones: [...prev.projectMilestones, record] }));
    },
    [userId, mutate]
  );

  const toggleProjectMilestone = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        projectMilestones: prev.projectMilestones.map((m) => {
          if (m.id !== id) return m;
          const u = { ...m, completed: !m.completed };
          void syncTableUpsert('project_milestones', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const addHackathon: LockinContextValue['addHackathon'] = useCallback(
    (h) => {
      const record: Hackathon = { ...h, id: generateId(), user_id: userId };
      void syncTableUpsert('hackathons', record);
      mutate((prev) => ({ ...prev, hackathons: [record, ...prev.hackathons] }));
    },
    [userId, mutate]
  );

  const updateHackathon = useCallback(
    (id: string, patch: Partial<Hackathon>) => {
      mutate((prev) => ({
        ...prev,
        hackathons: prev.hackathons.map((h) => {
          if (h.id !== id) return h;
          const u = { ...h, ...patch };
          void syncTableUpsert('hackathons', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const deleteHackathon = useCallback(
    (id: string) => {
      void syncTableDelete('hackathons', id);
      mutate((prev) => ({ ...prev, hackathons: prev.hackathons.filter((h) => h.id !== id) }));
    },
    [mutate]
  );

  const addAchievementReward: LockinContextValue['addAchievementReward'] = useCallback(
    (a) => {
      const record: Achievement = { ...a, id: generateId(), user_id: userId, unlocked: false, unlocked_at: null };
      void syncTableUpsert('achievements', record);
      mutate((prev) => ({ ...prev, achievements: [...prev.achievements, record] }));
    },
    [userId, mutate]
  );

  const toggleAchievementUnlocked = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        achievements: prev.achievements.map((a) => {
          if (a.id !== id) return a;
          const unlocked = !a.unlocked;
          const u = { ...a, unlocked, unlocked_at: unlocked ? new Date().toISOString() : null };
          void syncTableUpsert('achievements', u);
          return u;
        }),
      }));
    },
    [mutate]
  );

  const addJournalEntry: LockinContextValue['addJournalEntry'] = useCallback(
    (j) => {
      const record: JournalEntry = { ...j, id: generateId(), user_id: userId, created_at: new Date().toISOString() };
      void syncTableUpsert('journal_entries', record);
      mutate((prev) => ({ ...prev, journalEntries: [record, ...prev.journalEntries] }));
    },
    [userId, mutate]
  );

  const saveDailyCheckin: LockinContextValue['saveDailyCheckin'] = useCallback(
    (c) => {
      mutate((prev) => {
        const existing = prev.dailyCheckins.find((x) => x.checkin_date === c.checkin_date);
        const record: DailyCheckin = {
          ...c,
          id: existing?.id ?? generateId(),
          user_id: userId,
          created_at: existing?.created_at ?? new Date().toISOString(),
        };
        void syncTableUpsert('daily_checkins', record);
        const filtered = prev.dailyCheckins.filter((x) => x.checkin_date !== c.checkin_date);
        return { ...prev, dailyCheckins: [record, ...filtered] };
      });
    },
    [userId, mutate]
  );

  const saveWeeklyReview: LockinContextValue['saveWeeklyReview'] = useCallback(
    (r) => {
      mutate((prev) => {
        const existing = prev.weeklyReviews.find((x) => x.week_start === r.week_start);
        const record: WeeklyReview = {
          ...r,
          id: existing?.id ?? generateId(),
          user_id: userId,
          created_at: new Date().toISOString(),
        };
        void syncTableUpsert('weekly_reviews', record);
        const filtered = prev.weeklyReviews.filter((x) => x.week_start !== r.week_start);
        return { ...prev, weeklyReviews: [record, ...filtered] };
      });
    },
    [userId, mutate]
  );

  const sendAiMessage = useCallback(
    async (content: string) => {
      if (!data || !content.trim()) return;
      const userMsg: AiMessage = {
        id: generateId(),
        user_id: userId,
        role: 'user',
        content: content.trim(),
        created_at: new Date().toISOString(),
      };
      void syncTableUpsert('ai_conversations', {
        id: userMsg.id,
        user_id: userId,
        role: 'user',
        content: userMsg.content,
        created_at: userMsg.created_at,
      });

      mutate((prev) => ({ ...prev, aiMessages: [...prev.aiMessages, userMsg] }));
      setAiLoading(true);

      try {
        const reply = await askAiMentor(content, data);
        const assistantMsg: AiMessage = {
          id: generateId(),
          user_id: userId,
          role: 'assistant',
          content: reply.content,
          provider: reply.provider,
          created_at: new Date().toISOString(),
        };
        void syncTableUpsert('ai_conversations', {
          id: assistantMsg.id,
          user_id: userId,
          role: 'assistant',
          content: assistantMsg.content,
          metadata: { provider: reply.provider },
          created_at: assistantMsg.created_at,
        });
        mutate((prev) => ({ ...prev, aiMessages: [...prev.aiMessages, assistantMsg] }));
      } finally {
        setAiLoading(false);
      }
    },
    [data, userId, mutate]
  );

  const exportWorkspaceJson = useCallback(() => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lockin-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  const resetWorkspace = useCallback(() => {
    if (!userId) return;
    clearLocalWorkspace(userId);
    setData(createEmptyWorkspace(userId));
  }, [userId]);

  return (
    <LockinContext.Provider
      value={{
        data,
        loading,
        timer,
        startTimer,
        toggleTimer,
        stopAndLogTimer,
        discardTimer,
        updateProfile,
        updatePreferences,
        addTask,
        updateTask,
        completeTask,
        postponeTask,
        deleteTask,
        addGoal,
        updateGoal,
        deleteGoal,
        addMilestone,
        toggleMilestone,
        addSemester,
        addSubject,
        updateSubject,
        deleteSubject,
        addAssessment,
        updateAssessment,
        deleteAssessment,
        addSyllabusTopic,
        toggleSyllabusTopic,
        addScheduleBlock,
        deleteScheduleBlock,
        addCalendarEvent,
        deleteCalendarEvent,
        logActivity,
        addDsaProblem,
        updateDsaProblem,
        deleteDsaProblem,
        addSkill,
        updateSkill,
        addRoadmap,
        addLearningMilestone,
        toggleLearningMilestone,
        addProject,
        updateProject,
        deleteProject,
        addProjectMilestone,
        toggleProjectMilestone,
        addHackathon,
        updateHackathon,
        deleteHackathon,
        addAchievementReward,
        toggleAchievementUnlocked,
        addJournalEntry,
        saveDailyCheckin,
        saveWeeklyReview,
        sendAiMessage,
        aiLoading,
        exportWorkspaceJson,
        resetWorkspace,
      }}
    >
      {children}
    </LockinContext.Provider>
  );
}

export function useLockin(): LockinContextValue {
  const ctx = useContext(LockinContext);
  if (!ctx) throw new Error('useLockin must be used inside LockinProvider');
  return ctx;
}
