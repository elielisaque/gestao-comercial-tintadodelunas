'use client'

import ProgressBar from '@/features/dashboard/components/ProgressBar'

export default function MyGoalProgress({
  dailyCurrent,
  dailyTarget,
  weeklyCurrent,
  weeklyTarget,
}: {
  dailyCurrent: number
  dailyTarget: number | null
  weeklyCurrent: number
  weeklyTarget: number | null
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ProgressBar
        label="Progreso de la meta diaria (citas)"
        current={dailyCurrent}
        target={dailyTarget}
        formatValue={(n) => String(n)}
        color="blue"
      />
      <ProgressBar
        label="Progreso de la meta semanal (citas)"
        current={weeklyCurrent}
        target={weeklyTarget}
        formatValue={(n) => String(n)}
        color="green"
      />
    </div>
  )
}
