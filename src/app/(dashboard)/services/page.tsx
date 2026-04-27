import { createClient } from '@/lib/supabase/server'
import { getServices } from '@/features/services/queries'
import ServiceList from '@/features/services/components/ServiceList'
import Link from 'next/link'
import { getProfile } from '@/features/auth/queries'
import { redirect } from 'next/navigation'

export default async function ServicesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  const services = await getServices(supabase)
  const canManage = profile.role === 'admin'

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Servicios</h1>
        {canManage ? (
          <Link
            href="/services/new"
            className="inline-flex items-center justify-center px-4 py-2 bg-[color:var(--primary,#d21b07)] text-white font-semibold rounded-md shadow-sm hover:bg-[color:var(--primary-hover,#a91505)] transition-colors"
          >
            Nuevo servicio
          </Link>
        ) : null}
      </div>
      <ServiceList services={services} canManage={canManage} />
    </div>
  )
}
