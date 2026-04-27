'use client'

import type { AppointmentCalendarItem } from './types'
import { getLocalDateTimePartsInTimeZone } from '@/lib/dateRange'

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function addDays(dateIso: string, days: number) {
  const [y, m, d] = dateIso.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + days)
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`
}

function weekdayLabel(dateIso: string) {
  const [y, m, d] = dateIso.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  return dt.toLocaleDateString('es-ES', { weekday: 'short', day: '2-digit', month: '2-digit' })
}

function splitLocalDateTime(value: string): { date: string; time: string } | null {
  return getLocalDateTimePartsInTimeZone(value, 'Europe/Madrid')
}

function slotHour(time: string) {
  return time.slice(0, 2) + ':00'
}

function makeKey(date: string, hour: string) {
  return `${date}T${hour}`
}

export default function CalendarView({
  weekStartDate,
  appointments,
  onSelectDate,
  onSlotClick,
  selectedDate,
}: {
  weekStartDate: string
  appointments: AppointmentCalendarItem[]
  selectedDate?: string
  onSelectDate?: (date: string) => void
  onSlotClick?: (at: string) => void
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStartDate, i))
  const hours = Array.from({ length: 11 }, (_, i) => `${pad2(9 + i)}:00`)

  const map = new Map<string, AppointmentCalendarItem[]>()
  const dayCounts = new Map<string, number>()
  for (const a of appointments) {
    const parts = splitLocalDateTime(a.scheduled_at)
    if (!parts) continue
    dayCounts.set(parts.date, (dayCounts.get(parts.date) || 0) + 1)
    const key = makeKey(parts.date, slotHour(parts.time))
    const prev = map.get(key)
    if (prev) {
      prev.push(a)
    } else {
      map.set(key, [a])
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="grid grid-cols-[80px_repeat(7,minmax(0,1fr))] border-b border-slate-200">
        <div className="px-3 py-3 text-xs font-bold uppercase tracking-wide text-slate-400">Hora</div>
        {days.map((d) => {
          const isSelected = selectedDate === d
          const count = dayCounts.get(d) || 0
          return (
            <button
              key={d}
              type="button"
              onClick={() => onSelectDate?.(d)}
              className={`px-2 py-3 text-left text-xs font-bold uppercase tracking-wide ${
                isSelected
                  ? 'bg-[color:var(--primary-soft,#EEF2FF)] text-[color:var(--primary,#4338CA)]'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span>{weekdayLabel(d)}</span>
                {count > 0 ? (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-600">
                    {count}
                  </span>
                ) : null}
              </div>
            </button>
          )
        })}
      </div>

      <div className="divide-y divide-slate-100">
        {hours.map((h) => (
          <div key={h} className="grid grid-cols-[80px_repeat(7,minmax(0,1fr))]">
            <div className="px-3 py-3 text-xs font-semibold text-slate-500 tabular-nums">{h}</div>
            {days.map((d) => {
              const items = map.get(makeKey(d, h)) || []
              const occupied = items.length > 0
              const first = items[0]
              const status = first?.status ?? null
              const label = occupied ? `${first?.vehicle || '—'} · ${first?.customer_name || '—'}` : 'LIBRE'

              const cls = occupied
                ? status === 'cancelada' || status === 'no_show'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : status === 'concluida'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-slate-50 text-slate-800 border-slate-200'
                : 'bg-white text-slate-400 border-slate-100'

              return (
                <div key={d + h} className="p-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDate?.(d)
                      onSlotClick?.(`${d}T${h}`)
                    }}
                    className={`w-full min-h-12 rounded-lg border px-2 py-2 text-left text-xs font-semibold ${cls} hover:brightness-[0.98]`}
                  >
                    <div className="truncate">{label}</div>
                    {occupied && items.length > 1 ? (
                      <div className="mt-1 truncate text-[10px] font-extrabold uppercase tracking-wide opacity-70">
                        +{items.length - 1} cita{items.length - 1 === 1 ? '' : 's'}
                      </div>
                    ) : occupied ? (
                      <div className="mt-1 truncate text-[10px] font-bold uppercase tracking-wide opacity-70">
                        {String(status || 'agendada').replace('_', ' ')}
                      </div>
                    ) : (
                      <div className="mt-1 truncate text-[10px] font-extrabold uppercase tracking-wide opacity-60">Añadir</div>
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
