import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Compass, Sparkles } from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { computeProductivityBreakdown } from '../engines/analyticsEngine';
import { calculateCgpa } from '../engines/academicEngine';
import { computeCareerReadiness } from '../engines/careerEngine';
import { getDateOffsetISO } from '../lib/utils';
import { Badge, Card, EmptyState, ProgressBar, SectionHeader } from '../components/ui/Primitives';

export function AnalyticsPage() {
  const { data } = useLockin();

  const analytics = useMemo(() => {
    if (!data) return null;
    const breakdown = computeProductivityBreakdown(
      data.tasks,
      data.goals,
      data.activityLogs,
      data.preferences.daily_study_target_hours,
      data.preferences.scoring_weights
    );
    const cgpa = calculateCgpa(data.semesters, data.subjects, data.assessments, data.syllabusTopics);
    const readiness = computeCareerReadiness(
      data.dsaProblems,
      data.learningMilestones,
      data.skills,
      data.projects,
      data.hackathons,
      cgpa
    );

    // 7-day real hours chart
    const dailyTrend = Array.from({ length: 7 }, (_, i) => {
      const date = getDateOffsetISO(i - 6);
      const mins = data.activityLogs
        .filter((l) => l.logged_at.slice(0, 10) === date)
        .reduce((s, l) => s + l.duration_minutes, 0);
      return {
        date: date.slice(5),
        hours: Math.round((mins / 60) * 10) / 10,
      };
    });

    // Past Self (days -14 to -8) vs Present Self (days -7 to 0)
    const pastStart = getDateOffsetISO(-14);
    const pastEnd = getDateOffsetISO(-8);
    const presentStart = getDateOffsetISO(-7);

    const pastHours =
      Math.round(
        (data.activityLogs
          .filter((l) => {
            const d = l.logged_at.slice(0, 10);
            return d >= pastStart && d <= pastEnd;
          })
          .reduce((s, l) => s + l.duration_minutes, 0) /
          60) *
          10
      ) / 10;

    const presentHours =
      Math.round(
        (data.activityLogs
          .filter((l) => l.logged_at.slice(0, 10) >= presentStart)
          .reduce((s, l) => s + l.duration_minutes, 0) /
          60) *
          10
      ) / 10;

    const targetWeeklyHours = (data.preferences.daily_study_target_hours || 6) * 7;

    return {
      breakdown,
      cgpa,
      readiness,
      dailyTrend,
      pastHours,
      presentHours,
      targetWeeklyHours,
    };
  }, [data]);

  if (!data || !analytics) return null;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Productivity Analytics & Best Version of Me"
        subtitle="Transparent scoring, behavioral patterns, trajectory, and Past → Present → Potential comparison."
      />

      {!analytics.breakdown.hasData ? (
        <EmptyState
          icon={<BarChart3 className="w-5 h-5" />}
          title="No analytics data yet"
          description="Complete tasks, log study sessions, or add goals. LOCKIN never fabricates charts from empty data."
        />
      ) : (
        <>
          {/* Transparent Score & Factors */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card dark className="lg:col-span-4 p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs uppercase tracking-widest text-[#B69A55]">
                  Overall Productivity Score
                </div>
                <div className="text-5xl font-semibold font-tabular mt-2">
                  {analytics.breakdown.overallScore}%
                </div>
                <p className="text-xs text-[#E9DFC9]/75 mt-2">
                  Weighted by impact, goal alignment, time allocation, consistency, priority
                  execution, and follow-through.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
                {analytics.breakdown.behavioralInsights.length > 0 ? (
                  analytics.breakdown.behavioralInsights.map((b, i) => (
                    <div key={i} className="text-xs text-[#E9DFC9]/90 flex items-start gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-[#B69A55] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-[#E9DFC9]/70">
                    No negative behavioral patterns detected yet.
                  </div>
                )}
              </div>
            </Card>

            <Card className="lg:col-span-8 p-5 space-y-3">
              <h3 className="text-sm font-semibold">Scoring Model Breakdown</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {analytics.breakdown.factors.map((f) => (
                  <div
                    key={f.label}
                    className="p-3 rounded-xl bg-[#F5F0E5]/70 border border-[#123C32]/10 space-y-1.5"
                  >
                    <div className="flex justify-between text-xs font-medium">
                      <span>{f.label}</span>
                      <span className="font-mono">
                        {f.score}% (wt {Math.round(f.weight * 100)}%)
                      </span>
                    </div>
                    <ProgressBar value={f.score} />
                    <div className="text-[11px] text-[#102E27]/60">{f.detail}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* 7-Day Study Hours & Category Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <h3 className="text-sm font-semibold mb-4">7-Day Logged Study Hours</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#123C3215" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#102E27' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#102E27' }} />
                    <Tooltip />
                    <Bar dataKey="hours" fill="#123C32" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-semibold mb-4">Category Performance</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.breakdown.categoryScores}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#123C3215" />
                    <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#102E27' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#102E27' }} />
                    <Tooltip />
                    <Bar dataKey="score" fill="#B69A55" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Best Version of Me */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-base font-semibold flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#123C32]" /> Best Version of Me
                </h3>
                <p className="text-xs text-[#102E27]/65">
                  &quot;Am I becoming the person I said I wanted to become?&quot; — Grounded in
                  recorded evidence.
                </p>
              </div>
              <Badge variant="gold">Past → Present → Potential</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 [perspective:1000px]">
              <div className="p-4 rounded-xl bg-[#F5F0E5]/80 border border-[#123C32]/10 space-y-1.5 transition-transform duration-300 hover:-translate-y-1">
                <div className="text-xs font-semibold uppercase text-[#102E27]/60">
                  Past Self (Prior Week)
                </div>
                <div className="text-2xl font-semibold font-tabular">
                  {analytics.pastHours}h logged
                </div>
                <p className="text-xs text-[#102E27]/65">
                  Baseline weekly output from days -14 to -8.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-white border-2 border-[#123C32] space-y-1.5 shadow-sm transition-transform duration-300 hover:-translate-y-1">
                <div className="text-xs font-semibold uppercase text-[#123C32]">
                  Present Self (Last 7 Days)
                </div>
                <div className="text-2xl font-semibold font-tabular">
                  {analytics.presentHours}h logged
                </div>
                <p className="text-xs text-[#102E27]/70">
                  CGPA Est: {analytics.cgpa !== null ? analytics.cgpa.toFixed(2) : '—'} · Readiness:{' '}
                  {analytics.readiness.overallScore !== null
                    ? `${analytics.readiness.overallScore}%`
                    : '—'}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-br from-[#123C32] to-[#102E27] text-[#F5F0E5] border border-[#B69A55]/40 space-y-1.5 shadow-md transition-transform duration-300 hover:-translate-y-1">
                <div className="text-xs font-semibold uppercase text-[#B69A55]">
                  Potential Self (Declared Targets)
                </div>
                <div className="text-2xl font-semibold font-tabular">
                  {analytics.targetWeeklyHours}h / wk
                </div>
                <p className="text-xs text-[#E9DFC9]/80">
                  Target CGPA: {data.profile.target_cgpa} · Role: {data.profile.target_role}
                </p>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
