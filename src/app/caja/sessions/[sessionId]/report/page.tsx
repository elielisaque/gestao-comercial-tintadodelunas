export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { redirect } from 'next/navigation'
import { getCashSessionReport } from '@/features/sales/queries'
import PrintClient from './PrintClient'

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

function formatEur(value: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value)
}

export default async function CajaSessionReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ sessionId: string }>
  searchParams: Promise<{ print?: string; returnTo?: string }>
}) {
  const { sessionId } = await params
  const { print, returnTo } = await searchParams
  const shouldPrint = print === '1'
  const returnToValue = typeof returnTo === 'string' && returnTo ? returnTo : null
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role !== 'caja' && role !== 'admin') redirect('/dashboard')

  const report = await getCashSessionReport(supabase as any, sessionId)
  if (!report) redirect('/caja')

  if (role !== 'admin' && report.session.opened_by !== user.id) redirect('/caja')

  const sales = report.sales || []
  const totals = sales.reduce(
    (acc, s) => {
      const gross = Number(s.total_gross || 0)
      acc.total_gross += gross
      if (s.payment_method === 'dinheiro') acc.total_cash += gross
      if (s.payment_method === 'cartao_credito') acc.total_card += gross
      return acc
    },
    { total_gross: 0, total_cash: 0, total_card: 0 }
  )

  return (
    <div className="min-h-screen bg-slate-100 p-6 print:bg-white print:p-0">
      <style>{`
        @media print {
          @page { size: 80mm 297mm; margin: 0; }
          html, body { width: 80mm; }
          html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          #report-receipt { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; }
          #report-receipt, #report-receipt * { color: #000 !important; }
        }
      `}</style>

      <div className="print:hidden">
        <PrintClient sessionId={sessionId} returnTo={returnToValue} />
      </div>
      {shouldPrint ? (
        <script
          dangerouslySetInnerHTML={{
            __html: 'window.setTimeout(function(){try{window.print()}catch(e){}},250);',
          }}
        />
      ) : null}

      <div className="mx-auto max-w-md print:mx-auto print:max-w-none print:w-[72.1mm]">
        <div id="report-receipt" className="rounded-xl bg-white p-6 shadow-sm print:shadow-none print:rounded-none print:p-2">
          <div className="text-center">
            <div className="text-sm font-extrabold text-slate-900">Informe de caja</div>
            <div className="mt-1 text-[11px] font-semibold text-slate-500">
              Sesión · {formatDateTimeMadrid(report.session.opened_at)} → {formatDateTimeMadrid(report.session.closed_at)}
            </div>
          </div>

          <div className="mt-4 border-t border-dashed border-slate-300 pt-4 text-xs font-semibold text-slate-700">
            <div className="flex items-center justify-between">
              <span>Coches</span>
              <span className="font-extrabold">{sales.length}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Total</span>
              <span className="font-extrabold">{formatEur(totals.total_gross)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Efectivo</span>
              <span className="font-extrabold">{formatEur(totals.total_cash)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Tarjeta</span>
              <span className="font-extrabold">{formatEur(totals.total_card)}</span>
            </div>
          </div>

          <div className="mt-4 border-t border-dashed border-slate-300 pt-4">
            <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">Ventas</div>

            {sales.length === 0 ? (
              <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-500">
                Ninguna venta en esta sesión.
              </div>
            ) : (
              <div className="mt-2 space-y-2">
                {sales.map((s) => {
                  const paymentLabel = s.payment_method === 'dinheiro' ? 'Efectivo' : 'Tarjeta'
                  return (
                    <div key={s.id} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-extrabold">
                            #{s.ticket_number} · {formatTimeMadrid(s.created_at)}
                          </div>
                          <div className="mt-0.5 truncate text-slate-600">
                            {s.vehicle || '—'}
                            {s.license_plate ? ` · ${s.license_plate}` : ''}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-extrabold">{formatEur(Number(s.total_gross || 0))}</div>
                          <div className="mt-0.5 text-[11px] font-bold text-slate-500">{paymentLabel}</div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="mt-6 text-center text-[10px] font-semibold text-slate-500">Cierre de caja</div>
        </div>
      </div>
    </div>
  )
}
