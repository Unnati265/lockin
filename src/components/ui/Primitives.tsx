import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

export function Card({
  children,
  className,
  dark = false,
}: {
  children: React.ReactNode;
  className?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border transition-colors',
        dark
          ? 'bg-[#123C32] border-[#1E5346] text-[#F5F0E5]'
          : 'bg-white/85 border-[#123C32]/10 text-[#102E27] shadow-[0_1px_3px_rgba(16,46,39,0.04)]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#102E27]">{title}</h2>
        {subtitle && <p className="text-sm text-[#102E27]/65 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function Badge({
  children,
  variant = 'neutral',
  className,
}: {
  children: React.ReactNode;
  variant?: 'neutral' | 'emerald' | 'gold' | 'warning' | 'danger' | 'dark';
  className?: string;
}) {
  const styles: Record<string, string> = {
    neutral: 'bg-[#E9DFC9]/70 text-[#102E27]',
    emerald: 'bg-[#123C32]/10 text-[#123C32]',
    gold: 'bg-[#B69A55]/20 text-[#7A6228]',
    warning: 'bg-amber-100 text-amber-900',
    danger: 'bg-rose-100 text-rose-900',
    dark: 'bg-[#102E27] text-[#F5F0E5]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants: Record<string, string> = {
    primary: 'bg-[#123C32] text-[#F5F0E5] hover:bg-[#102E27]',
    secondary: 'bg-[#E9DFC9] text-[#102E27] hover:bg-[#dfd2b6]',
    ghost: 'bg-transparent text-[#102E27] hover:bg-[#123C32]/8',
    danger: 'bg-rose-700 text-white hover:bg-rose-800',
    gold: 'bg-[#B69A55] text-[#102E27] hover:bg-[#a68a46] font-semibold',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2 text-sm rounded-xl',
    lg: 'px-5 py-2.5 text-sm rounded-xl',
  };
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        'w-full rounded-xl border border-[#123C32]/15 bg-[#F5F0E5]/60 px-3 py-2 text-sm text-[#102E27] placeholder:text-[#102E27]/40 focus:border-[#123C32] focus:bg-white focus:outline-none transition-colors',
        className
      )}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        'w-full rounded-xl border border-[#123C32]/15 bg-[#F5F0E5]/60 px-3 py-2 text-sm text-[#102E27] focus:border-[#123C32] focus:bg-white focus:outline-none transition-colors',
        className
      )}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        'w-full rounded-xl border border-[#123C32]/15 bg-[#F5F0E5]/60 px-3 py-2 text-sm text-[#102E27] placeholder:text-[#102E27]/40 focus:border-[#123C32] focus:bg-white focus:outline-none transition-colors',
        className
      )}
    />
  );
}

export function ProgressBar({
  value,
  max = 100,
  color = 'emerald',
  className,
}: {
  value: number;
  max?: number;
  color?: 'emerald' | 'gold' | 'amber';
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const barColor =
    color === 'gold'
      ? 'bg-[#B69A55]'
      : color === 'amber'
      ? 'bg-amber-600'
      : 'bg-[#123C32]';
  return (
    <div className={cn('h-2 w-full rounded-full bg-[#123C32]/10 overflow-hidden', className)}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className={cn('h-full rounded-full', barColor)}
      />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-2xl border border-dashed border-[#123C32]/20 bg-[#F5F0E5]/40">
      <div className="w-11 h-11 rounded-xl bg-[#123C32]/10 text-[#123C32] flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#102E27]">{title}</h3>
      <p className="text-sm text-[#102E27]/65 max-w-md mt-1 mb-4">{description}</p>
      {action}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#102E27]/50 backdrop-blur-xs p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-lg rounded-2xl bg-[#F5F0E5] border border-[#123C32]/15 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#123C32]/10 bg-white/60">
          <h3 className="text-base font-semibold text-[#102E27]">{title}</h3>
          <button
            onClick={onClose}
            className="text-sm text-[#102E27]/60 hover:text-[#102E27] px-2 py-1 rounded-lg cursor-pointer"
          >
            Esc
          </button>
        </div>
        <div className="p-5 max-h-[80vh] overflow-y-auto">{children}</div>
      </motion.div>
    </div>
  );
}
