'use client'

import ProgressBar from './ProgressBar'
import { formatCurrency } from '@/lib/utils'

interface DailyProgressBarsProps {
  totalValue: number
  targetValue: number | null
  concludedCount: number
  targetCount: number | null
}

export default function DailyProgressBars({
  totalValue,
  targetValue,
  concludedCount,
  targetCount,
}: DailyProgressBarsProps) {
  const formatInt = (n: number) => n.toLocaleString('es-ES')

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <ProgressBar
        label="Progreso de facturación"
        current={totalValue}
        target={targetValue}
        formatValue={formatCurrency}
        color="green"
      />
      <ProgressBar
        label="Progreso de citas"
        current={concludedCount}
        target={targetCount}
        formatValue={formatInt}
        color="blue"
      />
    </div>
  )
}
