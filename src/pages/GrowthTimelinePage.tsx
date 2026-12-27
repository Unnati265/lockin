import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Gift, Plus, Sparkles } from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { Badge, Button, Card, EmptyState, Input, SectionHeader } from '../components/ui/Primitives';

export function GrowthTimelinePage() {
  const { data, addAchievementReward, toggleAchievementUnlocked } = useLockin();
  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardText, setRewardText] = useState('');

  const timelineEvents = useMemo(() => {
    if (!data) return [];
    const items: { date: string; kind: string; title: string; detail: string }[] = [];

    for (const p of data.projects) {
      items.push({
        date: (p.start_date ?? p.created_at).slice(0, 10),
        kind: 'Project',
        title: p.name,
        detail: `Status: ${p.status}`,
      });
    }
    for (const h of data.hackathons) {
      items.push({
        date: (h.event_date ?? 'Recent').slice(0, 10),
        kind: 'Hackathon',
        title: h.name,
        detail: `${h.status}${h.result ? ` · ${h.result}` : ''}`,
      });
    }
    for (const g of data.goals.filter((x) => x.status === 'completed')) {
      items.push({
        date: g.created_at.slice(0, 10),
        kind: 'Goal Achieved',
        title: g.title,
        detail: `${g.hours_invested}h invested`,
      });
    }
    for (const a of data.achievements.filter((x) => x.unlocked)) {
      items.push({
        date: (a.unlocked_at ?? '').slice(0, 10),
        kind: 'Milestone',
        title: a.title,
        detail: a.description,
      });
    }

    return items.sort((a, b) => b.date.localeCompare(a.date));
  }, [data]);

  if (!data) return null;

  const handleAddReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewardTitle.trim()) return;
    addAchievementReward({
      title: rewardTitle.trim(),
      description: 'Custom milestone reward',
      kind: 'reward',
      reward_text: rewardText.trim() || 'Celebrate guilt-free!',
    });
    setRewardTitle('');
    setRewardText('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Growth Timeline, Achievements & Rewards"
        subtitle="Your long-term trajectory across projects, hackathons, milestones, and earned rewards."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chronological Timeline */}
        <Card className="lg:col-span-7 p-5 space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#B69A55]" /> Long-Term Growth Timeline
          </h3>

          {timelineEvents.length === 0 ? (
            <EmptyState
              icon={<Award className="w-5 h-5" />}
              title="Your growth timeline is ready"
              description="As you ship projects, compete in hackathons, and unlock milestones, your chronological journey will build here."
            />
          ) : (
            <div className="relative pl-5 border-l-2 border-[#123C32]/20 space-y-4">
              {timelineEvents.map((ev, i) => (
                <div key={i} className="relative">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#123C32] absolute -left-[26px] top-1.5" />
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[#102E27]/60">{ev.date}</span>
                    <Badge variant="emerald">{ev.kind}</Badge>
                  </div>
                  <div className="text-sm font-semibold mt-0.5">{ev.title}</div>
                  <div className="text-xs text-[#102E27]/70">{ev.detail}</div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Achievements & Real-World Rewards */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Award className="w-4 h-4 text-[#123C32]" /> Digital Achievements
            </h3>
            <div className="space-y-2.5">
              {data.achievements
                .filter((a) => a.kind === 'digital')
                .map((a) => (
                  <div
                    key={a.id}
                    className={`p-3.5 rounded-xl border transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md ${
                      a.unlocked
                        ? 'bg-gradient-to-br from-[#123C32] to-[#102E27] text-[#F5F0E5] border-[#B69A55]/50 shadow-sm'
                        : 'bg-[#F5F0E5]/70 border-[#123C32]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{a.title}</span>
                      {a.unlocked ? (
                        <CheckCircle2 className="w-4 h-4 text-[#B69A55]" />
                      ) : (
                        <Badge variant="neutral">Locked</Badge>
                      )}
                    </div>
                    <p
                      className={`text-xs mt-0.5 ${
                        a.unlocked ? 'text-[#E9DFC9]/80' : 'text-[#102E27]/65'
                      }`}
                    >
                      {a.description}
                    </p>
                  </div>
                ))}
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#B69A55]" /> Real-World Reward Vault
            </h3>
            <form onSubmit={handleAddReward} className="space-y-2">
              <Input
                placeholder="Milestone condition (e.g., Deploy 2nd Full-Stack App)"
                value={rewardTitle}
                onChange={(e) => setRewardTitle(e.target.value)}
                required
              />
              <div className="flex gap-2">
                <Input
                  placeholder="Reward (e.g., Movie night / Day trip)"
                  value={rewardText}
                  onChange={(e) => setRewardText(e.target.value)}
                />
                <Button type="submit" size="sm">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </form>

            <div className="space-y-2 pt-1">
              {data.achievements
                .filter((a) => a.kind === 'reward')
                .map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-white border border-[#123C32]/10 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-semibold">{r.title}</div>
                      <div className="text-xs text-[#123C32]">Reward: {r.reward_text}</div>
                    </div>
                    <Button
                      size="sm"
                      variant={r.unlocked ? 'gold' : 'secondary'}
                      onClick={() => toggleAchievementUnlocked(r.id)}
                    >
                      {r.unlocked ? 'Claimed' : 'Claim'}
                    </Button>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
