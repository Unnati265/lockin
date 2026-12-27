import type {
  AcademicSemester,
  Assessment,
  GradeRule,
  Subject,
  SyllabusTopic,
} from '../types/database';
import type { AcademicPredictionResult, SubjectStanding } from '../types/intelligence';

export const DEFAULT_GRADING_SCALE: GradeRule[] = [
  { grade: 'O', min: 90, points: 10 },
  { grade: 'A+', min: 80, points: 9 },
  { grade: 'A', min: 70, points: 8 },
  { grade: 'B+', min: 60, points: 7 },
  { grade: 'B', min: 50, points: 6 },
  { grade: 'C', min: 40, points: 5 },
  { grade: 'F', min: 0, points: 0 },
];

export function resolveGrade(percentage: number, scale: GradeRule[]): { grade: string; points: number } {
  const sorted = [...scale].sort((a, b) => b.min - a.min);
  for (const rule of sorted) {
    if (percentage >= rule.min) {
      return { grade: rule.grade, points: rule.points };
    }
  }
  return { grade: 'F', points: 0 };
}

export function computeSubjectStanding(
  subject: Subject,
  assessments: Assessment[],
  topics: SyllabusTopic[],
  scale: GradeRule[] = DEFAULT_GRADING_SCALE
): SubjectStanding {
  const subjAssessments = assessments.filter((a) => a.subject_id === subject.id);
  const subjTopics = topics.filter((t) => t.subject_id === subject.id);

  let internalObtained = 0;
  let internalMaxCompleted = 0;
  let internalMaxTotal = 0;

  for (const a of subjAssessments) {
    internalMaxTotal += a.weightage;
    if (a.obtained_marks !== null && a.obtained_marks !== undefined && a.max_marks > 0) {
      const scaled = (a.obtained_marks / a.max_marks) * a.weightage;
      internalObtained += scaled;
      internalMaxCompleted += a.weightage;
    }
  }

  const effectiveInternalMax = internalMaxTotal > 0 ? internalMaxTotal : subject.internal_max;
  const internalPercentage =
    internalMaxCompleted > 0 ? (internalObtained / internalMaxCompleted) * 100 : 0;
  const remainingInternalMax = Math.max(0, effectiveInternalMax - internalMaxCompleted);

  const completedTopics = subjTopics.filter((t) => t.completed).length;
  const syllabusCompletionPct =
    subjTopics.length > 0 ? Math.round((completedTopics / subjTopics.length) * 100) : 0;

  const externalScore = subject.actual_external ?? subject.expected_external;
  const isEstimate = subject.actual_external === null || subject.actual_external === undefined;

  let projectedTotalOutOf100: number | null = null;
  let projectedGrade = 'N/A';
  let projectedPoints = 0;

  if (internalMaxCompleted > 0 || externalScore !== null) {
    // If remaining internal assessments exist, project at current internal pace if needed
    const projectedInternal =
      internalMaxCompleted > 0
        ? internalObtained + (internalPercentage / 100) * remainingInternalMax
        : 0;
    const ext = externalScore ?? (internalMaxCompleted > 0 ? (internalPercentage / 100) * subject.external_max : 0);
    const totalMax = effectiveInternalMax + subject.external_max;
    projectedTotalOutOf100 = totalMax > 0 ? Math.round(((projectedInternal + ext) / totalMax) * 1000) / 10 : 0;
    const resolved = resolveGrade(projectedTotalOutOf100, scale);
    projectedGrade = resolved.grade;
    projectedPoints = resolved.points;
  }

  let status: SubjectStanding['status'] = 'unconfigured';
  if (projectedTotalOutOf100 !== null) {
    if (projectedTotalOutOf100 >= 80) status = 'safe';
    else if (projectedTotalOutOf100 >= 60) status = 'attention';
    else status = 'at_risk';
  } else if (subjAssessments.length > 0 || subjTopics.length > 0) {
    status = 'attention';
  }

  return {
    subjectId: subject.id,
    subjectName: subject.name,
    credits: subject.credits,
    internalObtained: Math.round(internalObtained * 100) / 100,
    internalMaxCompleted: Math.round(internalMaxCompleted * 100) / 100,
    internalMaxTotal: effectiveInternalMax,
    internalPercentage: Math.round(internalPercentage * 10) / 10,
    remainingInternalMax: Math.round(remainingInternalMax * 100) / 100,
    syllabusCompletionPct,
    projectedTotalOutOf100,
    projectedGrade,
    projectedPoints,
    status,
    isEstimate,
  };
}

export function calculateSemesterSgpa(standings: SubjectStanding[]): number | null {
  const valid = standings.filter((s) => s.projectedTotalOutOf100 !== null && s.credits > 0);
  if (valid.length === 0) return null;
  const totalCredits = valid.reduce((sum, s) => sum + s.credits, 0);
  const weightedPoints = valid.reduce((sum, s) => sum + s.projectedPoints * s.credits, 0);
  return totalCredits > 0 ? Math.round((weightedPoints / totalCredits) * 100) / 100 : null;
}

export function calculateCgpa(
  semesters: AcademicSemester[],
  allSubjects: Subject[],
  allAssessments: Assessment[],
  allTopics: SyllabusTopic[]
): number | null {
  let totalCredits = 0;
  let totalWeighted = 0;

  for (const sem of semesters) {
    const semSubjects = allSubjects.filter((s) => s.semester_id === sem.id);
    const scale = sem.grading_scale?.length ? sem.grading_scale : DEFAULT_GRADING_SCALE;
    const standings = semSubjects.map((s) => computeSubjectStanding(s, allAssessments, allTopics, scale));
    for (const st of standings) {
      if (st.projectedTotalOutOf100 !== null && st.credits > 0) {
        totalCredits += st.credits;
        totalWeighted += st.projectedPoints * st.credits;
      }
    }
  }

  return totalCredits > 0 ? Math.round((totalWeighted / totalCredits) * 100) / 100 : null;
}

export function whatIfSubjectScore(
  subject: Subject,
  hypotheticalTotalPct: number,
  otherStandings: SubjectStanding[],
  scale: GradeRule[] = DEFAULT_GRADING_SCALE
): { newGrade: string; newPoints: number; newSgpa: number | null } {
  const resolved = resolveGrade(hypotheticalTotalPct, scale);
  const others = otherStandings.filter((s) => s.subjectId !== subject.id && s.projectedTotalOutOf100 !== null);
  const totalCredits = subject.credits + others.reduce((s, o) => s + o.credits, 0);
  const totalWeighted =
    resolved.points * subject.credits + others.reduce((s, o) => s + o.projectedPoints * o.credits, 0);

  return {
    newGrade: resolved.grade,
    newPoints: resolved.points,
    newSgpa: totalCredits > 0 ? Math.round((totalWeighted / totalCredits) * 100) / 100 : null,
  };
}

export function generateAcademicPrediction(
  semester: AcademicSemester,
  subjects: Subject[],
  assessments: Assessment[],
  topics: SyllabusTopic[],
  availableWeeklyStudyHours: number
): AcademicPredictionResult {
  const scale = semester.grading_scale?.length ? semester.grading_scale : DEFAULT_GRADING_SCALE;
  const standings = subjects.map((s) => computeSubjectStanding(s, assessments, topics, scale));
  const currentEstimatedSgpa = calculateSemesterSgpa(standings);
  const targetSgpa = semester.target_sgpa || 9.0;

  const threateningSubjects = standings
    .filter((s) => s.projectedTotalOutOf100 !== null && s.projectedPoints < targetSgpa)
    .map((s) => s.subjectName);

  const ranked = subjects
    .map((subj) => {
      const st = standings.find((x) => x.subjectId === subj.id)!;
      const subjTopics = topics.filter((t) => t.subject_id === subj.id);
      const weakTopics = subjTopics
        .filter((t) => !t.completed || t.needs_revision || t.confidence <= 2)
        .map((t) => t.title);
      const urgency =
        (st.status === 'at_risk' ? 40 : st.status === 'attention' ? 25 : 10) +
        subj.difficulty * 6 +
        (6 - subj.confidence) * 6 +
        (subj.credits >= 4 ? 10 : 5);
      return { subj, st, weakTopics, urgency };
    })
    .sort((a, b) => b.urgency - a.urgency);

  const totalUrgency = ranked.reduce((s, r) => s + r.urgency, 0) || 1;
  const allocatableHours = Math.max(4, availableWeeklyStudyHours * 0.55);

  const recommendations = ranked.map(({ subj, st, weakTopics, urgency }) => {
    const hours = Math.max(1, Math.round((urgency / totalUrgency) * allocatableHours * 2) / 2);
    const priority: 'High' | 'Medium' | 'Low' =
      st.status === 'at_risk' || subj.confidence <= 2
        ? 'High'
        : st.status === 'attention'
        ? 'Medium'
        : 'Low';
    const action =
      st.status === 'safe' && weakTopics.length === 0
        ? `Safe zone (${st.projectedTotalOutOf100}%). Maintain with ${hours}h/wk revision.`
        : weakTopics.length > 0
        ? `Focus ${hours}h/wk on weak/incomplete topics: ${weakTopics.slice(0, 3).join(', ')}.`
        : `Allocate ${hours}h/wk to raise internal/external readiness above target.`;

    return {
      subjectName: subj.name,
      priority,
      recommendedHoursPerWeek: hours,
      weakTopics: weakTopics.slice(0, 5),
      action,
    };
  });

  return {
    currentEstimatedSgpa,
    targetSgpa,
    requiredAveragePoints: targetSgpa,
    threateningSubjects,
    recommendations,
    assumptions: [
      'Projections are estimates, not official university results.',
      'Remaining internal assessments are projected at your current internal average unless actual/expected external marks are provided.',
      `Weekly study allocation assumes ~55% of your ${availableWeeklyStudyHours}h/wk study capacity goes to academics.`,
    ],
  };
}
