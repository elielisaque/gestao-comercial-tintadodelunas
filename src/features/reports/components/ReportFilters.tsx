'use client'

import { useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

function toIsoDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function startOfWeekMonday(d: Date) {
  const copy = new Date(d)
  const jsDay = copy.getDay()
  const diff = jsDay === 0 ? -6 : 1 - jsDay
  copy.setDate(copy.getDate() + diff)
  return copy
}

function endOfWeekSunday(d: Date) {
  const start = startOfWeekMonday(d)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  return end
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0)
}

export default function ReportFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const initialStart = searchParams.get('start') || ''
  const initialEnd = searchParams.get('end') || ''

  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(initialEnd)

  const ranges = useMemo(() => {
    const now = new Date()

    const thisWeekStart = startOfWeekMonday(now)
    const thisWeekEnd = endOfWeekSunday(now)

    const thisMonthStart = startOfMonth(now)
    const thisMonthEnd = endOfMonth(now)

    const prevMonthRef = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const prevMonthStart = startOfMonth(prevMonthRef)
    const prevMonthEnd = endOfMonth(prevMonthRef)

    return {
      thisWeek: { start: toIsoDate(thisWeekStart), end: toIsoDate(thisWeekEnd) },
      thisMonth: { start: toIsoDate(thisMonthStart), end: toIsoDate(thisMonthEnd) },
      prevMonth: { start: toIsoDate(prevMonthStart), end: toIsoDate(prevMonthEnd) },
    }
  }, [])

  function applyRange(range: { start: string; end: string }) {
    setStart(range.start)
    setEnd(range.end)
  }

  function generate() {
    const params = new URLSearchParams()
    if (start) params.set('start', start)
    if (end) params.set('end', end)
    router.push(`/reports?${params.toString()}`)
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => applyRange(ranges.thisWeek)}
          className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-100"
        >
          Esta semana
        </button>
        <button
          type="button"
          onClick={() => applyRange(ranges.thisMonth)}
          className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-100"
        >
          Este mes
        </button>
        <button
          type="button"
          onClick={() => applyRange(ranges.prevMonth)}
          className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-100"
        >
          Mes anterior
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="block text-sm font-semibold text-gray-700">Fecha inicio</label>
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-[color:var(--primary,#d21b07)]"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700">Fecha fin</label>
          <input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-[color:var(--primary,#d21b07)]"
          />
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={generate}
            className="w-full rounded-md bg-[color:var(--primary,#d21b07)] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[color:var(--primary-hover,#a91505)]"
          >
            Generar informe
          </button>
        </div>
      </div>
    </div>
  )
}
