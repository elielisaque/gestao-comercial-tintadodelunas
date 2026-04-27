'use server'

import { createClient } from '@/lib/supabase/server'
import type { PublicAppointmentInput, TallerSlug } from './types'
import { TALLER_CONFIGS } from './types'

export type CreatePublicAppointmentResult =
  | { success: true; appointmentId: string; cancelToken: string }
  | { success: false; error: string }

function parseIsoDateAndHour(value: string): { datePart: string; hour: number } | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):/.exec(value)
  if (!m) return null
  const hour = Number(m[2])
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return null
  return { datePart: m[1], hour }
}

export async function createPublicAppointment(input: PublicAppointmentInput): Promise<CreatePublicAppointmentResult> {
  const { taller, service_id, scheduled_at, customer_name, customer_phone, customer_vehicle, remove_old_tint } = input

  // Validações no servidor
  if (!taller || !service_id || !scheduled_at || !customer_name || !customer_phone || !customer_vehicle) {
    return { success: false, error: 'Todos os campos são obrigatórios.' }
  }

  const config = TALLER_CONFIGS[taller as TallerSlug]
  if (!config) return { success: false, error: 'Taller não encontrado.' }

  const parsed = parseIsoDateAndHour(scheduled_at)
  if (!parsed) return { success: false, error: 'Data/hora inválida.' }

  const supabase = await createClient()

  // Buscar preço do serviço
  const { data: service, error: serviceError } = await supabase
    .from('services')
    .select('id, price')
    .eq('id', service_id)
    .eq('active', true)
    .single()

  if (serviceError || !service) {
    return { success: false, error: 'Serviço não encontrado.' }
  }

  const extraRemoval = remove_old_tint ? 60 : 0
  const basePrice = Number(service.price ?? 0)
  const finalPrice = (Number.isFinite(basePrice) ? basePrice : 0) + extraRemoval

  const hourMadrid = parsed.hour
  const scheduledAtLocal = `${parsed.datePart}T${String(hourMadrid).padStart(2, '0')}:00:00`

  // Buscar slots do taller para calcular prev/next hour
  const weekday = new Date(parsed.datePart + 'T12:00:00').getDay()

  const { data: availabilityRows } = await supabase
    .from('taller_availability')
    .select('hour')
    .eq('taller', config.availabilityName)
    .eq('weekday', weekday)
    .eq('active', true)
    .order('hour', { ascending: true })

  const baseHours = (availabilityRows || []).map((r) => r.hour)
  const idx = baseHours.indexOf(hourMadrid)
  const prevHour = idx > 0 ? baseHours[idx - 1] : null
  const nextHour = idx < baseHours.length - 1 ? baseHours[idx + 1] : null

  // Chamar função RPC atómica
  const { data, error } = await supabase.rpc('create_public_appointment', {
    p_taller: taller,
    p_taller_name: config.name,
    p_service_id: service_id,
    p_scheduled_at: scheduledAtLocal,
    p_scheduled_hour: hourMadrid,
    p_capacity_rule: config.capacityRule,
    p_max_concurrent: config.maxConcurrent,
    p_customer_name: customer_name.trim(),
    p_customer_phone: customer_phone.trim(),
    p_customer_vehicle: customer_vehicle.trim(),
    p_price: finalPrice,
    p_prev_hour: prevHour,
    p_next_hour: nextHour,
  })

  if (error) {
    console.error('[createPublicAppointment] RPC error:', error.message)
    if (String(error.message || '').includes('Could not choose the best candidate function')) {
      return {
        success: false,
        error:
          'Existe mais de uma função create_public_appointment no Supabase (timestamp e timestamptz). Apaga a versão antiga para evitar ambiguidade.',
      }
    }
    if (String(error.message || '').includes('created_by')) {
      return {
        success: false,
        error:
          'Booking não configurado no Supabase (created_by). Ajusta a função create_public_appointment para usar um usuário padrão existente.',
      }
    }
    if (String(error.message || '').includes('appointments_vendedor_check')) {
      return {
        success: false,
        error: "O banco ainda não aceita vendedor='web'. Atualiza o CHECK constraint appointments_vendedor_check para incluir 'web'.",
      }
    }
    if (String(error.message || '').includes('appointments_taller_check')) {
      return {
        success: false,
        error: "O banco ainda não aceita este taller. Atualiza o CHECK constraint appointments_taller_check para incluir o taller.",
      }
    }
    return { success: false, error: 'Erro ao criar a cita. Tenta novamente.' }
  }

  const result = data as { success: boolean; error?: string; appointment_id?: string; cancel_token?: string }

  if (!result.success) {
    const errorMap: Record<string, string> = {
      slot_unavailable: 'Este horário já não está disponível. Escolhe outro.',
      slot_invalid: 'Horário inválido para este taller.',
      slot_blocked: 'Este horário está bloqueado. Escolhe outro.',
      invalid_taller: 'Taller inválido.',
      invalid_service: 'Serviço inválido.',
      invalid_datetime: 'Data/hora inválida.',
      hour_mismatch: 'Inconsistência no horário. Tenta novamente.',
    }
    return { success: false, error: errorMap[result.error ?? ''] ?? 'Erro desconhecido.' }
  }

  return {
    success: true,
    appointmentId: result.appointment_id!,
    cancelToken: result.cancel_token!,
  }
}

export async function cancelPublicAppointment(
  cancelToken: string
): Promise<{ success: true } | { success: false; error: string }> {
  if (!cancelToken) return { success: false, error: 'Token inválido.' }

  const supabase = await createClient()

  const { data, error } = await supabase.rpc('cancel_public_appointment', { p_cancel_token: cancelToken })
  if (error) {
    const msg = String(error.message || '').trim()
    const suffix = process.env.NODE_ENV === 'production' || !msg ? '' : ` (${msg})`
    return { success: false, error: `Erro ao cancelar a cita.${suffix}` }
  }

  const result = data as { success: boolean; error?: string }
  if (!result?.success) {
    const errorMap: Record<string, string> = {
      not_found: 'Cita não encontrada.',
      already_cancelled: 'Esta cita já foi cancelada.',
      too_late: 'Não é possível cancelar com menos de 2 horas de antecedência.',
      invalid_token: 'Token inválido.',
    }
    return { success: false, error: errorMap[result?.error ?? ''] ?? 'Erro ao cancelar a cita.' }
  }

  return { success: true }
}
