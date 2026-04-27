import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getWeeklyMetrics } from '@/features/dashboard/queries'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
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

  if (!user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const metrics = await getWeeklyMetrics(supabase, start, end, taller || undefined, vendedor || undefined)
  return NextResponse.json(metrics, { headers: { 'Cache-Control': 'no-store' } })
}
