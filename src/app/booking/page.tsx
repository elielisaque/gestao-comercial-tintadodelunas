import Link from 'next/link'
import { TALLER_CONFIGS } from '@/features/booking/types'

export default function BookingHubPage() {
  const talleres = Object.values(TALLER_CONFIGS)

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-white p-5 shadow-sm">
        <div className="text-lg font-extrabold text-zinc-900">Hub de agendas</div>
        <div className="mt-1 text-sm font-semibold text-zinc-600">Acesso rápido aos links de booking por unidade.</div>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {talleres.map((t) => {
          const href = `/booking/${t.slug}`
          const accent = t.primaryColor
          return (
            <Link
              key={t.slug}
              href={href}
              className="group rounded-xl border bg-white p-4 shadow-sm transition hover:-translate-y-[1px] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[color:var(--primary,#d21b07)]"
              style={{ borderColor: `${accent}40` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-zinc-900">{t.name}</div>
                  <div className="mt-1 truncate text-sm font-semibold text-zinc-600">{t.address}</div>
                </div>
                <div
                  className="shrink-0 rounded-lg px-3 py-2 text-xs font-extrabold text-white"
                  style={{ backgroundColor: accent }}
                >
                  Abrir
                </div>
              </div>
              <div className="mt-3 text-xs font-bold text-zinc-500 group-hover:text-zinc-700">{href}</div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

