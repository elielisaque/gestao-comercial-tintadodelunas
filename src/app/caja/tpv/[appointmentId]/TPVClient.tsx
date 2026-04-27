'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createSaleForAppointment } from '@/features/sales/actions'

type Service = { id: string; name: string; price: number }

type CartItem = {
  service_id: string | null
  name: string
  qty: number
  unit_price_gross: number
}

function round2(n: number) {
  return Math.round(n * 100) / 100
}

function formatEur(value: number) {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value)
}

export default function TPVClient({
  appointmentId,
  appointmentLabel,
  initialItems,
  services,
  initialVehicle,
  initialLicensePlate,
}: {
  appointmentId: string
  appointmentLabel: string
  initialItems: CartItem[]
  services: Service[]
  initialVehicle: string
  initialLicensePlate: string
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const returnTo = searchParams.get('returnTo')
  const [step, setStep] = useState<'cart' | 'payment'>('cart')
  const [vehicle, setVehicle] = useState(initialVehicle)
  const [licensePlate, setLicensePlate] = useState(initialLicensePlate)
  const [items, setItems] = useState<CartItem[]>(initialItems)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const totals = useMemo(() => {
    const total_gross = round2(items.reduce((acc, it) => acc + round2(it.qty * it.unit_price_gross), 0))
    const vat_rate = 0.21
    const total_net = round2(total_gross / (1 + vat_rate))
    const vat_amount = round2(total_gross - total_net)
    return { total_gross, vat_rate, total_net, vat_amount }
  }, [items])

  const addService = (s: Service) => {
    setItems((prev) => {
      const idx = prev.findIndex((p) => p.service_id === s.id && p.unit_price_gross === s.price)
      if (idx >= 0) {
        const next = prev.slice()
        next[idx] = { ...next[idx], qty: round2(next[idx].qty + 1) }
        return next
      }
      return [...prev, { service_id: s.id, name: s.name, qty: 1, unit_price_gross: s.price }]
    })
  }

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  const setQty = (index: number, qty: number) => {
    setItems((prev) => {
      const next = prev.slice()
      next[index] = { ...next[index], qty: qty <= 0 ? 1 : qty }
      return next
    })
  }

  const setUnit = (index: number, unit: number) => {
    setItems((prev) => {
      const next = prev.slice()
      next[index] = { ...next[index], unit_price_gross: unit < 0 ? 0 : unit }
      return next
    })
  }

  const finish = (payment_method: 'dinheiro' | 'cartao_credito') => {
    setError(null)
    startTransition(async () => {
      const formData = new FormData()
      formData.append('appointment_id', appointmentId)
      formData.append('payment_method', payment_method)
      formData.append('vehicle', vehicle.trim())
      formData.append('license_plate', licensePlate.trim().toUpperCase())
      formData.append('items_json', JSON.stringify(items))

      const res = await createSaleForAppointment(formData)
      if (!res.success) {
        setError(res.error)
        return
      }

      router.push(`/caja/ticket/${res.sale_id}?print=1${returnTo ? `&returnTo=${encodeURIComponent(returnTo)}` : ''}`)
    })
  }

  return (
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-extrabold text-slate-900">TPV</div>
          <div className="mt-1 text-xs font-semibold text-slate-500">{appointmentLabel}</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (returnTo) router.push(returnTo)
              else router.back()
            }}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Volver
          </button>
          <button
            type="button"
            onClick={() => router.push(`/caja/services/new${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ''}`)}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Nuevo servicio
          </button>
        </div>
      </div>

      {error ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-extrabold text-slate-900">Ticket</div>

          <div className="border-b border-slate-200 p-4">
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-500">Vehículo</label>
                <input
                  value={vehicle}
                  onChange={(e) => setVehicle(e.target.value)}
                  placeholder="Marca y modelo"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wide text-slate-500">Matrícula</label>
                <input
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                  placeholder="0000-XXX"
                  className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
                />
              </div>
            </div>
          </div>

          <div className="p-4">
            {items.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-500">
                Añade un servicio.
              </div>
            ) : (
              <div className="space-y-2">
                {items.map((it, idx) => (
                  <div key={idx} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-slate-900">{it.name}</div>
                        <div className="mt-1 flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            step={1}
                            value={it.qty}
                            onChange={(e) => setQty(idx, Number(e.target.value))}
                            className="h-9 w-16 rounded-md border border-slate-200 px-2 text-xs font-bold text-slate-700"
                          />
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={it.unit_price_gross}
                            onChange={(e) => setUnit(idx, Number(e.target.value))}
                            className="h-9 w-24 rounded-md border border-slate-200 px-2 text-xs font-bold text-slate-700"
                          />
                          <div className="text-xs font-extrabold text-slate-700">
                            {formatEur(round2(it.qty * it.unit_price_gross))}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs font-extrabold text-slate-500 hover:bg-slate-50"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600">
              <div>Base (sin IVA)</div>
              <div>{formatEur(totals.total_net)}</div>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-bold text-slate-600">
              <div>IVA (21%)</div>
              <div>{formatEur(totals.vat_amount)}</div>
            </div>
            <div className="mt-3 flex items-center justify-between text-lg font-extrabold text-slate-900">
              <div>Total</div>
              <div>{formatEur(totals.total_gross)}</div>
            </div>

            <div className="mt-4">
              {step === 'cart' ? (
                <button
                  type="button"
                  disabled={items.length === 0}
                  onClick={() => setStep('payment')}
                  className="h-12 w-full rounded-xl bg-[color:var(--primary,#4f46e5)] text-white text-sm font-extrabold hover:bg-[color:var(--primary-hover,#6366f1)] disabled:opacity-50"
                >
                  Cobrar
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={isPending || items.length === 0 || !vehicle.trim() || !licensePlate.trim()}
                    onClick={() => finish('dinheiro')}
                    className="h-12 w-full rounded-xl bg-emerald-600 text-white text-sm font-extrabold hover:bg-emerald-500 disabled:opacity-50"
                  >
                    Efectivo
                  </button>
                  <button
                    type="button"
                    disabled={isPending || items.length === 0 || !vehicle.trim() || !licensePlate.trim()}
                    onClick={() => finish('cartao_credito')}
                    className="h-12 w-full rounded-xl bg-slate-900 text-white text-sm font-extrabold hover:bg-slate-800 disabled:opacity-50"
                  >
                    Tarjeta
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white text-sm font-extrabold text-slate-700 hover:bg-slate-50"
                  >
                    Atrás
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-4 py-3 text-sm font-extrabold text-slate-900">Servicios</div>
          <div className="p-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => addService(s)}
                  className="rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50"
                >
                  <div className="truncate text-xs font-extrabold text-slate-900">{s.name}</div>
                  <div className="mt-2 text-xs font-bold text-slate-600">{formatEur(s.price)}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
