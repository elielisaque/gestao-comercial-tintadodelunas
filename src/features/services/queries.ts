import { SupabaseClient } from '@supabase/supabase-js'
import { Service } from './types'

/**
 * Obtiene todos los servicios activos, ordenados por nombre.
 */
export async function getServices(supabase: SupabaseClient): Promise<Service[]> {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('active', true)
    .order('name', { ascending: true })

  if (error) {
    console.error('Error al obtener servicios:', error.message)
    throw new Error('No se pudieron cargar los servicios.')
  }

  return data as Service[]
}

/**
 * Obtiene un servicio específico por su ID.
 */
export async function getServiceById(supabase: SupabaseClient, id: string): Promise<Service | null> {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error(`Error al obtener el servicio ${id}:`, error.message)
    return null
  }

  return data as Service
}
