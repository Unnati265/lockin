import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Lock,
  Plus,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { buildAdaptiveSchedule, parseTimetableText } from '../engines/plannerEngine';
import { formatMinutes } from '../lib/utils';
import type { ScheduleBlock } from '../types/database';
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

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function PlannerPage() {
  const { data, addScheduleBlock, deleteScheduleBlock, updateTask } = useLockin();

  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [blockTitle, setBlockTitle] = useState('');
  const [blockKind, setBlockKind] = useState<ScheduleBlock['kind']>('class');

  const [importOpen, setImportOpen] = useState(false);
  const [rawTimetable, setRawTimetable] = useState('');
  const [parsedPreview, setParsedPreview] = useState<Omit<ScheduleBlock, 'id' | 'user_id'>[]>([]);

  const plan = useMemo(() => {
    if (!data) return null;
    return buildAdaptiveSchedule(
      data.tasks,
      data.schedules,
      data.calendarEvents,
      data.preferences,
      5
    );
  }, [data]);

  if (!data || !plan) return null;

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTitle.trim()) return;
    addScheduleBlock({
      day_of_week: Number(dayOfWeek),
      start_time: startTime,
      end_time: endTime,
      title: blockTitle.trim(),
      kind: blockKind,
      is_locked: true,
    });
    setBlockTitle('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="AI Adaptive Planning Engine"
        subtitle="Constraint-aware scheduling around your college timetable, sleep, locked blocks, and realistic capacity."
        action={
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="w-4 h-4" /> Import Timetable Text
          </Button>
        }
      />

      {plan.capacityWarning && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <div className="font-semibold">Impossible Workload Warning</div>
            <p className="text-xs mt-0.5">{plan.capacityWarning}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weekly Timetable / Commitments */}
        <Card className="lg:col-span-5 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold">Weekly Timetable & Fixed Commitments</h3>
            <p className="text-xs text-[#102E27]/60">
              Sleep window: {data.preferences.sleep_start} – {data.preferences.sleep_end}
            </p>
          </div>

          <form onSubmit={handleAddBlock} className="space-y-2.5">
            <Input
              placeholder="Class or commitment (e.g., DBMS Lecture)"
              value={blockTitle}
              onChange={(e) => setBlockTitle(e.target.value)}
              required
            />
            <div className="grid grid-cols-3 gap-2">
              <Select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
              >
                {DAYS.map((d, idx) => (
                  <option key={d} value={idx}>
                    {d}
                  </option>
                ))}
              </Select>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <Select
                value={blockKind}
                onChange={(e) => setBlockKind(e.target.value as ScheduleBlock['kind'])}
              >
                <option value="class">College / Class</option>
                <option value="commitment">Personal Commitment</option>
                <option value="rest">Rest / Break</option>
              </Select>
              <Button type="submit" size="sm">
                <Plus className="w-4 h-4" /> Add
              </Button>
            </div>
          </form>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {data.schedules.length === 0 ? (
              <p className="text-xs text-[#102E27]/55 py-4 text-center">
                No fixed classes or commitments added yet.
              </p>
            ) : (
              data.schedules.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#F5F0E5]/70 border border-[#123C32]/10 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#123C32]">{DAYS[s.day_of_week]}</span>{' '}
                    <span className="font-mono">
                      {s.start_time}–{s.end_time}
                    </span>{' '}
                    · {s.title}
                  </div>
                  <button
                    onClick={() => deleteScheduleBlock(s.id)}
                    className="text-rose-700 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* 5-Day Adaptive Schedule */}
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">5-Day Adaptive Schedule</h3>
              <p className="text-xs text-[#102E27]/60">
                Today: {formatMinutes(plan.plannedMinutesToday)} planned ·{' '}
                {formatMinutes(plan.freeMinutesToday)} free buffer
              </p>
            </div>
            <Badge variant="emerald">{plan.scheduledTasks.length} scheduled</Badge>
          </div>

          {plan.scheduledTasks.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="w-5 h-5" />}
              title="Nothing scheduled yet"
              description="Add pending tasks in My Day or Quick Add (Ctrl+K) and LOCKIN will place them into your open slots."
            />
          ) : (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {plan.scheduledTasks.map((item) => (
                <div
                  key={item.task.id}
                  className="p-3.5 rounded-xl bg-white border border-[#123C32]/10 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-[#123C32]">
                        {item.date} · {item.startTime}–{item.endTime}
                      </span>
                      <Badge variant="neutral">{item.task.category}</Badge>
                      {item.isLocked && <Badge variant="dark">Locked</Badge>}
                    </div>
                    <div className="text-sm font-medium mt-0.5">{item.task.title}</div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      updateTask(item.task.id, {
                        is_locked: !item.task.is_locked,
                        scheduled_start: !item.task.is_locked
                          ? `${item.date}T${item.startTime}:00`
                          : null,
                        scheduled_end: !item.task.is_locked
                          ? `${item.date}T${item.endTime}:00`
                          : null,
                      })
                    }
                    title={item.isLocked ? 'Unlock session' : 'Lock session'}
                  >
                    {item.isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Reviewable Timetable Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import & Review Weekly Timetable"
      >
        <div className="space-y-3">
          <p className="text-xs text-[#102E27]/70">
            Paste your timetable lines (e.g. <code>Mon 09:00-10:30 Data Structures</code>). You will
            review extracted blocks before saving.
          </p>
          <Textarea
            rows={5}
            placeholder={`Mon 09:00-10:30 Operating Systems\nTue 11:00-12:30 Machine Learning\nWed 14:00-16:00 DBMS Lab`}
            value={rawTimetable}
            onChange={(e) => setRawTimetable(e.target.value)}
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setParsedPreview(parseTimetableText(rawTimetable))}
          >
            Extract & Preview
          </Button>

          {parsedPreview.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#123C32]/10">
              <div className="text-xs font-semibold">
                Review Extracted Blocks ({parsedPreview.length})
              </div>
              {parsedPreview.map((b, i) => (
                <div key={i} className="text-xs p-2 rounded-lg bg-white border border-[#123C32]/10">
                  {DAYS[b.day_of_week]} {b.start_time}–{b.end_time} · {b.title}
                </div>
              ))}
              <Button
                size="sm"
                onClick={() => {
                  parsedPreview.forEach((b) => addScheduleBlock(b));
                  setParsedPreview([]);
                  setRawTimetable('');
                  setImportOpen(false);
                }}
              >
                Confirm & Save All
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
