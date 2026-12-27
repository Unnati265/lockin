import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../../lib/utils';

export type LogoTheme = 'dark' | 'light' | 'mono-dark' | 'mono-light';

interface SymbolProps {
  size?: number;
  theme?: LogoTheme;
  className?: string;
}

export function LockinSymbol({ size = 32, theme = 'dark', className }: SymbolProps) {
  const primaryFill =
    theme === 'dark'
      ? '#E9DFC9'
      : theme === 'light'
      ? '#123C32'
      : theme === 'mono-dark'
      ? '#F5F0E5'
      : '#102E27';

  const accentFill =
    theme === 'dark' || theme === 'light'
      ? '#B69A55'
      : theme === 'mono-dark'
      ? '#F5F0E5'
      : '#102E27';

  const bgFill = theme === 'dark' ? '#123C32' : theme === 'light' ? '#F5F0E5' : 'transparent';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-label="LOCKIN symbol"
    >
      {bgFill !== 'transparent' && (
        <rect
          width="64"
          height="64"
          rx="16"
          fill={bgFill}
          stroke={theme === 'light' ? '#123C32' : 'none'}
          strokeOpacity={0.14}
          strokeWidth={1.5}
        />
      )}
      {/* Interlocking foundation + upward trajectory */}
      <path
        d="M18 44V20L32 12L46 20V30L32 22L24 26.6V40.5L32 45L46 37V44L32 52L18 44Z"
        fill={primaryFill}
      />
      {/* Forward momentum vector */}
      <path d="M32 22L46 14V23L32 31V22Z" fill={accentFill} />
      <circle cx="46" cy="14" r="3" fill={accentFill} />
    </svg>
  );
}

export function LockinLogo({
  size = 'md',
  theme = 'dark',
  showSubtitle = false,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  theme?: LogoTheme;
  showSubtitle?: boolean;
  className?: string;
}) {
  const iconPx = size === 'sm' ? 28 : size === 'lg' ? 42 : 34;
  const textCls =
    size === 'sm'
      ? 'text-sm tracking-[0.18em]'
      : size === 'lg'
      ? 'text-xl tracking-[0.22em]'
      : 'text-base tracking-[0.2em]';
  const wordColor =
    theme === 'dark' || theme === 'mono-dark' ? 'text-[#F5F0E5]' : 'text-[#102E27]';
  const subColor =
    theme === 'dark' || theme === 'mono-dark' ? 'text-[#E9DFC9]/65' : 'text-[#102E27]/60';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <LockinSymbol size={iconPx} theme={theme} />
      <div className="leading-none">
        <div className={cn('font-semibold uppercase', textCls, wordColor)}>LOCKIN</div>
        {showSubtitle && (
          <div className={cn('text-[10px] tracking-wide mt-1', subColor)}>
            Personal Operating System
          </div>
        )}
      </div>
    </div>
  );
}

export function AnimatedLockinIntro({
  onSkip,
  tagline = 'Your life, moving forward.',
}: {
  onSkip?: () => void;
  tagline?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [skipped, setSkipped] = useState(false);

  const instant = Boolean(prefersReduced || skipped);

  return (
    <div className="inline-flex flex-col items-start gap-3">
      <div className="flex items-center gap-4">
        {/* Separate geometric elements aligning into final LOCKIN mark */}
        <svg
          width="56"
          height="56"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0"
        >
          <motion.rect
            width="64"
            height="64"
            rx="16"
            fill="#123C32"
            initial={instant ? false : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.path
            d="M18 44V20L32 12L46 20V30L32 22L24 26.6V40.5L32 45L46 37V44L32 52L18 44Z"
            fill="#E9DFC9"
            initial={instant ? false : { opacity: 0, x: -10, y: 10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.6, delay: instant ? 0 : 0.15, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.path
            d="M32 22L46 14V23L32 31V22Z"
            fill="#B69A55"
            initial={instant ? false : { opacity: 0, x: 10, y: -10 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.6, delay: instant ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.circle
            cx="46"
            cy="14"
            r="3"
            fill="#B69A55"
            initial={instant ? false : { scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, delay: instant ? 0 : 0.55 }}
          />
        </svg>

        <div className="relative overflow-hidden">
          <motion.div
            initial={instant ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: instant ? 0 : 0.45 }}
            className="text-2xl sm:text-3xl font-semibold tracking-[0.24em] text-[#102E27]"
          >
            LOCKIN
          </motion.div>

          {/* Subtle gold highlight sweep */}
          {!instant && (
            <motion.div
              initial={{ x: '-110%' }}
              animate={{ x: '130%' }}
              transition={{ duration: 0.9, delay: 0.7, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-y-0 w-12 bg-gradient-to-r from-transparent via-[#B69A55]/45 to-transparent"
            />
          )}

          <motion.div
            initial={instant ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: instant ? 0 : 0.85 }}
            className="text-xs sm:text-sm text-[#123C32] font-medium tracking-wide mt-0.5"
          >
            {tagline}
          </motion.div>
        </div>
      </div>

      {onSkip && !skipped && !prefersReduced && (
        <button
          type="button"
          onClick={() => {
            setSkipped(true);
            onSkip();
          }}
          className="text-[11px] text-[#102E27]/50 hover:text-[#102E27] underline underline-offset-2 cursor-pointer"
        >
          Skip intro
        </button>
      )}
    </div>
  );
}
