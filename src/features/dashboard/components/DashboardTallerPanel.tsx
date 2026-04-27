'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import { formatCurrency } from '@/lib/utils'
import KpiCard from './KpiCard'
import DailyProgressBars from './DailyProgressBars'
import WeeklyReport from './WeeklyReport'
import ProgressBar from './ProgressBar'
import DailyEvolutionChart from './DailyEvolutionChart'
import type { DailyProgress } from '@/features/dashboard/queries'
import type { UserRole } from '@/features/auth/types'

type TallerFilter = 'M3 Car Center' | 'TLM Carabanchel' | 'Grand Prix' | 'TLM Arroyomolinos'

const FILTERS: Array<{ label: string; value: TallerFilter | null }> = [
  { label: 'Todos', value: null },
  { label: 'M3', value: 'M3 Car Center' },
  { label: 'TLM Carabanchel', value: 'TLM Carabanchel' },
  { label: 'Grand Prix', value: 'Grand Prix' },
  { label: 'TLM Arroyomolinos', value: 'TLM Arroyomolinos' },
]

export default function DashboardTallerPanel({
  initialProgress,
  currentDate,
  userRole,
  vendedorName,
  dailyTargetCount,
  weeklyTargetCount,
  weeklyCreatedCount: initialWeeklyCreatedCount,
}: {
  initialProgress: DailyProgress
  currentDate: string
  userRole: UserRole
  vendedorName?: string | null
  dailyTargetCount?: number | null
  weeklyTargetCount?: number | null
  weeklyCreatedCount?: number | null
}) {
  const [selectedTaller, setSelectedTaller] = useState<TallerFilter | null>(null)
  const [progress, setProgress] = useState<DailyProgress>(initialProgress)
  const [weeklyCreatedCount, setWeeklyCreatedCount] = useState<number | null>(initialWeeklyCreatedCount ?? null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const isVendedorView = userRole === 'vendedor'

  useEffect(() => {
    if (selectedTaller === null) {
      setProgress(initialProgress)
    }
  }, [initialProgress, selectedTaller])

  useEffect(() => {
    if (isVendedorView) return
    if (!selectedTaller) return

    const controller = new AbortController()
    setError(null)

    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/dashboard/daily-progress?date=${encodeURIComponent(currentDate)}&taller=${encodeURIComponent(
            selectedTaller
          )}&_ts=${Date.now()}`,
          { cache: 'no-store', signal: controller.signal }
        )
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data?.error || 'No se pudieron cargar las métricas del día.')
        setProgress(data as DailyProgress)
      } catch (e: any) {
        if (e?.name === 'AbortError') return
        setError(e?.message || 'No se pudieron cargar las métricas del día.')
      }
    })

    return () => controller.abort()
  }, [currentDate, isVendedorView, selectedTaller])

  const subMoney = (n: number | null) => (n != null ? `de ${formatCurrency(n)}` : undefined)
  const subCount = (n: number | null) => (n != null ? `de ${n}` : undefined)

  const weekRange = useMemo(() => {
    const [y, m, d] = currentDate.split('-').map(Number)
    const dateObj = new Date(y, m - 1, d)
    const day = dateObj.getDay()
    const diff = (day + 6) % 7
    const start = new Date(dateObj)
    start.setDate(dateObj.getDate() - diff)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    const toIso = (dt: Date) => {
      const yy = dt.getFullYear()
      const mm = String(dt.getMonth() + 1).padStart(2, '0')
      const dd = String(dt.getDate()).padStart(2, '0')
      return `${yy}-${mm}-${dd}`
    }
    return { start: toIso(start), end: toIso(end) }
  }, [currentDate])

  function handleSelect(value: TallerFilter | null) {
    setError(null)
    setSelectedTaller(value)

    if (!value) {
      setProgress(initialProgress)
      return
    }

    if (isVendedorView) return

    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/dashboard/daily-progress?date=${encodeURIComponent(currentDate)}&taller=${encodeURIComponent(
            value
          )}&_ts=${Date.now()}`,
          { cache: 'no-store' }
        )
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(data?.error || 'No se pudieron cargar las métricas del día.')
        }
        setProgress(data as DailyProgress)
      } catch (e: any) {
        setError(e?.message || 'No se pudieron cargar las métricas del día.')
      }
    })
  }

  useEffect(() => {
    if (!isVendedorView) return
    if (!vendedorName) return

    const controller = new AbortController()
    startTransition(async () => {
      try {
        const res = await fetch(
          `/api/dashboard/weekly-created-count?start=${encodeURIComponent(weekRange.start)}&end=${encodeURIComponent(
            weekRange.end
          )}&vendedor=${encodeURIComponent(vendedorName)}`,
          { signal: controller.signal }
        )
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data?.error || 'No se pudo cargar el progreso semanal.')
        setWeeklyCreatedCount(Number(data?.count ?? 0))
      } catch (e: any) {
        if (e?.name === 'AbortError') return
        setError(e?.message || 'No se pudo cargar el progreso semanal.')
      }
    })

    return () => controller.abort()
  }, [isVendedorView, vendedorName, weekRange.start, weekRange.end])

  return (
    <div className="space-y-10">
      {!isVendedorView ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-bold text-gray-900">Filtro de taller</div>
          <div className="inline-flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const isActive = f.value === selectedTaller
              return (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => handleSelect(f.value)}
                  className={`px-3 py-2 text-sm font-semibold rounded-md transition-colors ${
                    isActive
                      ? 'bg-[color:var(--primary,#d21b07)] text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {f.label}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div>
      ) : null}

      {isVendedorView ? (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
            <KpiCard label="Citas de hoy" value={String(progress.total_scheduled)} color="indigo" />
            <KpiCard label="Facturación del día" value={formatCurrency(progress.total_value)} color="emerald" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ProgressBar
              label="Progreso de la meta diaria (citas)"
              current={progress.total_scheduled}
              target={dailyTargetCount ?? null}
              formatValue={(n) => String(n)}
              color="blue"
            />
            <ProgressBar
              label="Progreso de la meta semanal (citas)"
              current={weeklyCreatedCount ?? 0}
              target={weeklyTargetCount ?? null}
              formatValue={(n) => String(n)}
              color="green"
            />
          </div>

          <WeeklyReport vendedor={vendedorName ?? null} />

          <DailyEvolutionChart startDate={weekRange.start} endDate={weekRange.end} vendedor={vendedorName ?? null} />
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
            <KpiCard
              label="Facturación del día"
              value={formatCurrency(progress.total_value)}
              sub={subMoney(progress.goal?.target_value ?? null)}
              color="emerald"
            />
            <KpiCard label="Citas de hoy" value={String(progress.total_scheduled)} color="indigo" />
          </div>

          {progress.goal ? (
            <DailyProgressBars
              totalValue={progress.total_value}
              targetValue={progress.goal.target_value ?? null}
              concludedCount={progress.concluded_count}
              targetCount={progress.goal.target_count ?? null}
            />
          ) : null}

          <WeeklyReport taller={selectedTaller} />

          <DailyEvolutionChart startDate={weekRange.start} endDate={weekRange.end} taller={selectedTaller} />
        </>
      )}

      {isPending ? (
        <div className="text-sm text-gray-500 italic">Actualizando métricas...</div>
      ) : null}
    </div>
  )
}
