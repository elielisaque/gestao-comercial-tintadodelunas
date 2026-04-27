import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import KpiCard from '@/features/dashboard/components/KpiCard'
import AutoRefresh from '@/features/dashboard/components/AutoRefresh'
import { formatCurrency } from '@/lib/utils'
import { getAppointmentsCreatedByDate } from '@/features/appointments/queries'
import { getWeeklyCreatedCount } from '@/features/dashboard/queries'
import MyGoalProgress from './MyGoalProgress'
import { getIsoDateInTimeZone } from '@/lib/dateRange'

export default async function MyGoalPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>
}) {
  const supabase = await createClient()

  const searchParamsPromise = searchParams
  const userResPromise = supabase.auth.getUser()
  const [resolved, userRes] = await Promise.all([searchParamsPromise, userResPromise])

  const { data: { user } } = userRes
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')
  if (String(profile.role || '').trim().toLowerCase() !== 'vendedor') redirect('/dashboard')

  const today = getIsoDateInTimeZone('Europe/Madrid')
  const currentDate = resolved.date || today
  const vendedorName = profile.name

  const dateParts = currentDate.split('-').map(Number)
  const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2])
  const prevDate = new Date(dateObj)
  prevDate.setDate(dateObj.getDate() - 1)
  const nextDate = new Date(dateObj)
  nextDate.setDate(dateObj.getDate() + 1)

  const weekStart = new Date(dateObj)
  const diff = (weekStart.getDay() + 6) % 7
  weekStart.setDate(dateObj.getDate() - diff)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 6)

  const toIso = (d: Date) => {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  const [appointments, weeklyCount] = await Promise.all([
    getAppointmentsCreatedByDate(supabase, currentDate, { vendedor: vendedorName }),
    getWeeklyCreatedCount(supabase, toIso(weekStart), toIso(weekEnd), { vendedor: vendedorName }),
  ])

  const dailyCount = appointments.filter((a) => a.status !== 'cancelada' && a.status !== 'no_show').length
  const dailyValue = appointments.reduce((acc, a) => {
    if (a.status === 'cancelada' || a.status === 'no_show') return acc
    return acc + (a.price ?? 0)
  }, 0)

  const formatDateISO = (d: Date) => {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  const headerDateRaw = dateObj.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  const headerDate = headerDateRaw.charAt(0).toUpperCase() + headerDateRaw.slice(1)

  const dailyTargetCount = profile.target_count ?? null
  const weeklyTargetCount = profile.target_weekly_count ?? null

  return (
    <div className="p-8 space-y-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mi meta</h1>
          <div className="mt-1 text-gray-600">{headerDate}</div>
        </div>

        <div className="flex h-12 items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2 shadow-sm">
          <Link
            href={`/my-goal?date=${formatDateISO(prevDate)}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 font-bold hover:bg-gray-100 transition-colors"
          >
            ←
          </Link>
          <span className="flex-1 text-center font-bold text-gray-700 tabular-nums leading-none">
            {dateObj.toLocaleDateString('es-ES')}
          </span>
          <Link
            href={`/my-goal?date=${formatDateISO(nextDate)}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 font-bold hover:bg-gray-100 transition-colors"
          >
            →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Citas de hoy" value={String(dailyCount)} color="indigo" />
        <KpiCard label="Facturación del día" value={formatCurrency(dailyValue)} color="emerald" />
      </div>

      <MyGoalProgress
        dailyCurrent={dailyCount}
        dailyTarget={dailyTargetCount}
        weeklyCurrent={weeklyCount}
        weeklyTarget={weeklyTargetCount || null}
      />

      <AutoRefresh />
    </div>
  )
}
