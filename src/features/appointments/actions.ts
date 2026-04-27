'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { getProfile } from '@/features/auth/queries'
import type { AppointmentStatus } from './types'

/**
 * Crea una nueva cita usando el campo scheduled_at (timestamptz).
 */
export async function createAppointment(formData: FormData) {
  const supabase = await createClient()

  // 1. Obtener usuario de la sesión
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, error: 'Usuario no autenticado.' }
  }

  // 2. Extraer y validar datos del formulario
  const customer_name = formData.get('customer_name') as string
  const vendedor = (formData.get('vendedor') as string)?.trim()
  const customer_vehicle = (formData.get('customer_vehicle') as string) || null
  const taller = (formData.get('taller') as string)?.trim()
  const service_id = formData.get('service_id') as string
  const scheduled_at = formData.get('scheduled_at') as string // Ex: "2025-06-10T09:00"
  const priceRaw = formData.get('price') as string
  const notes = formData.get('notes') as string | null

  if (!customer_name || !vendedor || !taller || !service_id || !scheduled_at) {
    return { success: false, error: 'Campos obligatorios: nombre, vendedor, taller, servicio y fecha/hora.' }
  }

  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(scheduled_at.replace(' ', 'T'))) {
    return { success: false, error: 'Fecha/hora inválida.' }
  }

  // 3. Lógica de precio (usa el valor del formulario; si no, toma el valor del servicio)
  const finalPrice = Number.parseFloat(priceRaw)
  if (!priceRaw || Number.isNaN(finalPrice)) {
    return { success: false, error: 'El precio es obligatorio y debe ser un número válido.' }
  }

  const { data: customerRow, error: customerError } = await supabase
    .from('customers')
    .insert({
      name: customer_name,
      phone: null,
      vehicle: customer_vehicle,
    })
    .select('id')
    .single()

  if (customerError || !customerRow) {
    console.error('Error al crear/actualizar cliente:', customerError?.message)
    return { success: false, error: 'No se pudieron guardar los datos del cliente.' }
  }

  // 4. Insertar en la base de datos
  const { error } = await supabase.from('appointments').insert({
    customer_id: customerRow.id,
    vendedor,
    taller,
    service_id,
    scheduled_at,
    price: finalPrice,
    notes,
    created_by: user.id,
    status: 'agendada',
  })

  if (error) {
    console.error('Error al crear la cita:', error.message)
    return { success: false, error: 'No se pudo crear la cita.' }
  }

  revalidatePath('/appointments')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function updateAppointment(
  id: string,
  formData: FormData
): Promise<{ success: true } | { success: false; error: string }> {
  const supabase = await createClient()

  const userResPromise = supabase.auth.getUser()
  const existingResPromise = supabase
    .from('appointments')
    .select('id, created_by, customer_id, vendedor')
    .eq('id', id)
    .single()
  const profilePromise = userResPromise.then(({ data: { user } }) => (user ? getProfile(supabase, user.id) : null))

  const [{ data: { user } }, { data: existing, error: existingError }, profile] = await Promise.all([
    userResPromise,
    existingResPromise,
    profilePromise,
  ])
  if (!user) return { success: false, error: 'Usuario no autenticado.' }

  if (!profile) return { success: false, error: 'Perfil no encontrado.' }

  if (profile.role === 'gestor') {
    return { success: false, error: 'Sin permiso para editar citas.' }
  }

  if (existingError || !existing) {
    return { success: false, error: 'Cita no encontrada.' }
  }

  if (profile.role === 'vendedor' && String(existing.vendedor || '').trim() !== String(profile.name || '').trim()) {
    return { success: false, error: 'Sin permiso para editar esta cita.' }
  }

  const customer_name = formData.get('customer_name') as string
  const customer_vehicle = (formData.get('customer_vehicle') as string) || null
  const vendedor = (formData.get('vendedor') as string)?.trim()
  const taller = (formData.get('taller') as string)?.trim()
  const service_id = formData.get('service_id') as string
  const scheduled_at = formData.get('scheduled_at') as string
  const priceRaw = formData.get('price') as string
  const notes = formData.get('notes') as string | null

  const price = Number.parseFloat(priceRaw)
  if (!customer_name || !vendedor || !taller || !service_id || !scheduled_at || !priceRaw || Number.isNaN(price)) {
    return { success: false, error: 'Campos obligatorios: nombre, vendedor, taller, servicio, fecha/hora y precio válido.' }
  }

  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(scheduled_at.replace(' ', 'T'))) {
    return { success: false, error: 'Fecha/hora inválida.' }
  }

  if (profile.role === 'vendedor' && vendedor !== String(profile.name || '').trim()) {
    return { success: false, error: 'El vendedor no puede cambiar el vendedor de la cita.' }
  }

  const customerUpdatePromise = supabase
    .from('customers')
    .update({ name: customer_name, vehicle: customer_vehicle })
    .eq('id', existing.customer_id)

  const appointmentUpdatePromise = supabase
    .from('appointments')
    .update({
      vendedor,
      taller,
      service_id,
      scheduled_at,
      price,
      notes,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)

  const [{ error: customerError }, { error: appointmentError }] = await Promise.all([
    customerUpdatePromise,
    appointmentUpdatePromise,
  ])

  if (customerError) {
    return { success: false, error: 'No se pudieron actualizar los datos del cliente.' }
  }

  if (appointmentError) {
    return { success: false, error: 'No se pudo actualizar la cita.' }
  }

  revalidatePath('/appointments')
  revalidatePath('/dashboard')
  return { success: true }
}

/**
 * Actualiza el estado de una cita y maneja campos de transición.
 */
export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus
): Promise<{ success: true } | { success: false; error: string }> {
  const supabase = await createClient()

  const userResPromise = supabase.auth.getUser()
  const existingResPromise = supabase
    .from('appointments')
    .select('id, vendedor, started_at, finished_at')
    .eq('id', id)
    .single()
  const profilePromise = userResPromise.then(({ data: { user } }) => (user ? getProfile(supabase, user.id) : null))

  const [{ data: { user } }, { data: existing, error: existingError }, profile] = await Promise.all([
    userResPromise,
    existingResPromise,
    profilePromise,
  ])
  if (!user) return { success: false, error: 'Usuario no autenticado.' }

  if (!profile) return { success: false, error: 'Perfil no encontrado.' }

  if (profile.role === 'gestor') {
    return { success: false, error: 'Sin permiso para cambiar el estado de las citas.' }
  }

  if (existingError || !existing) {
    return { success: false, error: 'Cita no encontrada.' }
  }

  if (profile.role === 'vendedor' && String(existing.vendedor || '').trim() !== String(profile.name || '').trim()) {
    return { success: false, error: 'Sin permiso para cambiar esta cita.' }
  }

  const nowIso = new Date().toISOString()

  const patch: Record<string, unknown> = {
    status,
    updated_at: nowIso,
  }

  if ((status === 'em_execucao' || status === 'concluida') && !existing.started_at) {
    patch.started_at = nowIso
  }
  if (status === 'concluida' && !existing.finished_at) {
    patch.finished_at = nowIso
  }

  const { error } = await supabase.from('appointments').update(patch).eq('id', id)
  if (error) return { success: false, error: 'No se pudo actualizar el estado de la cita.' }

  revalidatePath('/appointments')
  revalidatePath('/appointments-calendar')
  revalidatePath('/dashboard')
  return { success: true }
}
