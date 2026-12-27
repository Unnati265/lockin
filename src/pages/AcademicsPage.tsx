import React, { useMemo, useState } from 'react';
import { Calculator, CheckSquare, GraduationCap, Plus, Square, Trash2 } from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import {
  calculateCgpa,
  calculateSemesterSgpa,
  computeSubjectStanding,
  DEFAULT_GRADING_SCALE,
  generateAcademicPrediction,
  whatIfSubjectScore,
} from '../engines/academicEngine';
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

export function AcademicsPage() {
  const {
    data,
    addSemester,
    addSubject,
    updateSubject,
    deleteSubject,
    addAssessment,
    updateAssessment,
    addSyllabusTopic,
    toggleSyllabusTopic,
  } = useLockin();

  const [selectedSemId, setSelectedSemId] = useState<string>('');
  const [semName, setSemName] = useState('');
  const [semTargetSgpa, setSemTargetSgpa] = useState(9.0);

  const [subjName, setSubjName] = useState('');
  const [subjCredits, setSubjCredits] = useState(4);
  const [subjDiff, setSubjDiff] = useState(3);
  const [subjConf, setSubjConf] = useState(3);

  const [whatIfSubjId, setWhatIfSubjId] = useState('');
  const [whatIfScore, setWhatIfScore] = useState(85);

  const [topicInputs, setTopicInputs] = useState<Record<string, string>>({});
  const [assessInputs, setAssessInputs] = useState<
    Record<string, { name: string; max: number; weight: number; obtained: string }>
  >({});

  const activeSem = useMemo(() => {
    if (!data || data.semesters.length === 0) return null;
    if (selectedSemId) return data.semesters.find((s) => s.id === selectedSemId) ?? data.semesters[0];
    return data.semesters.find((s) => s.is_current) ?? data.semesters[0];
  }, [data, selectedSemId]);

  const semSubjects = useMemo(() => {
    if (!data || !activeSem) return [];
    return data.subjects.filter((s) => s.semester_id === activeSem.id);
  }, [data, activeSem]);

  const standings = useMemo(() => {
    if (!data || !activeSem) return [];
    const scale = activeSem.grading_scale?.length ? activeSem.grading_scale : DEFAULT_GRADING_SCALE;
    return semSubjects.map((s) =>
      computeSubjectStanding(s, data.assessments, data.syllabusTopics, scale)
    );
  }, [data, activeSem, semSubjects]);

  const sgpa = useMemo(() => calculateSemesterSgpa(standings), [standings]);
  const cgpa = useMemo(() => {
    if (!data) return null;
    return calculateCgpa(data.semesters, data.subjects, data.assessments, data.syllabusTopics);
  }, [data]);

  const prediction = useMemo(() => {
    if (!data || !activeSem) return null;
    return generateAcademicPrediction(
      activeSem,
      semSubjects,
      data.assessments,
      data.syllabusTopics,
      (data.preferences.daily_study_target_hours || 6) * 7
    );
  }, [data, activeSem, semSubjects]);

  const whatIfResult = useMemo(() => {
    if (!activeSem || semSubjects.length === 0) return null;
    const subj = semSubjects.find((s) => s.id === whatIfSubjId) ?? semSubjects[0];
    const scale = activeSem.grading_scale?.length ? activeSem.grading_scale : DEFAULT_GRADING_SCALE;
    return {
      subjectName: subj.name,
      ...whatIfSubjectScore(subj, whatIfScore, standings, scale),
    };
  }, [activeSem, semSubjects, whatIfSubjId, whatIfScore, standings]);

  if (!data) return null;

  const handleAddSemester = (e: React.FormEvent) => {
    e.preventDefault();
    if (!semName.trim()) return;
    const id = addSemester({
      name: semName.trim(),
      academic_year: new Date().getFullYear().toString(),
      is_current: true,
      target_sgpa: Number(semTargetSgpa) || 9.0,
      grading_scale: DEFAULT_GRADING_SCALE,
    });
    setSelectedSemId(id);
    setSemName('');
  };

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSem || !subjName.trim()) return;
    addSubject({
      semester_id: activeSem.id,
      name: subjName.trim(),
      code: '',
      credits: Number(subjCredits) || 4,
      difficulty: Number(subjDiff) || 3,
      confidence: Number(subjConf) || 3,
      study_hours: 0,
      internal_max: 50,
      external_max: 50,
      expected_external: null,
      actual_external: null,
    });
    setSubjName('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Academic Intelligence"
        subtitle="CIE & internal tracking, SGPA/CGPA engine, What-If simulator, and study recommendations."
        action={
          <div className="flex items-center gap-2">
            <Badge variant="emerald">
              Est. SGPA: {sgpa !== null ? sgpa.toFixed(2) : '—'}
            </Badge>
            <Badge variant="gold">
              Est. CGPA: {cgpa !== null ? cgpa.toFixed(2) : '—'}
            </Badge>
          </div>
        }
      />

      {/* Semester Selector / Creator */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            {data.semesters.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSemId(s.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                  activeSem?.id === s.id
                    ? 'bg-[#123C32] text-[#F5F0E5]'
                    : 'bg-[#E9DFC9]/70 text-[#102E27]'
                }`}
              >
                {s.name} (Target {s.target_sgpa})
              </button>
            ))}
          </div>

          <form onSubmit={handleAddSemester} className="flex items-center gap-2">
            <Input
              placeholder="New semester (e.g., Sem 5)"
              value={semName}
              onChange={(e) => setSemName(e.target.value)}
              className="w-44"
            />
            <Input
              type="number"
              step="0.1"
              min={0}
              max={10}
              value={semTargetSgpa}
              onChange={(e) => setSemTargetSgpa(Number(e.target.value))}
              className="w-20"
              title="Target SGPA"
            />
            <Button type="submit" size="sm">
              <Plus className="w-4 h-4" /> Semester
            </Button>
          </form>
        </div>
      </Card>

      {!activeSem ? (
        <EmptyState
          icon={<GraduationCap className="w-5 h-5" />}
          title="No semester configured yet"
          description="Create your current semester above to track subjects, CIE marks, syllabus completion, and SGPA predictions."
        />
      ) : (
        <>
          {/* Add Subject */}
          <Card className="p-5">
            <h3 className="text-sm font-semibold mb-3">Add Subject to {activeSem.name}</h3>
            <form onSubmit={handleAddSubject} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <Input
                className="sm:col-span-5"
                placeholder="Subject name (e.g., Operating Systems)"
                value={subjName}
                onChange={(e) => setSubjName(e.target.value)}
                required
              />
              <Input
                className="sm:col-span-2"
                type="number"
                step="0.5"
                min={1}
                value={subjCredits}
                onChange={(e) => setSubjCredits(Number(e.target.value))}
                placeholder="Credits"
              />
              <Select
                className="sm:col-span-2"
                value={subjDiff}
                onChange={(e) => setSubjDiff(Number(e.target.value))}
              >
                <option value={1}>Diff 1/5</option>
                <option value={2}>Diff 2/5</option>
                <option value={3}>Diff 3/5</option>
                <option value={4}>Diff 4/5</option>
                <option value={5}>Diff 5/5</option>
              </Select>
              <Select
                className="sm:col-span-2"
                value={subjConf}
                onChange={(e) => setSubjConf(Number(e.target.value))}
              >
                <option value={1}>Conf 1/5</option>
                <option value={2}>Conf 2/5</option>
                <option value={3}>Conf 3/5</option>
                <option value={4}>Conf 4/5</option>
                <option value={5}>Conf 5/5</option>
              </Select>
              <Button type="submit" className="sm:col-span-1">
                <Plus className="w-4 h-4" />
              </Button>
            </form>
          </Card>

          {/* Subjects Grid */}
          {semSubjects.length === 0 ? (
            <EmptyState
              icon={<GraduationCap className="w-5 h-5" />}
              title={`No subjects in ${activeSem.name}`}
              description="Add your subjects above to start logging CIE/internal marks and syllabus topics."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {semSubjects.map((subj) => {
                const st = standings.find((x) => x.subjectId === subj.id)!;
                const subjAssess = data.assessments.filter((a) => a.subject_id === subj.id);
                const subjTopics = data.syllabusTopics.filter((t) => t.subject_id === subj.id);
                const assessForm = assessInputs[subj.id] ?? {
                  name: '',
                  max: 30,
                  weight: 15,
                  obtained: '',
                };

                return (
                  <Card key={subj.id} className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold text-base">{subj.name}</h4>
                          <Badge variant="neutral">{subj.credits} cr</Badge>
                          <Badge
                            variant={
                              st.status === 'safe'
                                ? 'emerald'
                                : st.status === 'at_risk'
                                ? 'danger'
                                : 'warning'
                            }
                          >
                            {st.projectedTotalOutOf100 !== null
                              ? `Est. ${st.projectedTotalOutOf100}% (${st.projectedGrade})`
                              : 'Awaiting marks'}
                          </Badge>
                        </div>
                        <div className="text-xs text-[#102E27]/60 mt-1">
                          Internal: {st.internalObtained}/{st.internalMaxCompleted} completed ·
                          Syllabus: {st.syllabusCompletionPct}%
                        </div>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => deleteSubject(subj.id)}>
                        <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                      </Button>
                    </div>

                    <ProgressBar value={st.syllabusCompletionPct} />

                    {/* Assessments / CIE */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-[#102E27]/75">
                        CIE & Internal Assessments
                      </div>
                      {subjAssess.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between text-xs p-2 rounded-lg bg-[#F5F0E5]/70"
                        >
                          <span>
                            {a.name} (wt {a.weightage})
                          </span>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              className="w-14 px-1.5 py-0.5 rounded border border-[#123C32]/15 bg-white text-right"
                              value={a.obtained_marks ?? ''}
                              placeholder="-"
                              onChange={(e) =>
                                updateAssessment(a.id, {
                                  obtained_marks:
                                    e.target.value === '' ? null : Number(e.target.value),
                                })
                              }
                            />
                            <span className="text-[#102E27]/60">/ {a.max_marks}</span>
                          </div>
                        </div>
                      ))}

                      <div className="grid grid-cols-12 gap-1.5 pt-1">
                        <Input
                          className="col-span-5 py-1 text-xs"
                          placeholder="CIE 1 / Lab / Quiz"
                          value={assessForm.name}
                          onChange={(e) =>
                            setAssessInputs((p) => ({
                              ...p,
                              [subj.id]: { ...assessForm, name: e.target.value },
                            }))
                          }
                        />
                        <Input
                          className="col-span-2 py-1 text-xs"
                          type="number"
                          placeholder="Max"
                          value={assessForm.max}
                          onChange={(e) =>
                            setAssessInputs((p) => ({
                              ...p,
                              [subj.id]: { ...assessForm, max: Number(e.target.value) },
                            }))
                          }
                        />
                        <Input
                          className="col-span-2 py-1 text-xs"
                          type="number"
                          placeholder="Wt"
                          value={assessForm.weight}
                          onChange={(e) =>
                            setAssessInputs((p) => ({
                              ...p,
                              [subj.id]: { ...assessForm, weight: Number(e.target.value) },
                            }))
                          }
                        />
                        <Input
                          className="col-span-2 py-1 text-xs"
                          type="number"
                          placeholder="Got"
                          value={assessForm.obtained}
                          onChange={(e) =>
                            setAssessInputs((p) => ({
                              ...p,
                              [subj.id]: { ...assessForm, obtained: e.target.value },
                            }))
                          }
                        />
                        <Button
                          size="sm"
                          variant="secondary"
                          className="col-span-1 px-0"
                          onClick={() => {
                            if (!assessForm.name.trim()) return;
                            addAssessment({
                              subject_id: subj.id,
                              name: assessForm.name.trim(),
                              kind: 'CIE',
                              max_marks: Number(assessForm.max) || 30,
                              weightage: Number(assessForm.weight) || 15,
                              obtained_marks:
                                assessForm.obtained === '' ? null : Number(assessForm.obtained),
                              scheduled_date: null,
                            });
                            setAssessInputs((p) => ({
                              ...p,
                              [subj.id]: { name: '', max: 30, weight: 15, obtained: '' },
                            }));
                          }}
                        >
                          +
                        </Button>
                      </div>
                    </div>

                    {/* Expected / Actual External */}
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-[#123C32]/10">
                      <span className="text-[#102E27]/70">Expected / Actual Final Exam (/50):</span>
                      <input
                        type="number"
                        min={0}
                        max={subj.external_max}
                        className="w-20 px-2 py-1 rounded border border-[#123C32]/15 bg-white text-right"
                        value={subj.expected_external ?? ''}
                        placeholder="Est."
                        onChange={(e) =>
                          updateSubject(subj.id, {
                            expected_external:
                              e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                      />
                    </div>

                    {/* Syllabus Topics */}
                    <div className="space-y-1.5 pt-1 border-t border-[#123C32]/10">
                      <div className="text-xs font-semibold text-[#102E27]/75">Syllabus Topics</div>
                      {subjTopics.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => toggleSyllabusTopic(t.id)}
                          className="w-full flex items-center gap-2 text-left text-xs py-0.5 cursor-pointer"
                        >
                          {t.completed ? (
                            <CheckSquare className="w-3.5 h-3.5 text-[#123C32]" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-[#102E27]/40" />
                          )}
                          <span className={t.completed ? 'line-through text-[#102E27]/50' : ''}>
                            {t.title}
                          </span>
                        </button>
                      ))}
                      <div className="flex gap-2">
                        <Input
                          className="py-1 text-xs"
                          placeholder="Add syllabus topic..."
                          value={topicInputs[subj.id] ?? ''}
                          onChange={(e) =>
                            setTopicInputs((p) => ({ ...p, [subj.id]: e.target.value }))
                          }
                        />
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            const val = (topicInputs[subj.id] ?? '').trim();
                            if (!val) return;
                            addSyllabusTopic({
                              subject_id: subj.id,
                              unit_name: 'Unit 1',
                              title: val,
                              completed: false,
                              confidence: 3,
                              needs_revision: false,
                            });
                            setTopicInputs((p) => ({ ...p, [subj.id]: '' }));
                          }}
                        >
                          Add
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* What-If Simulator & Study Recommendations */}
          {semSubjects.length > 0 && prediction && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-5 p-5 space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-[#123C32]" /> What-If Prediction Simulator
                </h3>
                <p className="text-xs text-[#102E27]/65">
                  Test how a hypothetical score in any subject impacts your SGPA (estimate only).
                </p>
                <Select
                  value={whatIfSubjId || semSubjects[0].id}
                  onChange={(e) => setWhatIfSubjId(e.target.value)}
                >
                  {semSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.credits} cr)
                    </option>
                  ))}
                </Select>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Hypothetical Total Score</span>
                    <span className="font-mono font-semibold">{whatIfScore}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={whatIfScore}
                    onChange={(e) => setWhatIfScore(Number(e.target.value))}
                    className="w-full accent-[#123C32]"
                  />
                </div>
                {whatIfResult && (
                  <div className="p-3.5 rounded-xl bg-[#123C32] text-[#F5F0E5] space-y-1">
                    <div className="text-xs text-[#E9DFC9]/75">Projected Outcome (Estimate)</div>
                    <div className="text-lg font-semibold">
                      Grade {whatIfResult.newGrade} ({whatIfResult.newPoints} pts) → Est. SGPA{' '}
                      {whatIfResult.newSgpa !== null ? whatIfResult.newSgpa.toFixed(2) : '—'}
                    </div>
                  </div>
                )}
              </Card>

              <Card className="lg:col-span-7 p-5 space-y-3">
                <h3 className="text-sm font-semibold">Actionable Study Recommendations</h3>
                <div className="space-y-2.5">
                  {prediction.recommendations.map((rec) => (
                    <div
                      key={rec.subjectName}
                      className="p-3 rounded-xl bg-[#F5F0E5]/75 border border-[#123C32]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{rec.subjectName}</span>
                          <Badge
                            variant={
                              rec.priority === 'High'
                                ? 'danger'
                                : rec.priority === 'Medium'
                                ? 'warning'
                                : 'emerald'
                            }
                          >
                            {rec.priority}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#102E27]/75 mt-0.5">{rec.action}</p>
                      </div>
                      <div className="text-xs font-mono font-semibold text-[#123C32] shrink-0">
                        {rec.recommendedHoursPerWeek}h / wk
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-[#102E27]/55 space-y-0.5 pt-1">
                  {prediction.assumptions.map((a, i) => (
                    <div key={i}>• {a}</div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
