import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'
import { getIsoDateInTimeZone } from '@/lib/dateRange'
import { getDailyRanking, getWeekRangeIso, getWeeklyRanking } from '@/features/ranking/queries'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function sortByCitasDesc<T extends { citas: number; faturamento: number }>(rows: T[]) {
  return [...rows].sort((a, b) => (b.citas !== a.citas ? b.citas - a.citas : b.faturamento - a.faturamento))
}

export default async function RankingsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>
}) {
  const supabase = await createClient()
  const searchParamsPromise = searchParams
  const userResPromise = supabase.auth.getUser()
  const [resolved, userRes] = await Promise.all([searchParamsPromise, userResPromise])
  const {
    data: { user },
  } = userRes
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  const role = String(profile.role || '').trim().toLowerCase()
  if (role !== 'admin' && role !== 'gestor' && role !== 'vendedor') redirect('/dashboard')

  const today = getIsoDateInTimeZone('Europe/Madrid')
  const currentDate = resolved.date && isIsoDate(resolved.date) ? resolved.date : today
  const { start: weekStart, end: weekEnd } = getWeekRangeIso(currentDate)

  let dailyRows: Awaited<ReturnType<typeof getDailyRanking>> = []
  let weeklyRows: Awaited<ReturnType<typeof getWeeklyRanking>> = []
  let errorMessage: string | null = null

  try {
    ;[dailyRows, weeklyRows] = await Promise.all([
      getDailyRanking(supabase, currentDate),
      getWeeklyRanking(supabase, weekStart, weekEnd),
    ])
  } catch (e: any) {
    errorMessage = e?.message || 'No se pudo cargar el ranking.'
  }

  const dailySorted = sortByCitasDesc(dailyRows)
  const weeklySorted = sortByCitasDesc(weeklyRows)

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

  const baseQuery = ''

  return (
    <div className="p-8 space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Ranking</h1>
          <div className="mt-1 text-gray-600">Citas por vendedor</div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          <div className="flex h-12 items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-2 shadow-sm">
            <Link
              href={`/rankings?date=${formatDateISO(prevDate)}${baseQuery}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 font-bold hover:bg-gray-100 transition-colors"
            >
              ←
            </Link>
            <span className="flex-1 text-center font-bold text-gray-700 tabular-nums leading-none">
              {dateObj.toLocaleDateString('es-ES')}
            </span>
            <Link
              href={`/rankings?date=${formatDateISO(nextDate)}${baseQuery}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-gray-700 font-bold hover:bg-gray-100 transition-colors"
            >
              →
            </Link>
          </div>
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {errorMessage}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/40">
            <div className="text-lg font-bold text-gray-900">Hoy</div>
          </div>
          <RankingTable rows={dailySorted} />
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/40">
            <div className="text-lg font-bold text-gray-900">Semana</div>
            <div className="mt-1 text-xs font-semibold text-gray-500">
              {weekStart} hasta {weekEnd}
            </div>
          </div>
          <RankingTable rows={weeklySorted} />
        </div>
      </div>
    </div>
  )
}

function RankingTable({ rows }: { rows: Array<{ vendedor: string; citas: number }> }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-gray-50/50 border-b border-gray-100">
            <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">#</th>
            <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">Vendedor</th>
            <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase text-center">Citas</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.length > 0 ? (
            rows.map((r, idx) => (
              <tr key={`${r.vendedor}-${idx}`} className="hover:bg-gray-50/40 transition-colors">
                <td className="px-6 py-4 text-sm font-bold text-gray-900">{idx + 1}</td>
                <td className="px-6 py-4 text-sm font-semibold text-gray-900">{r.vendedor}</td>
                <td className="px-6 py-4 text-sm font-semibold text-gray-900 text-center tabular-nums">{r.citas}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={3} className="px-6 py-12 text-center text-gray-400 italic">
                No se encontraron registros.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
