'use client'

interface KpiCardProps {
  label: string
  value: string
  sub?: string
  color?: 'emerald' | 'indigo' | 'blue' | 'amber'
}

const colorMap = {
  emerald: {
    accent: 'border-l-emerald-500',
    label: 'text-emerald-700',
    icon: 'text-emerald-500 bg-emerald-50',
  },
  indigo: {
    accent: 'border-l-[color:var(--primary,#d21b07)]',
    label: 'text-[color:var(--primary-hover,#a91505)]',
    icon: 'text-[color:var(--primary,#d21b07)] bg-[color:var(--primary-soft,#fff1f0)]',
  },
  blue: {
    accent: 'border-l-[color:var(--primary,#d21b07)]',
    label: 'text-[color:var(--primary-hover,#a91505)]',
    icon: 'text-[color:var(--primary,#d21b07)] bg-[color:var(--primary-soft,#fff1f0)]',
  },
  amber: {
    accent: 'border-l-amber-500',
    label: 'text-amber-700',
    icon: 'text-amber-500 bg-amber-50',
  },
}

export default function KpiCard({ label, value, sub, color = 'indigo' }: KpiCardProps) {
  const c = colorMap[color]
  return (
    <div className={`rounded-xl bg-white p-4 sm:p-5 shadow-sm border border-slate-200 border-l-4 ${c.accent}`}>
      <div className={`text-[11px] sm:text-xs font-semibold uppercase tracking-wider ${c.label}`}>{label}</div>
      <div className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums leading-none">
        {value}
      </div>
      {sub ? <div className="mt-1.5 text-xs sm:text-sm text-slate-500">{sub}</div> : null}
    </div>
  )
}
