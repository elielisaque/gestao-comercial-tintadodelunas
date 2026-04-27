import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { getAppointmentById } from '@/features/appointments/queries'
import { getServices } from '@/features/services/queries'
import AppointmentEditForm from '@/features/appointments/components/AppointmentEditForm'

export default async function EditAppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  if (profile.role === 'gestor') {
    redirect('/appointments')
  }

  const [appointment, services] = await Promise.all([getAppointmentById(supabase, id), getServices(supabase)])
  if (!appointment) redirect('/appointments')
  
  if (profile.role === 'vendedor' && String(appointment.vendedor || '').trim() !== String(profile.name || '').trim()) {
    redirect('/appointments')
  }

  return (
    <div className="p-8">
      <AppointmentEditForm appointment={appointment} services={services} lockVendedor={profile.role === 'vendedor'} />
    </div>
  )
}
