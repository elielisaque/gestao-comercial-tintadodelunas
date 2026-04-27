import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Agendar cita — Tintado de Lunas',
  description: 'Agenda tu cita online',
}

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900">
      <div className="mx-auto w-full max-w-xl px-4 py-6">{children}</div>
    </div>
  )
}
