export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { redirect } from 'next/navigation'
import { signOut } from '@/features/auth/actions'
import { getOpenCashSession } from '@/features/sales/queries'
import { closeCashSession, openCashSession } from '@/features/sales/actions'
import Link from 'next/link'
import { TALLER_CONFIGS } from '@/features/booking/types'

export default async function CashSessionsLayout({ children }: { children: React.ReactNode }) {
  const primary = TALLER_CONFIGS['m3-car-center'].primaryColor
  const primaryHover = primary.toUpperCase() === '#EA7100' ? '#C96000' : '#A91505'
  const primarySoft = primary.toUpperCase() === '#EA7100' ? '#FFF7F0' : '#FFF1F0'

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role !== 'caja' && role !== 'admin' && role !== 'gestor') redirect('/dashboard')
  const isCaja = role === 'caja'

  const openSession = await getOpenCashSession(supabase as any, user.id)
  const openedAtLabel = openSession
    ? new Intl.DateTimeFormat('es-ES', {
        timeZone: 'Europe/Madrid',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(openSession.opened_at))
    : null

  return (
    <div
      className="min-h-screen bg-slate-50"
      style={{
        ['--primary' as any]: primary,
        ['--primary-hover' as any]: primaryHover,
        ['--primary-soft' as any]: primarySoft,
      }}
    >
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-9 w-1 shrink-0 rounded-full bg-[color:var(--primary,#4f46e5)]" />
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-slate-900">CAJA M3 Car Center</div>
              <div className="mt-0.5 text-[11px] font-bold text-slate-500">
                {openSession ? `Sesión abierta · ${openedAtLabel}` : 'Sesión cerrada'}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isCaja ? (
              <Link
                href="/caja/appointments/new"
                className="rounded-lg bg-[color:var(--primary,#4f46e5)] px-3 py-2 text-xs font-extrabold text-white hover:bg-[color:var(--primary-hover,#6366f1)]"
              >
                Nueva cita
              </Link>
            ) : null}
            <details className="relative">
              <summary className="list-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50">
                Más
              </summary>
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                {openSession ? (
                  <Link
                    href={`/caja/sessions/${encodeURIComponent(openSession.id)}/report?print=1&returnTo=${encodeURIComponent('/cash-sessions')}`}
                    className="block rounded-lg px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                  >
                    Informe
                  </Link>
                ) : null}
                <Link
                  href="/cash-sessions"
                  className="block rounded-lg px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                >
                  Historial
                </Link>
                <Link
                  href="/dashboard"
                  className="block rounded-lg px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                >
                  Dashboard
                </Link>
                {isCaja ? (
                  <>
                    <div className="my-1 border-t border-slate-200" />
                    {openSession ? (
                      <form action={closeCashSession}>
                        <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-xs font-extrabold text-slate-700 hover:bg-slate-50">
                          Cerrar sesión
                        </button>
                      </form>
                    ) : (
                      <form action={openCashSession}>
                        <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-xs font-extrabold text-slate-700 hover:bg-slate-50">
                          Abrir sesión
                        </button>
                      </form>
                    )}
                  </>
                ) : null}
                <div className="my-1 border-t border-slate-200" />
                <form action={signOut}>
                  <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-xs font-extrabold text-slate-700 hover:bg-slate-50">
                    Salir
                  </button>
                </form>
              </div>
            </details>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl">{children}</main>
    </div>
  )
}
