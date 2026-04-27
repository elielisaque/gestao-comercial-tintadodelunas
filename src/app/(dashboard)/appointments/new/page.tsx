import { createClient } from '@/lib/supabase/server'
import { getServices } from '@/features/services/queries'
import AppointmentForm from '@/features/appointments/components/AppointmentForm'
import { getProfile } from '@/features/auth/queries'
import { redirect } from 'next/navigation'

function normalizeAtParam(value: string | undefined): string | null {
  if (!value) return null
  const v = value.trim()
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return v
  return null
}

export default async function NewAppointmentPage({ searchParams }: { searchParams: Promise<{ at?: string }> }) {
  const supabase = await createClient()

  const searchParamsPromise = searchParams
  const userResPromise = supabase.auth.getUser()
  const [{ at }, userRes] = await Promise.all([searchParamsPromise, userResPromise])
  const initialScheduledAt = normalizeAtParam(at) ?? undefined

  const { data: { user } } = userRes
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')
  if (profile.role === 'gestor') redirect('/appointments')
  
  const services = await getServices(supabase)

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Nueva cita</h1>
        <p className="text-gray-600 mt-1">Rellene los datos para crear una nueva cita.</p>
      </div>
      <AppointmentForm services={services} initialScheduledAt={initialScheduledAt} />
    </div>
  )
}
