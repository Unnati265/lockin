import React, { useState } from 'react';
import { Modal, Button, Input, Select, Textarea } from '../ui/Primitives';
import { useLockin } from '../../context/LockinContext';
import { getTodayISO } from '../../lib/utils';
import type { DsaDifficulty, PriorityLevel } from '../../types/database';

type QuickTab = 'task' | 'activity' | 'goal' | 'dsa' | 'journal';

export function QuickAddModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, addTask, logActivity, addGoal, addDsaProblem, addJournalEntry } = useLockin();
  const [tab, setTab] = useState<QuickTab>('task');

  // Task state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState('Study');
  const [taskPriority, setTaskPriority] = useState<PriorityLevel>('high');
  const [taskMinutes, setTaskMinutes] = useState(60);
  const [taskDue, setTaskDue] = useState(getTodayISO());
  const [taskGoalId, setTaskGoalId] = useState('');

  // Activity state
  const [actTitle, setActTitle] = useState('');
  const [actCategory, setActCategory] = useState('DSA');
  const [actMinutes, setActMinutes] = useState(45);

  // Goal state
  const [goalTitle, setGoalTitle] = useState('');
  const [goalHorizon, setGoalHorizon] = useState<'long' | 'medium' | 'short'>('medium');
  const [goalHours, setGoalHours] = useState(40);

  // DSA state
  const [dsaName, setDsaName] = useState('');
  const [dsaTopic, setDsaTopic] = useState('Arrays');
  const [dsaDiff, setDsaDiff] = useState<DsaDifficulty>('Medium');
  const [dsaMins, setDsaMins] = useState(30);

  // Journal state
  const [journalContent, setJournalContent] = useState('');
  const [journalCategory, setJournalCategory] = useState('Reflection');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'task' && taskTitle.trim()) {
      addTask({
        title: taskTitle.trim(),
        description: '',
        category: taskCategory,
        priority: taskPriority,
        importance: taskPriority === 'critical' ? 5 : taskPriority === 'high' ? 4 : 3,
        difficulty: 3,
        energy_requirement: 'medium',
        estimated_minutes: Number(taskMinutes) || 45,
        due_date: taskDue || null,
        scheduled_start: null,
        scheduled_end: null,
        is_locked: false,
        status: 'pending',
        goal_id: taskGoalId || null,
        subject_id: null,
      });
      setTaskTitle('');
      onClose();
    } else if (tab === 'activity' && actTitle.trim()) {
      logActivity({
        task_id: null,
        goal_id: null,
        category: actCategory,
        title: actTitle.trim(),
        duration_minutes: Number(actMinutes) || 30,
        focus_rating: 4,
        notes: '',
      });
      setActTitle('');
      onClose();
    } else if (tab === 'goal' && goalTitle.trim()) {
      addGoal({
        title: goalTitle.trim(),
        description: '',
        horizon: goalHorizon,
        category: 'Career',
        priority: 'high',
        target_date: null,
        estimated_hours_required: Number(goalHours) || 40,
        status: 'active',
      });
      setGoalTitle('');
      onClose();
    } else if (tab === 'dsa' && dsaName.trim()) {
      addDsaProblem({
        problem_name: dsaName.trim(),
        platform: 'LeetCode',
        topic: dsaTopic,
        difficulty: dsaDiff,
        time_taken_minutes: Number(dsaMins) || 30,
        attempts: 1,
        confidence: 3,
        needs_revision: false,
        notes: '',
        solved_at: getTodayISO(),
      });
      setDsaName('');
      onClose();
    } else if (tab === 'journal' && journalContent.trim()) {
      addJournalEntry({
        entry_date: getTodayISO(),
        category: journalCategory,
        content: journalContent.trim(),
        mood: 3,
        tags: [],
      });
      setJournalContent('');
      onClose();
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Quick Add to LOCKIN">
      <div className="flex flex-wrap gap-1.5 mb-4">
        {(['task', 'activity', 'dsa', 'goal', 'journal'] as QuickTab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
              tab === t ? 'bg-[#123C32] text-[#F5F0E5]' : 'bg-[#E9DFC9]/70 text-[#102E27]'
            }`}
          >
            {t === 'dsa' ? 'DSA Problem' : t}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {tab === 'task' && (
          <>
            <Input
              placeholder="Task title (e.g., Solve 3 Tree DP problems)"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              autoFocus
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Select value={taskCategory} onChange={(e) => setTaskCategory(e.target.value)}>
                <option value="Study">Study</option>
                <option value="Academics">Academics</option>
                <option value="DSA">DSA</option>
                <option value="ML">ML</option>
                <option value="Project">Project</option>
                <option value="Career">Career</option>
                <option value="Personal">Personal</option>
              </Select>
              <Select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as PriorityLevel)}
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                type="number"
                min={5}
                value={taskMinutes}
                onChange={(e) => setTaskMinutes(Number(e.target.value))}
                placeholder="Minutes"
              />
              <Input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
            </div>
            {data && data.goals.length > 0 && (
              <Select value={taskGoalId} onChange={(e) => setTaskGoalId(e.target.value)}>
                <option value="">Link to Goal (Optional)</option>
                {data.goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </Select>
            )}
          </>
        )}

        {tab === 'activity' && (
          <>
            <Input
              placeholder="What did you work on?"
              value={actTitle}
              onChange={(e) => setActTitle(e.target.value)}
              autoFocus
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Select value={actCategory} onChange={(e) => setActCategory(e.target.value)}>
                <option value="DSA">DSA</option>
                <option value="ML">ML</option>
                <option value="Academics">Academics</option>
                <option value="Project">Project</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Reading">Reading</option>
              </Select>
              <Input
                type="number"
                min={5}
                value={actMinutes}
                onChange={(e) => setActMinutes(Number(e.target.value))}
                placeholder="Duration (min)"
              />
            </div>
          </>
        )}

        {tab === 'dsa' && (
          <>
            <Input
              placeholder="Problem name (e.g., Course Schedule II)"
              value={dsaName}
              onChange={(e) => setDsaName(e.target.value)}
              autoFocus
              required
            />
            <div className="grid grid-cols-3 gap-2">
              <Input
                placeholder="Topic"
                value={dsaTopic}
                onChange={(e) => setDsaTopic(e.target.value)}
              />
              <Select value={dsaDiff} onChange={(e) => setDsaDiff(e.target.value as DsaDifficulty)}>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Select>
              <Input
                type="number"
                min={1}
                value={dsaMins}
                onChange={(e) => setDsaMins(Number(e.target.value))}
                placeholder="Mins"
              />
            </div>
          </>
        )}

        {tab === 'goal' && (
          <>
            <Input
              placeholder="Goal title (e.g., Complete ML Engineering Roadmap)"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              autoFocus
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                value={goalHorizon}
                onChange={(e) => setGoalHorizon(e.target.value as 'long' | 'medium' | 'short')}
              >
                <option value="short">Short-term (Weekly/Daily)</option>
                <option value="medium">Medium-term (Monthly/Quarterly)</option>
                <option value="long">Long-term Ambition</option>
              </Select>
              <Input
                type="number"
                min={1}
                value={goalHours}
                onChange={(e) => setGoalHours(Number(e.target.value))}
                placeholder="Est. Hours"
              />
            </div>
          </>
        )}

        {tab === 'journal' && (
          <>
            <Select value={journalCategory} onChange={(e) => setJournalCategory(e.target.value)}>
              <option value="Reflection">Reflection</option>
              <option value="Learning">Learning</option>
              <option value="Obstacle">Obstacle</option>
              <option value="Win">Win</option>
            </Select>
            <Textarea
              rows={4}
              placeholder="Write an honest reflection or insight..."
              value={journalContent}
              onChange={(e) => setJournalContent(e.target.value)}
              autoFocus
              required
            />
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary">
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
