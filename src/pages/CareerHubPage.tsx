import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckSquare,
  Code2,
  Cpu,
  FolderGit2,
  Plus,
  Square,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { calculateCgpa } from '../engines/academicEngine';
import { computeCareerReadiness } from '../engines/careerEngine';
import { getTodayISO } from '../lib/utils';
import type { DsaDifficulty, HackathonStatus, ProjectStatus } from '../types/database';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  ProgressBar,
  SectionHeader,
  Select,
} from '../components/ui/Primitives';

const DSA_TOPICS = [
  'Arrays', 'Strings', 'Searching', 'Sorting', 'Binary Search', 'Linked Lists',
  'Stacks', 'Queues', 'Trees', 'Graphs', 'Recursion', 'Backtracking',
  'Dynamic Programming', 'Greedy', 'Heaps', 'Tries', 'Other',
];

type HubTab = 'readiness' | 'dsa' | 'ml' | 'skills' | 'projects' | 'hackathons';

export function CareerHubPage() {
  const {
    data,
    addDsaProblem,
    updateDsaProblem,
    deleteDsaProblem,
    addRoadmap,
    addLearningMilestone,
    toggleLearningMilestone,
    addSkill,
    updateSkill,
    addProject,
    updateProject,
    deleteProject,
    addHackathon,
    updateHackathon,
    deleteHackathon,
  } = useLockin();

  const [tab, setTab] = useState<HubTab>('readiness');

  // DSA form
  const [dsaName, setDsaName] = useState('');
  const [dsaTopic, setDsaTopic] = useState('Arrays');
  const [dsaDiff, setDsaDiff] = useState<DsaDifficulty>('Medium');
  const [dsaMins, setDsaMins] = useState(30);
  const [dsaConf, setDsaConf] = useState(3);

  // ML Roadmap form
  const [rmTitle, setRmTitle] = useState('');
  const [rmDomain, setRmDomain] = useState('ML');
  const [msInputs, setMsInputs] = useState<Record<string, string>>({});

  // Skill form
  const [skillName, setSkillName] = useState('');
  const [skillCat, setSkillCat] = useState('Web Development');

  // Project form
  const [projName, setProjName] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('In progress');

  // Hackathon form
  const [hackName, setHackName] = useState('');
  const [hackOrg, setHackOrg] = useState('');
  const [hackStatus, setHackStatus] = useState<HackathonStatus>('Registered');

  const report = useMemo(() => {
    if (!data) return null;
    const cgpa = calculateCgpa(data.semesters, data.subjects, data.assessments, data.syllabusTopics);
    return computeCareerReadiness(
      data.dsaProblems,
      data.learningMilestones,
      data.skills,
      data.projects,
      data.hackathons,
      cgpa
    );
  }, [data]);

  if (!data || !report) return null;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Career Development Hub"
        subtitle={`Target Role: ${data.profile.target_role} · Transparent readiness, DSA, ML, skills, projects & hackathons.`}
        action={
          <Badge variant="gold">
            Readiness: {report.overallScore !== null ? `${report.overallScore}%` : 'No data yet'}
          </Badge>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['readiness', 'Placement Readiness', Briefcase],
            ['dsa', `DSA (${data.dsaProblems.length})`, Code2],
            ['ml', `ML & Roadmaps (${data.roadmaps.length})`, Cpu],
            ['skills', `Skills (${data.skills.length})`, CheckSquare],
            ['projects', `Projects (${data.projects.length})`, FolderGit2],
            ['hackathons', `Hackathons (${data.hackathons.length})`, Trophy],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
              tab === id
                ? 'bg-[#123C32] text-[#F5F0E5]'
                : 'bg-white/80 text-[#102E27] border border-[#123C32]/10 hover:bg-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Placement Readiness */}
      {tab === 'readiness' && (
        <div className="space-y-4">
          {!report.hasData ? (
            <EmptyState
              icon={<Briefcase className="w-5 h-5" />}
              title="No career data recorded yet"
              description="Log DSA problems, ML roadmaps, skills, projects, or hackathons to compute your transparent placement readiness model."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {report.pillars.map((p) => (
                <Card key={p.name} className="p-5 space-y-2.5">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-sm">{p.name}</span>
                    <Badge variant="emerald">
                      {p.score}% (wt {Math.round(p.weight * 100)}%)
                    </Badge>
                  </div>
                  <ProgressBar value={p.score} />
                  <div className="text-xs text-[#102E27]/70">{p.evidence}</div>
                  <div className="text-xs text-[#123C32] font-medium">Gap: {p.gap}</div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DSA Tracker */}
      {tab === 'dsa' && (
        <div className="space-y-4">
          <Card className="p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!dsaName.trim()) return;
                addDsaProblem({
                  problem_name: dsaName.trim(),
                  platform: 'LeetCode',
                  topic: dsaTopic,
                  difficulty: dsaDiff,
                  time_taken_minutes: Number(dsaMins) || 30,
                  attempts: 1,
                  confidence: Number(dsaConf) || 3,
                  needs_revision: dsaConf <= 2,
                  notes: '',
                  solved_at: getTodayISO(),
                });
                setDsaName('');
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <Input
                className="sm:col-span-4"
                placeholder="Problem name..."
                value={dsaName}
                onChange={(e) => setDsaName(e.target.value)}
                required
              />
              <Select
                className="sm:col-span-3"
                value={dsaTopic}
                onChange={(e) => setDsaTopic(e.target.value)}
              >
                {DSA_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              <Select
                className="sm:col-span-2"
                value={dsaDiff}
                onChange={(e) => setDsaDiff(e.target.value as DsaDifficulty)}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Select>
              <Input
                className="sm:col-span-1"
                type="number"
                min={1}
                value={dsaMins}
                onChange={(e) => setDsaMins(Number(e.target.value))}
                title="Minutes"
              />
              <Select
                className="sm:col-span-1"
                value={dsaConf}
                onChange={(e) => setDsaConf(Number(e.target.value))}
                title="Confidence"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}/5
                  </option>
                ))}
              </Select>
              <Button type="submit" className="sm:col-span-1">
                <Plus className="w-4 h-4" />
              </Button>
            </form>
          </Card>

          {data.dsaProblems.length === 0 ? (
            <EmptyState
              icon={<Code2 className="w-5 h-5" />}
              title="No DSA problems logged yet"
              description="Log solved problems above to track topic coverage, weak areas, and revision queue."
            />
          ) : (
            <div className="space-y-2">
              {data.dsaProblems.map((p) => (
                <Card key={p.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm">{p.problem_name}</span>
                    <Badge variant="neutral">{p.topic}</Badge>
                    <Badge
                      variant={
                        p.difficulty === 'Hard'
                          ? 'danger'
                          : p.difficulty === 'Medium'
                          ? 'warning'
                          : 'emerald'
                      }
                    >
                      {p.difficulty}
                    </Badge>
                    <span className="text-xs text-[#102E27]/60">
                      {p.time_taken_minutes}m · Conf {p.confidence}/5 · {p.solved_at}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateDsaProblem(p.id, { needs_revision: !p.needs_revision })}
                      className={`text-xs px-2.5 py-1 rounded-lg cursor-pointer ${
                        p.needs_revision
                          ? 'bg-amber-100 text-amber-900 font-medium'
                          : 'bg-[#E9DFC9]/60 text-[#102E27]/70'
                      }`}
                    >
                      {p.needs_revision ? 'Needs Revision' : 'Mark Revision'}
                    </button>
                    <Button size="sm" variant="ghost" onClick={() => deleteDsaProblem(p.id)}>
                      <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ML & Roadmaps */}
      {tab === 'ml' && (
        <div className="space-y-4">
          <Card className="p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!rmTitle.trim()) return;
                addRoadmap({
                  title: rmTitle.trim(),
                  domain: rmDomain,
                  target_date: null,
                  hours_logged: 0,
                });
                setRmTitle('');
              }}
              className="flex flex-wrap gap-2.5"
            >
              <Input
                className="flex-1 min-w-[200px]"
                placeholder="Roadmap title (e.g., Applied Machine Learning & PyTorch)"
                value={rmTitle}
                onChange={(e) => setRmTitle(e.target.value)}
                required
              />
              <Select
                className="w-40"
                value={rmDomain}
                onChange={(e) => setRmDomain(e.target.value)}
              >
                <option value="ML">ML / AI</option>
                <option value="Web">Web / Full-Stack</option>
                <option value="Systems">Core CS / Systems</option>
              </Select>
              <Button type="submit">
                <Plus className="w-4 h-4" /> Create Roadmap
              </Button>
            </form>
          </Card>

          {data.roadmaps.length === 0 ? (
            <EmptyState
              icon={<Cpu className="w-5 h-5" />}
              title="No learning roadmaps yet"
              description="Create an ML or Web roadmap above and add milestones with estimated hours."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.roadmaps.map((rm) => {
                const ms = data.learningMilestones.filter((m) => m.roadmap_id === rm.id);
                const done = ms.filter((m) => m.completed).length;
                const pct = ms.length > 0 ? Math.round((done / ms.length) * 100) : 0;
                return (
                  <Card key={rm.id} className="p-5 space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-semibold text-sm">{rm.title}</h4>
                        <span className="text-xs text-[#102E27]/60">
                          {rm.domain} · {done}/{ms.length} milestones
                        </span>
                      </div>
                      <Badge variant="emerald">{pct}%</Badge>
                    </div>
                    <ProgressBar value={pct} />
                    <div className="space-y-1.5">
                      {ms.map((m) => (
                        <button
                          key={m.id}
                          onClick={() => toggleLearningMilestone(m.id)}
                          className="w-full flex items-center gap-2 text-left text-xs py-1 cursor-pointer"
                        >
                          {m.completed ? (
                            <CheckSquare className="w-4 h-4 text-[#123C32]" />
                          ) : (
                            <Square className="w-4 h-4 text-[#102E27]/40" />
                          )}
                          <span className={m.completed ? 'line-through text-[#102E27]/50' : ''}>
                            {m.title} ({m.estimated_hours}h)
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        className="py-1.5 text-xs"
                        placeholder="Add topic/milestone (e.g., Scikit-learn Pipelines)..."
                        value={msInputs[rm.id] ?? ''}
                        onChange={(e) =>
                          setMsInputs((p) => ({ ...p, [rm.id]: e.target.value }))
                        }
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          const val = (msInputs[rm.id] ?? '').trim();
                          if (!val) return;
                          addLearningMilestone({
                            roadmap_id: rm.id,
                            title: val,
                            resource_url: '',
                            estimated_hours: 6,
                            completed: false,
                            needs_revision: false,
                            confidence: 3,
                          });
                          setMsInputs((p) => ({ ...p, [rm.id]: '' }));
                        }}
                      >
                        Add
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Skills */}
      {tab === 'skills' && (
        <div className="space-y-4">
          <Card className="p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!skillName.trim()) return;
                addSkill({
                  name: skillName.trim(),
                  category: skillCat,
                  proficiency: 2,
                  hours_logged: 0,
                  target_proficiency: 5,
                  last_practiced_at: getTodayISO(),
                });
                setSkillName('');
              }}
              className="flex flex-wrap gap-2.5"
            >
              <Input
                className="flex-1 min-w-[200px]"
                placeholder="Skill (e.g., React, PyTorch, PostgreSQL, Docker)..."
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                required
              />
              <Select
                className="w-44"
                value={skillCat}
                onChange={(e) => setSkillCat(e.target.value)}
              >
                <option value="Web Development">Web Development</option>
                <option value="Machine Learning">Machine Learning</option>
                <option value="Backend & DB">Backend & DB</option>
                <option value="Cloud & DevOps">Cloud & DevOps</option>
              </Select>
              <Button type="submit">
                <Plus className="w-4 h-4" /> Add Skill
              </Button>
            </form>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.skills.map((sk) => (
              <Card key={sk.id} className="p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-sm">{sk.name}</span>
                  <Badge variant="neutral">{sk.category}</Badge>
                </div>
                <div className="flex items-center justify-between text-xs text-[#102E27]/65">
                  <span>Proficiency: {sk.proficiency}/{sk.target_proficiency}</span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        updateSkill(sk.id, { proficiency: Math.max(1, sk.proficiency - 1) })
                      }
                    >
                      -
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        updateSkill(sk.id, { proficiency: Math.min(5, sk.proficiency + 1) })
                      }
                    >
                      +
                    </Button>
                  </div>
                </div>
                <ProgressBar value={(sk.proficiency / sk.target_proficiency) * 100} />
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Projects */}
      {tab === 'projects' && (
        <div className="space-y-4">
          <Card className="p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!projName.trim()) return;
                addProject({
                  name: projName.trim(),
                  description: '',
                  problem_solved: '',
                  tech_stack: projStack
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                  status: projStatus,
                  start_date: getTodayISO(),
                  deadline: null,
                  github_url: '',
                  deployment_url: '',
                  challenges: '',
                  learnings: '',
                });
                setProjName('');
                setProjStack('');
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <Input
                className="sm:col-span-4"
                placeholder="Project name..."
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                required
              />
              <Input
                className="sm:col-span-4"
                placeholder="Tech stack (comma-separated)"
                value={projStack}
                onChange={(e) => setProjStack(e.target.value)}
              />
              <Select
                className="sm:col-span-3"
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
              >
                <option value="Idea">Idea</option>
                <option value="Planning">Planning</option>
                <option value="In progress">In progress</option>
                <option value="Completed">Completed</option>
                <option value="Deployed">Deployed</option>
              </Select>
              <Button type="submit" className="sm:col-span-1">
                <Plus className="w-4 h-4" />
              </Button>
            </form>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.projects.map((proj) => (
              <Card key={proj.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-base">{proj.name}</h4>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {proj.tech_stack.map((t) => (
                        <Badge key={t} variant="neutral">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Select
                      className="w-32 py-1 text-xs"
                      value={proj.status}
                      onChange={(e) =>
                        updateProject(proj.id, { status: e.target.value as ProjectStatus })
                      }
                    >
                      <option value="Idea">Idea</option>
                      <option value="Planning">Planning</option>
                      <option value="In progress">In progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Deployed">Deployed</option>
                      <option value="Archived">Archived</option>
                    </Select>
                    <Button size="sm" variant="ghost" onClick={() => deleteProject(proj.id)}>
                      <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Hackathons */}
      {tab === 'hackathons' && (
        <div className="space-y-4">
          <Card className="p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!hackName.trim()) return;
                addHackathon({
                  name: hackName.trim(),
                  organizer: hackOrg.trim(),
                  problem_statement: '',
                  team_members: '',
                  role: '',
                  event_date: getTodayISO(),
                  submission_deadline: null,
                  status: hackStatus,
                  result: '',
                  lessons_learned: '',
                });
                setHackName('');
                setHackOrg('');
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <Input
                className="sm:col-span-5"
                placeholder="Hackathon name..."
                value={hackName}
                onChange={(e) => setHackName(e.target.value)}
                required
              />
              <Input
                className="sm:col-span-3"
                placeholder="Organizer"
                value={hackOrg}
                onChange={(e) => setHackOrg(e.target.value)}
              />
              <Select
                className="sm:col-span-3"
                value={hackStatus}
                onChange={(e) => setHackStatus(e.target.value as HackathonStatus)}
              >
                <option value="Registered">Registered</option>
                <option value="Participated">Participated</option>
                <option value="Finalist">Finalist</option>
                <option value="Winner">Winner</option>
                <option value="Completed">Completed</option>
              </Select>
              <Button type="submit" className="sm:col-span-1">
                <Plus className="w-4 h-4" />
              </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {data.hackathons.map((h) => (
              <Card key={h.id} className="p-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm">{h.name}</div>
                  <div className="text-xs text-[#102E27]/60">{h.organizer || 'Organizer not set'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    className="w-36 py-1 text-xs"
                    value={h.status}
                    onChange={(e) =>
                      updateHackathon(h.id, { status: e.target.value as HackathonStatus })
                    }
                  >
                    <option value="Registered">Registered</option>
                    <option value="Participated">Participated</option>
                    <option value="Finalist">Finalist</option>
                    <option value="Winner">Winner</option>
                    <option value="Completed">Completed</option>
                  </Select>
                  <Button size="sm" variant="ghost" onClick={() => deleteHackathon(h.id)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
