'use server'

import { createClient } from '@/lib/supabase/server'

/**
 * Crea un nuevo cliente en la tabla 'customers'.
 */
export async function createCustomer(formData: FormData) {
  const supabase = await createClient()

  const name = formData.get('name') as string
  const phone = formData.get('phone') as string

  // Validación simple
  if (!name || !phone) {
    return { success: false, error: 'El nombre y el teléfono son obligatorios.' }
  }

  const { error } = await supabase.from('customers').insert({
    name,
    phone,
    email: formData.get('email') as string | null,
    vehicle: formData.get('vehicle') as string | null,
    notes: formData.get('notes') as string | null,
  })

  if (error) {
    console.error('Error al crear el cliente:', error.message)
    return { success: false, error: 'No se pudo crear el cliente.' }
  }

  return { success: true }
}

/**
 * Actualiza un cliente existente en la tabla 'customers'.
 */
export async function updateCustomer(id: string, formData: FormData) {
  const supabase = await createClient()

  const customerData = {
    name: formData.get('name') as string,
    phone: formData.get('phone') as string,
    email: formData.get('email') as string | null,
    vehicle: formData.get('vehicle') as string | null,
    notes: formData.get('notes') as string | null,
  }

  // Validación simple
  if (!customerData.name || !customerData.phone) {
    return { success: false, error: 'El nombre y el teléfono son obligatorios.' }
  }

  const { error } = await supabase
    .from('customers')
    .update(customerData)
    .eq('id', id)

  if (error) {
    console.error(`Error al actualizar el cliente ${id}:`, error.message)
    return { success: false, error: 'No se pudo actualizar el cliente.' }
  }

  return { success: true }
}
