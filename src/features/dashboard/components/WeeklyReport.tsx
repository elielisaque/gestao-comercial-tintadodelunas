'use client'

import { useEffect, useMemo, useState } from 'react'
import KpiCard from './KpiCard'
import { formatCurrency } from '@/lib/utils'

type Preset = 'this_week' | 'last_week' | 'custom'

interface WeeklyMetrics {
  total_created: number
  total_revenue: number
}

function toIsoDate(d: Date) {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfWeekMonday(date: Date) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = (day + 6) % 7
  d.setDate(d.getDate() - diff)
  d.setHours(0, 0, 0, 0)
  return d
}

function endOfWeekSunday(date: Date) {
  const start = startOfWeekMonday(date)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(0, 0, 0, 0)
  return end
}

export default function WeeklyReport({ taller, vendedor }: { taller?: string | null; vendedor?: string | null }) {
  const today = useMemo(() => new Date(), [])
  const [preset, setPreset] = useState<Preset>('this_week')

  const defaultThisWeek = useMemo(() => {
    const start = startOfWeekMonday(today)
    const end = endOfWeekSunday(today)
    return { start: toIsoDate(start), end: toIsoDate(end) }
  }, [today])

  const defaultLastWeek = useMemo(() => {
    const start = startOfWeekMonday(today)
    start.setDate(start.getDate() - 7)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    return { start: toIsoDate(start), end: toIsoDate(end) }
  }, [today])

  const [customStart, setCustomStart] = useState(defaultThisWeek.start)
  const [customEnd, setCustomEnd] = useState(defaultThisWeek.end)

  const range = useMemo(() => {
    if (preset === 'this_week') return defaultThisWeek
    if (preset === 'last_week') return defaultLastWeek
    return { start: customStart, end: customEnd }
  }, [preset, defaultThisWeek, defaultLastWeek, customStart, customEnd])

  const [metrics, setMetrics] = useState<WeeklyMetrics | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let mounted = true

    const tallerParam = taller ? `&taller=${encodeURIComponent(taller)}` : ''
    const vendedorParam = vendedor ? `&vendedor=${encodeURIComponent(vendedor)}` : ''
    const baseUrl = `/api/dashboard/weekly-metrics?start=${range.start}&end=${range.end}${tallerParam}${vendedorParam}`

    async function load() {
      setIsLoading(true)
      setError(null)
      try {
        const res = await fetch(`${baseUrl}&_ts=${Date.now()}`, { signal: controller.signal, cache: 'no-store' })
        const body = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(body?.error || 'No se pudo cargar el informe semanal.')
        if (!mounted) return
        setMetrics(body as WeeklyMetrics)
      } catch (e: any) {
        if (e?.name === 'AbortError') return
        if (!mounted) return
        setError(e?.message || 'No se pudo cargar el informe semanal.')
        setMetrics(null)
      } finally {
        if (!mounted) return
        setIsLoading(false)
      }
    }

    load()
    const id = window.setInterval(load, 30000)

    return () => {
      mounted = false
      controller.abort()
      window.clearInterval(id)
    }
  }, [range.start, range.end, taller, vendedor])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="text-xl font-bold text-gray-900">Informe semanal</div>
          <div className="mt-1 text-sm text-gray-600">
            {range.start} hasta {range.end}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <div className="inline-flex rounded-lg border border-gray-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setPreset('this_week')}
              className={`px-3 py-2 text-sm font-semibold rounded-md transition-colors ${
                preset === 'this_week'
                  ? 'bg-[color:var(--primary,#d21b07)] text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Esta semana
            </button>
            <button
              type="button"
              onClick={() => setPreset('last_week')}
              className={`px-3 py-2 text-sm font-semibold rounded-md transition-colors ${
                preset === 'last_week'
                  ? 'bg-[color:var(--primary,#d21b07)] text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Semana pasada
            </button>
            <button
              type="button"
              onClick={() => setPreset('custom')}
              className={`px-3 py-2 text-sm font-semibold rounded-md transition-colors ${
                preset === 'custom'
                  ? 'bg-[color:var(--primary,#d21b07)] text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              Personalizado
            </button>
          </div>

          {preset === 'custom' ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#d21b07)] outline-none text-sm"
              />
              <span className="text-sm text-gray-500">hasta</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#d21b07)] outline-none text-sm"
              />
            </div>
          ) : null}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
        <KpiCard label="Citas creadas" value={isLoading ? '—' : String(metrics?.total_created ?? 0)} color="indigo" />
        <KpiCard label="Facturación" value={isLoading ? '—' : formatCurrency(metrics?.total_revenue ?? 0)} color="emerald" />
      </div>
    </div>
  )
}
