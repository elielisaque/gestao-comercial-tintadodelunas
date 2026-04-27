import { getIsoDateInTimeZone } from '@/lib/dateRange'
import AppointmentsCalendar from '@/features/appointments-calendar/AppointmentsCalendar'

function normalizeDateParam(value: string | undefined): string | null {
  if (!value) return null
  const v = value.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  return null
}

export default async function AppointmentsCalendarPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams
  const today = getIsoDateInTimeZone('Europe/Madrid')
  const initialDate = normalizeDateParam(date) ?? today
  return <AppointmentsCalendar initialDate={initialDate} />
}
