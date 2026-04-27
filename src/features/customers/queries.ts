import { SupabaseClient } from '@supabase/supabase-js'
import { Customer } from './types'

/**
 * Obtiene todos los clientes ordenados por nombre.
 */
export async function getCustomers(supabase: SupabaseClient): Promise<Customer[]> {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .order('name', { ascending: true })

  if (error) {
    console.error('Error al obtener clientes:', error.message)
    throw new Error('No se pudieron cargar los clientes.')
  }

  return data as Customer[]
}

/**
 * Obtiene un cliente específico por su ID.
 */
export async function getCustomerById(supabase: SupabaseClient, id: string): Promise<Customer | null> {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error(`Error al obtener el cliente ${id}:`, error.message)
    return null
  }

  return data as Customer
}

/**
 * Busca clientes por nombre o teléfono.
 */
export async function searchCustomers(supabase: SupabaseClient, term: string): Promise<Customer[]> {
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .or(`name.ilike.%${term}%,phone.ilike.%${term}%`)
    .order('name', { ascending: true })

  if (error) {
    console.error(`Error al buscar "${term}":`, error.message)
    throw new Error('No se pudo buscar clientes.')
  }

  return data as Customer[]
}
