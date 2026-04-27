import type { SupabaseClient } from '@supabase/supabase-js'
import type { CashSession, SaleWithItems } from './types'
import { getUtcRangeForLocalDate } from '@/lib/dateRange'

export async function getSaleWithItems(supabase: SupabaseClient, saleId: string): Promise<SaleWithItems | null> {
  const { data, error } = await supabase
    .from('sales')
    .select(
      `
      *,
      items:sale_items(*),
      customer:customers(name, phone, vehicle)
    `
    )
    .eq('id', saleId)
    .single()

  if (error || !data) return null
  return data as any
}

export async function getOpenCashSession(supabase: SupabaseClient, userId: string): Promise<CashSession | null> {
  const { data, error } = await supabase
    .from('cash_sessions')
    .select('*')
    .eq('opened_by', userId)
    .is('closed_at', null)
    .order('opened_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error || !data) return null
  return data as any
}

export async function getCashSessionReport(
  supabase: SupabaseClient,
  sessionId: string
): Promise<
  | {
      session: CashSession
      sales: Array<{
        id: string
        ticket_number: number
        taller: string | null
        vehicle: string | null
        license_plate: string | null
        total_gross: number
        payment_method: string
        created_at: string
        customer: { name: string | null } | null
      }>
    }
  | null
> {
  const sessionPromise = supabase.from('cash_sessions').select('*').eq('id', sessionId).single()
  const salesPromise = supabase
    .from('sales')
    .select('id, ticket_number, taller, vehicle, license_plate, total_gross, payment_method, created_at, customer:customers(name)')
    .eq('session_id', sessionId)
    .order('ticket_number', { ascending: true })

  const [{ data: session, error: sessionError }, { data: sales, error: salesError }] = await Promise.all([
    sessionPromise,
    salesPromise,
  ])

  if (sessionError || !session) return null
  if (salesError) return null

  return { session: session as any, sales: (sales || []) as any }
}

export type CashSessionDailyRow = {
  id: string
  session_id: string | null
  opened_by: string | null
  opened_at: string | null
  closed_at: string | null
  created_at: string | null
  opened_by_name: string | null
  first_sale_at: string | null
  has_session: boolean
  sales_count: number
  total_gross: number
  total_cash: number
  total_card: number
  total_other: number
}

export async function getCashSessionsDailyReport(
  supabase: SupabaseClient,
  date: string,
  opts?: { tz?: string; openedBy?: string }
): Promise<{
  date: string
  sessions: CashSessionDailyRow[]
  totals: { sessions_total: number; sessions_open: number; sessions_closed: number; total_gross: number; total_cash: number; total_card: number; total_other: number; sales_count: number }
}> {
  const tz = opts?.tz || 'Europe/Madrid'
  const range = getUtcRangeForLocalDate(date, tz)

  const salesOfDayRes = await supabase
    .from('sales')
    .select('id, session_id, total_gross, payment_method, created_at')
    .gte('created_at', range.start)
    .lt('created_at', range.endExclusive)

  const salesRows = (salesOfDayRes.data || []) as Array<{
    id: string
    session_id: string | null
    total_gross: number | null
    payment_method: string | null
    created_at: string
  }>

  const sessionIds = Array.from(new Set(salesRows.map((r) => r.session_id).filter(Boolean) as string[]))
  const sessionsById = new Map<string, CashSession>()
  if (sessionIds.length > 0) {
    const sessionsRes = await supabase
      .from('cash_sessions')
      .select('id, opened_by, opened_at, closed_at, created_at')
      .in('id', sessionIds)
    for (const session of (sessionsRes.data || []) as CashSession[]) {
      sessionsById.set(session.id, session)
    }
  }

  const aggregateByKey = new Map<
    string,
    {
      session_id: string | null
      first_sale_at: string | null
      sales_count: number
      total_gross: number
      total_cash: number
      total_card: number
      total_other: number
    }
  >()

  for (const r of salesRows) {
    const key = r.session_id || `no-session:${date}`
    const current = aggregateByKey.get(key) || {
      session_id: r.session_id,
      first_sale_at: r.created_at,
      sales_count: 0,
      total_gross: 0,
      total_cash: 0,
      total_card: 0,
      total_other: 0,
    }
    const value = Number(r.total_gross || 0)
    const method = String(r.payment_method || '').trim().toLowerCase()
    current.sales_count += 1
    current.total_gross += value
    if (!current.first_sale_at || r.created_at < current.first_sale_at) current.first_sale_at = r.created_at
    if (method === 'dinheiro') current.total_cash += value
    else if (method === 'cartao_credito' || method === 'cartao_debito') current.total_card += value
    else current.total_other += value
    aggregateByKey.set(key, current)
  }

  const filteredAggregates = Array.from(aggregateByKey.entries()).filter(([, agg]) => {
    if (!opts?.openedBy) return true
    if (!agg.session_id) return false
    const session = sessionsById.get(agg.session_id)
    return session?.opened_by === opts.openedBy
  })

  const sessions = filteredAggregates
    .map(([, agg]) => (agg.session_id ? sessionsById.get(agg.session_id) : null))
    .filter(Boolean) as CashSession[]

  const openedByIds = Array.from(new Set(sessions.map((s) => s.opened_by).filter(Boolean)))
  const profilesById = new Map<string, { id: string; name: string | null }>()

  if (openedByIds.length > 0) {
    const profilesRes = await supabase.from('profiles').select('id, name').in('id', openedByIds)
    if (!profilesRes.error) {
      for (const p of (profilesRes.data || []) as Array<{ id: string; name: string | null }>) {
        profilesById.set(p.id, p)
      }
    }
  }

  const rows: CashSessionDailyRow[] = filteredAggregates.map(([key, agg]) => {
    const session = agg.session_id ? sessionsById.get(agg.session_id) : null
    const profile = session?.opened_by ? profilesById.get(session.opened_by) : null
    return {
      id: session?.id || key,
      session_id: agg.session_id,
      opened_by: session?.opened_by || null,
      opened_at: session?.opened_at || null,
      closed_at: session?.closed_at || null,
      created_at: session?.created_at || null,
      opened_by_name: profile?.name ?? null,
      first_sale_at: agg.first_sale_at,
      has_session: Boolean(session),
      sales_count: agg.sales_count,
      total_gross: agg.total_gross,
      total_cash: agg.total_cash,
      total_card: agg.total_card,
      total_other: agg.total_other,
    }
  }).sort((a, b) => {
    const aDate = a.opened_at || a.first_sale_at || ''
    const bDate = b.opened_at || b.first_sale_at || ''
    return aDate.localeCompare(bDate)
  })

  const totals = rows.reduce(
    (acc, r) => {
      acc.sessions_total += 1
      if (r.closed_at) acc.sessions_closed += 1
      else acc.sessions_open += 1
      acc.sales_count += r.sales_count
      acc.total_gross += r.total_gross
      acc.total_cash += r.total_cash
      acc.total_card += r.total_card
      acc.total_other += r.total_other
      return acc
    },
    { sessions_total: 0, sessions_open: 0, sessions_closed: 0, total_gross: 0, total_cash: 0, total_card: 0, total_other: 0, sales_count: 0 }
  )

  return { date, sessions: rows, totals }
}
