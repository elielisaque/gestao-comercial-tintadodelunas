import { SupabaseClient } from '@supabase/supabase-js'
import { AppointmentWithRelations } from '@/features/appointments/types'
import { addDaysToIsoDate, getUtcRangeForLocalDate } from '@/lib/dateRange'

const APPOINTMENT_WITH_RELATIONS_QUERY = `
  id,
  scheduled_at,
  status,
  price,
  payment_method,
  taller,
  vendedor,
  customer:customers(id, name, phone),
  service:services(id, name)
`

export async function getReportByPeriod(supabase: SupabaseClient, startDate: string, endDate: string) {
  const tz = 'Europe/Madrid'
  const start = getUtcRangeForLocalDate(startDate, tz).start
  const endExclusive = getUtcRangeForLocalDate(addDaysToIsoDate(endDate, 1), tz).start

  const queryBase = supabase
    .from('appointments')
    .select(APPOINTMENT_WITH_RELATIONS_QUERY)
    .order('scheduled_at', { ascending: true })
  
  const res = await queryBase.gte('scheduled_date_madrid', startDate).lte('scheduled_date_madrid', endDate)
  const { data, error } =
    res.error && String(res.error.message || '').includes('scheduled_date_madrid')
      ? await queryBase.gte('scheduled_at', start).lt('scheduled_at', endExclusive)
      : res

  if (error) {
    throw new Error('No se pudo cargar el informe del período.')
  }

  const appointments = (data || []) as unknown as AppointmentWithRelations[]

  let total_value = 0
  let concluded_count = 0
  let cancelled_count = 0
  let total_scheduled = 0

  for (const apt of appointments) {
    if (apt.status === 'concluida') {
      concluded_count += 1
      total_value += apt.price ?? 0
    }

    if (apt.status === 'cancelada' || apt.status === 'no_show') {
      cancelled_count += 1
    } else {
      total_scheduled += 1
    }
  }

  const conversion_rate =
    total_scheduled > 0 ? Math.round((concluded_count / total_scheduled) * 100) : 0

  return {
    appointments,
    total_value,
    concluded_count,
    cancelled_count,
    total_scheduled,
    conversion_rate,
  }
}
