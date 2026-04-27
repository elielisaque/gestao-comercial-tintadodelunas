function pad2(n: number) {
  return String(n).padStart(2, '0')
}

export function addDaysToIsoDate(date: string, days: number) {
  const [year, month, day] = date.split('-').map(Number)
  const d = new Date(Date.UTC(year, month - 1, day))
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function getIsoDateInTimeZone(timeZone: string, date = new Date()) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  const parts = dtf.formatToParts(date)
  let year = ''
  let month = ''
  let day = ''
  for (const p of parts) {
    if (p.type === 'year') year = p.value
    if (p.type === 'month') month = p.value
    if (p.type === 'day') day = p.value
  }

  return `${year}-${month}-${day}`
}

function getTimeZoneOffsetMinutes(timeZone: string, date: Date) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    hour12: false,
  })

  const parts = dtf.formatToParts(date)
  const map: Record<string, number> = {}
  for (const p of parts) {
    if (p.type === 'literal') continue
    map[p.type] = Number(p.value)
  }

  const asUtc =
    map.hour === 24
      ? Date.UTC(map.year, map.month - 1, map.day + 1, 0, map.minute, map.second)
      : Date.UTC(map.year, map.month - 1, map.day, map.hour, map.minute, map.second)
  return (asUtc - date.getTime()) / 60000
}

export function getUtcIsoForLocalDateTime(
  datePart: string,
  hour: number,
  minute: number,
  timeZone: string
): string {
  const [year, month, day] = datePart.split('-').map(Number)
  const utcGuessMs = Date.UTC(year, month - 1, day, hour, minute, 0)
  const guess = new Date(utcGuessMs)
  const offset1 = getTimeZoneOffsetMinutes(timeZone, guess)
  let utcMs = utcGuessMs - offset1 * 60_000

  const adjusted = new Date(utcMs)
  const offset2 = getTimeZoneOffsetMinutes(timeZone, adjusted)
  if (offset2 !== offset1) {
    utcMs = utcGuessMs - offset2 * 60_000
  }

  return new Date(utcMs).toISOString()
}

function normalizeIsoLikeDateTime(value: string) {
  const v = value.includes('T') ? value : value.replace(' ', 'T')
  return v.replace(/([+-]\d{2})(\d{2})$/, '$1:$2').replace(/([+-]\d{2})$/, '$1:00')
}

export function localDateTimeToUtcIso(localDateTime: string, timeZone: string): string | null {
  const normalized = normalizeIsoLikeDateTime(localDateTime)
  const hasExplicitTimeZone = /([zZ]|[+-]\d{2}:\d{2})$/.test(normalized)
  if (hasExplicitTimeZone) {
    const d = new Date(normalized)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }

  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(normalized)
  if (!m) return null

  const hour = Number(m[2])
  const minute = Number(m[3])
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return null
  if (!Number.isFinite(minute) || minute < 0 || minute > 59) return null

  return getUtcIsoForLocalDateTime(m[1], hour, minute, timeZone)
}

export function getLocalDateTimePartsInTimeZone(
  value: string,
  timeZone: string
): { date: string; time: string } | null {
  if (!value) return null
  const v = normalizeIsoLikeDateTime(value)
  const hasExplicitTimeZone = /([zZ]|[+-]\d{2}:\d{2})$/.test(v)

  if (!hasExplicitTimeZone) {
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(v)
    if (!m) return null
    return { date: m[1], time: m[2] }
  }

  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return null

  const date = d.toLocaleDateString('en-CA', { timeZone })
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    hour12: false,
  }).format(d)

  return { date, time }
}

export function getUtcRangeForLocalDate(date: string, timeZone: string): { start: string; endExclusive: string } {
  const [year, month, day] = date.split('-').map(Number)

  const guess = new Date(Date.UTC(year, month - 1, day, 0, 0, 0))
  const offset1 = getTimeZoneOffsetMinutes(timeZone, guess)
  let startMs = Date.UTC(year, month - 1, day, 0, 0, 0) - offset1 * 60_000

  const startDate = new Date(startMs)
  const offset2 = getTimeZoneOffsetMinutes(timeZone, startDate)
  if (offset2 !== offset1) {
    startMs = Date.UTC(year, month - 1, day, 0, 0, 0) - offset2 * 60_000
  }

  const next = addDaysToIsoDate(`${year}-${pad2(month)}-${pad2(day)}`, 1)
  const [ny, nm, nd] = next.split('-').map(Number)
  const nextGuess = new Date(Date.UTC(ny, nm - 1, nd, 0, 0, 0))
  const nextOffset1 = getTimeZoneOffsetMinutes(timeZone, nextGuess)
  let nextStartMs = Date.UTC(ny, nm - 1, nd, 0, 0, 0) - nextOffset1 * 60_000
  const nextStartDate = new Date(nextStartMs)
  const nextOffset2 = getTimeZoneOffsetMinutes(timeZone, nextStartDate)
  if (nextOffset2 !== nextOffset1) {
    nextStartMs = Date.UTC(ny, nm - 1, nd, 0, 0, 0) - nextOffset2 * 60_000
  }

  return { start: new Date(startMs).toISOString(), endExclusive: new Date(nextStartMs).toISOString() }
}
