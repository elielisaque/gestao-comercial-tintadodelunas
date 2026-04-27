'use client'

import { appointmentStatusLabels, AppointmentWithRelations } from '@/features/appointments/types'
import { formatCurrency } from '@/lib/utils'
import { getIsoDateInTimeZone, getLocalDateTimePartsInTimeZone } from '@/lib/dateRange'

function escapeCsvValue(value: string) {
  return `"${value.replace(/"/g, '""')}"`
}

function formatDateEs(value: string) {
  const parts = getLocalDateTimePartsInTimeZone(value, 'Europe/Madrid')
  const date = parts?.date ?? value
  const [y, m, d] = date.split('-')
  if (!y || !m || !d) return value
  return `${d}/${m}/${y}`
}

function formatTimeEs(value: string) {
  const parts = getLocalDateTimePartsInTimeZone(value, 'Europe/Madrid')
  return parts?.time ?? ''
}

function paymentMethodLabel(value: string | null | undefined) {
  if (!value) return ''
  if (value === 'pix') return 'Pix'
  if (value === 'dinheiro') return 'Efectivo'
  if (value === 'cartao_debito') return 'Tarjeta de débito'
  if (value === 'cartao_credito') return 'Tarjeta de crédito'
  if (value === 'transferencia') return 'Transferencia'
  return value
}

function getPeriodFromAppointments(appointments: AppointmentWithRelations[]) {
  const dates = appointments
    .map((a) => (a.scheduled_at ? getLocalDateTimePartsInTimeZone(a.scheduled_at, 'Europe/Madrid')?.date : null))
    .filter((d): d is string => Boolean(d))
    .sort()

  if (dates.length === 0) {
    const today = getIsoDateInTimeZone('Europe/Madrid')
    return { startDate: today, endDate: today }
  }

  return { startDate: dates[0], endDate: dates[dates.length - 1] }
}

export function exportAppointmentsToCsv(appointments: AppointmentWithRelations[]): void {
  if (typeof window === 'undefined') return

  const { startDate, endDate } = getPeriodFromAppointments(appointments)
  const delimiter = ';'

  const header = [
    'Fecha',
    'Hora',
    'Cliente',
    'Teléfono',
    'Servicio',
    'Estado',
    'Importe',
    'Forma de pago',
  ]
    .map(escapeCsvValue)
    .join(delimiter)

  const rows = appointments.map((a) => {
    const value = formatCurrency(a.price ?? 0)
    const status = appointmentStatusLabels[a.status] || a.status.split('_').join(' ')

    const cols = [
      formatDateEs(a.scheduled_at),
      formatTimeEs(a.scheduled_at),
      a.customer?.name ?? '',
      a.customer?.phone ?? '',
      a.service?.name ?? '',
      status,
      value,
      paymentMethodLabel(a.payment_method),
    ]

    return cols.map((c) => escapeCsvValue(String(c))).join(delimiter)
  })

  const csv = '\uFEFF' + [header, ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const a = document.createElement('a')
  a.href = url
  a.download = `informe_${startDate}_${endDate}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
