export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { redirect } from 'next/navigation'
import { getSaleWithItems } from '@/features/sales/queries'
import PrintClient from './PrintClient'

function formatEur(value: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value)
}

function formatDateTime(iso: string) {
  const d = new Date(iso)
  const date = d.toLocaleDateString('es-ES')
  const time = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  return `${date} ${time}`
}

export default async function CajaTicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ saleId: string }>
  searchParams: Promise<{ print?: string; returnTo?: string }>
}) {
  const { saleId } = await params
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
  if (role !== 'caja') redirect('/dashboard')

  const sale = await getSaleWithItems(supabase as any, saleId)
  if (!sale) redirect('/caja')

  const paymentLabel = sale.payment_method === 'dinheiro' ? 'Efectivo' : 'Tarjeta'

  return (
    <div className="min-h-screen bg-slate-100 p-6 print:bg-white print:p-0">
      <style>{`
        @media print {
          @page { size: 80mm 297mm; margin: 0; }
          html, body { width: 80mm; }
          html, body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          #ticket-receipt { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; }
          #ticket-receipt, #ticket-receipt * { color: #000 !important; }
        }
      `}</style>
      <div className="print:hidden">
        <PrintClient saleId={saleId} returnTo={returnToValue} />
      </div>
      {shouldPrint ? (
        <script
          dangerouslySetInnerHTML={{
            __html: 'window.setTimeout(function(){try{window.print()}catch(e){}},250);',
          }}
        />
      ) : null}
      <div className="mx-auto max-w-md print:mx-auto print:max-w-none print:w-[72.1mm]">
        <div id="ticket-receipt" className="rounded-xl bg-white p-6 shadow-sm print:shadow-none print:rounded-none print:p-2">
          <div className="text-center">
            <h1 className="text-sm font-extrabold text-slate-900">M3 Car Center</h1>
            <h2 className="mt-1 text-xs font-semibold text-slate-500">C/ de Móstoles, 93, 28942 Fuenlabrada, Madrid</h2>
          </div>

          <div className="mt-4 text-xs font-semibold text-slate-700">
            <div className="flex items-center justify-between">
              <span>Ticket</span>
              <span className="font-extrabold">#{sale.ticket_number}</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Fecha</span>
              <span>{formatDateTime(sale.created_at)}</span>
            </div>
          </div>

          <div className="mt-4 border-t border-dashed border-slate-300 pt-4">
            {sale.customer ? (
              <div className="text-xs font-semibold text-slate-700">
                <div className="truncate">{sale.customer.name || '—'}</div>
                <div className="truncate text-slate-500">{sale.vehicle || sale.customer.vehicle || ''}</div>
                {sale.license_plate ? <div className="truncate text-slate-500">{sale.license_plate}</div> : null}
              </div>
            ) : null}
          </div>

          <div className="mt-4 border-t border-dashed border-slate-300 pt-4">
            <div className="space-y-2">
              {sale.items.map((it) => (
                <div key={it.id} className="text-xs font-semibold text-slate-800">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-extrabold">{it.name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {it.qty} x {formatEur(Number(it.unit_price_gross))}
                      </div>
                    </div>
                    <div className="shrink-0 font-extrabold">{formatEur(Number(it.line_total_gross))}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-dashed border-slate-300 pt-4 text-xs font-semibold text-slate-700">
            <div className="flex items-center justify-between text-base font-extrabold text-slate-900">
              <span>Total</span>
              <span>{formatEur(Number(sale.total_gross))}</span>
            </div>
          </div>

          <div className="mt-4 border-t border-dashed border-slate-300 pt-4 text-xs font-semibold text-slate-700">
            <div className="flex items-center justify-between">
              <span>Pagado</span>
              <span className="font-extrabold">{paymentLabel}</span>
            </div>
          </div>

          <div className="mt-6 text-center text-[10px] font-semibold text-slate-500">
            Gracias · Conserve este ticket
          </div>
        </div>
      </div>
    </div>
  )
}
