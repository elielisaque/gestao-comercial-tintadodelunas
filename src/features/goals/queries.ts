import { SupabaseClient } from '@supabase/supabase-js'
import { Goal } from './types'

/**
 * Obtiene la meta para una fecha específica siguiendo el orden de prioridad:
 * 1. Meta específica para la fecha (date = date)
 * 2. Meta predeterminada para el día de la semana (weekday = day)
 */
export async function getGoalForDate(supabase: SupabaseClient, date: string): Promise<Goal | null> {
  // 1. Intentar meta específica por fecha
  const { data: specificGoal, error: specificError } = await supabase
    .from('goals')
    .select('*')
    .eq('date', date)
    .maybeSingle()

  if (specificGoal) return specificGoal as Goal

  if (specificError) {
    console.error('Error al obtener meta específica:', specificError.message)
  }

  // 2. Intentar meta por día de la semana
  // Usamos T00:00:00 para garantizar que JS interprete la fecha local correctamente
  const weekday = new Date(date + 'T00:00:00').getDay()

  const { data: weekdayGoal, error: weekdayError } = await supabase
    .from('goals')
    .select('*')
    .eq('weekday', weekday)
    .is('date', null) // Garantiza que tomamos la meta recurrente, y no una específica por fecha
    .maybeSingle()

  if (weekdayGoal) return weekdayGoal as Goal

  if (weekdayError) {
    console.error('Error al obtener meta recurrente:', weekdayError.message)
  }

  return null
}

/**
 * Devuelve todas las metas registradas ordenadas por fecha de creación.
 */
export async function getGoals(supabase: SupabaseClient): Promise<Goal[]> {
  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error al obtener metas:', error.message)
    throw new Error('No se pudieron cargar las metas.')
  }

  return data as Goal[]
}
