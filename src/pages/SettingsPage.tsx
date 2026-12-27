import React, { useState } from 'react';
import { Download, RotateCcw, Save } from 'lucide-react';
import { useLockin } from '../context/LockinContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { Badge, Button, Card, Input, SectionHeader, Select } from '../components/ui/Primitives';

export function SettingsPage() {
  const { data, updateProfile, updatePreferences, exportWorkspaceJson, resetWorkspace } =
    useLockin();

  const [name, setName] = useState(data?.profile.display_name ?? '');
  const [role, setRole] = useState(data?.profile.target_role ?? 'Software Engineer');
  const [targetCgpa, setTargetCgpa] = useState(data?.profile.target_cgpa ?? 9.0);
  const [dailyHours, setDailyHours] = useState(data?.preferences.daily_study_target_hours ?? 6);
  const [dsaHours, setDsaHours] = useState(data?.preferences.weekly_dsa_target_hours ?? 10);
  const [mlHours, setMlHours] = useState(data?.preferences.weekly_ml_target_hours ?? 8);
  const [saved, setSaved] = useState(false);

  if (!data) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      display_name: name.trim(),
      target_role: role,
      target_cgpa: Number(targetCgpa) || 9.0,
    });
    updatePreferences({
      daily_study_target_hours: Number(dailyHours) || 6,
      weekly_dsa_target_hours: Number(dsaHours) || 10,
      weekly_ml_target_hours: Number(mlHours) || 8,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <SectionHeader
        title="Settings & System Configuration"
        subtitle="Profile, study capacity, scoring preferences, integrations status, and data export."
      />

      <Card className="p-5">
        <form onSubmit={handleSave} className="space-y-4">
          <h3 className="text-sm font-semibold">Profile & Targets</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-[#102E27]/70">Display Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#102E27]/70">Target Role</label>
              <Select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="Software Engineer">Software Engineer</option>
                <option value="ML Engineer">ML Engineer</option>
                <option value="Full-Stack Developer">Full-Stack Developer</option>
                <option value="Research / Higher Ed">Research / Higher Ed</option>
              </Select>
            </div>
            <div>
              <label className="text-xs text-[#102E27]/70">Target CGPA</label>
              <Input
                type="number"
                step="0.1"
                value={targetCgpa}
                onChange={(e) => setTargetCgpa(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-[#102E27]/70">Daily Study Target (h)</label>
              <Input
                type="number"
                value={dailyHours}
                onChange={(e) => setDailyHours(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="text-xs text-[#102E27]/70">Weekly DSA Target (h)</label>
              <Input
                type="number"
                value={dsaHours}
                onChange={(e) => setDsaHours(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="text-xs text-[#102E27]/70">Weekly ML Target (h)</label>
              <Input
                type="number"
                value={mlHours}
                onChange={(e) => setMlHours(Number(e.target.value))}
              />
            </div>
          </div>

          <Button type="submit" size="sm">
            <Save className="w-4 h-4" /> {saved ? 'Saved!' : 'Save Configuration'}
          </Button>
        </form>
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold">Integrations & Backend Status</h3>
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F0E5]/70">
            <div>
              <div className="font-medium">Supabase Cloud Database & Auth</div>
              <div className="text-[#102E27]/60">
                {isSupabaseConfigured
                  ? 'Connected (Single-user workspace)'
                  : 'Running in Local Workspace Mode — add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env to enable cloud sync.'}
              </div>
            </div>
            <Badge variant={isSupabaseConfigured ? 'emerald' : 'warning'}>
              {isSupabaseConfigured ? 'Connected' : 'Local Mode'}
            </Badge>
          </div>

          {data.integrations.map((intg) => (
            <div
              key={intg.id}
              className="flex items-center justify-between p-3 rounded-xl bg-[#F5F0E5]/70"
            >
              <div>
                <div className="font-medium capitalize">{intg.provider.replace('_', ' ')}</div>
                <div className="text-[#102E27]/60">
                  Manual entry is active. OAuth/API sync requires external credentials.
                </div>
              </div>
              <Badge variant="neutral">Not Connected</Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Data Portability & Account</h3>
          <p className="text-xs text-[#102E27]/60">
            Export all your LOCKIN records as JSON or reset local workspace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={exportWorkspaceJson}>
            <Download className="w-4 h-4" /> Export JSON
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              if (window.confirm('Reset all local LOCKIN data?')) resetWorkspace();
            }}
          >
            <RotateCcw className="w-4 h-4" /> Reset Workspace Data
          </Button>
        </div>
      </Card>
    </div>
  );
}
