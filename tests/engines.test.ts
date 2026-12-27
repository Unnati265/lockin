import { describe, expect, it } from 'vitest';
import {
  calculateCgpa,
  calculateSemesterSgpa,
  computeSubjectStanding,
  DEFAULT_GRADING_SCALE,
  whatIfSubjectScore,
} from '../src/engines/academicEngine';
import { calculateTopPriorities } from '../src/engines/priorityEngine';
import { buildAdaptiveSchedule, parseTimetableText } from '../src/engines/plannerEngine';
import { computeProductivityBreakdown } from '../src/engines/analyticsEngine';
import { computeCareerReadiness } from '../src/engines/careerEngine';
import { generateWeeklyCeoReview } from '../src/engines/ceoReviewEngine';
import { getTodayISO } from '../src/lib/utils';
import type {
  AcademicSemester,
  Assessment,
  DsaProblem,
  Goal,
  Subject,
  Task,
  UserPreferences,
} from '../src/types/database';

const defaultPrefs: UserPreferences = {
  id: 'p1',
  user_id: 'u1',
  sleep_start: '23:30',
  sleep_end: '07:00',
  daily_study_target_hours: 6,
  weekly_dsa_target_hours: 10,
  weekly_ml_target_hours: 8,
  ai_tone: 'balanced',
  scoring_weights: {
    plannedVsCompleted: 0.25,
    goalProgress: 0.2,
    timeAllocation: 0.15,
    consistency: 0.15,
    priorityCompletion: 0.15,
    followThrough: 0.1,
  },
  notification_prefs: {
    deadlines: true,
    sessions: true,
    weeklyReview: true,
    missedMilestones: true,
  },
};

describe('Academic Engine', () => {
  it('computes subject standing, SGPA, CGPA, and What-If accurately', () => {
    const sem: AcademicSemester = {
      id: 'sem1',
      user_id: 'u1',
      name: 'Sem 5',
      academic_year: '2026',
      is_current: true,
      target_sgpa: 9.0,
      grading_scale: DEFAULT_GRADING_SCALE,
      created_at: '2026-01-01',
    };
    const subj1: Subject = {
      id: 's1',
      user_id: 'u1',
      semester_id: 'sem1',
      name: 'Operating Systems',
      code: 'CS301',
      credits: 4,
      difficulty: 4,
      confidence: 3,
      study_hours: 10,
      internal_max: 50,
      external_max: 50,
      expected_external: 42,
      actual_external: null,
    created_at: '2026-01-01',
    };
    const assess1: Assessment = {
      id: 'a1',
      user_id: 'u1',
      subject_id: 's1',
      name: 'CIE 1',
      kind: 'CIE',
      max_marks: 50,
      weightage: 50,
      obtained_marks: 45,
      scheduled_date: null,
    };

    const st = computeSubjectStanding(subj1, [assess1], [], DEFAULT_GRADING_SCALE);
    expect(st.projectedTotalOutOf100).toBe(87);
    expect(st.projectedGrade).toBe('A+');
    expect(st.projectedPoints).toBe(9);

    const sgpa = calculateSemesterSgpa([st]);
    expect(sgpa).toBe(9);

    const cgpa = calculateCgpa([sem], [subj1], [assess1], []);
    expect(cgpa).toBe(9);

    const whatIf = whatIfSubjectScore(subj1, 92, [st], DEFAULT_GRADING_SCALE);
    expect(whatIf.newGrade).toBe('O');
    expect(whatIf.newSgpa).toBe(10);
  });
});

describe('Priority & Planner Engines', () => {
  it('ranks overdue/critical goal-linked tasks highest', () => {
    const today = getTodayISO();
    const goal: Goal = {
      id: 'g1',
      user_id: 'u1',
      title: 'Internship Prep',
      description: '',
      horizon: 'long',
      category: 'Career',
      priority: 'critical',
      target_date: null,
      estimated_hours_required: 50,
      hours_invested: 5,
      status: 'active',
      last_activity_at: null,
      created_at: today,
    };
    const tasks: Task[] = [
      {
        id: 't1',
        user_id: 'u1',
        goal_id: null,
        subject_id: null,
        title: 'Clean desk',
        description: '',
        category: 'Personal',
        priority: 'low',
        importance: 1,
        difficulty: 1,
        energy_requirement: 'low',
        estimated_minutes: 15,
        actual_minutes: 0,
        due_date: null,
        scheduled_start: null,
        scheduled_end: null,
        is_locked: false,
        status: 'pending',
        postpone_count: 0,
        postpone_reason: null,
        completed_at: null,
        created_at: today,
      },
      {
        id: 't2',
        user_id: 'u1',
        goal_id: 'g1',
        subject_id: null,
        title: 'Solve Graph DP Set',
        description: '',
        category: 'DSA',
        priority: 'critical',
        importance: 5,
        difficulty: 4,
        energy_requirement: 'high',
        estimated_minutes: 60,
        actual_minutes: 0,
        due_date: today,
        scheduled_start: null,
        scheduled_end: null,
        is_locked: false,
        status: 'pending',
        postpone_count: 2,
        postpone_reason: null,
        completed_at: null,
        created_at: today,
      },
    ];

    const top = calculateTopPriorities(tasks, [goal], [], [], 180, 3);
    expect(top[0].task.id).toBe('t2');
    expect(top[0].reasons.length).toBeGreaterThan(0);

    const schedule = buildAdaptiveSchedule(tasks, [], [], defaultPrefs, 3);
    expect(schedule.scheduledTasks.length).toBe(2);
    expect(schedule.capacityWarning).toBeNull();
  });

  it('parses timetable text lines cleanly', () => {
    const parsed = parseTimetableText('Mon 09:00-10:30 DBMS\nTue 14:00-15:00 ML Lab');
    expect(parsed.length).toBe(2);
    expect(parsed[0].day_of_week).toBe(1);
    expect(parsed[1].title).toBe('ML Lab');
  });
});

describe('Analytics, Career & CEO Review Engines', () => {
  it('returns null productivity score when workspace is empty (no fake data)', () => {
    const res = computeProductivityBreakdown([], [], [], 6);
    expect(res.hasData).toBe(false);
    expect(res.overallScore).toBeNull();
  });

  it('computes career readiness and weekly CEO review from real records', () => {
    const today = getTodayISO();
    const dsa: DsaProblem[] = [
      {
        id: 'd1',
        user_id: 'u1',
        problem_name: 'Two Sum',
        platform: 'LeetCode',
        topic: 'Arrays',
        difficulty: 'Easy',
        time_taken_minutes: 15,
        attempts: 1,
        confidence: 5,
        needs_revision: false,
        notes: '',
        solved_at: today,
      },
    ];
    const career = computeCareerReadiness(dsa, [], [], [], [], 9.0);
    expect(career.hasData).toBe(true);
    expect(career.overallScore).toBeGreaterThan(0);

    const review = generateWeeklyCeoReview(today, today, [], [], [], dsa, []);
    expect(review.summary.dsaSolvedCount).toBe(1);
  });
});
