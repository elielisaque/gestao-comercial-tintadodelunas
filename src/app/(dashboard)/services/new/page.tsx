import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import ServiceForm from '@/features/services/components/ServiceForm'
import { createService } from '@/features/services/actions'

export default async function NewServicePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  if (profile.role !== 'admin') redirect('/services')

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Nuevo servicio</h1>
        <p className="text-gray-600 mt-1">Rellene los datos para registrar un nuevo servicio.</p>
      </div>
      <ServiceForm action={createService} />
    </div>
  )
}
