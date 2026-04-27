export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { redirect } from 'next/navigation'
import CajaServiceForm from './service-form'

export default async function CajaNewServicePage({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) {
  const { returnTo } = await searchParams
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role !== 'caja') redirect('/dashboard')

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="text-2xl font-extrabold text-slate-900">Nuevo servicio</div>
        <div className="mt-1 text-sm font-semibold text-slate-500">Añadir un ítem al catálogo del TPV</div>
      </div>
      <CajaServiceForm returnTo={returnTo || '/caja'} />
    </div>
  )
}
