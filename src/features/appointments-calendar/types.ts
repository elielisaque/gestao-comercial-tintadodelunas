export type AppointmentCalendarStatus =
  | 'agendada'
  | 'confirmada'
  | 'em_execucao'
  | 'concluida'
  | 'cancelada'
  | 'no_show'

export interface AppointmentCalendarItem {
  id: string
  scheduled_at: string
  status: AppointmentCalendarStatus | null
  customer_name: string | null
  vehicle: string | null
  taller: string | null
  vendedor: string | null
}

