import { useMemo, useState } from 'react';
import { Modal, Input, Badge } from '../ui/Primitives';
import { useLockin } from '../../context/LockinContext';
import type { NavRoute } from './AppShell';

export function GlobalSearchModal({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: NavRoute) => void;
}) {
  const { data } = useLockin();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    if (!data || !query.trim()) return [];
    const q = query.toLowerCase();
    const hits: { id: string; type: string; title: string; subtitle: string; route: NavRoute }[] = [];

    for (const t of data.tasks) {
      if (t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)) {
        hits.push({ id: t.id, type: 'Task', title: t.title, subtitle: `${t.category} · ${t.status}`, route: 'my-day' });
      }
    }
    for (const g of data.goals) {
      if (g.title.toLowerCase().includes(q)) {
        hits.push({ id: g.id, type: 'Goal', title: g.title, subtitle: `${g.horizon}-term · ${g.status}`, route: 'goals' });
      }
    }
    for (const p of data.projects) {
      if (p.name.toLowerCase().includes(q) || p.tech_stack.join(' ').toLowerCase().includes(q)) {
        hits.push({ id: p.id, type: 'Project', title: p.name, subtitle: p.status, route: 'career' });
      }
    }
    for (const d of data.dsaProblems) {
      if (d.problem_name.toLowerCase().includes(q) || d.topic.toLowerCase().includes(q)) {
        hits.push({ id: d.id, type: 'DSA', title: d.problem_name, subtitle: `${d.topic} · ${d.difficulty}`, route: 'career' });
      }
    }
    for (const j of data.journalEntries) {
      if (j.content.toLowerCase().includes(q)) {
        hits.push({ id: j.id, type: 'Journal', title: j.content.slice(0, 60), subtitle: j.entry_date, route: 'journal' });
      }
    }
    return hits.slice(0, 15);
  }, [data, query]);

  return (
    <Modal open={open} onClose={onClose} title="Search Workspace">
      <Input
        placeholder="Search tasks, goals, projects, DSA, journal..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoFocus
      />
      <div className="mt-4 space-y-2 max-h-80 overflow-y-auto">
        {query.trim() && results.length === 0 && (
          <p className="text-sm text-[#102E27]/60 text-center py-6">No matching records found.</p>
        )}
        {results.map((r) => (
          <button
            key={`${r.type}-${r.id}`}
            onClick={() => {
              onNavigate(r.route);
              onClose();
            }}
            className="w-full text-left flex items-center justify-between p-3 rounded-xl bg-white/70 hover:bg-white border border-[#123C32]/10 transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-medium text-[#102E27]">{r.title}</div>
              <div className="text-xs text-[#102E27]/60">{r.subtitle}</div>
            </div>
            <Badge variant="emerald">{r.type}</Badge>
          </button>
        ))}
      </div>
    </Modal>
  );
}
