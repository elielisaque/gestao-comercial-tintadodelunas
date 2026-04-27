export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { getServices } from '@/features/services/queries'
import AppointmentForm from '@/features/appointments/components/AppointmentForm'
import { getProfile } from '@/features/auth/queries'
import { redirect } from 'next/navigation'
import Link from 'next/link'

function normalizeAtParam(value: string | undefined): string | null {
  if (!value) return null
  const v = value.trim()
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return v
  return null
}

export default async function CajaNewAppointmentPage({ searchParams }: { searchParams: Promise<{ at?: string }> }) {
  const supabase = await createClient()

  const searchParamsPromise = searchParams
  const userResPromise = supabase.auth.getUser()
  const [{ at }, userRes] = await Promise.all([searchParamsPromise, userResPromise])
  const initialScheduledAt = normalizeAtParam(at) ?? undefined

  const {
    data: { user },
  } = userRes
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role !== 'caja') redirect('/dashboard')

  const services = await getServices(supabase)
  const backHref = initialScheduledAt ? `/caja?date=${initialScheduledAt.split('T')[0]}` : '/caja'

  return (
    <div className="p-6">
      <div className="mb-6 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-slate-900">Nueva cita</h1>
          <p className="mt-1 text-sm font-semibold text-slate-500">Rellene los datos para crear una nueva cita.</p>
        </div>
        <Link
          href={backHref}
          className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
        >
          Volver
        </Link>
      </div>
      <AppointmentForm services={services.map((s) => ({ id: s.id, name: s.name, price: s.price }))} initialScheduledAt={initialScheduledAt} returnToBasePath="/caja" />
    </div>
  )
}
