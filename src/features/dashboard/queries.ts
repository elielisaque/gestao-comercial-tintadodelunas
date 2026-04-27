import { SupabaseClient } from '@supabase/supabase-js'
import { getGoalForDate } from '@/features/goals/queries'
import { Goal } from '@/features/goals/types'
import { AppointmentStatus } from '@/features/appointments/types'
import { addDaysToIsoDate, getUtcRangeForLocalDate } from '@/lib/dateRange'

export interface DailyMetrics {
  total_value: number
  concluded_count: number
  total_scheduled: number
  pending_count: number
  cancelled_count: number
}

export interface DailyProgress extends DailyMetrics {
  goal: Goal | null
  value_progress: number | null
  count_progress: number | null
}

export interface WeeklyMetrics {
  total_created: number
  total_revenue: number
}

export async function getDailyMetrics(
  supabase: SupabaseClient,
  date: string,
  createdBy?: string,
  taller?: string,
  vendedor?: string
): Promise<DailyMetrics> {
  const tz = 'Europe/Madrid'
  const scheduledRange = getUtcRangeForLocalDate(date, tz)
  const createdRange = getUtcRangeForLocalDate(date, tz)

  const fetchExecuted = async () => {
    const executedQueryBase = supabase.from('appointments').select('status')
    const executedQueryTaller = taller ? executedQueryBase.ilike('taller', `${taller.trim()}%`) : executedQueryBase
    const executedQuery = vendedor
      ? executedQueryTaller.eq('vendedor', vendedor)
      : createdBy
        ? executedQueryTaller.eq('created_by', createdBy)
        : executedQueryTaller

    const res = await executedQuery.eq('scheduled_date_madrid', date)
    if (res.error && String(res.error.message || '').includes('scheduled_date_madrid')) {
      const fallback = await executedQuery.gte('scheduled_at', scheduledRange.start).lt('scheduled_at', scheduledRange.endExclusive)
      return { data: fallback.data as any[] | null, error: fallback.error as any | null }
    }
    return { data: res.data as any[] | null, error: res.error as any | null }
  }

  const fetchSold = async () => {
    const soldQueryBase = supabase.from('appointments').select('status, price')
    const soldQueryTaller = taller ? soldQueryBase.ilike('taller', `${taller.trim()}%`) : soldQueryBase
    const soldQuery = vendedor
      ? soldQueryTaller.eq('vendedor', vendedor)
      : createdBy
        ? soldQueryTaller.eq('created_by', createdBy)
        : soldQueryTaller

    const res = await soldQuery.eq('created_date_madrid', date)
    if (res.error && String(res.error.message || '').includes('created_date_madrid')) {
      const fallback = await soldQuery.gte('created_at', createdRange.start).lt('created_at', createdRange.endExclusive)
      return { data: fallback.data as any[] | null, error: fallback.error as any | null }
    }
    return { data: res.data as any[] | null, error: res.error as any | null }
  }

  const [{ data: executedData, error: executedError }, { data: soldData, error: soldError }] = await Promise.all([
    fetchExecuted(),
    fetchSold(),
  ])

  if (executedError || soldError) {
    throw new Error('No se pudieron cargar las métricas del día.')
  }

  const executedRows = (executedData || []) as { status: AppointmentStatus | null }[]
  const soldRows = (soldData || []) as { status: AppointmentStatus | null; price: unknown }[]

  let total_value = 0
  let concluded_count = 0
  let total_scheduled = 0
  let pending_count = 0
  let cancelled_count = 0

  for (const row of executedRows) {
    if (row.status === 'concluida') {
      concluded_count += 1
    }
  }

  for (const row of soldRows) {
    if (row.status && row.status !== 'cancelada' && row.status !== 'no_show') {
      const v = row.price == null ? 0 : Number(row.price)
      total_value += Number.isFinite(v) ? v : 0
    }

    if (row.status === 'agendada' || row.status === 'confirmada') {
      pending_count += 1
    }

    if (row.status === 'cancelada' || row.status === 'no_show') {
      cancelled_count += 1
    } else {
      total_scheduled += 1
    }
  }

  return {
    total_value,
    concluded_count,
    total_scheduled,
    pending_count,
    cancelled_count,
  }
}

export async function getDailyProgress(
  supabase: SupabaseClient,
  date: string,
  createdBy?: string,
  taller?: string,
  vendedor?: string
): Promise<DailyProgress> {
  const [metrics, goal] = await Promise.all([
    getDailyMetrics(supabase, date, createdBy, taller, vendedor),
    getGoalForDate(supabase, date),
  ])

  const value_progress =
    goal?.target_value != null && goal.target_value > 0 ? (metrics.total_value / goal.target_value) * 100 : null

  const count_progress =
    goal?.target_count != null && goal.target_count > 0 ? (metrics.concluded_count / goal.target_count) * 100 : null

  return {
    ...metrics,
    goal,
    value_progress,
    count_progress,
  }
}

export async function getWeeklyMetrics(
  supabase: SupabaseClient,
  startDate: string,
  endDate: string,
  taller?: string,
  vendedor?: string
): Promise<WeeklyMetrics> {
  const tz = 'Europe/Madrid'
  const startRange = getUtcRangeForLocalDate(startDate, tz).start
  const endExclusive = getUtcRangeForLocalDate(addDaysToIsoDate(endDate, 1), tz).start

  const base = supabase.from('appointments').select('status, price')
  const baseTaller = taller ? base.ilike('taller', `${taller.trim()}%`) : base
  const query = vendedor ? baseTaller.eq('vendedor', vendedor) : baseTaller

  const byDate = await query.gte('created_date_madrid', startDate).lte('created_date_madrid', endDate)
  const fallback =
    byDate.error && String(byDate.error.message || '').includes('created_date_madrid')
      ? await query.gte('created_at', startRange).lt('created_at', endExclusive)
      : byDate

  if (fallback.error) throw new Error('No se pudieron cargar las métricas semanales.')

  const rows = (fallback.data || []) as Array<{ status: AppointmentStatus | null; price: unknown }>

  let total_created = 0
  let total_revenue = 0
  for (const row of rows) {
    if (!row.status) continue
    if (row.status === 'cancelada' || row.status === 'no_show') continue
    total_created += 1
    const v = row.price == null ? 0 : Number(row.price)
    total_revenue += Number.isFinite(v) ? v : 0
  }

  return { total_created, total_revenue }
}

export async function getDailyCreatedSummary(
  supabase: SupabaseClient,
  date: string,
  opts?: { vendedor?: string; taller?: string }
): Promise<{ created_count: number; created_value: number }> {
  const start = date + 'T00:00:00'
  const end = date + 'T23:59:59'

  const queryBase = supabase
    .from('appointments')
    .select('status, price')
    .gte('created_at', start)
    .lt('created_at', end)

  const queryVendedor = opts?.vendedor ? queryBase.eq('vendedor', opts.vendedor) : queryBase
  const query = opts?.taller ? queryVendedor.ilike('taller', `${opts.taller.trim()}%`) : queryVendedor

  const { data, error } = await query

  if (error) {
    throw new Error('No se pudieron cargar las métricas del día.')
  }

  const rows = (data || []) as { status: AppointmentStatus; price: number | null }[]

  let created_count = 0
  let created_value = 0
  for (const row of rows) {
    if (row.status === 'cancelada' || row.status === 'no_show') continue
    created_count += 1
    created_value += row.price ?? 0
  }

  return { created_count, created_value }
}

export async function getWeeklyCreatedCount(
  supabase: SupabaseClient,
  startDate: string,
  endDate: string,
  opts?: { vendedor?: string; taller?: string }
): Promise<number> {
  const start = startDate + 'T00:00:00'
  const endExclusive = addDaysToIsoDate(endDate, 1) + 'T00:00:00'

  const queryBase = supabase
    .from('appointments')
    .select('status')
    .gte('created_at', start)
    .lt('created_at', endExclusive)

  const queryVendedor = opts?.vendedor ? queryBase.eq('vendedor', opts.vendedor) : queryBase
  const query = opts?.taller ? queryVendedor.ilike('taller', `${opts.taller.trim()}%`) : queryVendedor

  const { data, error } = await query
  if (error) throw new Error('No se pudieron cargar las métricas semanales.')

  const rows = (data || []) as { status: AppointmentStatus }[]
  let count = 0
  for (const row of rows) {
    if (row.status === 'cancelada' || row.status === 'no_show') continue
    count += 1
  }
  return count
}
