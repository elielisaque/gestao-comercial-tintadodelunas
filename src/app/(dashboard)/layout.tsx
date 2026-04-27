export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getProfile } from '@/features/auth/queries'
import { signOut } from '@/features/auth/actions'
import Link from 'next/link'
import BottomNav from './BottomNav'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // 1. Verificar sesión
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/login')
  }

  // 2. Obtener el perfil del usuario
  const profile = await getProfile(supabase, user.id)
  const role = ((profile?.role || 'vendedor') as string).trim().toLowerCase()
  const isAdmin = role === 'admin'
  const isGestor = role === 'gestor'
  const isVendedor = role === 'vendedor'
  const isCaja = role === 'caja'
  if (isCaja) redirect('/caja')
  const showReports = isAdmin || isGestor
  const showCashSessions = showReports

  const roleLabel =
    role === 'admin' ? 'Admin' : role === 'gestor' ? 'Gestor' : role === 'caja' ? 'Caja' : role === 'vendedor' ? 'Vendedor' : 'Usuario'

  const initials = (profile?.name || user.email || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')

  return (
    <div className="flex min-h-screen bg-slate-50 flex-col md:flex-row">
      <aside className="hidden md:flex md:w-72 bg-slate-900 text-white flex-col">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <img src="/m3%20app.png" alt="M3 Car Center" className="h-10 w-auto" loading="eager" />
            <div>
              <div className="text-sm font-bold text-white">M3 Car Center</div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Agenda Citas</div>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-white font-bold ring-2 ring-[color:var(--primary,#d21b07)]/40">
              {initials || 'U'}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{profile?.name || user.email}</div>
              <div className="mt-1 inline-flex rounded-full bg-[color:var(--primary,#d21b07)]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[color:var(--primary,#d21b07)]/80">
                {roleLabel}
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 pt-5 space-y-3">
          {!isGestor ? (
            <Link
              href="/appointments/new"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[color:var(--primary,#d21b07)] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-black/25 hover:bg-[color:var(--primary-hover,#a91505)]"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Nueva cita
            </Link>
          ) : null}
          <Link
            href="/rankings"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/5 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-black/10 ring-1 ring-white/10 hover:bg-white/10"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M7 20V10" />
              <path d="M12 20V4" />
              <path d="M17 20v-7" />
            </svg>
            Ranking
          </Link>
          {showCashSessions ? (
            <Link
              href="/cash-sessions"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/5 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-black/10 ring-1 ring-white/10 hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 7h18" />
                <path d="M5 7v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7" />
                <path d="M9 11h6" />
                <path d="M9 15h6" />
              </svg>
              Caja
            </Link>
          ) : null}
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          <Link
            href="/dashboard"
            className="group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/80 hover:bg-slate-800 hover:text-white"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 text-white/50 group-hover:text-[color:var(--primary,#d21b07)]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M3 10.5 12 3l9 7.5v9a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 19.5v-9Z" />
              <path d="M9 22v-7a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v7" />
            </svg>
            Dashboard
          </Link>

          <Link
            href="/appointments"
            className="group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/80 hover:bg-slate-800 hover:text-white"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 text-white/50 group-hover:text-[color:var(--primary,#d21b07)]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M8 3v3M16 3v3" />
              <path d="M3 9h18" />
              <path d="M6 5h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" />
            </svg>
            Agenda
          </Link>

          {isAdmin || isVendedor ? (
            <Link
              href="/services"
              className="group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/80 hover:bg-slate-800 hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-white/50 group-hover:text-[color:var(--primary,#d21b07)]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M6 7h12M6 12h12M6 17h12" />
              </svg>
              Servicios
            </Link>
          ) : null}

          {showReports ? (
            <Link
              href="/reports"
              className="group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/80 hover:bg-slate-800 hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-white/50 group-hover:text-[color:var(--primary,#d21b07)]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 19V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14" />
                <path d="M8 7h8M8 11h8M8 15h6" />
              </svg>
              Informes
            </Link>
          ) : null}

          {showCashSessions ? (
            <Link
              href="/cash-sessions"
              className="group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/80 hover:bg-slate-800 hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-white/50 group-hover:text-[color:var(--primary,#d21b07)]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M3 7h18" />
                <path d="M5 7v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7" />
                <path d="M9 11h6" />
                <path d="M9 15h6" />
              </svg>
              Caja
            </Link>
          ) : null}

        </nav>

        <div className="p-4 border-t border-white/10">
          <form action={signOut}>
            <button
              type="submit"
              className="w-full rounded-xl px-4 py-3 text-left text-sm font-semibold text-white/70 hover:bg-red-500/10 hover:text-red-200"
            >
              Salir
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="md:hidden sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <img src="/m3%20app.png" alt="M3 Car Center" className="h-9 w-auto" loading="eager" />
              <div>
                <div className="text-sm font-bold text-slate-900">M3 Car Center</div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Agenda Citas</div>
              </div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white font-bold ring-2 ring-[color:var(--primary,#d21b07)]/30">
              {initials || 'U'}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto pb-24 md:pb-0">{children}</main>
      </div>

      <BottomNav
        key={role}
        role={(role as any) || 'vendedor'}
        showReports={showReports}
        signOutAction={signOut}
      />
    </div>
  )
}
