import React, { useState } from 'react';
import { AlertTriangle, CheckSquare, Plus, Square, Target, Trash2 } from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { daysBetween, getTodayISO } from '../lib/utils';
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

export function GoalsPage() {
  const { data, addGoal, updateGoal, deleteGoal, addMilestone, toggleMilestone } = useLockin();
  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState<'long' | 'medium' | 'short'>('medium');
  const [category, setCategory] = useState('Career');
  const [targetDate, setTargetDate] = useState('');
  const [estHours, setEstHours] = useState(40);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  if (!data) return null;

  const today = getTodayISO();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addGoal({
      title: title.trim(),
      description: '',
      horizon,
      category,
      priority: 'high',
      target_date: targetDate || null,
      estimated_hours_required: Number(estHours) || 30,
      status: 'active',
    });
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Goals & Milestones"
        subtitle="Connect daily execution to long-term ambitions with feasibility checks."
      />

      <Card className="p-5">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <Input
            className="sm:col-span-4"
            placeholder="Goal title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Select
            className="sm:col-span-2"
            value={horizon}
            onChange={(e) => setHorizon(e.target.value as 'long' | 'medium' | 'short')}
          >
            <option value="long">Long-term</option>
            <option value="medium">Medium-term</option>
            <option value="short">Short-term</option>
          </Select>
          <Select
            className="sm:col-span-2"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="Career">Career</option>
            <option value="Academics">Academics</option>
            <option value="ML">ML</option>
            <option value="Projects">Projects</option>
            <option value="Personal">Personal</option>
          </Select>
          <Input
            className="sm:col-span-2"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
          <Input
            className="sm:col-span-1"
            type="number"
            min={1}
            value={estHours}
            onChange={(e) => setEstHours(Number(e.target.value))}
            title="Estimated hours required"
          />
          <Button type="submit" className="sm:col-span-1">
            <Plus className="w-4 h-4" />
          </Button>
        </form>
      </Card>

      {data.goals.length === 0 ? (
        <EmptyState
          icon={<Target className="w-5 h-5" />}
          title="No goals configured"
          description="Create long-term, quarterly, or weekly goals above and break them into concrete milestones."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.goals.map((goal) => {
            const ms = data.milestones.filter((m) => m.goal_id === goal.id);
            const doneMs = ms.filter((m) => m.completed).length;
            const progressPct =
              goal.status === 'completed'
                ? 100
                : ms.length > 0
                ? Math.round((doneMs / ms.length) * 100)
                : Math.min(100, Math.round((goal.hours_invested / Math.max(1, goal.estimated_hours_required)) * 100));

            // Feasibility check
            let feasibilityWarning: string | null = null;
            if (goal.target_date && goal.status === 'active') {
              const daysLeft = Math.max(1, daysBetween(today, goal.target_date));
              const remainingHours = Math.max(0, goal.estimated_hours_required - goal.hours_invested);
              const requiredDaily = remainingHours / daysLeft;
              if (requiredDaily > data.preferences.daily_study_target_hours * 0.7) {
                feasibilityWarning = `Unrealistic pace: requires ${requiredDaily.toFixed(1)}h/day to hit ${goal.target_date}.`;
              }
            }

            return (
              <Card key={goal.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-base">{goal.title}</h3>
                      <Badge variant="emerald">{goal.horizon}</Badge>
                      <Badge variant="neutral">{goal.category}</Badge>
                    </div>
                    <div className="text-xs text-[#102E27]/60 mt-1">
                      {goal.hours_invested}h / {goal.estimated_hours_required}h invested
                      {goal.target_date ? ` · Target: ${goal.target_date}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant={goal.status === 'completed' ? 'secondary' : 'ghost'}
                      onClick={() =>
                        updateGoal(goal.id, {
                          status: goal.status === 'completed' ? 'active' : 'completed',
                        })
                      }
                    >
                      {goal.status === 'completed' ? 'Completed' : 'Mark Done'}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteGoal(goal.id)}>
                      <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                    </Button>
                  </div>
                </div>

                <ProgressBar value={progressPct} color="gold" />

                {feasibilityWarning && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{feasibilityWarning}</span>
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  {ms.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => toggleMilestone(m.id)}
                      className="w-full flex items-center gap-2 text-left text-xs py-1 hover:text-[#123C32] cursor-pointer"
                    >
                      {m.completed ? (
                        <CheckSquare className="w-4 h-4 text-[#123C32]" />
                      ) : (
                        <Square className="w-4 h-4 text-[#102E27]/40" />
                      )}
                      <span className={m.completed ? 'line-through text-[#102E27]/50' : ''}>
                        {m.title}
                      </span>
                    </button>
                  ))}

                  <div className="flex gap-2 pt-1">
                    <Input
                      placeholder="Add milestone..."
                      value={milestoneInputs[goal.id] ?? ''}
                      onChange={(e) =>
                        setMilestoneInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                      }
                      className="py-1.5 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const val = (milestoneInputs[goal.id] ?? '').trim();
                        if (!val) return;
                        addMilestone({
                          goal_id: goal.id,
                          title: val,
                          target_date: goal.target_date,
                          completed: false,
                        });
                        setMilestoneInputs((prev) => ({ ...prev, [goal.id]: '' }));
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
    </div>
  );
}
