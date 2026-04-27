import { SupabaseClient } from '@supabase/supabase-js'
import { UserProfile } from './types'

/**
 * Obtiene el perfil del usuario en la tabla 'profiles' por ID.
 */
export async function getProfile(supabase: SupabaseClient, userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) {
    console.error('Error al obtener el perfil:', error.message)
    return null
  }

  return data as UserProfile
}

export async function getVendedores(supabase: SupabaseClient): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    console.error('Error al obtener vendedores:', error.message)
    throw new Error('No se pudieron cargar los vendedores.')
  }

  const rows = (data || []) as Array<Partial<UserProfile> & { role?: unknown }>
  return rows
    .filter((p) => String(p.role || '').trim().toLowerCase() === 'vendedor')
    .map((p) => p as UserProfile)
}
