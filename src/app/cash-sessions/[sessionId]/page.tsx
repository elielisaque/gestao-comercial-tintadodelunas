export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { getCashSessionReport } from '@/features/sales/queries'
import KpiCard from '@/features/dashboard/components/KpiCard'
import { formatCurrency } from '@/lib/utils'

function formatDateTimeMadrid(iso: string | null) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

function formatTimeMadrid(iso: string) {
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

function paymentMethodLabel(value: string | null | undefined) {
  const v = String(value || '').trim().toLowerCase()
  if (!v) return '—'
  if (v === 'pix') return 'Pix'
  if (v === 'dinheiro') return 'Efectivo'
  if (v === 'cartao_debito') return 'Tarjeta de débito'
  if (v === 'cartao_credito') return 'Tarjeta de crédito'
  if (v === 'transferencia') return 'Transferencia'
  return value as string
}

export default async function CashSessionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<{ returnTo?: string }>
}) {
  const supabase = await createClient()

  const paramsPromise = params
  const searchParamsPromise = searchParams
  const userResPromise = supabase.auth.getUser()
  const [{ sessionId }, { returnTo }, userRes] = await Promise.all([paramsPromise, searchParamsPromise, userResPromise])

  const {
    data: { user },
  } = userRes
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  const role = String(profile.role || '').trim().toLowerCase()
  const canSee = role === 'admin' || role === 'gestor' || role === 'caja'
  if (!canSee) redirect('/dashboard')

  const report = await getCashSessionReport(supabase as any, sessionId)
  if (!report) redirect('/cash-sessions')

  if (role === 'caja' && report.session.opened_by !== user.id) {
    redirect('/cash-sessions')
  }

  const sales = report.sales || []
  const totals = sales.reduce(
    (acc, s) => {
      const gross = Number(s.total_gross || 0)
      acc.total_gross += gross
      const method = String(s.payment_method || '').trim().toLowerCase()
      if (method === 'dinheiro') acc.total_cash += gross
      else if (method === 'cartao_credito' || method === 'cartao_debito') acc.total_card += gross
      else acc.total_other += gross
      return acc
    },
    { total_gross: 0, total_cash: 0, total_card: 0, total_other: 0 }
  )

  const backHref = typeof returnTo === 'string' && returnTo ? returnTo : '/cash-sessions'

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <Link
              href={backHref}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
            >
              Volver
            </Link>
            <h1 className="truncate text-2xl font-extrabold text-slate-900">Sesión de caja</h1>
          </div>
          <div className="mt-3 text-sm font-semibold text-slate-600">
            <span className="text-slate-500">Apertura:</span> {formatDateTimeMadrid(report.session.opened_at)} ·{' '}
            <span className="text-slate-500">Cierre:</span> {formatDateTimeMadrid(report.session.closed_at)}
          </div>
          <div className="mt-1 text-xs font-semibold text-slate-500">ID: {report.session.id}</div>
        </div>

        <div className="shrink-0">
          <span
            className={`inline-flex rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider ${
              report.session.closed_at ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            {report.session.closed_at ? 'Cerrada' : 'Abierta'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <KpiCard label="Tickets" value={String(sales.length)} color="indigo" />
        <KpiCard label="Total" value={formatCurrency(totals.total_gross)} color="emerald" />
        <KpiCard label="Efectivo" value={formatCurrency(totals.total_cash)} color="amber" />
        <KpiCard label="Tarjeta" value={formatCurrency(totals.total_card)} color="blue" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Ticket</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Hora</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Cliente</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Vehículo</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider text-right">Total</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Pago</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sales.length > 0 ? (
                sales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 text-sm font-extrabold text-slate-900 tabular-nums">#{s.ticket_number}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-700">{formatTimeMadrid(s.created_at)}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-700">{s.customer?.name || '—'}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-700">{s.vehicle || '—'}</td>
                    <td className="px-6 py-4 text-sm font-extrabold text-slate-900 text-right tabular-nums">
                      {formatCurrency(Number(s.total_gross || 0))}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-700">{paymentMethodLabel(s.payment_method)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-slate-400 italic bg-slate-50/30">
                    No hay tickets registrados en esta sesión.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totals.total_other ? (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-700">
          Otros métodos: <span className="font-extrabold">{formatCurrency(totals.total_other)}</span>
        </div>
      ) : null}
    </div>
  )
}

