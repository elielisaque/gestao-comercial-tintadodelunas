import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { addDaysToIsoDate, getUtcRangeForLocalDate } from '@/lib/dateRange'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function buildDateList(start: string, end: string) {
  const dates: string[] = []
  let cur = start
  while (cur <= end) {
    dates.push(cur)
    cur = addDaysToIsoDate(cur, 1)
  }
  return dates
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const start = url.searchParams.get('start')
  const end = url.searchParams.get('end')
  const taller = url.searchParams.get('taller')
  const vendedor = url.searchParams.get('vendedor')

  if (!start || !end || !isIsoDate(start) || !isIsoDate(end)) {
    return NextResponse.json({ error: 'Rango de fechas inválido.' }, { status: 400 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const dates = buildDateList(start, end)
  const tz = 'Europe/Madrid'

  const applyFilters = (q: any) => {
    const withTaller = taller ? q.ilike('taller', `${taller.trim()}%`) : q
    return vendedor ? withTaller.eq('vendedor', vendedor) : withTaller
  }

  const byDate = await applyFilters(supabase.from('appointments').select('created_date_madrid, status'))
    .gte('created_date_madrid', start)
    .lte('created_date_madrid', end)

  let rows: Array<{ created_date_madrid: string | null; status: string | null }> = []

  if (byDate.error && String(byDate.error.message || '').includes('created_date_madrid')) {
    for (const d of dates) {
      const range = getUtcRangeForLocalDate(d, tz)
      const res = await applyFilters(supabase.from('appointments').select('status'))
        .gte('created_at', range.start)
        .lt('created_at', range.endExclusive)

      if (res.error) return NextResponse.json({ error: 'No se pudo cargar la serie diaria.' }, { status: 500 })

      for (const r of (res.data || []) as Array<{ status: string | null }>) {
        rows.push({ created_date_madrid: d, status: r.status })
      }
    }
  } else if (byDate.error) {
    return NextResponse.json({ error: 'No se pudo cargar la serie diaria.' }, { status: 500 })
  } else {
    rows = (byDate.data || []) as any
  }

  const counts = new Map<string, number>()
  for (const d of dates) counts.set(d, 0)

  for (const r of rows) {
    const d = r.created_date_madrid
    if (!d) continue
    const status = String(r.status || '').trim().toLowerCase()
    if (status === 'cancelada' || status === 'no_show') continue
    counts.set(d, (counts.get(d) || 0) + 1)
  }

  const series = dates.map((d) => ({ date: d, count: counts.get(d) || 0 }))

  return NextResponse.json({ start, end, series }, { headers: { 'Cache-Control': 'no-store' } })
}
