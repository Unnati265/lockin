import { useMemo } from 'react';
import { FileCheck2, RefreshCw } from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { generateWeeklyCeoReview } from '../engines/ceoReviewEngine';
import { getWeekBounds } from '../lib/utils';
import { Badge, Button, Card, SectionHeader } from '../components/ui/Primitives';

export function WeeklyReviewPage() {
  const { data, saveWeeklyReview } = useLockin();
  const bounds = useMemo(() => getWeekBounds(), []);

  const liveReview = useMemo(() => {
    if (!data) return null;
    return generateWeeklyCeoReview(
      bounds.start,
      bounds.end,
      data.tasks,
      data.goals,
      data.activityLogs,
      data.dsaProblems,
      data.dailyCheckins
    );
  }, [data, bounds]);

  if (!data || !liveReview) return null;

  const s = liveReview.summary;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Weekly CEO Review"
        subtitle={`Current Week: ${bounds.start} to ${bounds.end} · Candid performance audit from real activity.`}
        action={
          <Button
            size="sm"
            onClick={() =>
              saveWeeklyReview({
                week_start: bounds.start,
                week_end: bounds.end,
                summary: liveReview.summary,
                next_week_priorities: liveReview.nextWeekPriorities,
              })
            }
          >
            <RefreshCw className="w-4 h-4" /> Archive This Week&apos;s Review
          </Button>
        }
      />

      <Card dark className="p-6 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs uppercase tracking-widest text-[#B69A55] font-semibold">
            Candid CEO Assessment
          </div>
          <Badge variant="gold">Weekly Score: {s.overallScore}/100</Badge>
        </div>
        <p className="text-base text-[#F5F0E5] leading-relaxed">{s.candidAssessment}</p>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-xs text-[#102E27]/60">Actual Study Hours</div>
          <div className="text-2xl font-semibold mt-1 font-tabular">{s.actualStudyHours}h</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#102E27]/60">DSA Solved</div>
          <div className="text-2xl font-semibold mt-1 font-tabular">{s.dsaSolvedCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#102E27]/60">ML Hours</div>
          <div className="text-2xl font-semibold mt-1 font-tabular">{s.mlHours}h</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[#102E27]/60">Goals Achieved / Active</div>
          <div className="text-2xl font-semibold mt-1 font-tabular">
            {s.goalsAchieved} / {s.goalsPlanned}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 space-y-3 text-sm">
          <h3 className="font-semibold">Execution & Diagnostics</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-[#123C32]/10">
              <span className="text-[#102E27]/65">Most Productive Day</span>
              <span className="font-medium">{s.mostProductiveDay}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#123C32]/10">
              <span className="text-[#102E27]/65">Least Productive Day</span>
              <span className="font-medium">{s.leastProductiveDay}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#123C32]/10">
              <span className="text-[#102E27]/65">Biggest Achievement</span>
              <span className="font-medium text-right max-w-[60%]">{s.biggestAchievement}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#123C32]/10">
              <span className="text-[#102E27]/65">Biggest Miss</span>
              <span className="font-medium text-right max-w-[60%]">{s.biggestMiss}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#123C32]/10">
              <span className="text-[#102E27]/65">Most Postponed Task</span>
              <span className="font-medium text-right max-w-[60%]">{s.mostPostponedTask}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-[#102E27]/65">Project / Academic Notes</span>
              <span className="font-medium text-right max-w-[60%]">
                {s.projectProgressNotes} · {s.academicProgressNotes}
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold mb-2">Areas Requiring Attention</h3>
            {s.areasRequiringAttention.length === 0 ? (
              <p className="text-xs text-[#102E27]/60">No critical gaps flagged this week.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-amber-900 bg-amber-50 p-3 rounded-xl border border-amber-200">
                {s.areasRequiringAttention.map((a, i) => (
                  <li key={i}>• {a}</li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-2">Priorities for Next Week</h3>
            <ul className="space-y-1.5 text-xs">
              {liveReview.nextWeekPriorities.map((p, i) => (
                <li
                  key={i}
                  className="p-2.5 rounded-xl bg-[#F5F0E5]/80 border border-[#123C32]/10 font-medium"
                >
                  {i + 1}. {p}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      {data.weeklyReviews.length > 0 && (
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#123C32]" /> Archived Weekly Reviews
          </h3>
          <div className="space-y-2">
            {data.weeklyReviews.map((wr) => (
              <div
                key={wr.id}
                className="p-3 rounded-xl bg-[#F5F0E5]/70 border border-[#123C32]/10 text-xs flex justify-between items-center"
              >
                <div>
                  <span className="font-semibold">
                    {wr.week_start} → {wr.week_end}
                  </span>
                  <p className="text-[#102E27]/70 mt-0.5">{wr.summary.candidAssessment}</p>
                </div>
                <Badge variant="emerald">{wr.summary.overallScore}/100</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
