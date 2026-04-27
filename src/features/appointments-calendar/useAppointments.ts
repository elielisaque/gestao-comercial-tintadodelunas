'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { AppointmentCalendarItem } from './types'
import { addDaysToIsoDate } from '@/lib/dateRange'

type UseAppointmentsOptions = {
  startDate: string
  endDate: string
  taller?: string
  tallers?: string[]
  vendedor?: string
}

function normalizeDateTimeString(value: string): string {
  return value.replace(' ', 'T')
}

export function useAppointments({ startDate, endDate, taller, tallers, vendedor }: UseAppointmentsOptions) {
  const [data, setData] = useState<AppointmentCalendarItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const range = useMemo(() => {
    const start = startDate + 'T00:00:00'
    const endExclusive = addDaysToIsoDate(endDate, 1) + 'T00:00:00'
    return { start, endExclusive }
  }, [startDate, endDate])

  const fetchAppointments = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    const supabase = createClient()

    const base = supabase
      .from('appointments')
      .select(
        `
        id,
        scheduled_at,
        status,
        taller,
        vendedor,
        customer:customers(name, vehicle)
      `
      )
      .gte('scheduled_at', range.start)
      .lt('scheduled_at', range.endExclusive)
      .order('scheduled_at', { ascending: true })

    const withTallers =
      tallers && tallers.length > 0
        ? base.in('taller', tallers)
        : taller
          ? base.ilike('taller', `${taller.trim()}%`)
          : base
    const query = vendedor ? withTallers.eq('vendedor', vendedor) : withTallers

    const res = await query
    if (res.error) {
      setError(res.error.message)
      setData([])
      setIsLoading(false)
      return
    }

    const items = (res.data || []).map((row: any) => {
      const customer = row.customer || null
      const scheduled_at = row.scheduled_at ? normalizeDateTimeString(String(row.scheduled_at)) : ''
      return {
        id: String(row.id),
        scheduled_at,
        status: (row.status ?? null) as any,
        customer_name: customer?.name ?? null,
        vehicle: customer?.vehicle ?? null,
        taller: row.taller ?? null,
        vendedor: row.vendedor ?? null,
      } satisfies AppointmentCalendarItem
    })

    setData(items)
    setIsLoading(false)
  }, [range.endExclusive, range.start, taller, tallers, vendedor])

  useEffect(() => {
    fetchAppointments()
  }, [fetchAppointments])

  return { data, isLoading, error, refetch: fetchAppointments }
}
