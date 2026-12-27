import React, { Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileCheck2,
  GraduationCap,
  Layers,
  Target,
} from 'lucide-react';
import { AnimatedLockinIntro, LockinLogo } from '../components/brand/LockinLogo';
import { Badge, Button, Card } from '../components/ui/Primitives';

const LockinEmblem3D = React.lazy(() =>
  import('../components/brand/LockinEmblem3D').then((m) => ({ default: m.LockinEmblem3D }))
);

const CAPABILITIES = [
  {
    icon: CalendarClock,
    title: 'Adaptive AI Planning',
    desc: 'Schedules around your college timetable, sleep window, and locked sessions—and alerts you when a workload is impossible.',
  },
  {
    icon: GraduationCap,
    title: 'Academic Intelligence',
    desc: 'Tracks CIE/internal marks, syllabus completion, SGPA/CGPA What-If predictions, and actionable study hours.',
  },
  {
    icon: Briefcase,
    title: 'Career Development Hub',
    desc: 'Connects DSA problem solving, ML roadmaps, projects, hackathons, and transparent placement readiness.',
  },
  {
    icon: BarChart3,
    title: 'Honest Analytics & Best Self',
    desc: 'Measures impact-weighted execution and compares Past Self → Present Self → Potential Self with zero vanity metrics.',
  },
  {
    icon: FileCheck2,
    title: 'Weekly CEO Review',
    desc: 'Generates a 15-point candid end-of-week audit of achievements, misses, postponed tasks, and next-week priorities.',
  },
  {
    icon: Compass,
    title: 'Balanced AI Mentor',
    desc: 'Supportive when you need clarity, honest when you are procrastinating—grounded strictly in your recorded data.',
  },
];

export function LandingPage({ onEnterWorkspace }: { onEnterWorkspace: () => void }) {
  return (
    <div className="min-h-screen bg-[#F5F0E5] text-[#102E27]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#F5F0E5]/90 backdrop-blur-md border-b border-[#123C32]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <LockinLogo size="sm" theme="light" />
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm" onClick={onEnterWorkspace}>
              Open Dashboard
            </Button>
            <Button variant="primary" size="sm" onClick={onEnterWorkspace}>
              Get Started <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-14 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <AnimatedLockinIntro onSkip={onEnterWorkspace} />

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.25 }}
              className="font-editorial text-5xl sm:text-6xl lg:text-[64px] leading-[1.04] tracking-tight text-[#102E27]"
            >
              Your life, moving forward.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.4 }}
              className="text-base sm:text-lg text-[#102E27]/75 max-w-2xl leading-relaxed"
            >
              One intelligent system to understand your progress, organize your ambitions and build
              the future you&apos;re working towards.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.55 }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <Button size="lg" variant="primary" onClick={onEnterWorkspace}>
                Get Started <ArrowRight className="w-4 h-4" />
              </Button>
              <Button size="lg" variant="secondary" onClick={onEnterWorkspace}>
                Enter Workspace
              </Button>
            </motion.div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#102E27]/60">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#123C32]" /> No fabricated metrics
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#123C32]" /> Works immediately offline &
                local
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#123C32]" /> Built for daily execution
              </span>
            </div>
          </div>

          {/* Subtle 3D Centerpiece */}
          <div className="lg:col-span-5">
            <Card className="relative overflow-hidden bg-gradient-to-br from-[#E9DFC9]/60 via-[#F5F0E5] to-white border-[#123C32]/15 p-4">
              <Suspense
                fallback={
                  <div className="h-[340px] flex items-center justify-center text-xs text-[#102E27]/55">
                    Loading 3D Emblem...
                  </div>
                }
              >
                <LockinEmblem3D />
              </Suspense>
              <div className="text-center pb-2">
                <span className="text-[11px] uppercase tracking-widest text-[#123C32]/70 font-medium">
                  Past · Present · Potential
                </span>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Problem vs Solution */}
      <section className="bg-[#102E27] text-[#F5F0E5] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-3">
            <Badge variant="gold">The Problem</Badge>
            <h2 className="font-editorial text-3xl sm:text-4xl">
              Fragmented tools create busyness, not progress.
            </h2>
            <p className="text-sm text-[#E9DFC9]/80 leading-relaxed">
              Marks live in one spreadsheet, DSA in another tracker, goals in notes, and schedules
              in calendars. When everything is disconnected, it is easy to confuse easy tasks with
              high-impact execution—and realize too late that you fell behind.
            </p>
          </div>

          <div className="space-y-3">
            <Badge variant="emerald" className="bg-[#123C32] text-[#E9DFC9]">
              What LOCKIN Does Differently
            </Badge>
            <h2 className="font-editorial text-3xl sm:text-4xl">
              One connected intelligence layer that decides what matters next.
            </h2>
            <p className="text-sm text-[#E9DFC9]/80 leading-relaxed">
              An approaching exam reshapes your daily plan. A low internal score raises subject
              priority. Postponed DSA sessions trigger honest feedback in your Weekly CEO Review.
              Every module informs the others.
            </p>
          </div>
        </div>
      </section>

      {/* Key Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="max-w-2xl">
          <div className="text-xs uppercase tracking-widest text-[#B69A55] font-semibold">
            System Architecture
          </div>
          <h2 className="font-editorial text-3xl sm:text-4xl mt-1">
            Designed like a personal chief of staff.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <Card
                key={cap.title}
                className="p-5 space-y-2.5 hover:-translate-y-0.5 hover:shadow-md transition-all"
              >
                <div className="w-9 h-9 rounded-xl bg-[#123C32] text-[#B69A55] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-base">{cap.title}</h3>
                <p className="text-xs text-[#102E27]/70 leading-relaxed">{cap.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Product Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <Card dark className="p-6 sm:p-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-[#B69A55] font-semibold">
                Command Center Preview
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl mt-1">
                Clarity in the morning. Honest review at night.
              </h2>
            </div>
            <Button variant="gold" onClick={onEnterWorkspace}>
              Launch Your Workspace <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
            <div className="p-4 rounded-2xl bg-white/8 border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[#B69A55] font-semibold">
                <Target className="w-4 h-4" /> Top 3 Priorities
              </div>
              <p className="text-xs text-[#E9DFC9]/80">
                Ranked automatically by deadline proximity, goal weight, academic risk, and past
                postponements.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/8 border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[#B69A55] font-semibold">
                <Layers className="w-4 h-4" /> Plan vs. Reality
              </div>
              <p className="text-xs text-[#E9DFC9]/80">
                Live focus timer and activity logging feed directly into your weekly hours, streaks,
                and category scores.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/8 border border-white/10 space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[#B69A55] font-semibold">
                <FileCheck2 className="w-4 h-4" /> Weekly CEO Review
              </div>
              <p className="text-xs text-[#E9DFC9]/80">
                Every week ends with an evidence-backed assessment of what moved you forward and
                what slipped.
              </p>
            </div>
          </div>
        </Card>
      </section>

      {/* Footer CTA */}
      <footer className="border-t border-[#123C32]/10 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <LockinLogo size="sm" theme="light" showSubtitle />
          <Button variant="primary" size="sm" onClick={onEnterWorkspace}>
            Enter LOCKIN <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </footer>
    </div>
  );
}
