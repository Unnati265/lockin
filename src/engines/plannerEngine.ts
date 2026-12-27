import type { CalendarEvent, ScheduleBlock, Task, UserPreferences } from '../types/database';
import type { SchedulePlanResult } from '../types/intelligence';
import {
  daysBetween,
  getDateOffsetISO,
  getTodayISO,
  minutesToTimeString,
  parseTimeToMinutes,
} from '../lib/utils';

interface TimeInterval {
  start: number;
  end: number;
}

function subtractIntervals(free: TimeInterval[], busy: TimeInterval[]): TimeInterval[] {
  let result = [...free];
  for (const b of busy) {
    const next: TimeInterval[] = [];
    for (const f of result) {
      if (b.end <= f.start || b.start >= f.end) {
        next.push(f);
      } else {
        if (b.start > f.start) next.push({ start: f.start, end: b.start });
        if (b.end < f.end) next.push({ start: b.end, end: f.end });
      }
    }
    result = next;
  }
  return result.filter((i) => i.end - i.start >= 15);
}

export function getFreeIntervalsForDate(
  dateISO: string,
  schedules: ScheduleBlock[],
  events: CalendarEvent[],
  preferences: UserPreferences
): TimeInterval[] {
  const dateObj = new Date(`${dateISO}T00:00:00`);
  const dow = dateObj.getDay();

  const wakeMin = parseTimeToMinutes(preferences.sleep_end || '07:00');
  const sleepMin = parseTimeToMinutes(preferences.sleep_start || '23:30');
  const dayStart = wakeMin;
  const dayEnd = sleepMin > wakeMin ? sleepMin : 23 * 60 + 30;

  const busy: TimeInterval[] = [];

  for (const s of schedules) {
    if (s.day_of_week === dow) {
      busy.push({
        start: parseTimeToMinutes(s.start_time),
        end: parseTimeToMinutes(s.end_time),
      });
    }
  }

  for (const ev of events) {
    if (ev.start_at.slice(0, 10) === dateISO) {
      const sDate = new Date(ev.start_at);
      const eDate = new Date(ev.end_at);
      busy.push({
        start: sDate.getHours() * 60 + sDate.getMinutes(),
        end: eDate.getHours() * 60 + eDate.getMinutes(),
      });
    }
  }

  // Reserve 15% buffer / break time by capping contiguous blocks slightly when scheduling
  return subtractIntervals([{ start: dayStart, end: dayEnd }], busy);
}

export function buildAdaptiveSchedule(
  tasks: Task[],
  schedules: ScheduleBlock[],
  events: CalendarEvent[],
  preferences: UserPreferences,
  horizonDays = 5
): SchedulePlanResult {
  const today = getTodayISO();
  const pending = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');

  // Keep locked tasks fixed first
  const lockedTasks = pending.filter((t) => t.is_locked && t.scheduled_start && t.scheduled_end);
  const flexibleTasks = pending
    .filter((t) => !(t.is_locked && t.scheduled_start && t.scheduled_end))
    .sort((a, b) => {
      const pWeight = { critical: 4, high: 3, medium: 2, low: 1 };
      const aDue = a.due_date ? daysBetween(today, a.due_date) : 999;
      const bDue = b.due_date ? daysBetween(today, b.due_date) : 999;
      if (aDue !== bDue) return aDue - bDue;
      return pWeight[b.priority] * 10 + b.importance - (pWeight[a.priority] * 10 + a.importance);
    });

  const scheduledTasks: SchedulePlanResult['scheduledTasks'] = [];
  const overflowTasks: Task[] = [];

  // Map day -> remaining free intervals
  const daySlots = new Map<string, TimeInterval[]>();
  for (let i = 0; i < horizonDays; i++) {
    const d = getDateOffsetISO(i);
    daySlots.set(d, getFreeIntervalsForDate(d, schedules, events, preferences));
  }

  const todayInitialFree = (daySlots.get(today) ?? []).reduce((s, iv) => s + (iv.end - iv.start), 0);

  // Place locked tasks into their day
  for (const lt of lockedTasks) {
    const d = lt.scheduled_start!.slice(0, 10);
    const sDt = new Date(lt.scheduled_start!);
    const eDt = new Date(lt.scheduled_end!);
    const startMin = sDt.getHours() * 60 + sDt.getMinutes();
    const endMin = eDt.getHours() * 60 + eDt.getMinutes();
    scheduledTasks.push({
      task: lt,
      date: d,
      startTime: minutesToTimeString(startMin),
      endTime: minutesToTimeString(endMin),
      isLocked: true,
    });
    const existing = daySlots.get(d);
    if (existing) {
      daySlots.set(d, subtractIntervals(existing, [{ start: startMin, end: endMin }]));
    }
  }

  // Respect realistic daily cap (avoid scheduling every waking minute)
  const dailyStudyCapMinutes = Math.round((preferences.daily_study_target_hours || 6) * 60);
  const dailyAssignedMinutes = new Map<string, number>();

  for (const task of flexibleTasks) {
    let placed = false;
    const needed = Math.max(15, task.estimated_minutes);

    for (let i = 0; i < horizonDays; i++) {
      const d = getDateOffsetISO(i);
      const usedToday = dailyAssignedMinutes.get(d) ?? 0;
      if (usedToday + needed > dailyStudyCapMinutes + 60) {
        continue;
      }
      const slots = daySlots.get(d) ?? [];
      const idx = slots.findIndex((iv) => iv.end - iv.start >= needed);
      if (idx !== -1) {
        const chosen = slots[idx];
        const startMin = chosen.start;
        const endMin = startMin + needed;
        scheduledTasks.push({
          task,
          date: d,
          startTime: minutesToTimeString(startMin),
          endTime: minutesToTimeString(endMin),
          isLocked: false,
        });
        // Leave a 10-minute breathing buffer after each session
        daySlots.set(d, subtractIntervals(slots, [{ start: startMin, end: endMin + 10 }]));
        dailyAssignedMinutes.set(d, usedToday + needed);
        placed = true;
        break;
      }
    }

    if (!placed) {
      overflowTasks.push(task);
    }
  }

  const plannedMinutesToday = scheduledTasks
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + (parseTimeToMinutes(s.endTime) - parseTimeToMinutes(s.startTime)), 0);

  const capacityWarning =
    overflowTasks.length > 0
      ? `Capacity Alert: ${overflowTasks.length} task(s) (${overflowTasks
          .map((t) => t.title)
          .slice(0, 3)
          .join(', ')}) cannot fit realistically in the next ${horizonDays} days without overloading your ${preferences.daily_study_target_hours}h/day target. Consider deprioritizing low-impact items or extending deadlines.`
      : null;

  return {
    scheduledTasks,
    overflowTasks,
    capacityWarning,
    freeMinutesToday: Math.max(0, todayInitialFree - plannedMinutesToday),
    plannedMinutesToday,
  };
}

export function parseTimetableText(rawText: string): Omit<ScheduleBlock, 'id' | 'user_id'>[] {
  const dayMap: Record<string, number> = {
    sun: 0, sunday: 0,
    mon: 1, monday: 1,
    tue: 2, tuesday: 2,
    wed: 3, wednesday: 3,
    thu: 4, thursday: 4,
    fri: 5, friday: 5,
    sat: 6, saturday: 6,
  };

  const blocks: Omit<ScheduleBlock, 'id' | 'user_id'>[] = [];
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  for (const line of lines) {
    // Match patterns like: "Monday 09:00-10:30 Data Structures" or "Mon, 14:00 - 15:00, ML Lab"
    const match = line.match(
      /^(sun|sunday|mon|monday|tue|tuesday|wed|wednesday|thu|thursday|fri|friday|sat|saturday)[\s,:-]+(\d{1,2}:\d{2})\s*[-–to]+\s*(\d{1,2}:\d{2})[\s,:-]+(.+)$/i
    );
    if (match) {
      const dow = dayMap[match[1].toLowerCase()];
      const start = match[2].padStart(5, '0');
      const end = match[3].padStart(5, '0');
      const title = match[4].trim();
      blocks.push({
        day_of_week: dow,
        start_time: start,
        end_time: end,
        title,
        kind: 'class',
        is_locked: true,
      });
    }
  }
  return blocks;
}
