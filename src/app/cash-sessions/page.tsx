export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { getCashSessionsDailyReport } from '@/features/sales/queries'
import { getIsoDateInTimeZone } from '@/lib/dateRange'
import KpiCard from '@/features/dashboard/components/KpiCard'
import { formatCurrency } from '@/lib/utils'

function normalizeDateParam(value: string | undefined): string | null {
  if (!value) return null
  const v = value.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  return null
}

function formatDateISO(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatTimeMadrid(iso: string | null | undefined) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export default async function CashSessionsPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const supabase = await createClient()

  const searchParamsPromise = searchParams
  const userResPromise = supabase.auth.getUser()
  const [{ date }, userRes] = await Promise.all([searchParamsPromise, userResPromise])

  const {
    data: { user },
  } = userRes
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  const role = String(profile.role || '').trim().toLowerCase()
  const canSee = role === 'admin' || role === 'gestor' || role === 'caja'
  if (!canSee) redirect('/dashboard')

  const today = getIsoDateInTimeZone('Europe/Madrid')
  const currentDate = normalizeDateParam(date) || today

  const dateParts = currentDate.split('-').map(Number)
  const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2])
  const prevDate = new Date(dateObj)
  prevDate.setDate(dateObj.getDate() - 1)
  const nextDate = new Date(dateObj)
  nextDate.setDate(dateObj.getDate() + 1)

  const report = await getCashSessionsDailyReport(supabase as any, currentDate, {
    tz: 'Europe/Madrid',
    openedBy: role === 'caja' ? user.id : undefined,
  })

  const headerDateRaw = dateObj.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const headerDate = headerDateRaw.charAt(0).toUpperCase() + headerDateRaw.slice(1)

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Historial de sesiones</h1>
          <div className="mt-1 text-sm font-semibold text-slate-500">{headerDate}</div>
        </div>

        <div className="flex h-11 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2 shadow-sm">
          <Link
            href={`/cash-sessions?date=${formatDateISO(prevDate)}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-700 font-bold hover:bg-slate-50 transition-colors"
          >
            ←
          </Link>
          <span className="flex-1 text-center font-extrabold text-slate-700 tabular-nums leading-none">
            {dateObj.toLocaleDateString('es-ES')}
          </span>
          <Link
            href={`/cash-sessions?date=${formatDateISO(nextDate)}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-700 font-bold hover:bg-slate-50 transition-colors"
          >
            →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <KpiCard label="Sesiones" value={String(report.totals.sessions_total)} color="indigo" />
        <KpiCard label="Ventas" value={formatCurrency(report.totals.total_gross)} color="emerald" />
        <KpiCard label="Efectivo" value={formatCurrency(report.totals.total_cash)} color="amber" />
        <KpiCard label="Tarjeta" value={formatCurrency(report.totals.total_card)} color="blue" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Apertura</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Cierre</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider">Operador</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider text-center">Tickets</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider text-right">Total</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider text-right">Efectivo</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider text-right">Tarjeta</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider text-right">Otros</th>
                <th className="px-6 py-4 text-xs font-extrabold text-slate-500 uppercase tracking-wider text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.sessions.length > 0 ? (
                report.sessions.map((s) => {
                  const detailHref = s.session_id
                    ? `/cash-sessions/${encodeURIComponent(s.session_id)}?returnTo=${encodeURIComponent(
                        `/cash-sessions?date=${currentDate}`
                      )}`
                    : null
                  const openLabel = formatTimeMadrid(s.opened_at || s.first_sale_at)

                  return (
                    <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 text-sm font-extrabold text-slate-900">
                        {detailHref ? <Link href={detailHref} className="hover:underline">{openLabel}</Link> : openLabel}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">
                        {s.closed_at ? formatTimeMadrid(s.closed_at) : '—'}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">
                        {s.opened_by_name || (s.has_session ? '—' : 'Sin sesión')}
                      </td>
                      <td className="px-6 py-4 text-sm font-extrabold text-slate-900 text-center tabular-nums">
                        {String(s.sales_count)}
                      </td>
                      <td className="px-6 py-4 text-sm font-extrabold text-slate-900 text-right tabular-nums">
                        {formatCurrency(s.total_gross)}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700 text-right tabular-nums">
                        {formatCurrency(s.total_cash)}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700 text-right tabular-nums">
                        {formatCurrency(s.total_card)}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700 text-right tabular-nums">
                        {formatCurrency(s.total_other)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                            !s.has_session
                              ? 'bg-slate-100 text-slate-700'
                              : s.closed_at
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {!s.has_session ? 'Sin sesión' : s.closed_at ? 'Cerrada' : 'Abierta'}
                        </span>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center text-slate-400 italic bg-slate-50/30">
                    No hay sesiones de caja para este día.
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

