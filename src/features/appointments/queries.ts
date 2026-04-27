import { SupabaseClient } from '@supabase/supabase-js'
import { AppointmentWithRelations } from './types'
import { getUtcRangeForLocalDate } from '@/lib/dateRange'

const APPOINTMENT_WITH_RELATIONS_QUERY = `
  *,
  customer:customers(id, name, phone, vehicle),
  service:services(id, name, price)
`

/**
 * Obtiene todas las citas de una fecha específica con sus relaciones.
 */
export async function getAppointmentsByDate(
  supabase: SupabaseClient,
  date: string,
  opts?: { vendedor?: string; taller?: string }
): Promise<AppointmentWithRelations[]> {
  const range = getUtcRangeForLocalDate(date, 'Europe/Madrid')
  const queryBase = supabase.from('appointments').select(APPOINTMENT_WITH_RELATIONS_QUERY).order('scheduled_at', { ascending: true })

  const queryVendedor = opts?.vendedor ? queryBase.eq('vendedor', opts.vendedor) : queryBase
  const query = opts?.taller ? queryVendedor.ilike('taller', `${opts.taller.trim()}%`) : queryVendedor

  const res = await query.eq('scheduled_date_madrid', date)
  const { data, error } =
    res.error && String(res.error.message || '').includes('scheduled_date_madrid')
      ? await query.gte('scheduled_at', range.start).lt('scheduled_at', range.endExclusive)
      : res

  if (error) {
    console.error('Error al obtener citas por fecha:', error.message)
    throw new Error('No se pudieron cargar las citas.')
  }

  return data as any
}

export async function getAppointmentsCreatedByDate(
  supabase: SupabaseClient,
  date: string,
  opts?: { vendedor?: string; taller?: string }
): Promise<AppointmentWithRelations[]> {
  const range = getUtcRangeForLocalDate(date, 'Europe/Madrid')
  const queryBase = supabase.from('appointments').select(APPOINTMENT_WITH_RELATIONS_QUERY).order('created_at', { ascending: false })

  const query = opts?.vendedor ? queryBase.eq('vendedor', opts.vendedor) : queryBase
  const finalQuery = opts?.taller ? query.ilike('taller', `${opts.taller.trim()}%`) : query

  const res = await finalQuery.eq('created_date_madrid', date)
  const { data, error } =
    res.error && String(res.error.message || '').includes('created_date_madrid')
      ? await finalQuery.gte('created_at', range.start).lt('created_at', range.endExclusive)
      : res

  if (error) {
    console.error('Error al obtener citas por created_at:', error.message)
    throw new Error('No se pudieron cargar las citas.')
  }

  return data as any
}

/**
 * Obtiene una cita específica por ID con sus relaciones.
 */
export async function getAppointmentById(supabase: SupabaseClient, id: string): Promise<AppointmentWithRelations | null> {
  const { data, error } = await supabase
    .from('appointments')
    .select(APPOINTMENT_WITH_RELATIONS_QUERY)
    .eq('id', id)
    .single()

  if (error) {
    console.error(`Error al obtener la cita ${id}:`, error.message)
    return null
  }

  return data as any
}
