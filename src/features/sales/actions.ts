'use server'

import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import type { SalePaymentMethod } from './types'
import { getOpenCashSession } from './queries'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

function round2(n: number) {
  return Math.round(n * 100) / 100
}

export async function createSaleForAppointment(formData: FormData): Promise<
  | { success: true; sale_id: string }
  | { success: false; error: string }
> {
  const supabase = await createClient()

  const appointmentId = String(formData.get('appointment_id') || '').trim()
  const paymentMethod = String(formData.get('payment_method') || '').trim() as SalePaymentMethod
  const vehicle = String(formData.get('vehicle') || '').trim()
  const licensePlate = String(formData.get('license_plate') || '')
    .trim()
    .toUpperCase()
  const itemsRaw = String(formData.get('items_json') || '').trim()

  if (!appointmentId) return { success: false, error: 'appointment_id es obligatorio.' }
  if (paymentMethod !== 'dinheiro' && paymentMethod !== 'cartao_credito') {
    return { success: false, error: 'Forma de pago inválida.' }
  }
  if (!vehicle) return { success: false, error: 'Indique la marca/modelo del vehículo.' }
  if (!licensePlate) return { success: false, error: 'Indique la matrícula.' }

  let items: Array<{ service_id?: string | null; name: string; qty: number; unit_price_gross: number }> = []
  try {
    items = JSON.parse(itemsRaw || '[]')
  } catch {
    return { success: false, error: 'Ítems inválidos.' }
  }

  if (!Array.isArray(items) || items.length === 0) return { success: false, error: 'Añada al menos 1 ítem.' }

  for (const it of items) {
    if (!it || typeof it.name !== 'string' || !it.name.trim()) return { success: false, error: 'Ítem con nombre inválido.' }
    const qty = Number(it.qty)
    const unit = Number(it.unit_price_gross)
    if (!Number.isFinite(qty) || qty <= 0) return { success: false, error: 'Cantidad inválida.' }
    if (!Number.isFinite(unit) || unit < 0) return { success: false, error: 'Precio inválido.' }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Usuario no autenticado.' }

  const profile = await getProfile(supabase, user.id)
  if (!profile) return { success: false, error: 'Perfil no encontrado.' }

  const role = String(profile.role || '').trim().toLowerCase()
  if (role !== 'caja' && role !== 'admin') {
    return { success: false, error: 'Sin permiso para registrar la venta.' }
  }

  const openSession = role === 'caja' ? await getOpenCashSession(supabase as any, user.id) : null
  if (role === 'caja' && !openSession) {
    return { success: false, error: 'Abra la sesión de caja para registrar la venta.' }
  }

  const { data: appointment, error: appointmentError } = await supabase
    .from('appointments')
    .select('id, customer_id, taller, status')
    .eq('id', appointmentId)
    .single()

  if (appointmentError || !appointment) return { success: false, error: 'Cita no encontrada.' }

  const total_gross = round2(
    items.reduce((acc, it) => acc + round2(Number(it.qty) * Number(it.unit_price_gross)), 0)
  )
  const vat_rate = 0.21
  const total_net = round2(total_gross / (1 + vat_rate))
  const vat_amount = round2(total_gross - total_net)

  const { data: saleRow, error: saleError } = await supabase
    .from('sales')
    .insert({
      session_id: openSession?.id ?? null,
      appointment_id: appointment.id,
      customer_id: appointment.customer_id,
      taller: appointment.taller,
      total_gross,
      vat_rate,
      total_net,
      vat_amount,
      payment_method: paymentMethod,
      vehicle,
      license_plate: licensePlate,
    })
    .select('id')
    .single()

  if (saleError || !saleRow) {
    const msg = String(saleError?.message || '')
    const lower = msg.toLowerCase()
    if (lower.includes('relation') || lower.includes('sales')) {
      return { success: false, error: 'La tabla sales no existe en la base de datos. Ejecute el SQL de setup del TPV.' }
    }
    if (lower.includes('session_id') || lower.includes('cash_sessions')) {
      return {
        success: false,
        error: 'Falta configurar la sesión de caja (cash_sessions + sales.session_id). Ejecute el SQL de setup de sesión de caja.',
      }
    }
    if (lower.includes('license_plate') || lower.includes('vehicle') || lower.includes('column')) {
      return {
        success: false,
        error: 'Faltan las columnas vehicle y license_plate en sales. Ejecute el SQL de actualización del TPV.',
      }
    }
    return { success: false, error: 'No se pudo registrar la venta.' }
  }

  const saleId = saleRow.id as string

  const saleItemsPayload = items.map((it) => {
    const qty = round2(Number(it.qty))
    const unit = round2(Number(it.unit_price_gross))
    const line_total_gross = round2(qty * unit)
    return {
      sale_id: saleId,
      service_id: it.service_id ?? null,
      name: String(it.name),
      qty,
      unit_price_gross: unit,
      line_total_gross,
    }
  })

  const { error: itemsError } = await supabase.from('sale_items').insert(saleItemsPayload)
  if (itemsError) return { success: false, error: 'No se pudieron registrar los ítems del ticket.' }

  const nowIso = new Date().toISOString()
  const { error: appointmentUpdateError } = await supabase
    .from('appointments')
    .update({
      status: 'concluida',
      payment_method: paymentMethod,
      price_paid: total_gross,
      finished_at: nowIso,
      updated_at: nowIso,
    })
    .eq('id', appointmentId)

  if (appointmentUpdateError) return { success: false, error: 'Venta registrada, pero no se pudo actualizar la cita.' }

  revalidatePath('/caja')
  revalidatePath('/appointments-calendar')
  revalidatePath('/dashboard')
  return { success: true, sale_id: saleId }
}

export async function openCashSession() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role !== 'caja' && role !== 'admin') redirect('/dashboard')

  const existing = await getOpenCashSession(supabase as any, user.id)
  if (existing) {
    revalidatePath('/caja')
    redirect('/caja')
  }

  await supabase.from('cash_sessions').insert({ opened_by: user.id })
  revalidatePath('/caja')
  redirect('/caja')
}

export async function closeCashSession() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role !== 'caja' && role !== 'admin') redirect('/dashboard')

  const session = await getOpenCashSession(supabase as any, user.id)
  if (!session) {
    revalidatePath('/caja')
    redirect('/caja')
  }

  await supabase
    .from('cash_sessions')
    .update({ closed_at: new Date().toISOString() })
    .eq('id', session.id)

  revalidatePath('/caja')
  redirect(`/caja/sessions/${encodeURIComponent(session.id)}/report?print=1`)
}
