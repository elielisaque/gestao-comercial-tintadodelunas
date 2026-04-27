export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { getAppointmentById } from '@/features/appointments/queries'
import { getServices } from '@/features/services/queries'
import AppointmentEditForm from '@/features/appointments/components/AppointmentEditForm'
import Link from 'next/link'

export default async function CajaEditAppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role !== 'caja') redirect('/dashboard')

  const [appointment, services] = await Promise.all([getAppointmentById(supabase, id), getServices(supabase)])
  if (!appointment) redirect('/caja')

  const name = String(profile?.name || '').trim().toLowerCase()
  const allowedTallers = name === 'caja m3' ? (['M3 Car Center', 'Grand Prix'] as const) : null
  if (allowedTallers && appointment.taller && !allowedTallers.includes(String(appointment.taller) as any)) {
    redirect('/caja')
  }

  const scheduledDate = String(appointment.scheduled_at).includes('T')
    ? String(appointment.scheduled_at).split('T')[0]
    : String(appointment.scheduled_at).split(' ')[0]
  const backHref = scheduledDate ? `/caja?date=${scheduledDate}` : '/caja'

  return (
    <div className="p-6">
      <div className="mb-6 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-slate-900">Editar cita</h1>
          <p className="mt-1 text-sm font-semibold text-slate-500">Revise o edite los datos de la cita.</p>
        </div>
        <Link
          href={backHref}
          className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
        >
          Volver
        </Link>
      </div>
      <AppointmentEditForm
        appointment={appointment}
        services={services.map((s) => ({ id: s.id, name: s.name, price: s.price }))}
        returnToBasePath="/caja"
        showTitle={false}
      />
    </div>
  )
}
