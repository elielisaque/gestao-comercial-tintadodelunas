import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { TALLER_CONFIGS } from '@/features/booking/types'
import type { TallerConfig, TallerSlug } from '@/features/booking/types'
import { BookingWidget } from '@/features/booking/components/BookingWidget'

type ServiceRow = { id: string; name: string; price: number }

export async function generateMetadata({ params }: { params: Promise<{ taller: string }> }): Promise<Metadata> {
  const { taller } = await params
  const config = (TALLER_CONFIGS as Record<string, TallerConfig>)[taller]
  const displayName = config?.slug === 'collado-villalba' ? 'M3 Collado Villalba' : config?.name
  if (!displayName) return { title: 'Agendar cita — Tintado de Lunas' }
  return { title: `Agendar cita — ${displayName} — Tintado de Lunas` }
}

export default async function BookingTallerPage({ params }: { params: Promise<{ taller: string }> }) {
  const { taller } = await params
  const config = (TALLER_CONFIGS as Record<string, TallerConfig>)[taller]
  if (!config) notFound()

  const supabase = await createClient()
  const { data: services, error } = await supabase
    .from('services')
    .select('id, name, price')
    .eq('active', true)
    .or(
      [
        'name.ilike.LÁMINA%',
        'name.ilike.LAMINA%',
        'name.eq.QUITAR Y PONER TINTADO',
        'name.eq.SOLO QUITAR TINTADO ANTIGUO',
      ].join(',')
    )
    .order('name', { ascending: true })

  if (error || !services) {
    return (
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <h1 className="text-lg font-semibold">Agendar cita</h1>
        <p className="mt-2 text-sm text-zinc-600">No se pudieron cargar los servicios. Intenta de nuevo.</p>
      </div>
    )
  }

  return (
    <BookingWidget
      config={config}
      services={services as ServiceRow[]}
      tallerSlug={taller as TallerSlug}
    />
  )
}
