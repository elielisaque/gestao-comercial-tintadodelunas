export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import ReportFilters from '@/features/reports/components/ReportFilters'
import { getReportByPeriod } from '@/features/reports/queries'
import KpiCard from '@/features/dashboard/components/KpiCard'
import ExportCsvButton from '@/features/reports/components/ExportCsvButton'
import { formatCurrency } from '@/lib/utils'
import { appointmentStatusLabels, appointmentStatusPillClasses } from '@/features/appointments/types'

function money(n: number) {
  return formatCurrency(n)
}

function formatDateEs(iso: string) {
  return new Date(iso).toLocaleDateString('es-ES')
}

function formatTimeEs(iso: string) {
  return new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
}

function paymentMethodLabel(value: string | null | undefined) {
  if (!value) return '—'
  if (value === 'pix') return 'Pix'
  if (value === 'dinheiro') return 'Efectivo'
  if (value === 'cartao_debito') return 'Tarjeta de débito'
  if (value === 'cartao_credito') return 'Tarjeta de crédito'
  if (value === 'transferencia') return 'Transferencia'
  return value
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ start?: string; end?: string }>
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  const role = String(profile.role || '').trim().toLowerCase()
  if (role !== 'admin' && role !== 'gestor') {
    redirect('/appointments')
  }

  const resolved = await searchParams
  const start = resolved.start
  const end = resolved.end

  const report = start && end ? await getReportByPeriod(supabase, start, end) : null

  return (
    <div className="p-8 space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Informes</h1>
        <p className="mt-1 text-gray-600">Genere informes por período y siga los indicadores.</p>
      </div>

      <ReportFilters />

      {!start || !end ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-gray-500 italic">
          Seleccione un período arriba.
        </div>
      ) : (
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm text-gray-600">
              Período: <span className="font-semibold text-gray-900">{start}</span> hasta{' '}
              <span className="font-semibold text-gray-900">{end}</span>
            </div>
            {profile.role === 'admin' ? <ExportCsvButton appointments={report!.appointments} /> : null}
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard label="Facturación total" value={money(report!.total_value)} />
            <KpiCard label="Citas finalizadas" value={String(report!.concluded_count)} />
            <KpiCard label="Tasa de conversión" value={`${report!.conversion_rate}%`} />
            <KpiCard label="Cancelaciones" value={String(report!.cancelled_count)} />
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Fecha</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Hora</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Cliente</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Servicio</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Estado</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Importe</th>
                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Forma de pago</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {report!.appointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-700">{formatDateEs(apt.scheduled_at)}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">{formatTimeEs(apt.scheduled_at)}</td>
                      <td className="px-6 py-4">
                        <div className="text-sm font-semibold text-gray-900">{apt.customer.name}</div>
                        <div className="text-xs text-gray-500">{apt.customer.phone || '—'}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">{apt.service.name}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            appointmentStatusPillClasses[apt.status]
                          }`}
                        >
                          {appointmentStatusLabels[apt.status] || apt.status.split('_').join(' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">{money(apt.price)}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">{paymentMethodLabel(apt.payment_method)}</td>
                    </tr>
                  ))}
                  {report!.appointments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-16 text-center text-gray-400 italic">
                        No se encontraron citas en el período.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
