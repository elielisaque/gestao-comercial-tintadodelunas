'use client'

import { useEffect, useMemo, useState } from 'react'

type Point = { date: string; count: number }

function formatShort(dateIso: string) {
  const [y, m, d] = dateIso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')
}

function formatLabel(dateIso: string) {
  const [y, m, d] = dateIso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('es-ES')
}

export default function DailyEvolutionChart({
  startDate,
  endDate,
  taller,
  vendedor,
}: {
  startDate: string
  endDate: string
  taller?: string | null
  vendedor?: string | null
}) {
  const [series, setSeries] = useState<Point[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const url = useMemo(() => {
    const params = new URLSearchParams()
    params.set('start', startDate)
    params.set('end', endDate)
    if (taller) params.set('taller', taller)
    if (vendedor) params.set('vendedor', vendedor)
    params.set('_ts', String(Date.now()))
    return `/api/dashboard/daily-created-series?${params.toString()}`
  }, [startDate, endDate, taller, vendedor])

  useEffect(() => {
    let mounted = true
    const controller = new AbortController()

    async function load() {
      setIsLoading(true)
      setError(null)
      try {
        const res = await fetch(url, { signal: controller.signal, cache: 'no-store' })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data?.error || 'No se pudo cargar la evolución diaria.')
        if (!mounted) return
        setSeries((data?.series || []) as Point[])
      } catch (e: any) {
        if (e?.name === 'AbortError') return
        if (!mounted) return
        setError(e?.message || 'No se pudo cargar la evolución diaria.')
        setSeries([])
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
  }, [url])

  const max = useMemo(() => Math.max(1, ...series.map((p) => p.count)), [series])

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-gray-50/40 px-6 py-4">
        <div>
          <div className="text-lg font-bold text-gray-900">Evolución diaria</div>
          <div className="mt-1 text-xs font-semibold text-gray-500">
            {startDate} hasta {endDate}
          </div>
        </div>
        <div className="text-xs font-semibold text-gray-500">{taller || vendedor ? 'Filtrado' : 'General'}</div>
      </div>

      <div className="px-6 py-5">
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : null}

        <div className="mt-3 grid grid-cols-7 items-end gap-2">
          {(isLoading && series.length === 0 ? new Array(7).fill(0).map((_, i) => ({ date: `${i}`, count: 0 })) : series).map(
            (p, idx) => {
              const h = Math.round((p.count / max) * 100)
              const label = typeof p.date === 'string' && p.date.includes('-') ? formatShort(p.date) : '—'
              const title =
                typeof p.date === 'string' && p.date.includes('-')
                  ? `${formatLabel(p.date)}: ${p.count}`
                  : `Día ${idx + 1}`
              return (
                <div key={p.date} className="flex flex-col items-center gap-2">
                  <div className="w-full">
                    <div
                      title={title}
                      className={`h-24 w-full rounded-lg bg-slate-100 flex items-end overflow-hidden`}
                    >
                      <div
                        className="w-full rounded-lg bg-[color:var(--primary,#d21b07)]"
                        style={{ height: `${Math.max(6, h)}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-[11px] font-bold text-gray-600">{label}</div>
                </div>
              )
            }
          )}
        </div>

        <div className="mt-4 flex items-center justify-between text-xs font-semibold text-gray-500">
          <div>Total de la semana</div>
          <div className="tabular-nums">{series.reduce((acc, p) => acc + p.count, 0)}</div>
        </div>
      </div>
    </div>
  )
}
