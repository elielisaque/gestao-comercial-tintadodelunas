'use client'

export default function PrintClient({ sessionId, returnTo }: { sessionId: string; returnTo: string | null }) {
  const backHref = returnTo ? returnTo : '/caja'
  const printHref = `/caja/sessions/${encodeURIComponent(sessionId)}/report?print=1${returnTo ? `&returnTo=${encodeURIComponent(returnTo)}` : ''}`

  return (
    <div className="mb-4 flex items-center justify-between gap-2 print:hidden">
      <a href={backHref} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
        Volver
      </a>
      <a href={printHref} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-bold text-white hover:bg-slate-800">
        Imprimir
      </a>
    </div>
  )
}
