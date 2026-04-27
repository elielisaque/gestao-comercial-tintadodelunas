export type AppointmentStatus = 
  | 'agendada' 
  | 'confirmada' 
  | 'em_execucao' 
  | 'concluida' 
  | 'cancelada' 
  | 'no_show'

export const appointmentStatusLabels = {
  agendada: 'Programada',
  confirmada: 'Confirmada',
  em_execucao: 'En curso',
  concluida: 'Finalizada',
  cancelada: 'Cancelada',
  no_show: 'No se presentó',
} as const satisfies Record<AppointmentStatus, string>

export const appointmentStatusPillClasses = {
  agendada: 'bg-gray-100 text-gray-800',
  confirmada: 'bg-blue-100 text-blue-800',
  em_execucao: 'bg-yellow-100 text-yellow-800',
  concluida: 'bg-green-100 text-green-800',
  cancelada: 'bg-red-100 text-red-800',
  no_show: 'bg-orange-100 text-orange-800',
} as const satisfies Record<AppointmentStatus, string>

export type PaymentMethod = 'dinheiro' | 'pix' | 'cartao_debito' | 'cartao_credito' | 'transferencia'

export interface Appointment {
  id: string
  customer_id: string
  service_id: string
  // service_id refere-se à lâmina escolhida
  created_by: string
  vendedor: 'Maria Clara' | 'Eliel Isaque' | 'Leidy Zulay' | 'web'
  taller: 'M3 Car Center' | 'TLM Carabanchel' | 'Grand Prix' | 'TLM Arroyomolinos'
  scheduled_at: string // ISO 8601 timestamptz
  status: AppointmentStatus
  price: number
  price_paid?: number | null
  notes?: string | null
  cancel_reason?: string | null
  payment_method?: PaymentMethod | null
  started_at?: string | null
  finished_at?: string | null
  updated_at: string
  created_at: string
}

export interface AppointmentWithRelations extends Omit<Appointment, 'customer_id' | 'service_id'> {
  customer: {
    id: string
    name: string
    phone?: string | null
    vehicle?: string | null
  }
  service: {
    id: string
    name: string
    price: number
  }
}
