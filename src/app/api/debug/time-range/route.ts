import { NextResponse } from 'next/server'
import { getIsoDateInTimeZone, getUtcRangeForLocalDate } from '@/lib/dateRange'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const date = url.searchParams.get('date')
  const tz = url.searchParams.get('tz') || 'Europe/Madrid'

  if (!date || !isIsoDate(date)) {
    return NextResponse.json({ error: 'Invalid date.' }, { status: 400 })
  }

  const range = getUtcRangeForLocalDate(date, tz)
  const nowIsoInTz = getIsoDateInTimeZone(tz)

  return NextResponse.json(
    {
      tz,
      date,
      nowIsoInTz,
      range,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}

