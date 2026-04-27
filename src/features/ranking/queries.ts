import { SupabaseClient } from '@supabase/supabase-js'
import { getUtcRangeForLocalDate } from '@/lib/dateRange'

export type RankingRow = {
  vendedor: string
  citas: number
  faturamento: number
}

function normalizeVendedor(value: unknown) {
  return String(value || '').trim()
}

function toNumber(value: unknown) {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

function aggregate(rows: Array<{ vendedor: unknown; status: unknown; price: unknown }>): RankingRow[] {
  const map = new Map<string, RankingRow>()
  for (const r of rows) {
    const vendedor = normalizeVendedor(r.vendedor)
    if (!vendedor) continue
    const status = String(r.status || '').trim().toLowerCase()
    if (status === 'cancelada' || status === 'no_show') continue

    const current = map.get(vendedor) || { vendedor, citas: 0, faturamento: 0 }
    current.citas += 1
    current.faturamento += toNumber(r.price)
    map.set(vendedor, current)
  }
  return Array.from(map.values())
}

async function fetchAppointmentsForDaily(
  supabase: SupabaseClient,
  date: string,
  opts?: { taller?: string }
): Promise<Array<{ vendedor: unknown; status: unknown; price: unknown }>> {
  const base = supabase.from('appointments').select('vendedor, status, price')
  const queryTaller = opts?.taller ? base.ilike('taller', `${opts.taller.trim()}%`) : base

  const byDate = await queryTaller.eq('created_date_madrid', date)
  if (byDate.error && String(byDate.error.message || '').includes('created_date_madrid')) {
    const range = getUtcRangeForLocalDate(date, 'Europe/Madrid')
    const fallback = await queryTaller.gte('created_at', range.start).lt('created_at', range.endExclusive)
    if (fallback.error) throw new Error('No se pudo cargar el ranking del día.')
    return (fallback.data || []) as any
  }

  if (byDate.error) throw new Error('No se pudo cargar el ranking del día.')
  return (byDate.data || []) as any
}

async function fetchAppointmentsForWeekly(
  supabase: SupabaseClient,
  startDate: string,
  endDate: string,
  opts?: { taller?: string }
): Promise<Array<{ vendedor: unknown; status: unknown; price: unknown }>> {
  const base = supabase.from('appointments').select('vendedor, status, price')
  const queryTaller = opts?.taller ? base.ilike('taller', `${opts.taller.trim()}%`) : base

  const byDate = await queryTaller.gte('created_date_madrid', startDate).lte('created_date_madrid', endDate)
  if (byDate.error && String(byDate.error.message || '').includes('created_date_madrid')) {
    const startRange = getUtcRangeForLocalDate(startDate, 'Europe/Madrid').start
    const endExclusive = getUtcRangeForLocalDate(addDays(endDate, 1), 'Europe/Madrid').start
    const fallback = await queryTaller.gte('created_at', startRange).lt('created_at', endExclusive)
    if (fallback.error) throw new Error('No se pudo cargar el ranking de la semana.')
    return (fallback.data || []) as any
  }

  if (byDate.error) throw new Error('No se pudo cargar el ranking de la semana.')
  return (byDate.data || []) as any
}

export async function getDailyRanking(
  supabase: SupabaseClient,
  date: string,
  opts?: { taller?: string }
): Promise<RankingRow[]> {
  const rows = await fetchAppointmentsForDaily(supabase, date, opts)
  return aggregate(rows)
}

function addDays(date: string, days: number) {
  const [y, m, d] = date.split('-').map(Number)
  const base = new Date(Date.UTC(y, m - 1, d))
  base.setUTCDate(base.getUTCDate() + days)
  return base.toISOString().slice(0, 10)
}

export function getWeekRangeIso(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  const day = dt.getUTCDay()
  const diff = (day + 6) % 7
  const start = addDays(date, -diff)
  const end = addDays(start, 6)
  return { start, end }
}

export async function getWeeklyRanking(
  supabase: SupabaseClient,
  startDate: string,
  endDate: string,
  opts?: { taller?: string }
): Promise<RankingRow[]> {
  const rows = await fetchAppointmentsForWeekly(supabase, startDate, endDate, opts)
  return aggregate(rows)
}
