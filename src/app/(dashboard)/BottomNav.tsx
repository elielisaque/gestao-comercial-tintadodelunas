'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { UserRole } from '@/features/auth/types'

function Icon({ name, active }: { name: 'home' | 'calendar' | 'target' | 'more'; active?: boolean }) {
  const cls = active ? 'text-[color:var(--primary,#d21b07)]' : 'text-slate-400'
  if (name === 'home') {
    return (
      <svg viewBox="0 0 24 24" className={`h-5 w-5 ${cls}`} fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 10.5 12 3l9 7.5v9a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 19.5v-9Z" />
        <path d="M9 22v-7a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v7" />
      </svg>
    )
  }
  if (name === 'calendar') {
    return (
      <svg viewBox="0 0 24 24" className={`h-5 w-5 ${cls}`} fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M8 3v3M16 3v3" />
        <path d="M3 9h18" />
        <path d="M6 5h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Z" />
      </svg>
    )
  }
  if (name === 'target') {
    return (
      <svg viewBox="0 0 24 24" className={`h-5 w-5 ${cls}`} fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
        <path d="M12 2a10 10 0 1 0 10 10" />
        <path d="M22 2 12 12" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 ${cls}`} fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
      <path d="M19 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
      <path d="M5 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
    </svg>
  )
}

export default function BottomNav({
  role,
  showReports,
  signOutAction,
}: {
  role?: UserRole
  showReports?: boolean
  signOutAction: (formData: FormData) => void
}) {
  const pathname = usePathname()
  const [isMoreOpen, setIsMoreOpen] = useState(false)
  const normalizedRole = (String(role || '').trim().toLowerCase() as UserRole) || 'vendedor'

  const rankingHref = '/rankings'

  const canSeeReports = showReports ?? (normalizedRole === 'admin' || normalizedRole === 'gestor')
  const canSeeServices = normalizedRole === 'admin' || normalizedRole === 'vendedor'

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')

  return (
    <>
      {isMoreOpen ? (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden" onClick={() => setIsMoreOpen(false)} />
      ) : null}

      {isMoreOpen ? (
        <div className="fixed bottom-20 left-1/2 z-50 w-[92%] max-w-sm -translate-x-1/2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl md:hidden">
          <div className="flex flex-col">
            {canSeeServices ? (
              <Link
                href="/services"
                onClick={() => setIsMoreOpen(false)}
                className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Servicios
                <span className="text-slate-400">›</span>
              </Link>
            ) : null}
            {canSeeReports ? (
              <>
                <Link
                  href="/reports"
                  onClick={() => setIsMoreOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Informes
                  <span className="text-slate-400">›</span>
                </Link>
                <Link
                  href="/cash-sessions"
                  onClick={() => setIsMoreOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Caja
                  <span className="text-slate-400">›</span>
                </Link>
              </>
            ) : null}
            <form action={signOutAction} className="mt-1">
              <button
                type="submit"
                className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                Salir
                <span className="text-red-300">›</span>
              </button>
            </form>
          </div>
        </div>
      ) : null}

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/90 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between px-6 pb-3 pt-2">
          <Link href="/dashboard" className="flex flex-1 flex-col items-center gap-1 py-1">
            <Icon name="home" active={isActive('/dashboard')} />
            <span
              className={`text-[10px] font-semibold ${isActive('/dashboard') ? 'text-[color:var(--primary,#d21b07)]' : 'text-slate-500'}`}
            >
              Dashboard
            </span>
          </Link>

          <Link href="/appointments-calendar" className="flex flex-1 flex-col items-center gap-1 py-1">
            <Icon name="calendar" active={isActive('/appointments-calendar')} />
            <span
              className={`text-[10px] font-semibold ${isActive('/appointments-calendar') ? 'text-[color:var(--primary,#d21b07)]' : 'text-slate-500'}`}
            >
              Agenda
            </span>
          </Link>

          <div className="flex flex-1 items-center justify-center">
            <Link
              href="/appointments/new"
              className="-mt-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[color:var(--primary,#d21b07)] text-white shadow-xl shadow-black/25 hover:bg-[color:var(--primary-hover,#a91505)]"
              aria-label="Nueva cita"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </Link>
          </div>

          <Link href={rankingHref} className="flex flex-1 flex-col items-center gap-1 py-1">
            <Icon name="target" active={isActive(rankingHref)} />
            <span
              className={`text-[10px] font-semibold ${isActive(rankingHref) ? 'text-[color:var(--primary,#d21b07)]' : 'text-slate-500'}`}
            >
              Ranking
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setIsMoreOpen((v) => !v)}
            className="flex flex-1 flex-col items-center gap-1 py-1"
          >
            <Icon name="more" active={isMoreOpen} />
            <span
              className={`text-[10px] font-semibold ${isMoreOpen ? 'text-[color:var(--primary,#d21b07)]' : 'text-slate-500'}`}
            >
              Más
            </span>
          </button>
        </div>
      </nav>
    </>
  )
}
