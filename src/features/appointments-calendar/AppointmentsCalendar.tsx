'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import CalendarView from './CalendarView'
import TimeListView from './TimeListView'
import { useAppointments } from './useAppointments'

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function addDays(dateIso: string, days: number) {
  const [y, m, d] = dateIso.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  dt.setDate(dt.getDate() + days)
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`
}

function getWeekStart(dateIso: string) {
  const [y, m, d] = dateIso.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  const day = dt.getDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  dt.setDate(dt.getDate() + diffToMonday)
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`
}

type ViewMode = 'week' | 'day'

export default function AppointmentsCalendar({
  initialDate,
  defaultTaller,
  allowedTallers,
  posBasePath,
  createBasePath,
  editBasePath,
  fixedView,
  quickTallerFilters,
}: {
  initialDate: string
  defaultTaller?: string
  allowedTallers?: string[]
  posBasePath?: string
  createBasePath?: string
  editBasePath?: string
  fixedView?: ViewMode
  quickTallerFilters?: Array<{ label: string; value: string }>
}) {
  const router = useRouter()
  const createPath = createBasePath || '/appointments/new'
  const editPath = editBasePath || '/appointments'
  const [view, setView] = useState<ViewMode>(fixedView || 'week')
  const [date, setDate] = useState(initialDate)
  const [taller, setTaller] = useState(() => {
    const t = defaultTaller ?? ''
    if (!t) return ''
    if (!allowedTallers || allowedTallers.includes(t)) return t
    return ''
  })
  const effectiveView = fixedView || view

  const weekStart = useMemo(() => getWeekStart(date), [date])
  const weekEnd = useMemo(() => addDays(weekStart, 6), [weekStart])

  const tallerOptions = useMemo(() => {
    return allowedTallers ?? ['M3 Car Center', 'TLM Carabanchel', 'Grand Prix', 'TLM Arroyomolinos']
  }, [allowedTallers])

  const { data, isLoading, error, refetch } = useAppointments({
    startDate: effectiveView === 'week' ? weekStart : date,
    endDate: effectiveView === 'week' ? weekEnd : date,
    taller: taller ? taller : undefined,
    tallers: !taller && allowedTallers ? allowedTallers : undefined,
  })

  const handleCreateAt = (at: string) => {
    router.push(`${createPath}?at=${encodeURIComponent(at)}`)
  }

  const handleEditAppointment = (id: string) => {
    router.push(`${editPath}/${encodeURIComponent(id)}/edit`)
  }

  const handleCheckoutAppointment = (id: string) => {
    if (!posBasePath) return
    router.push(`${posBasePath}/${encodeURIComponent(id)}`)
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agenda</h1>
          <div className="mt-1 text-sm font-semibold text-slate-500">
            {effectiveView === 'day' && fixedView ? 'Vista diaria' : 'Vista semanal y lista diaria'}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDate((d) => addDays(d, effectiveView === 'week' ? -7 : -1))}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              ←
            </button>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
            />
            <button
              type="button"
              onClick={() => setDate((d) => addDays(d, effectiveView === 'week' ? 7 : 1))}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              →
            </button>
          </div>

          {quickTallerFilters && quickTallerFilters.length ? (
            <div className="flex rounded-lg border border-slate-200 bg-white p-1">
              {quickTallerFilters.map((f) => {
                const active = taller === f.value
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => setTaller(f.value)}
                    className={`h-8 rounded-md px-3 text-sm font-bold ${active ? 'bg-[color:var(--primary,#4f46e5)] text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    {f.label}
                  </button>
                )
              })}
            </div>
          ) : (
            <select
              value={taller}
              onChange={(e) => setTaller(e.target.value)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
            >
              <option value="">Todos los talleres</option>
              {tallerOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}

          {!fixedView ? (
            <div className="flex rounded-lg border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setView('week')}
                className={`h-8 rounded-md px-3 text-sm font-bold ${
                  view === 'week' ? 'bg-[color:var(--primary,#4f46e5)] text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Semana
              </button>
              <button
                type="button"
                onClick={() => setView('day')}
                className={`h-8 rounded-md px-3 text-sm font-bold ${
                  view === 'day' ? 'bg-[color:var(--primary,#4f46e5)] text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                Día
              </button>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => refetch()}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Actualizar
          </button>
        </div>
      </div>

      {error ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : null}

      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm font-semibold text-slate-500">
          Cargando...
        </div>
      ) : effectiveView === 'week' ? (
        <CalendarView
          weekStartDate={weekStart}
          appointments={data}
          selectedDate={date}
          onSelectDate={setDate}
          onSlotClick={handleCreateAt}
        />
      ) : (
        <TimeListView
          date={date}
          appointments={data}
          onCreateAt={handleCreateAt}
          onEditAppointment={handleEditAppointment}
          onStatusChanged={refetch}
          onCheckoutAppointment={posBasePath ? handleCheckoutAppointment : undefined}
        />
      )}
    </div>
  )
}
