import { createClient } from '@/lib/supabase/server'
import { getAppointmentsByDate } from '@/features/appointments/queries'
import { getProfile } from '@/features/auth/queries'
import { appointmentStatusLabels, appointmentStatusPillClasses } from '@/features/appointments/types'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatCurrency } from '@/lib/utils'
import { getIsoDateInTimeZone, getLocalDateTimePartsInTimeZone } from '@/lib/dateRange'

interface PageProps {
  searchParams: Promise<{ date?: string }>
}

export default async function AppointmentsPage({ searchParams }: PageProps) {
  const supabase = await createClient()
  
  // 1. Obtener fecha del searchParam o usar hoy
  const searchParamsPromise = searchParams
  const userResPromise = supabase.auth.getUser()
  const [resolvedSearchParams, userRes] = await Promise.all([searchParamsPromise, userResPromise])

  const { date: dateParam } = resolvedSearchParams
  const today = getIsoDateInTimeZone('Europe/Madrid')
  const currentDate = dateParam || today

  // 2. Verificar sesión y perfil
  const { data: { user } } = userRes
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  const appointments =
    profile.role === 'vendedor'
      ? await getAppointmentsByDate(supabase, currentDate, { vendedor: profile.name })
      : await getAppointmentsByDate(supabase, currentDate)
  const isVendedor = profile.role === 'vendedor'
  const isGestor = profile.role === 'gestor'

  // 3. Cálculos para la navegación por fecha (evitando problemas de zona horaria)
  const dateParts = currentDate.split('-').map(Number)
  const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2])
  
  const prevDate = new Date(dateObj)
  prevDate.setDate(dateObj.getDate() - 1)
  
  const nextDate = new Date(dateObj)
  nextDate.setDate(dateObj.getDate() + 1)

  const formatDateISO = (d: Date) => {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  const displayDate = dateObj.toLocaleDateString('es-ES')

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Citas</h1>
          <p className="text-gray-500">Agenda diaria de servicios</p>
        </div>

        <div className="flex h-12 items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2 shadow-sm">
          <Link 
            href={`/appointments?date=${formatDateISO(prevDate)}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-600 font-bold hover:bg-gray-100 transition-colors"
          >
            ←
          </Link>
          <span className="flex-1 text-center font-bold text-gray-700 tabular-nums leading-none">
            {displayDate}
          </span>
          <Link 
            href={`/appointments?date=${formatDateISO(nextDate)}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-600 font-bold hover:bg-gray-100 transition-colors"
          >
            →
          </Link>
        </div>

        {profile.role !== 'gestor' ? (
          <Link
            href="/appointments/new"
            className="inline-flex items-center justify-center bg-[color:var(--primary,#d21b07)] hover:bg-[color:var(--primary-hover,#a91505)] text-white font-bold py-2.5 px-6 rounded-lg shadow transition-colors"
          >
            + Nueva cita
          </Link>
        ) : null}
      </div>

      {/* Lista de citas */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Hora</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Cliente</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Vehículo</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Taller</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Vendedor</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Servicio</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Importe</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Estado</th>
                {!isGestor ? (
                  <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Acciones</th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {appointments.length > 0 ? (
                appointments.map((apt) => {
                  const parts = getLocalDateTimePartsInTimeZone(apt.scheduled_at, 'Europe/Madrid')
                  const time = parts?.time ?? '—'

                  return (
                    <tr key={apt.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 text-sm font-bold text-gray-900">{time}</td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-gray-900">{apt.customer.name}</div>
                        <div className="text-xs text-gray-500">{apt.customer.phone || '—'}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{apt.customer.vehicle || '—'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{apt.taller || '—'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{apt.vendedor || '—'}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{apt.service.name}</td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{formatCurrency(apt.price)}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            appointmentStatusPillClasses[apt.status]
                          }`}
                        >
                          {appointmentStatusLabels[apt.status] || apt.status.replace('_', ' ')}
                        </span>
                      </td>
                      {!isGestor ? (
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <Link
                              href={`/appointments/${apt.id}/edit`}
                              className="text-xs font-semibold text-[color:var(--primary,#d21b07)] hover:underline"
                            >
                              Editar
                            </Link>
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={isGestor ? 8 : 9} className="px-6 py-16 text-center text-gray-400 italic bg-gray-50/30">
                    No hay citas para este día.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
