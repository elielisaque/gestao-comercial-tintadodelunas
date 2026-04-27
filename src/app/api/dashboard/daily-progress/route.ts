export const dynamic = 'force-dynamic'
export const revalidate = 0

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getDailyProgress } from '@/features/dashboard/queries'

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const date = url.searchParams.get('date')
  const taller = url.searchParams.get('taller')

  if (!date || !isIsoDate(date)) {
    return NextResponse.json({ error: 'Fecha inválida.' }, { status: 400 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const progress = await getDailyProgress(supabase, date, undefined, taller || undefined)
  return NextResponse.json(progress, { headers: { 'Cache-Control': 'no-store' } })
}
