import { createClient } from '@/lib/supabase/server'
import { CancelWidget } from '@/features/booking/components/CancelWidget'

type AppointmentRow = {
  id: string
  scheduled_at: string
  status: string
  taller: string
  service: { id: string; name: string } | null
}

export default async function BookingCancelPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params

  const supabase = await createClient()
  const { data: appointment, error } = await supabase
    .from('appointments')
    .select('id, scheduled_at, status, taller, service:services(id, name)')
    .eq('cancel_token', token)
    .maybeSingle()

  if (error || !appointment) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] px-4 py-6">
        <div className="mx-auto w-full max-w-[480px]">
          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-sm">
            <div className="text-[18px] font-bold text-[#1C1C1C]">Cancelar cita</div>
            <div className="mt-4 h-px w-full bg-[#E5E5E5]" />
            <p className="mt-4 text-[13px] text-[#4F4F4F]">Cita no encontrada</p>
          </div>
        </div>
      </div>
    )
  }

  if (appointment.status === 'cancelada') {
    return (
      <div className="min-h-screen bg-[#F5F5F5] px-4 py-6">
        <div className="mx-auto w-full max-w-[480px]">
          <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-sm">
            <div className="text-[18px] font-bold text-[#1C1C1C]">Cancelar cita</div>
            <div className="mt-4 h-px w-full bg-[#E5E5E5]" />
            <p className="mt-4 text-[13px] text-[#4F4F4F]">Esta cita ya fue cancelada</p>
          </div>
        </div>
      </div>
    )
  }

  const rawService = (appointment as any).service
  const normalized: AppointmentRow = {
    id: String((appointment as any).id),
    scheduled_at: String((appointment as any).scheduled_at),
    status: String((appointment as any).status),
    taller: String((appointment as any).taller),
    service: Array.isArray(rawService) ? (rawService[0] ? { id: String(rawService[0].id), name: String(rawService[0].name) } : null) : rawService,
  }

  return <CancelWidget token={token} appointment={normalized} />
}
