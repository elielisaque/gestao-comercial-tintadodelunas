'use client'

import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import type { TallerConfig, TallerSlug } from '@/features/booking/types'
import { createPublicAppointment } from '@/features/booking/actions'

type Service = { id: string; name: string; price: number }

type FormState = {
  customer_name: string
  customer_phone: string
  customer_vehicle: string
}

type AvailabilityResponse = {
  date: string
  taller: string
  address: string
  slots: { hour: number; label: string; available: boolean }[]
}

type ServiceGroup = {
  key: string
  label: string
  services: Service[]
  categories: Array<{ key: string; label: string; service: Service }>
}

function getIsoDateMadrid(date = new Date()) {
  return date.toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' })
}

function pad2(n: number) {
  return String(n).padStart(2, '0')
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value)
}

function formatMadridDateTime(isoDate: string, hour: number) {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d, hour, 0, 0))
  const dateLabel = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: '2-digit',
  }).format(dt)
  return `${dateLabel} — ${pad2(hour)}:00`
}

function getMonthStart(isoDate: string) {
  const [y, m] = isoDate.split('-').map(Number)
  return `${y}-${pad2(m)}-01`
}

function addMonths(isoMonthStart: string, delta: number) {
  const [y, m] = isoMonthStart.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1, 1))
  d.setUTCMonth(d.getUTCMonth() + delta)
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-01`
}

function daysInMonth(isoMonthStart: string) {
  const [y, m] = isoMonthStart.split('-').map(Number)
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

function getWeekdaySunday0(isoDate: string) {
  return new Date(isoDate + 'T12:00:00').getDay()
}

function getWeekdayMonday0(isoDate: string) {
  const d = new Date(isoDate + 'T12:00:00').getDay()
  return (d + 6) % 7
}

function buildMonthGrid(isoMonthStart: string) {
  const [y, m] = isoMonthStart.split('-').map(Number)
  const totalDays = daysInMonth(isoMonthStart)
  const firstWeekday = getWeekdayMonday0(`${y}-${pad2(m)}-01`)
  const cells: Array<{ isoDate: string } | null> = []
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null)
  for (let day = 1; day <= totalDays; day += 1) {
    cells.push({ isoDate: `${y}-${pad2(m)}-${pad2(day)}` })
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

function monthLabel(isoMonthStart: string) {
  const [y, m] = isoMonthStart.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, 1, 12, 0, 0))
  return new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', month: 'long', year: 'numeric' }).format(dt)
}

function getIsoDateFromMonthStart(isoMonthStart: string, day: number) {
  const [y, m] = isoMonthStart.split('-').map(Number)
  return `${y}-${pad2(m)}-${pad2(day)}`
}

function parseServiceGroupAndCategory(name: string): { group: string; category: string } | null {
  const raw = String(name || '').trim()
  if (!raw) return null
  if (raw.toUpperCase().startsWith('LÁMINA ') || raw.toUpperCase().startsWith('LAMINA ')) {
    const parts = raw.split(' — ')
    if (parts.length >= 2) {
      return { group: parts[0].trim(), category: parts.slice(1).join(' — ').trim() }
    }
    return { group: raw, category: '' }
  }
  if (raw === 'SOLO QUITAR TINTADO ANTIGUO') return { group: 'OTROS', category: raw }
  return null
}

export function BookingWidget({
  config,
  services,
  tallerSlug,
}: {
  config: TallerConfig
  services: Service[]
  tallerSlug: TallerSlug
}) {
  const REMOVAL_PRICE = 60
  const displayTallerName = config.slug === 'collado-villalba' ? 'M3 Collado Villalba' : config.name
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1)
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [selectedServiceGroup, setSelectedServiceGroup] = useState<string | null>(null)
  const [selectedCarCategory, setSelectedCarCategory] = useState<string | null>(null)
  const [removeOldTint, setRemoveOldTint] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedHour, setSelectedHour] = useState<number | null>(null)
  const [formData, setFormData] = useState<FormState>({
    customer_name: '',
    customer_phone: '',
    customer_vehicle: '',
  })
  const [cancelToken, setCancelToken] = useState<string | null>(null)
  const [appointmentId, setAppointmentId] = useState<string | null>(null)
  const [slots, setSlots] = useState<AvailabilityResponse['slots']>([])
  const [slotsByDate, setSlotsByDate] = useState<Record<string, AvailabilityResponse['slots']>>({})
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const todayMadrid = useMemo(() => getIsoDateMadrid(), [])
  const month0 = useMemo(() => getMonthStart(todayMadrid), [todayMadrid])
  const month1 = useMemo(() => addMonths(month0, 1), [month0])
  const [visibleMonth, setVisibleMonth] = useState<string>(month0)
  const visibleGrid = useMemo(() => buildMonthGrid(visibleMonth), [visibleMonth])
  const isMonthPrevDisabled = visibleMonth <= month0
  const isMonthNextDisabled = visibleMonth >= month1

  const serviceGroups = useMemo((): ServiceGroup[] => {
    const byGroup = new Map<string, { label: string; items: Array<{ category: string; service: Service }> }>()
    for (const s of services) {
      const parsed = parseServiceGroupAndCategory(s.name)
      if (!parsed) continue
      const groupKey = parsed.group
      const category = parsed.category
      const prev = byGroup.get(groupKey)
      if (prev) {
        prev.items.push({ category, service: s })
      } else {
        byGroup.set(groupKey, { label: groupKey === 'OTROS' ? 'Otros servicios' : groupKey, items: [{ category, service: s }] })
      }
    }

    const groups: ServiceGroup[] = []
    for (const [key, v] of byGroup.entries()) {
      const categories =
        key === 'OTROS'
          ? v.items
              .filter((it) => Boolean(it.category))
              .map((it) => ({ key: it.category, label: it.category, service: it.service }))
              .sort((a, b) => a.label.localeCompare(b.label))
          : v.items
              .filter((it) => Boolean(it.category))
              .map((it) => ({ key: it.category, label: it.category, service: it.service }))
              .sort((a, b) => a.label.localeCompare(b.label))

      groups.push({
        key,
        label: key === 'OTROS' ? 'Otros' : key,
        services: v.items.map((it) => it.service),
        categories,
      })
    }

    function rank(groupLabel: string) {
      const s = groupLabel.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
      if (s.includes('CARBON PLUS')) return 3
      if (s.includes('GRAY')) return 2
      if (s.includes('CARBON')) return 1
      return 99
    }

    groups.sort((a, b) => {
      if (a.key === 'OTROS') return 1
      if (b.key === 'OTROS') return -1
      const ra = rank(a.label)
      const rb = rank(b.label)
      if (ra !== rb) return ra - rb
      return a.label.localeCompare(b.label)
    })
    return groups
  }, [services])

  const selectedGroup = useMemo(() => {
    if (!selectedServiceGroup) return null
    return serviceGroups.find((g) => g.key === selectedServiceGroup) ?? null
  }, [serviceGroups, selectedServiceGroup])

  const selectedCategory = useMemo(() => {
    if (!selectedGroup || !selectedCarCategory) return null
    return selectedGroup.categories.find((c) => c.key === selectedCarCategory) ?? null
  }, [selectedGroup, selectedCarCategory])

  async function loadSlotsForDate(date: string) {
    setLoadingSlots(true)
    setErrorMessage(null)
    setSelectedHour(null)
    try {
      const res = await fetch(`/api/booking/availability?taller=${encodeURIComponent(tallerSlug)}&date=${date}`)
      const json = (await res.json()) as AvailabilityResponse | { error: string }
      if (!res.ok || 'error' in json) {
        setSlots([])
        setErrorMessage('No se pudo cargar la disponibilidad.')
        return
      }
      setSlots(json.slots)
      setSlotsByDate((prev) => ({ ...prev, [date]: json.slots }))
    } catch {
      setSlots([])
      setErrorMessage('No se pudo cargar la disponibilidad.')
    } finally {
      setLoadingSlots(false)
    }
  }

  async function handleSubmit() {
    if (!selectedService || !selectedDate || selectedHour === null) return
    setSubmitting(true)
    setErrorMessage(null)
    try {
      const scheduled_at = `${selectedDate}T${pad2(selectedHour)}:00:00`
      const result = await createPublicAppointment({
        taller: tallerSlug,
        service_id: selectedService.id,
        scheduled_at,
        customer_name: formData.customer_name,
        customer_phone: formData.customer_phone,
        customer_vehicle: formData.customer_vehicle,
        remove_old_tint: removeOldTint,
      })

      if (!result.success) {
        setErrorMessage(result.error)
        return
      }

      setAppointmentId(result.appointmentId)
      setCancelToken(result.cancelToken)
      setStep(5)
    } catch {
      setErrorMessage('Erro ao criar a cita. Tenta novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  const canPickDate = step >= 2 && !!selectedService
  const canPickHour = step >= 3 && !!selectedService && !!selectedDate
  const canFillForm = step >= 4 && !!selectedService && !!selectedDate && selectedHour !== null
  const progressSteps = [1, 2, 3, 4, 5] as const

  const themeStyle = useMemo(() => {
    const primary = config.primaryColor
    const primaryHover = primary.toUpperCase() === '#EA7100' ? '#C96000' : '#A91505'
    const primarySoft = primary.toUpperCase() === '#EA7100' ? '#FFF7F0' : '#FFF1F0'
    return {
      ['--primary' as any]: primary,
      ['--primary-hover' as any]: primaryHover,
      ['--primary-soft' as any]: primarySoft,
    } as CSSProperties
  }, [config.primaryColor])

  const basePrice = selectedService ? Number(selectedService.price ?? 0) : 0
  const totalPrice = (Number.isFinite(basePrice) ? basePrice : 0) + (removeOldTint ? REMOVAL_PRICE : 0)
  const minLaminaPrice = useMemo(() => {
    let min = Number.POSITIVE_INFINITY
    for (const s of services) {
      const parsed = parseServiceGroupAndCategory(s.name)
      if (!parsed) continue
      if (parsed.group === 'OTROS') continue
      const v = Number(s.price ?? 0)
      if (Number.isFinite(v) && v > 0 && v < min) min = v
    }
    return Number.isFinite(min) ? min : 0
  }, [services])

  const summaryLabel = useMemo(() => {
    if (!selectedService) return null
    const parts: string[] = [selectedService.name]
    if (selectedDate) {
      const time = selectedHour === null ? '' : ` — ${pad2(selectedHour)}:00`
      parts.push(`${selectedDate}${time}`)
    }
    return parts
  }, [selectedService, selectedDate, selectedHour])

  return (
    <div className="min-h-screen bg-[#F5F5F5] px-4 py-6" style={themeStyle}>
      <div className="mx-auto w-full max-w-[480px]">
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-sm">
          <div>
            <div className="text-[18px] font-bold text-[#1C1C1C]">{displayTallerName}</div>
            <div className="mt-1 text-[13px] text-[#4F4F4F]">{config.address}</div>
            <a
              href={config.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-[13px] font-semibold text-[var(--primary)]"
            >
              Ver en Google Maps
            </a>
            <div className="mt-4 h-px w-full bg-[#E5E5E5]" />
            <div className="mt-4 flex items-center gap-2">
              {progressSteps.map((n) => {
                const active = step === n
                return (
                  <div
                    key={n}
                    className={[
                      'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold',
                      active ? 'bg-[var(--primary)] text-white' : 'bg-[#E5E5E5] text-[#4F4F4F]',
                    ].join(' ')}
                  >
                    {n}
                  </div>
                )
              })}
            </div>
          </div>

          {errorMessage ? (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {errorMessage}
            </div>
          ) : null}

          {step === 1 ? (
            <div className="mt-6 transition-opacity duration-200">
              <h2 className="text-[15px] font-bold text-[#1C1C1C]">Elige el servicio</h2>

              <div className="mt-4">
                <div className="rounded-[10px] border border-[#E5E5E5] bg-white px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[14px] font-bold text-[#1C1C1C]">Quitar y poner tintado</div>
                      <div className="mt-1 text-[13px] text-[#4F4F4F]">
                        Si tu coche ya tiene tintado, retiramos el antiguo y colocamos el nuevo.
                      </div>
                      <div className="mt-2 text-[13px] font-bold text-[var(--primary)]">
                        Desde {formatPrice(minLaminaPrice + REMOVAL_PRICE)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={removeOldTint}
                    onClick={() => setRemoveOldTint((v) => !v)}
                    className="mt-3 flex w-full items-center justify-between gap-3 rounded-[10px] border border-[#E5E5E5] bg-white px-3 py-3 text-left transition hover:border-[var(--primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[#1C1C1C]">Retirar tintado antiguo (+60€)</div>
                      <div className="mt-0.5 text-[12px] text-[#4F4F4F]">Se suma al precio de la lámina elegida.</div>
                    </div>
                    <div
                      className={[
                        'relative h-7 w-12 shrink-0 rounded-full border transition',
                        removeOldTint ? 'border-transparent bg-[var(--primary)]' : 'border-[#E5E5E5] bg-[#F5F5F5]',
                      ].join(' ')}
                    >
                      <div
                        className={[
                          'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-transform',
                          removeOldTint ? 'translate-x-5' : 'translate-x-0.5',
                        ].join(' ')}
                      />
                    </div>
                  </button>
                </div>

                <div className="text-[13px] font-bold text-[#4F4F4F]">Tipo de lámina</div>
                <div className="mt-2 grid grid-cols-1 gap-3">
                  {serviceGroups
                    .filter((g) => g.key !== 'OTROS')
                    .map((g) => {
                      const selected = selectedServiceGroup === g.key
                      const normalized = g.label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
                      const premium = normalized.includes('CARBON PLUS')
                      return (
                        <button
                          key={g.key}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            setSelectedServiceGroup(g.key)
                            setSelectedCarCategory(null)
                            setSelectedService(null)
                            setSelectedDate(null)
                            setSelectedHour(null)
                            setCancelToken(null)
                            setAppointmentId(null)
                            setSlots([])
                            setErrorMessage(null)
                            setStep(1)
                          }}
                          className={[
                            'w-full rounded-[10px] border px-4 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                            selected
                              ? 'border-2 border-[var(--primary)] bg-[var(--primary-soft)]'
                              : premium
                                ? 'border-[#E5E5E5] bg-white ring-1 ring-[var(--primary)] hover:border-[var(--primary)]'
                                : 'border-[#E5E5E5] bg-white hover:border-[var(--primary)]',
                          ].join(' ')}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-[14px] font-bold text-[#1C1C1C]">{g.label}</div>
                            <div className="flex shrink-0 items-center gap-2">
                              {premium ? (
                                <div
                                  className={[
                                    'rounded-full px-2 py-1 text-[10px] font-bold',
                                    selected ? 'bg-[var(--primary)] text-white' : 'border border-[var(--primary)] text-[var(--primary)]',
                                  ].join(' ')}
                                >
                                  Premium
                                </div>
                              ) : null}
                              {selected ? (
                                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--primary)] text-[12px] font-bold text-white">
                                  ✓
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </button>
                      )
                    })}
                </div>

                {selectedGroup ? (
                  <div className="mt-5">
                    <div className="flex items-center justify-between">
                      <div className="text-[13px] font-bold text-[#4F4F4F]">Tu coche</div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedServiceGroup(null)
                          setSelectedCarCategory(null)
                          setSelectedService(null)
                          setSelectedDate(null)
                          setSelectedHour(null)
                          setCancelToken(null)
                          setAppointmentId(null)
                          setSlots([])
                          setErrorMessage(null)
                          setStep(1)
                        }}
                        className="text-[13px] font-semibold text-[var(--primary)]"
                      >
                        Cambiar lámina
                      </button>
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-3">
                      {selectedGroup.categories.map((c) => {
                        const active = selectedCarCategory === c.key
                        return (
                          <button
                            key={c.key}
                            type="button"
                            onClick={() => {
                              setSelectedCarCategory(c.key)
                              setSelectedService(c.service)
                              setSelectedDate(null)
                              setSelectedHour(null)
                              setCancelToken(null)
                              setAppointmentId(null)
                              setSlots([])
                              setSlotsByDate({})
                              setErrorMessage(null)
                              setVisibleMonth(month0)
                              setStep(2)
                            }}
                            className={[
                              'w-full rounded-[10px] border px-4 py-3 text-left transition',
                              active
                                ? 'border-2 border-[var(--primary)] bg-[var(--primary-soft)]'
                                : 'border-[#E5E5E5] hover:border-[var(--primary)]',
                            ].join(' ')}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-[14px] font-bold text-[#1C1C1C]">{c.label}</div>
                              <div className="text-[14px] font-bold text-[var(--primary)]">
                                {formatPrice(Number(c.service.price ?? 0) + (removeOldTint ? REMOVAL_PRICE : 0))}
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}

                {serviceGroups.find((g) => g.key === 'OTROS') ? (
                  <div className="mt-6">
                    <div className="text-[13px] font-bold text-[#4F4F4F]">Otros</div>
                    <div className="mt-2 grid grid-cols-1 gap-3">
                      {(serviceGroups.find((g) => g.key === 'OTROS')?.categories ?? []).map((c) => {
                        const selected = selectedService?.id === c.service.id
                        return (
                          <button
                            key={c.service.id}
                            type="button"
                            onClick={() => {
                              setSelectedServiceGroup(null)
                              setSelectedCarCategory(null)
                              setSelectedService(c.service)
                              setRemoveOldTint(false)
                              setSelectedDate(null)
                              setSelectedHour(null)
                              setCancelToken(null)
                              setAppointmentId(null)
                              setSlots([])
                              setSlotsByDate({})
                              setErrorMessage(null)
                              setVisibleMonth(month0)
                              setStep(2)
                            }}
                            className={[
                              'w-full rounded-[10px] border px-4 py-3 text-left transition',
                              selected
                                ? 'border-2 border-[var(--primary)] bg-[var(--primary-soft)]'
                                : 'border-[#E5E5E5] hover:border-[var(--primary)]',
                            ].join(' ')}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="text-[14px] font-bold text-[#1C1C1C]">{c.label}</div>
                              <div className="text-[14px] font-bold text-[var(--primary)]">{formatPrice(c.service.price)}</div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="mt-6 transition-opacity duration-200">
              {summaryLabel ? (
                <div className="rounded-[10px] border border-[#E5E5E5] bg-[#F5F5F5] px-4 py-3 text-sm">
                  <div className="font-bold text-[#1C1C1C]">{summaryLabel[0]}</div>
                  <div className="mt-1 font-bold text-[var(--primary)]">{formatPrice(totalPrice)}</div>
                  {removeOldTint ? <div className="mt-1 text-[12px] text-[#4F4F4F]">Incluye retirada (+60€)</div> : null}
                </div>
              ) : null}
              <div className="mt-4 flex items-center justify-between gap-3">
                <h2 className="text-[15px] font-bold text-[#1C1C1C]">Elige la fecha</h2>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-[13px] font-semibold text-[var(--primary)]"
                >
                  Cambiar servicio
                </button>
              </div>

              {!canPickDate ? (
                <div className="mt-3 text-sm text-[#4F4F4F]">Primero selecciona un servicio.</div>
              ) : (
                <div className="mt-4 space-y-6">
                  <div className="text-[12px] text-[#4F4F4F]">Toca una fecha para ver horas disponibles.</div>
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="text-[15px] font-bold capitalize text-[#1C1C1C]">{monthLabel(visibleMonth)}</div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isMonthPrevDisabled}
                          onClick={() => setVisibleMonth(addMonths(visibleMonth, -1))}
                          className={[
                            'h-8 w-8 rounded-md text-[18px] font-bold',
                            isMonthPrevDisabled ? 'text-[#CCCCCC]' : 'text-[var(--primary)] hover:bg-[var(--primary-soft)]',
                          ].join(' ')}
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          disabled={isMonthNextDisabled}
                          onClick={() => setVisibleMonth(addMonths(visibleMonth, 1))}
                          className={[
                            'h-8 w-8 rounded-md text-[18px] font-bold',
                            isMonthNextDisabled ? 'text-[#CCCCCC]' : 'text-[var(--primary)] hover:bg-[var(--primary-soft)]',
                          ].join(' ')}
                        >
                          →
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-7 gap-2 text-[11px] uppercase text-[#4F4F4F]">
                      {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((w) => (
                        <div key={w} className="text-center">
                          {w}
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 grid grid-cols-7 gap-2">
                      {visibleGrid.map((cell, idx) => {
                        if (!cell) return <div key={idx} />
                        const iso = cell.isoDate
                        const day = Number(iso.slice(8, 10))
                        const isPast = iso < todayMadrid
                        const isSunday = getWeekdaySunday0(iso) === 0
                        const disabled = isPast || isSunday
                        const active = selectedDate === iso
                        const cached = slotsByDate[iso]
                        const noAvailability =
                          Array.isArray(cached) && (cached.length === 0 || cached.every((s) => !s.available))
                        const isNoAvailabilityDisabled = !active && noAvailability
                        return (
                          <button
                            key={iso}
                            type="button"
                            disabled={disabled || isNoAvailabilityDisabled}
                            onClick={() => {
                              setSelectedDate(iso)
                              setSelectedHour(null)
                              setStep(3)
                              void loadSlotsForDate(iso)
                            }}
                            className={[
                              'flex h-9 w-9 items-center justify-center text-[14px] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                              disabled
                                ? 'cursor-not-allowed text-[#CCCCCC]'
                                : isNoAvailabilityDisabled
                                  ? 'cursor-not-allowed text-[#CCCCCC] line-through'
                                : 'text-[#1C1C1C] hover:bg-[var(--primary-soft)]',
                              active ? 'rounded-full bg-[var(--primary)] text-white' : 'rounded-full',
                            ].join(' ')}
                          >
                            {day}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                  <div className="text-[12px] text-[#4F4F4F]">Domingos no disponibles.</div>
                </div>
              )}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="mt-6 transition-opacity duration-200">
              {summaryLabel ? (
                <div className="rounded-[10px] border border-[#E5E5E5] bg-[#F5F5F5] px-4 py-3 text-sm">
                  <div className="font-bold text-[#1C1C1C]">{summaryLabel[0]}</div>
                  <div className="mt-1 text-[14px] font-bold text-[#4F4F4F]">{selectedDate ?? ''}</div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <div className="text-[12px] font-bold text-[#4F4F4F]">Total</div>
                    <div className="text-[14px] font-bold text-[var(--primary)]">{formatPrice(totalPrice)}</div>
                  </div>
                  {removeOldTint ? <div className="mt-1 text-[12px] text-[#4F4F4F]">Incluye retirada (+60€)</div> : null}
                </div>
              ) : null}
              <div className="mt-4 flex items-center justify-between gap-3">
                <h2 className="text-[15px] font-bold text-[#1C1C1C]">Elige la hora</h2>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-[13px] font-semibold text-[var(--primary)]"
                >
                  Cambiar fecha
                </button>
              </div>

              {!canPickHour ? (
                <div className="mt-3 text-sm text-[#4F4F4F]">Selecciona una fecha.</div>
              ) : (
                <div className="mt-4">
                  <div className="text-[12px] text-[#4F4F4F]">Selecciona una hora disponible.</div>
                  {loadingSlots ? (
                    <div className="grid grid-cols-2 gap-3">
                      {Array.from({ length: 6 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-12 rounded-[10px] border border-[#E5E5E5] bg-[#E5E5E5]/60 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : null}
                  {!loadingSlots && slots.length === 0 ? (
                    <div className="text-sm text-[#4F4F4F]">No hay horas disponibles para este día.</div>
                  ) : null}
                  {!loadingSlots && slots.length > 0 ? (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {slots.map((s) => {
                        const active = selectedHour === s.hour
                        return (
                          <button
                            key={s.hour}
                            type="button"
                            disabled={!s.available}
                            onClick={() => {
                              setSelectedHour(s.hour)
                              setStep(4)
                            }}
                            className={[
                              'rounded-[10px] border px-4 py-3 text-[15px] font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]',
                              s.available
                                ? 'border-[#E5E5E5] bg-white text-[#1C1C1C] hover:border-transparent hover:bg-[var(--primary)] hover:text-white'
                                : 'border-[#E5E5E5] bg-[#F5F5F5] text-[#CCCCCC] cursor-not-allowed',
                              active ? 'border-transparent bg-[var(--primary)] text-white hover:text-white' : '',
                            ].join(' ')}
                          >
                            {s.label}
                          </button>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}

          {step === 4 ? (
            <div className="mt-6 transition-opacity duration-200">
              {summaryLabel ? (
                <div className="rounded-[10px] border border-[#E5E5E5] bg-[#F5F5F5] px-4 py-3 text-sm">
                  <div className="font-bold text-[#1C1C1C]">{selectedService?.name ?? ''}</div>
                  <div className="mt-1 text-[#4F4F4F]">
                    {selectedDate && selectedHour !== null ? formatMadridDateTime(selectedDate, selectedHour) : ''}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <div className="text-[12px] font-bold text-[#4F4F4F]">Total</div>
                    <div className="text-[14px] font-bold text-[var(--primary)]">{formatPrice(totalPrice)}</div>
                  </div>
                  {removeOldTint ? <div className="mt-1 text-[12px] text-[#4F4F4F]">Incluye retirada (+60€)</div> : null}
                </div>
              ) : null}
              <div className="mt-4 flex items-center justify-between gap-3">
                <h2 className="text-[15px] font-bold text-[#1C1C1C]">Tus datos</h2>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-[13px] font-semibold text-[var(--primary)]"
                >
                  Cambiar hora
                </button>
              </div>

              {!canFillForm || !selectedService || !selectedDate || selectedHour === null ? (
                <div className="mt-3 text-sm text-[#4F4F4F]">Selecciona servicio, fecha y hora.</div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="block text-[13px] font-bold text-[#4F4F4F]">Nombre completo</label>
                    <input
                      value={formData.customer_name}
                      onChange={(e) => setFormData((s) => ({ ...s, customer_name: e.target.value }))}
                      className="mt-2 w-full rounded-[8px] border border-[#E5E5E5] px-4 py-3 text-[15px] text-[#1C1C1C] outline-none focus:border-[var(--primary)]"
                      autoComplete="name"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-[#4F4F4F]">Teléfono</label>
                    <input
                      value={formData.customer_phone}
                      onChange={(e) => setFormData((s) => ({ ...s, customer_phone: e.target.value }))}
                      className="mt-2 w-full rounded-[8px] border border-[#E5E5E5] px-4 py-3 text-[15px] text-[#1C1C1C] outline-none focus:border-[var(--primary)]"
                      inputMode="tel"
                      autoComplete="tel"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-bold text-[#4F4F4F]">Marca y modelo del coche</label>
                    <input
                      value={formData.customer_vehicle}
                      onChange={(e) => setFormData((s) => ({ ...s, customer_vehicle: e.target.value }))}
                      className="mt-2 w-full rounded-[8px] border border-[#E5E5E5] px-4 py-3 text-[15px] text-[#1C1C1C] outline-none focus:border-[var(--primary)]"
                      autoComplete="off"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={
                      submitting ||
                      !formData.customer_name.trim() ||
                      !formData.customer_phone.trim() ||
                      !formData.customer_vehicle.trim()
                    }
                    onClick={() => void handleSubmit()}
                    className={[
                      'mt-2 w-full rounded-[10px] bg-[var(--primary)] px-4 py-4 text-[16px] font-bold text-white transition',
                      submitting ? 'opacity-70' : 'hover:bg-[var(--primary-hover)]',
                    ].join(' ')}
                  >
                    {submitting ? 'Confirmando…' : 'Confirmar cita'}
                  </button>
                </div>
              )}
            </div>
          ) : null}

          {step === 5 ? (
            <div className="mt-6 transition-opacity duration-200">
              <div className="text-center text-4xl text-[var(--primary)]">✅</div>
              <div className="mt-3 text-center text-[22px] font-bold text-[#1C1C1C]">¡Cita confirmada!</div>
              <div className="mt-4 rounded-[10px] border border-[#E5E5E5] bg-white p-4">
                <div className="text-[14px] font-bold text-[#1C1C1C]">{displayTallerName}</div>
                <div className="mt-1 text-[14px] text-[#4F4F4F]">{selectedService ? selectedService.name : ''}</div>
                <div className="mt-1 text-[14px] text-[#4F4F4F]">
                  {selectedDate && selectedHour !== null ? formatMadridDateTime(selectedDate, selectedHour) : ''}
                </div>
                <a
                  href={config.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-[13px] font-semibold text-[var(--primary)]"
                >
                  {config.address}
                </a>
              </div>
              {cancelToken ? (
                <div className="mt-4 text-center">
                  <Link
                    href={`/booking/cancel/${cancelToken}`}
                    className="text-[13px] text-[#4F4F4F] underline"
                  >
                    Cancelar esta cita
                  </Link>
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setStep(1)
                  setSelectedService(null)
                  setSelectedDate(null)
                  setSelectedHour(null)
                  setCancelToken(null)
                  setAppointmentId(null)
                  setSlots([])
                  setErrorMessage(null)
                  setFormData({ customer_name: '', customer_phone: '', customer_vehicle: '' })
                }}
                className="mt-4 w-full rounded-[10px] border border-[var(--primary)] px-4 py-3 text-[15px] font-bold text-[var(--primary)]"
              >
                Agendar otra cita
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

