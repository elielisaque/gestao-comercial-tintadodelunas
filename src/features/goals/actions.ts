'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Crea o actualiza una meta (Goal) para una fecha o un día de la semana.
 * Siguiendo la regla KISS: delete + insert si ya existe.
 */
export async function upsertGoal(formData: FormData) {
  const supabase = await createClient()

  // 1. Obtener usuario autenticado
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Usuario no autenticado.' }

  // 2. Extraer datos
  const type = formData.get('type') as 'date' | 'weekday'
  const date = formData.get('date') as string | null
  const weekday = formData.get('weekday') ? parseInt(formData.get('weekday') as string) : null
  const target_value = formData.get('target_value') ? parseFloat(formData.get('target_value') as string) : null
  const target_count = formData.get('target_count') ? parseInt(formData.get('target_count') as string) : null

  // 3. Validación básica
  if (type === 'date' && !date) return { success: false, error: 'La fecha es obligatoria para metas por fecha.' }
  if (type === 'weekday' && (weekday === null || isNaN(weekday))) return { success: false, error: 'El día de la semana es obligatorio para metas recurrentes.' }

  try {
    // 4. Limpiar meta existente para evitar duplicidad (KISS)
    if (type === 'date') {
      await supabase.from('goals').delete().eq('date', date!)
    } else {
      await supabase.from('goals').delete().eq('weekday', weekday!).is('date', null)
    }

    // 5. Insertar nueva meta
    const { error } = await supabase.from('goals').insert({
      date: type === 'date' ? date : null,
      weekday: type === 'weekday' ? weekday : null,
      target_value,
      target_count,
      created_by: user.id
    })

    if (error) throw error

    revalidatePath('/dashboard')
    revalidatePath('/settings/goals') // Asumiendo una futura página de configuración
    return { success: true }
  } catch (error: any) {
    console.error('Error al guardar la meta:', error.message)
    return { success: false, error: 'No se pudo guardar la meta.' }
  }
}

/**
 * Elimina una meta por ID.
 */
export async function deleteGoal(id: string) {
  const supabase = await createClient()

  const { error } = await supabase.from('goals').delete().eq('id', id)

  if (error) {
    console.error('Error al eliminar la meta:', error.message)
    return { success: false, error: 'No se pudo eliminar la meta.' }
  }

  revalidatePath('/dashboard')
  revalidatePath('/settings/goals')
  return { success: true }
}
