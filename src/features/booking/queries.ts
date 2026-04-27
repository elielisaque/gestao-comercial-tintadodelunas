import { createClient } from '@/lib/supabase/server'
import type { AvailableSlot, TallerSlug } from './types'
import { TALLER_CONFIGS } from './types'

export async function getAvailableSlots(
  tallerSlug: TallerSlug,
  date: string // YYYY-MM-DD
): Promise<AvailableSlot[]> {
  const supabase = await createClient()
  const config = TALLER_CONFIGS[tallerSlug]

  // weekday em Madrid (0=domingo...6=sábado)
  const weekday = new Date(date + 'T12:00:00').getDay()

  // 1. Buscar slots base do taller para este weekday
  const { data: availabilityRows, error: availError } = await supabase
    .from('taller_availability')
    .select('hour, max_concurrent')
    .eq('taller', config.availabilityName)
    .eq('weekday', weekday)
    .eq('active', true)
    .order('hour', { ascending: true })

  if (availError) {
    throw new Error(`taller_availability: ${availError.message}`)
  }

  if (!availabilityRows || availabilityRows.length === 0) {
    return []
  }

  // 2. Buscar slots bloqueados para esta data específica
  const { data: blockedRows, error: blockedError } = await supabase
    .from('taller_blocked_slots')
    .select('blocked_hour')
    .eq('taller', config.availabilityName)
    .eq('blocked_date', date)

  if (blockedError) {
    throw new Error(`taller_blocked_slots: ${blockedError.message}`)
  }

  const blockedHours = new Set((blockedRows || []).map((r) => r.blocked_hour))

  // 3. Contar citas por hora (sem expor appointments via RLS).
  const citasByHour = new Map<number, number>()
  const { data: bookedRows, error: bookedError } = await supabase.rpc('get_public_booked_counts', {
    p_taller: config.name,
    p_date: date,
  })

  if (bookedError) {
    const msg = String(bookedError.message || '')
    if (msg.includes('get_public_booked_counts')) {
      throw new Error('Supabase: falta a função get_public_booked_counts para calcular disponibilidade.')
    }
    throw new Error(`get_public_booked_counts: ${msg}`)
  }

  for (const row of (bookedRows as any[] | null) || []) {
    const hour = Number((row as any).hour)
    const count = Number((row as any).count)
    if (!Number.isFinite(hour) || !Number.isFinite(count)) continue
    citasByHour.set(hour, count)
  }

  // 4. Calcular disponibilidade por slot
  const baseHours = availabilityRows.map((r) => r.hour)

  return availabilityRows.map((slot) => {
    const hour = slot.hour
    const label = `${String(hour).padStart(2, '0')}:00`
    const count = citasByHour.get(hour) ?? 0

    // Bloqueado manualmente
    if (blockedHours.has(hour)) {
      return { hour, label, available: false }
    }

    let capacity: number

    if (config.capacityRule === 'carabanchel_alternating') {
      // Encontra horas anterior e seguinte que existem na disponibilidade base
      const idx = baseHours.indexOf(hour)
      const prevHour = idx > 0 ? baseHours[idx - 1] : null
      const nextHour = idx < baseHours.length - 1 ? baseHours[idx + 1] : null
      const prevCount = prevHour !== null ? (citasByHour.get(prevHour) ?? 0) : 0
      const nextCount = nextHour !== null ? (citasByHour.get(nextHour) ?? 0) : 0

      // Pode ter 2 apenas se vizinhos têm <= 1
      capacity = prevCount <= 1 && nextCount <= 1 ? 2 : 1
    } else {
      capacity = slot.max_concurrent
    }

    return { hour, label, available: count < capacity }
  })
}
