'use client'

import { useState, useTransition } from 'react'
import type { AppointmentCalendarItem } from './types'
import { updateAppointmentStatus } from '@/features/appointments/actions'
import { getLocalDateTimePartsInTimeZone } from '@/lib/dateRange'

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function splitLocalDateTime(value: string): { date: string; time: string } | null {
  return getLocalDateTimePartsInTimeZone(value, 'Europe/Madrid')
}

function slotHour(time: string) {
  return time.slice(0, 2) + ':00'
}

export default function TimeListView({
  date,
  appointments,
  onCreateAt,
  onEditAppointment,
  onStatusChanged,
  onCheckoutAppointment,
}: {
  date: string
  appointments: AppointmentCalendarItem[]
  onCreateAt?: (at: string) => void
  onEditAppointment?: (id: string) => void
  onStatusChanged?: () => void
  onCheckoutAppointment?: (id: string) => void
}) {
  const [isPending, startTransition] = useTransition()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const hours = Array.from({ length: 11 }, (_, i) => `${pad2(9 + i)}:00`)
  const canEdit = Boolean(onEditAppointment)

  const dayItems: Array<{ item: AppointmentCalendarItem; time: string }> = []
  const bySlot = new Map<string, Array<{ item: AppointmentCalendarItem; time: string }>>()
  for (const a of appointments) {
    const parts = splitLocalDateTime(a.scheduled_at)
    if (!parts) continue
    if (parts.date !== date) continue
    const entry = { item: a, time: parts.time }
    dayItems.push(entry)
    const k = slotHour(parts.time)
    const prev = bySlot.get(k)
    if (prev) {
      prev.push(entry)
    } else {
      bySlot.set(k, [entry])
    }
  }

  dayItems.sort((a, b) => a.time.localeCompare(b.time))

  const totals = {
    total: dayItems.length,
    agendada: 0,
    confirmada: 0,
    em_execucao: 0,
    concluida: 0,
    cancelada: 0,
    no_show: 0,
  }
  for (const { item } of dayItems) {
    const s = item.status
    if (s && s in totals) (totals as any)[s] += 1
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-4 py-3">
        <div className="text-sm font-bold text-slate-800">{new Date(date + 'T00:00:00').toLocaleDateString('es-ES')}</div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600">
          <span className="rounded-full bg-slate-100 px-2 py-1">Total: {totals.total}</span>
          {totals.agendada ? <span className="rounded-full bg-slate-100 px-2 py-1">Programada: {totals.agendada}</span> : null}
          {totals.confirmada ? <span className="rounded-full bg-blue-100 px-2 py-1 text-blue-800">Confirmada: {totals.confirmada}</span> : null}
          {totals.em_execucao ? <span className="rounded-full bg-yellow-100 px-2 py-1 text-yellow-800">En curso: {totals.em_execucao}</span> : null}
          {totals.concluida ? <span className="rounded-full bg-emerald-100 px-2 py-1 text-emerald-800">Finalizada: {totals.concluida}</span> : null}
          {totals.cancelada ? <span className="rounded-full bg-red-100 px-2 py-1 text-red-800">Cancelada: {totals.cancelada}</span> : null}
          {totals.no_show ? <span className="rounded-full bg-amber-100 px-2 py-1 text-amber-800">No se presentó: {totals.no_show}</span> : null}
        </div>
      </div>

      {actionError ? (
        <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-red-700">
          {actionError}
        </div>
      ) : null}

      <div className="p-4">
        <div className="text-xs font-extrabold uppercase tracking-wide text-slate-500">Todas las citas</div>
        {dayItems.length === 0 ? (
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-500">
            No hay citas para este día.
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {dayItems.map(({ item, time }) => {
              const status = item.status ?? 'agendada'
              const cls =
                status === 'cancelada' || status === 'no_show'
                  ? 'bg-amber-50 text-amber-900 border-amber-200'
                  : status === 'concluida'
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : status === 'confirmada'
                      ? 'bg-blue-50 text-blue-900 border-blue-200'
                      : status === 'em_execucao'
                        ? 'bg-yellow-50 text-yellow-900 border-yellow-200'
                        : 'bg-white text-slate-900 border-slate-200'

              return (
                <div key={item.id} className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2 ${cls}`}>
                  <button
                    type="button"
                    onClick={() => (onEditAppointment ? onEditAppointment(item.id) : onCreateAt?.(`${date}T${time}`))}
                    className="min-w-0 flex flex-1 items-start gap-3 text-left"
                  >
                    <div className="w-12 shrink-0 text-xs font-extrabold tabular-nums">{time}</div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold">{item.vehicle || '—'}</div>
                      <div className="mt-0.5 truncate text-xs font-semibold opacity-80">{item.customer_name || '—'}</div>
                      <div className="mt-1 truncate text-[10px] font-extrabold uppercase tracking-wide opacity-70">
                        {String(status).replace('_', ' ')}
                        {item.taller ? ` · ${item.taller}` : ''}
                        {item.vendedor ? ` · ${item.vendedor}` : ''}
                      </div>
                    </div>
                  </button>

                  {canEdit ? (
                    <div className="shrink-0">
                      <select
                        value={status}
                        disabled={isPending && pendingId === item.id}
                        onChange={(e) => {
                          const next = e.target.value as any
                          if (next === 'concluida' && onCheckoutAppointment) {
                            onCheckoutAppointment(item.id)
                            return
                          }
                          setActionError(null)
                          setPendingId(item.id)
                          startTransition(async () => {
                            const res = await updateAppointmentStatus(item.id, next)
                            if (!res.success) {
                              setActionError(res.error)
                            } else {
                              onStatusChanged?.()
                            }
                            setPendingId(null)
                          })
                        }}
                        className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs font-bold text-slate-700"
                      >
                        <option value="agendada">Programada</option>
                        <option value="confirmada">Confirmada</option>
                        <option value="concluida">Finalizada</option>
                        <option value="no_show">No se presentó</option>
                        <option value="cancelada">Cancelada</option>
                      </select>
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 px-4 py-4">
        <details>
          <summary className="cursor-pointer select-none text-xs font-extrabold uppercase tracking-wide text-slate-600">
            Rejilla por horario (09:00–19:00)
          </summary>
          <div className="mt-4 divide-y divide-slate-100">
            {hours.map((h) => {
              const entries = bySlot.get(h) || []
              const occupied = entries.length > 0

              return (
                <div key={h} className="flex items-start gap-4 py-3">
                  <div className="w-16 shrink-0 text-xs font-bold text-slate-500 tabular-nums">{h}</div>
                  <div className="flex-1">
                    {occupied ? (
                      <div className="space-y-2">
                        {entries
                          .slice()
                          .sort((a, b) => a.time.localeCompare(b.time))
                          .map(({ item, time }) => {
                            const status = item.status ?? 'agendada'
                            const cls =
                              status === 'cancelada' || status === 'no_show'
                                ? 'bg-amber-50 text-amber-900 border-amber-200'
                                : status === 'concluida'
                                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                                  : status === 'confirmada'
                                    ? 'bg-blue-50 text-blue-900 border-blue-200'
                                    : status === 'em_execucao'
                                      ? 'bg-yellow-50 text-yellow-900 border-yellow-200'
                                      : 'bg-slate-50 text-slate-900 border-slate-200'

                            return (
                              <button
                                type="button"
                                key={item.id}
                                onClick={() => (onEditAppointment ? onEditAppointment(item.id) : onCreateAt?.(`${date}T${time}`))}
                                className={`w-full rounded-lg border px-3 py-2 text-left text-xs font-semibold ${cls} hover:brightness-[0.98]`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="truncate">{item.vehicle || '—'}</div>
                                  <div className="shrink-0 text-[10px] font-extrabold tabular-nums opacity-70">{time}</div>
                                </div>
                                <div className="mt-0.5 truncate text-xs font-semibold opacity-80">{item.customer_name || '—'}</div>
                                <div className="mt-1 truncate text-[10px] font-extrabold uppercase tracking-wide opacity-70">
                                  {String(status).replace('_', ' ')}
                                  {item.taller ? ` · ${item.taller}` : ''}
                                </div>
                              </button>
                            )
                          })}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onCreateAt?.(`${date}T${h}`)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs font-bold uppercase tracking-wide text-slate-400 hover:bg-slate-50"
                      >
                        Libre
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </details>
      </div>
    </div>
  )
}
