'use client';

import { TIER_LABELS_TR, type Tier } from '@ydsplus/shared';
import { useAuth } from '@/lib/auth';

export function TierBadge({ tier }: { tier: Tier }) {
  const style =
    tier === 'plus'
      ? 'bg-gold/15 text-[#8a6700] ring-gold/40'
      : tier === 'premium'
        ? 'bg-teal/25 text-[#0b6b58] ring-teal/60'
        : 'bg-primary-50 text-primary-700 ring-primary-200';
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ring-1 ${style}`}>
      {TIER_LABELS_TR[tier]}
    </span>
  );
}

/** Günlük hedef halkası: tamamlanan / hedef */
export function GoalRing({ value, goal, label }: { value: number; goal: number; label: string }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, goal > 0 ? value / goal : 0);
  return (
    <div className="flex flex-col items-center">
      <svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label={`${label}: ${value}/${goal}`}>
        <circle cx="56" cy="56" r={r} fill="none" stroke="#E7F0FD" strokeWidth="10" />
        <circle
          cx="56"
          cy="56"
          r={r}
          fill="none"
          stroke={pct >= 1 ? '#22C55E' : '#116EEE'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          transform="rotate(-90 56 56)"
          style={{ transition: 'stroke-dashoffset .4s' }}
        />
        <text x="56" y="54" textAnchor="middle" className="fill-current font-heading text-2xl font-extrabold">
          {value}
        </text>
        <text x="56" y="74" textAnchor="middle" className="fill-current text-xs opacity-60">
          / {goal}
        </text>
      </svg>
      <span className="mt-1 text-sm font-medium opacity-70">{label}</span>
    </div>
  );
}

/**
 * Reklam alanı — yalnızca API ads_enabled=true dediğinde gösterilir.
 * Premium/hediye kullanıcısında reklam betiği hiç yüklenmez. Gerçek AdSense birimi yayında eklenecek.
 */
export function AdSlot({ className = '' }: { className?: string }) {
  const { entitlement } = useAuth();
  if (!entitlement?.ads_enabled) return null;
  return (
    <div
      className={`flex h-20 items-center justify-center rounded-card border border-dashed border-primary-300 text-xs text-ink/50 ${className}`}
    >
      Reklam alanı (AdSense) · Premium ile reklamsız
    </div>
  );
}
