import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { Button, Card, Input, Select } from '../components/ui/Primitives';

export function OnboardingPage() {
  const { data, updateProfile, updatePreferences, addGoal } = useLockin();
  const [step, setStep] = useState(1);

  const [name, setName] = useState(data?.profile.display_name ?? '');
  const [college, setCollege] = useState(data?.profile.college ?? '');
  const [degree, setDegree] = useState(data?.profile.degree ?? 'B.Tech');
  const [department, setDepartment] = useState(data?.profile.department ?? 'Computer Science');
  const [targetRole, setTargetRole] = useState(data?.profile.target_role ?? 'Software Engineer');
  const [targetCgpa, setTargetCgpa] = useState(data?.profile.target_cgpa ?? 9.0);

  const [dailyHours, setDailyHours] = useState(data?.preferences.daily_study_target_hours ?? 6);
  const [dsaHours, setDsaHours] = useState(data?.preferences.weekly_dsa_target_hours ?? 10);
  const [mlHours, setMlHours] = useState(data?.preferences.weekly_ml_target_hours ?? 8);
  const [sleepStart, setSleepStart] = useState(data?.preferences.sleep_start ?? '23:30');
  const [sleepEnd, setSleepEnd] = useState(data?.preferences.sleep_end ?? '07:00');

  const [firstGoal, setFirstGoal] = useState('');

  const finish = (skipGoal = false) => {
    updateProfile({
      display_name: name.trim() || 'Founder',
      college: college.trim(),
      degree: degree.trim(),
      department: department.trim(),
      target_role: targetRole.trim() || 'Software Engineer',
      target_cgpa: Number(targetCgpa) || 9.0,
      onboarding_completed: true,
    });
    updatePreferences({
      daily_study_target_hours: Number(dailyHours) || 6,
      weekly_dsa_target_hours: Number(dsaHours) || 10,
      weekly_ml_target_hours: Number(mlHours) || 8,
      sleep_start: sleepStart,
      sleep_end: sleepEnd,
    });
    if (!skipGoal && firstGoal.trim()) {
      addGoal({
        title: firstGoal.trim(),
        description: 'Initial primary ambition set during onboarding',
        horizon: 'long',
        category: 'Career',
        priority: 'high',
        target_date: null,
        estimated_hours_required: 80,
        status: 'active',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E5] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl"
      >
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#123C32] text-[#F5F0E5] text-xs font-medium mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#B69A55]" /> LOCKIN Personal OS
          </div>
          <h1 className="font-editorial text-4xl text-[#102E27]">
            Calibrate your operating system
          </h1>
          <p className="text-sm text-[#102E27]/65 mt-1">
            Step {step} of 3 · You can update or skip optional fields anytime in Settings.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold">1. Personal & Academic Identity</h2>
              <div>
                <label className="text-xs font-medium text-[#102E27]/70">Preferred Name</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="How should LOCKIN address you?"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#102E27]/70">College / University</label>
                  <Input
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#102E27]/70">Degree & Department</label>
                  <Input
                    value={`${degree}${department ? ` · ${department}` : ''}`}
                    onChange={(e) => {
                      const [d, dep] = e.target.value.split('·').map((s) => s.trim());
                      setDegree(d ?? '');
                      setDepartment(dep ?? '');
                    }}
                    placeholder="e.g., B.Tech · CSE"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#102E27]/70">Target Career Role</label>
                  <Select value={targetRole} onChange={(e) => setTargetRole(e.target.value)}>
                    <option value="Software Engineer">Software Engineer</option>
                    <option value="ML Engineer">ML Engineer</option>
                    <option value="Full-Stack Developer">Full-Stack Developer</option>
                    <option value="Research / Higher Ed">Research / Higher Ed</option>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#102E27]/70">Target CGPA</label>
                  <Input
                    type="number"
                    step="0.1"
                    min={0}
                    max={10}
                    value={targetCgpa}
                    onChange={(e) => setTargetCgpa(Number(e.target.value))}
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={() => setStep(2)}>
                  Continue <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold">2. Capacity, Sleep & Weekly Targets</h2>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#102E27]/70">Daily Study (h)</label>
                  <Input
                    type="number"
                    min={1}
                    max={14}
                    value={dailyHours}
                    onChange={(e) => setDailyHours(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#102E27]/70">Weekly DSA (h)</label>
                  <Input
                    type="number"
                    min={0}
                    max={40}
                    value={dsaHours}
                    onChange={(e) => setDsaHours(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#102E27]/70">Weekly ML (h)</label>
                  <Input
                    type="number"
                    min={0}
                    max={40}
                    value={mlHours}
                    onChange={(e) => setMlHours(Number(e.target.value))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#102E27]/70">Wake Time</label>
                  <Input type="time" value={sleepEnd} onChange={(e) => setSleepEnd(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#102E27]/70">Sleep Time</label>
                  <Input type="time" value={sleepStart} onChange={(e) => setSleepStart(e.target.value)} />
                </div>
              </div>
              <div className="flex justify-between pt-2">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button onClick={() => setStep(3)}>
                  Continue <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-base font-semibold">3. Primary Long-Term Ambition</h2>
              <p className="text-xs text-[#102E27]/65">
                Define one anchor goal so LOCKIN can connect your daily execution to it.
              </p>
              <Input
                value={firstGoal}
                onChange={(e) => setFirstGoal(e.target.value)}
                placeholder="e.g., Secure a Summer SWE/ML Internship & maintain 9.0+ CGPA"
              />
              <div className="flex justify-between pt-2">
                <Button variant="ghost" onClick={() => setStep(2)}>
                  Back
                </Button>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => finish(true)}>
                    Skip & Enter
                  </Button>
                  <Button variant="primary" onClick={() => finish(false)}>
                    <CheckCircle2 className="w-4 h-4" /> Launch LOCKIN
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
