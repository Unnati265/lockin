import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { getTodayISO } from '../lib/utils';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SectionHeader,
  Select,
  Textarea,
} from '../components/ui/Primitives';

export function JournalPage() {
  const { data, addJournalEntry } = useLockin();
  const [category, setCategory] = useState('Reflection');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState(4);
  const [filterCat, setFilterCat] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.journalEntries.filter((j) => {
      if (filterCat !== 'All' && j.category !== filterCat) return false;
      if (search.trim() && !j.content.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [data, filterCat, search]);

  if (!data) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    addJournalEntry({
      entry_date: getTodayISO(),
      category,
      content: content.trim(),
      mood,
      tags: [],
    });
    setContent('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Journal & Daily Check-Ins"
        subtitle="Honest reflection, obstacle tracking, and searchable history."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 p-5 h-fit">
          <h3 className="text-sm font-semibold mb-3">New Journal Entry</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="Reflection">Reflection</option>
                <option value="Learning">Learning</option>
                <option value="Obstacle">Obstacle</option>
                <option value="Win">Win</option>
              </Select>
              <Select value={mood} onChange={(e) => setMood(Number(e.target.value))}>
                <option value={5}>Energy 5/5</option>
                <option value={4}>Energy 4/5</option>
                <option value={3}>Energy 3/5</option>
                <option value={2}>Energy 2/5</option>
                <option value={1}>Energy 1/5</option>
              </Select>
            </div>
            <Textarea
              rows={5}
              placeholder="What happened today? What worked, what failed, and what changes tomorrow?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
            <Button type="submit" className="w-full">
              Save Entry
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#102E27]/45" />
              <Input
                className="pl-9"
                placeholder="Search journal history..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              className="w-40"
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Reflection">Reflection</option>
              <option value="Learning">Learning</option>
              <option value="Obstacle">Obstacle</option>
              <option value="Win">Win</option>
            </Select>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-5 h-5" />}
              title="No journal entries yet"
              description="Record your reflections, wins, and blockers to spot long-term patterns."
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((entry) => (
                <Card key={entry.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="emerald">{entry.category}</Badge>
                      <span className="text-xs font-mono text-[#102E27]/60">
                        {entry.entry_date}
                      </span>
                    </div>
                    {entry.mood && (
                      <span className="text-xs text-[#102E27]/60">Energy {entry.mood}/5</span>
                    )}
                  </div>
                  <p className="text-sm whitespace-pre-line leading-relaxed">{entry.content}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
