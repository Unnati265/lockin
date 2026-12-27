import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { calculateTopPriorities } from '../engines/priorityEngine';
import { formatMinutes, getTodayISO } from '../lib/utils';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  SectionHeader,
  Select,
  Textarea,
} from '../components/ui/Primitives';

export function MyDayPage() {
  const {
    data,
    timer,
    startTimer,
    toggleTimer,
    stopAndLogTimer,
    discardTimer,
    addTask,
    completeTask,
    postponeTask,
    deleteTask,
    logActivity,
    saveDailyCheckin,
  } = useLockin();

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Study');
  const [newMinutes, setNewMinutes] = useState(45);
  const [newPriority, setNewPriority] = useState<'critical' | 'high' | 'medium' | 'low'>('high');

  const [postponeTarget, setPostponeTarget] = useState<string | null>(null);
  const [postponeReason, setPostponeReason] = useState('');
  const [postponeDate, setPostponeDate] = useState('');

  const [manualTitle, setManualTitle] = useState('');
  const [manualCat, setManualCat] = useState('DSA');
  const [manualMins, setManualMins] = useState(45);

  const today = getTodayISO();
  const existingCheckin = data?.dailyCheckins.find((c) => c.checkin_date === today);
  const [accomplishments, setAccomplishments] = useState(existingCheckin?.accomplishments ?? '');
  const [distractions, setDistractions] = useState(existingCheckin?.distractions ?? '');
  const [learnings, setLearnings] = useState(existingCheckin?.learnings ?? '');
  const [tomorrowPriority, setTomorrowPriority] = useState(existingCheckin?.tomorrow_priority ?? '');
  const [checkinSaved, setCheckinSaved] = useState(false);

  if (!data) return null;

  const priorities = calculateTopPriorities(data.tasks, data.goals, data.subjects, data.assessments, 240, 3);
  const pendingTasks = data.tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
  const completedToday = data.tasks.filter(
    (t) => t.status === 'completed' && t.completed_at?.slice(0, 10) === today
  );
  const todayLogs = data.activityLogs.filter((l) => l.logged_at.slice(0, 10) === today);
  const totalLoggedToday = todayLogs.reduce((s, l) => s + l.duration_minutes, 0);

  const formatSec = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h > 0 ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTask({
      title: newTitle.trim(),
      description: '',
      category: newCategory,
      priority: newPriority,
      importance: newPriority === 'critical' ? 5 : newPriority === 'high' ? 4 : 3,
      difficulty: 3,
      energy_requirement: 'medium',
      estimated_minutes: Number(newMinutes) || 45,
      due_date: today,
      scheduled_start: null,
      scheduled_end: null,
      is_locked: false,
      status: 'pending',
      goal_id: null,
      subject_id: null,
    });
    setNewTitle('');
  };

  const handleManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    logActivity({
      task_id: null,
      goal_id: null,
      category: manualCat,
      title: manualTitle.trim(),
      duration_minutes: Number(manualMins) || 30,
      focus_rating: 4,
      notes: 'Manual session log',
    });
    setManualTitle('');
  };

  const handleSaveCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    saveDailyCheckin({
      checkin_date: today,
      accomplishments,
      study_hours: Math.round((totalLoggedToday / 60) * 10) / 10,
      distractions,
      what_went_wrong: '',
      learnings,
      tomorrow_priority: tomorrowPriority,
      feeling_score: 4,
    });
    setCheckinSaved(true);
    setTimeout(() => setCheckinSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="My Day — Execution & Focus"
        subtitle={`Logged today: ${formatMinutes(totalLoggedToday)} · Completed: ${completedToday.length} task(s)`}
      />

      {/* Live Focus Timer */}
      <Card dark className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {timer ? (
          <>
            <div>
              <div className="text-xs uppercase tracking-wider text-[#B69A55]">Active Focus Session</div>
              <div className="text-lg font-semibold mt-0.5">{timer.title}</div>
              <Badge variant="gold" className="mt-1">
                {timer.category}
              </Badge>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-3xl font-mono font-tabular font-semibold text-[#F5F0E5]">
                {formatSec(timer.elapsedSeconds)}
              </div>
              <Button variant="secondary" size="sm" onClick={toggleTimer}>
                {timer.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timer.running ? 'Pause' : 'Resume'}
              </Button>
              <Button variant="gold" size="sm" onClick={() => void stopAndLogTimer()}>
                <Square className="w-4 h-4" /> Complete & Log
              </Button>
              <Button variant="ghost" size="sm" className="text-[#E9DFC9]" onClick={discardTimer}>
                Discard
              </Button>
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="text-sm font-semibold">Start a Focused Session</div>
              <p className="text-xs text-[#E9DFC9]/70">
                Click &quot;Start&quot; on any task below or launch a quick timer.
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="gold"
                size="sm"
                onClick={() => startTimer({ title: 'Deep Study Block', category: 'Study' })}
              >
                <Play className="w-4 h-4" /> Start Deep Study
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => startTimer({ title: 'DSA Practice', category: 'DSA' })}
              >
                <Play className="w-4 h-4" /> Start DSA
              </Button>
            </div>
          </>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Tasks Execution Column */}
        <div className="lg:col-span-7 space-y-5">
          <Card className="p-5">
            <h3 className="text-sm font-semibold mb-3">Add Task for Today</h3>
            <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <Input
                className="sm:col-span-5"
                placeholder="Task title..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <Select
                className="sm:col-span-3"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
              >
                <option value="Study">Study</option>
                <option value="Academics">Academics</option>
                <option value="DSA">DSA</option>
                <option value="ML">ML</option>
                <option value="Project">Project</option>
                <option value="Personal">Personal</option>
              </Select>
              <Select
                className="sm:col-span-2"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as 'critical' | 'high' | 'medium' | 'low')}
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
              <Button type="submit" className="sm:col-span-2">
                <Plus className="w-4 h-4" /> Add
              </Button>
            </form>
            <div className="mt-2 flex items-center gap-2 text-xs text-[#102E27]/60">
              <span>Est. minutes:</span>
              <input
                type="number"
                min={5}
                value={newMinutes}
                onChange={(e) => setNewMinutes(Number(e.target.value))}
                className="w-16 px-2 py-0.5 rounded border border-[#123C32]/15 bg-white"
              />
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold mb-3">
              Active Queue ({pendingTasks.length})
              {priorities[0] && (
                <span className="ml-2 text-xs font-normal text-[#123C32]">
                  · Top pick: {priorities[0].task.title}
                </span>
              )}
            </h3>

            {pendingTasks.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="w-5 h-5" />}
                title="No pending tasks"
                description="Add a task above to start executing."
              />
            ) : (
              <div className="space-y-2.5">
                {pendingTasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 rounded-xl bg-[#F5F0E5]/70 border border-[#123C32]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{t.title}</span>
                        <Badge variant={t.priority === 'critical' ? 'danger' : 'neutral'}>
                          {t.priority}
                        </Badge>
                        <Badge variant="emerald">{t.category}</Badge>
                        <span className="text-xs text-[#102E27]/55">{t.estimated_minutes}m</span>
                        {t.postpone_count > 0 && (
                          <Badge variant="warning">Postponed {t.postpone_count}x</Badge>
                        )}
                      </div>
                      {t.due_date && (
                        <div className="text-xs text-[#102E27]/55 mt-0.5">Due: {t.due_date}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          startTimer({
                            title: t.title,
                            category: t.category,
                            taskId: t.id,
                            goalId: t.goal_id,
                          })
                        }
                      >
                        <Play className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="primary" onClick={() => completeTask(t.id)}>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Postpone / Reschedule"
                        onClick={() => {
                          setPostponeTarget(t.id);
                          setPostponeDate(t.due_date ?? today);
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => deleteTask(t.id)}>
                        <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Manual Activity Log + End-of-Day Reflection */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="p-5">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#123C32]" /> Log Activity Manually
            </h3>
            <form onSubmit={handleManualLog} className="space-y-2.5">
              <Input
                placeholder="What did you complete?"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                required
              />
              <div className="grid grid-cols-2 gap-2.5">
                <Select value={manualCat} onChange={(e) => setManualCat(e.target.value)}>
                  <option value="DSA">DSA</option>
                  <option value="ML">ML</option>
                  <option value="Academics">Academics</option>
                  <option value="Project">Project</option>
                  <option value="Hackathon">Hackathon</option>
                  <option value="Personal">Personal</option>
                </Select>
                <Input
                  type="number"
                  min={5}
                  value={manualMins}
                  onChange={(e) => setManualMins(Number(e.target.value))}
                  placeholder="Minutes"
                />
              </div>
              <Button type="submit" size="sm" className="w-full">
                Log Session
              </Button>
            </form>

            {todayLogs.length > 0 && (
              <div className="mt-4 pt-3 border-t border-[#123C32]/10 space-y-1.5">
                <div className="text-xs font-medium text-[#102E27]/65">Today&apos;s Logs</div>
                {todayLogs.map((l) => (
                  <div key={l.id} className="flex justify-between text-xs py-1">
                    <span className="truncate">{l.title}</span>
                    <span className="font-mono text-[#123C32]">{l.duration_minutes}m</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <h3 className="text-sm font-semibold mb-1">End-of-Day Reflection</h3>
            <p className="text-xs text-[#102E27]/60 mb-3">
              Quick honest check-in. Answer only what is useful.
            </p>
            <form onSubmit={handleSaveCheckin} className="space-y-2.5">
              <Textarea
                rows={2}
                placeholder="What did you actually accomplish today?"
                value={accomplishments}
                onChange={(e) => setAccomplishments(e.target.value)}
              />
              <Input
                placeholder="What distracted you or went wrong?"
                value={distractions}
                onChange={(e) => setDistractions(e.target.value)}
              />
              <Input
                placeholder="Key learning today"
                value={learnings}
                onChange={(e) => setLearnings(e.target.value)}
              />
              <Input
                placeholder="Tomorrow's #1 priority"
                value={tomorrowPriority}
                onChange={(e) => setTomorrowPriority(e.target.value)}
              />
              <Button type="submit" variant="secondary" size="sm" className="w-full">
                {checkinSaved ? 'Check-in Saved!' : 'Save Daily Check-in'}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      {/* Postpone Modal */}
      <Modal
        open={Boolean(postponeTarget)}
        onClose={() => setPostponeTarget(null)}
        title="Reschedule / Postpone Task"
      >
        <div className="space-y-3">
          <p className="text-xs text-[#102E27]/70">
            Recording why a task slipped helps LOCKIN detect procrastination vs realistic overload.
          </p>
          <Input
            placeholder="Reason (e.g., Unexpected assignment, underestimated time)"
            value={postponeReason}
            onChange={(e) => setPostponeReason(e.target.value)}
          />
          <Input
            type="date"
            value={postponeDate}
            onChange={(e) => setPostponeDate(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setPostponeTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (postponeTarget) {
                  postponeTask(postponeTarget, postponeReason || 'Rescheduled', postponeDate || null);
                  setPostponeTarget(null);
                  setPostponeReason('');
                }
              }}
            >
              Confirm Reschedule
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
