'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function createService(formData: FormData) {
  const supabase = await createClient()
  const name = formData.get('name') as string
  const price = parseFloat(formData.get('price') as string)

  if (!name || isNaN(price)) {
    return { success: false, error: 'El nombre y el precio son obligatorios.' }
  }

  const { error } = await supabase.from('services').insert({
    name,
    price,
    description: formData.get('description') as string | null,
  })

  if (error) {
    return { success: false, error: 'No se pudo crear el servicio.' }
  }

  revalidatePath('/services')
  return { success: true }
}

export async function updateService(id: string, formData: FormData) {
  const supabase = await createClient()
  const name = formData.get('name') as string
  const price = parseFloat(formData.get('price') as string)

  if (!name || isNaN(price)) {
    return { success: false, error: 'El nombre y el precio son obligatorios.' }
  }

  const { error } = await supabase
    .from('services')
    .update({
      name,
      price,
      description: formData.get('description') as string | null,
    })
    .eq('id', id)

  if (error) {
    return { success: false, error: 'No se pudo actualizar el servicio.' }
  }

  revalidatePath('/services')
  return { success: true }
}

export async function toggleServiceActive(id: string, currentState: boolean) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('services')
    .update({ active: !currentState })
    .eq('id', id)

  if (error) {
    return { success: false, error: 'No se pudo cambiar el estado del servicio.' }
  }

  revalidatePath('/services')
  return { success: true }
}
