import type {
  DsaProblem,
  Hackathon,
  LearningMilestone,
  Project,
  Skill,
} from '../types/database';
import type { CareerReadinessReport } from '../types/intelligence';

export function computeCareerReadiness(
  dsaProblems: DsaProblem[],
  milestones: LearningMilestone[],
  skills: Skill[],
  projects: Project[],
  hackathons: Hackathon[],
  currentCgpa: number | null
): CareerReadinessReport {
  const hasData =
    dsaProblems.length > 0 ||
    milestones.length > 0 ||
    skills.length > 0 ||
    projects.length > 0 ||
    hackathons.length > 0 ||
    currentCgpa !== null;

  // Topic stats for DSA
  const topicMap = new Map<string, { count: number; confSum: number }>();
  for (const p of dsaProblems) {
    const cur = topicMap.get(p.topic) ?? { count: 0, confSum: 0 };
    cur.count += 1;
    cur.confSum += p.confidence;
    topicMap.set(p.topic, cur);
  }

  const weakDsaTopics = Array.from(topicMap.entries())
    .map(([topic, v]) => ({
      topic,
      count: v.count,
      avgConfidence: Math.round((v.confSum / v.count) * 10) / 10,
    }))
    .filter((t) => t.avgConfidence <= 3 || t.count < 3)
    .sort((a, b) => a.avgConfidence - b.avgConfidence);

  const revisionNeededCount =
    dsaProblems.filter((p) => p.needs_revision).length +
    milestones.filter((m) => m.needs_revision).length;

  if (!hasData) {
    return {
      overallScore: null,
      hasData: false,
      pillars: [],
      weakDsaTopics: [],
      revisionNeededCount: 0,
    };
  }

  // Transparent 5-pillar readiness model (weights sum to 1.0)
  // 1. DSA (30%): benchmark 100 quality problems (Medium/Hard weighted higher)
  const dsaWeighted = dsaProblems.reduce(
    (s, p) => s + (p.difficulty === 'Hard' ? 2 : p.difficulty === 'Medium' ? 1.4 : 0.8),
    0
  );
  const dsaScore = Math.min(100, Math.round((dsaWeighted / 120) * 100));

  // 2. Projects (25%): benchmark 3 Completed/Deployed projects
  const completedProjects = projects.filter(
    (p) => p.status === 'Completed' || p.status === 'Deployed'
  ).length;
  const activeProjects = projects.filter((p) => p.status === 'In progress').length;
  const projectScore = Math.min(100, Math.round(((completedProjects * 1 + activeProjects * 0.4) / 3) * 100));

  // 3. Skills & ML Roadmaps (20%)
  const completedMilestones = milestones.filter((m) => m.completed).length;
  const roadmapPct = milestones.length > 0 ? (completedMilestones / milestones.length) * 100 : 0;
  const skillAvg =
    skills.length > 0
      ? (skills.reduce((s, sk) => s + sk.proficiency / Math.max(1, sk.target_proficiency), 0) / skills.length) *
        100
      : 0;
  const skillScore = Math.min(
    100,
    Math.round(
      milestones.length > 0 && skills.length > 0
        ? roadmapPct * 0.5 + skillAvg * 0.5
        : Math.max(roadmapPct, skillAvg)
    )
  );

  // 4. Academic / Core CS (15%)
  const academicScore = currentCgpa !== null ? Math.min(100, Math.round((currentCgpa / 10) * 100)) : 0;

  // 5. Hackathons & Practical Experience (10%)
  const participated = hackathons.filter((h) => h.status !== 'Registered').length;
  const winsOrFinalist = hackathons.filter((h) => h.status === 'Winner' || h.status === 'Finalist').length;
  const expScore = Math.min(100, participated * 25 + winsOrFinalist * 25);

  const pillars = [
    {
      name: 'DSA & Problem Solving',
      score: dsaScore,
      weight: 0.30,
      evidence: `${dsaProblems.length} solved (weighted score ${dsaWeighted.toFixed(1)}/120)`,
      gap: dsaScore < 70 ? 'Increase Medium/Hard consistency and clear revision queue.' : 'On track.',
    },
    {
      name: 'Projects & Proof of Work',
      score: projectScore,
      weight: 0.25,
      evidence: `${completedProjects} completed/deployed, ${activeProjects} in progress`,
      gap: completedProjects < 2 ? 'Ship at least 2 deployed end-to-end projects.' : 'Strong portfolio base.',
    },
    {
      name: 'Skills & ML Roadmaps',
      score: skillScore,
      weight: 0.20,
      evidence: `${completedMilestones}/${milestones.length} roadmap milestones · ${skills.length} tracked skills`,
      gap: skillScore < 65 ? 'Complete pending roadmap milestones and log practice hours.' : 'Healthy progression.',
    },
    {
      name: 'Academic Foundation',
      score: academicScore,
      weight: 0.15,
      evidence: currentCgpa !== null ? `Estimated CGPA ${currentCgpa.toFixed(2)}/10` : 'No academic data yet',
      gap: currentCgpa === null ? 'Add semester subjects & marks for accurate tracking.' : currentCgpa < 8.0 ? 'Raise internal scores to stay above placement cutoffs.' : 'Competitive academic standing.',
    },
    {
      name: 'Hackathons & Execution',
      score: expScore,
      weight: 0.10,
      evidence: `${participated} participated · ${winsOrFinalist} finalist/wins`,
      gap: participated < 2 ? 'Participate in 1–2 team hackathons for rapid shipping experience.' : 'Good real-world exposure.',
    },
  ];

  const overallScore = Math.round(pillars.reduce((s, p) => s + p.score * p.weight, 0));

  return {
    overallScore,
    hasData: true,
    pillars,
    weakDsaTopics,
    revisionNeededCount,
  };
}
