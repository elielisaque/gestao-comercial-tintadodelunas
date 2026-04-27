import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getDailyProgress, getWeeklyCreatedCount } from '@/features/dashboard/queries'
import { getProfile } from '@/features/auth/queries'
import AutoRefresh from '@/features/dashboard/components/AutoRefresh'
import DashboardTallerPanel from '@/features/dashboard/components/DashboardTallerPanel'
import { getIsoDateInTimeZone } from '@/lib/dateRange'

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>
}) {
  const supabase = await createClient()

  const searchParamsPromise = searchParams
  const userResPromise = supabase.auth.getUser()

  const [resolvedSearchParams, userRes] = await Promise.all([searchParamsPromise, userResPromise])
  const today = getIsoDateInTimeZone('Europe/Madrid')
  const currentDate = resolvedSearchParams.date || today

  const { data: { user } } = userRes
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  const isVendedor = profile.role === 'vendedor'
  const vendedorName = profile.name

  const [progress, dailyTargetCount, weeklyTargetCount, weeklyCreatedCount] = await Promise.all([
    isVendedor ? getDailyProgress(supabase, currentDate, undefined, undefined, vendedorName) : getDailyProgress(supabase, currentDate),
    isVendedor ? Promise.resolve(profile.target_count ?? null) : Promise.resolve(null),
    isVendedor ? Promise.resolve(profile.target_weekly_count ?? null) : Promise.resolve(null),
    (async () => {
      if (!isVendedor) return null
      const [y, m, d] = currentDate.split('-').map(Number)
      const dateObj = new Date(y, m - 1, d)
      const day = dateObj.getDay()
      const diff = (day + 6) % 7
      const start = new Date(dateObj)
      start.setDate(dateObj.getDate() - diff)
      const end = new Date(start)
      end.setDate(start.getDate() + 6)
      const toIso = (dt: Date) => {
        const yy = dt.getFullYear()
        const mm = String(dt.getMonth() + 1).padStart(2, '0')
        const dd = String(dt.getDate()).padStart(2, '0')
        return `${yy}-${mm}-${dd}`
      }
      return getWeeklyCreatedCount(supabase, toIso(start), toIso(end), { vendedor: vendedorName })
    })(),
  ])

  const dateParts = currentDate.split('-').map(Number)
  const dateObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2])
  const prevDate = new Date(dateObj)
  prevDate.setDate(dateObj.getDate() - 1)
  const nextDate = new Date(dateObj)
  nextDate.setDate(dateObj.getDate() + 1)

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

  return (
    <div className="p-8 space-y-10">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <div className="mt-1 text-gray-600">{headerDate}</div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <div className="flex h-12 items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2 shadow-sm">
            <Link
              href={`/dashboard?date=${formatDateISO(prevDate)}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 font-bold hover:bg-gray-100 transition-colors"
            >
              ←
            </Link>
            <span className="flex-1 text-center font-bold text-gray-700 tabular-nums leading-none">
              {dateObj.toLocaleDateString('es-ES')}
            </span>
            <Link
              href={`/dashboard?date=${formatDateISO(nextDate)}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 font-bold hover:bg-gray-100 transition-colors"
            >
              →
            </Link>
          </div>
        </div>
      </div>

      <DashboardTallerPanel
        initialProgress={progress}
        currentDate={currentDate}
        userRole={profile.role}
        vendedorName={isVendedor ? vendedorName : null}
        dailyTargetCount={dailyTargetCount}
        weeklyTargetCount={weeklyTargetCount}
        weeklyCreatedCount={weeklyCreatedCount}
      />

      <AutoRefresh />
    </div>
  )
}
