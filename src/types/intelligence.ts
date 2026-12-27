import type { Task } from './database';

export interface PrioritizedTask {
  task: Task;
  score: number;
  reasons: string[];
  impactSummary: string;
  consequenceIfPostponed: string;
}

export interface ActionableRecommendation {
  id: string;
  what: string;
  why: string;
  importance: 'Critical' | 'High' | 'Medium';
  estimatedMinutes: number;
  consequenceIfPostponed: string;
  supportingGoal: string;
  category: string;
}

export interface RealDataInsight {
  id: string;
  category: string;
  observation: string;
  severity: 'info' | 'warning' | 'critical' | 'positive';
  evidence: string;
}

export interface SubjectStanding {
  subjectId: string;
  subjectName: string;
  credits: number;
  internalObtained: number;
  internalMaxCompleted: number;
  internalMaxTotal: number;
  internalPercentage: number;
  remainingInternalMax: number;
  syllabusCompletionPct: number;
  projectedTotalOutOf100: number | null;
  projectedGrade: string;
  projectedPoints: number;
  status: 'safe' | 'attention' | 'at_risk' | 'unconfigured';
  isEstimate: boolean;
}

export interface AcademicPredictionResult {
  currentEstimatedSgpa: number | null;
  targetSgpa: number;
  requiredAveragePoints: number | null;
  threateningSubjects: string[];
  recommendations: {
    subjectName: string;
    priority: 'High' | 'Medium' | 'Low';
    recommendedHoursPerWeek: number;
    weakTopics: string[];
    action: string;
  }[];
  assumptions: string[];
}

export interface ProductivityBreakdown {
  overallScore: number | null;
  hasData: boolean;
  factors: {
    label: string;
    score: number;
    weight: number;
    detail: string;
  }[];
  categoryScores: {
    category: string;
    score: number;
    hoursLogged: number;
    tasksCompleted: number;
  }[];
  behavioralInsights: string[];
}

export interface SchedulePlanResult {
  scheduledTasks: {
    task: Task;
    date: string;
    startTime: string;
    endTime: string;
    isLocked: boolean;
  }[];
  overflowTasks: Task[];
  capacityWarning: string | null;
  freeMinutesToday: number;
  plannedMinutesToday: number;
}

export interface CareerReadinessReport {
  overallScore: number | null;
  hasData: boolean;
  pillars: {
    name: string;
    score: number;
    weight: number;
    evidence: string;
    gap: string;
  }[];
  weakDsaTopics: { topic: string; count: number; avgConfidence: number }[];
  revisionNeededCount: number;
}
