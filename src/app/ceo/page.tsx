import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getProfile } from '@/features/auth/queries'
import { getDailyProgress } from '@/features/dashboard/queries'
import KpiCard from '@/features/dashboard/components/KpiCard'
import DailyProgressBars from '@/features/dashboard/components/DailyProgressBars'
import AutoRefresh from '@/features/dashboard/components/AutoRefresh'
import { formatCurrency } from '@/lib/utils'
import { getIsoDateInTimeZone } from '@/lib/dateRange'

export default async function CeoPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')
  if (profile.role !== 'gestor') redirect('/dashboard')

  const resolved = await searchParams
  const today = getIsoDateInTimeZone('Europe/Madrid')
  const currentDate = resolved.date || today

  const progress = await getDailyProgress(supabase, currentDate)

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

  const subMoney = (n: number | null) => (n != null ? `de ${formatCurrency(n)}` : undefined)

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <div className="mt-1 text-gray-600">{headerDate}</div>
        </div>

        <div className="flex h-12 items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2 shadow-sm">
          <Link
            href={`/ceo?date=${formatDateISO(prevDate)}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 font-bold hover:bg-gray-100 transition-colors"
          >
            ←
          </Link>
          <span className="flex-1 text-center font-bold text-gray-700 tabular-nums leading-none">
            {dateObj.toLocaleDateString('es-ES')}
          </span>
          <Link
            href={`/ceo?date=${formatDateISO(nextDate)}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 font-bold hover:bg-gray-100 transition-colors"
          >
            →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
        <KpiCard
          label="Facturación del día"
          value={formatCurrency(progress.total_value)}
          sub={subMoney(progress.goal?.target_value ?? null)}
          color="emerald"
        />
        <KpiCard label="Citas de hoy" value={String(progress.total_scheduled)} color="indigo" />
      </div>

      {progress.goal ? (
        <DailyProgressBars
          totalValue={progress.total_value}
          targetValue={progress.goal.target_value ?? null}
          concludedCount={progress.concluded_count}
          targetCount={progress.goal.target_count ?? null}
        />
      ) : null}

      <AutoRefresh />
    </div>
  )
}
