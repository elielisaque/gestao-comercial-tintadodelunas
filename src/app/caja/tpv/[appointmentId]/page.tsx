export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { redirect } from 'next/navigation'
import { getAppointmentById } from '@/features/appointments/queries'
import { getServices } from '@/features/services/queries'
import { getOpenCashSession } from '@/features/sales/queries'
import TPVClient from './TPVClient'

export default async function CajaTpvPage({
  params,
  searchParams,
}: {
  params: Promise<{ appointmentId: string }>
  searchParams: Promise<{ returnTo?: string }>
}) {
  const supabase = await createClient()
  const paramsPromise = params
  const searchParamsPromise = searchParams
  const userResPromise = supabase.auth.getUser()
  const [{ appointmentId }, { returnTo }, userRes] = await Promise.all([paramsPromise, searchParamsPromise, userResPromise])

  const {
    data: { user },
  } = userRes
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role !== 'caja') redirect('/dashboard')

  const [openSession, appointment, services] = await Promise.all([
    getOpenCashSession(supabase as any, user.id),
    getAppointmentById(supabase as any, appointmentId),
    getServices(supabase as any),
  ])
  if (!openSession) redirect('/caja')

  if (!appointment) redirect('/caja')

  const initialItem = {
    service_id: appointment.service?.id ?? null,
    name: appointment.service?.name ?? 'Servicio',
    qty: 1,
    unit_price_gross: Number(appointment.price ?? appointment.service?.price ?? 0),
  }

  const appointmentLabel = `${appointment.customer?.name || 'Cliente'} · ${appointment.taller || '—'}`

  return (
    <TPVClient
      appointmentId={appointment.id}
      appointmentLabel={appointmentLabel}
      initialVehicle={appointment.customer?.vehicle || ''}
      initialLicensePlate={''}
      initialItems={[initialItem]}
      services={services.map((s) => ({ id: s.id, name: s.name, price: s.price }))}
      key={returnTo || ''}
    />
  )
}
