'use client'

interface ProgressBarProps {
  label: string
  current: number
  target: number | null
  formatValue: (n: number) => string
  color?: 'green' | 'blue'
}

export default function ProgressBar({
  label,
  current,
  target,
  formatValue,
  color = 'green',
}: ProgressBarProps) {
  if (!target || target <= 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div className="text-sm font-semibold text-slate-700">{label}</div>
          <div className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded-md">Meta no configurada</div>
        </div>
      </div>
    )
  }

  const ratio = current / target
  const percentage = Math.max(0, Math.min(100, ratio * 100))
  const isComplete = ratio >= 1

  const barClass = isComplete
    ? 'bg-emerald-500'
    : color === 'blue'
      ? 'bg-[color:var(--primary,#d21b07)]'
      : 'bg-emerald-500'

  const percentColor = isComplete
    ? 'text-emerald-700 bg-emerald-50'
    : 'text-slate-700 bg-slate-100'

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="text-sm font-semibold text-slate-700">{label}</div>
        <div className="text-xs text-slate-500">
          <span className="font-semibold text-slate-800">{formatValue(current)}</span>
          <span className="mx-1 text-slate-300">/</span>
          {formatValue(target)}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barClass}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div className={`min-w-[44px] text-right text-xs font-bold px-2 py-0.5 rounded-md ${percentColor}`}>
          {Math.round(percentage)}%
        </div>
      </div>
    </div>
  )
}
