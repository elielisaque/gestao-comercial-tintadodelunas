import { getIsoDateInTimeZone } from '@/lib/dateRange'
import AppointmentsCalendar from '@/features/appointments-calendar/AppointmentsCalendar'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'

function normalizeDateParam(value: string | undefined): string | null {
  if (!value) return null
  const v = value.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  return null
}

export default async function CajaPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const supabase = await createClient()
  const { date: dateParam } = await searchParams
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const profile = user ? await getProfile(supabase, user.id) : null
  const name = String(profile?.name || '').trim().toLowerCase()

  const allowedTallers =
    name === 'caja m3' ? (['M3 Car Center', 'Grand Prix'] as const) : (undefined as undefined | readonly string[])

  const today = getIsoDateInTimeZone('Europe/Madrid')
  const currentDate = normalizeDateParam(dateParam) || today

  const quickTallerFilters =
    name === 'caja m3'
      ? ([
          { label: 'M3 Fuenlabrada', value: 'M3 Car Center' },
          { label: 'M3 Collado', value: 'Grand Prix' },
        ] as const)
      : undefined

  return (
    <AppointmentsCalendar
      initialDate={currentDate}
      fixedView="day"
      defaultTaller={name === 'caja m3' ? 'M3 Car Center' : undefined}
      allowedTallers={allowedTallers ? Array.from(allowedTallers) : undefined}
      posBasePath="/caja/tpv"
      createBasePath="/caja/appointments/new"
      editBasePath="/caja/appointments"
      quickTallerFilters={quickTallerFilters ? Array.from(quickTallerFilters) : undefined}
    />
  )
}
