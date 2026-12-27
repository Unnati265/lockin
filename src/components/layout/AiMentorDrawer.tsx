import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, X } from 'lucide-react';
import { useLockin } from '../../context/LockinContext';
import { Button, Input } from '../ui/Primitives';

const QUICK_PROMPTS = [
  'What should I focus on right now?',
  "I don't feel like studying today.",
  'Can I finish my ML roadmap in two months?',
  'I have been postponing DSA.',
];

export function AiMentorDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, sendAiMessage, aiLoading } = useLockin();
  const [input, setInput] = useState('');

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || aiLoading) return;
    const msg = input;
    setInput('');
    await sendAiMessage(msg);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#102E27]/40 backdrop-blur-xs"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 w-full max-w-md bg-[#F5F0E5] h-full shadow-2xl border-l border-[#123C32]/15 flex flex-col"
          >
            <div className="px-5 py-4 bg-[#102E27] text-[#F5F0E5] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-[#B69A55]" />
                <div>
                  <h3 className="text-sm font-semibold">LOCKIN Personal Mentor</h3>
                  <p className="text-[11px] text-[#E9DFC9]/70">
                    Balanced · Grounded in your recorded data
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(!data?.aiMessages || data.aiMessages.length === 0) && (
                <div className="p-4 rounded-2xl bg-white/80 border border-[#123C32]/10 text-sm text-[#102E27]/80 space-y-3">
                  <p className="font-medium text-[#102E27]">
                    I am your Personal Chief of Staff & Mentor.
                  </p>
                  <p className="text-xs text-[#102E27]/70 leading-relaxed">
                    I analyze your actual tasks, study logs, academic marks, and roadmaps. Ask me
                    for priorities, honest feedback, or schedule recovery.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {QUICK_PROMPTS.map((qp) => (
                      <button
                        key={qp}
                        onClick={() => void sendAiMessage(qp)}
                        className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-[#E9DFC9]/70 hover:bg-[#E9DFC9] text-[#102E27] transition-colors cursor-pointer"
                      >
                        {qp}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {data?.aiMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#123C32] text-[#F5F0E5]'
                        : 'bg-white border border-[#123C32]/10 text-[#102E27]'
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.provider && (
                    <span className="text-[10px] text-[#102E27]/45 mt-1 px-1">
                      {m.provider === 'supabase-edge'
                        ? 'Cloud AI (Verified Context)'
                        : 'Local Intelligence Engine'}
                    </span>
                  )}
                </div>
              ))}

              {aiLoading && (
                <div className="text-xs text-[#102E27]/60 px-2">Analyzing your records...</div>
              )}
            </div>

            <form
              onSubmit={handleSend}
              className="p-3 border-t border-[#123C32]/10 bg-white/70 flex items-center gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask your mentor..."
                disabled={aiLoading}
              />
              <Button type="submit" disabled={aiLoading || !input.trim()} size="md">
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
