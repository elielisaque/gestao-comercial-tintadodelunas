import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getWeeklyCreatedCount } from '@/features/dashboard/queries'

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

  const count = await getWeeklyCreatedCount(supabase, start, end, {
    taller: taller || undefined,
    vendedor: vendedor || undefined,
  })

  return NextResponse.json({ count })
}
