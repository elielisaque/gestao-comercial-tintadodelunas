'use client'

import { useMemo, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createAppointment } from '../actions'
import { formatCurrency } from '@/lib/utils'

interface AppointmentFormProps {
  services: { id: string; name: string; price: number }[]
  initialScheduledAt?: string
  returnToBasePath?: string
}

function normalizeScheduledAtInput(value: string | undefined): string | null {
  if (!value) return null
  const v = value.trim()
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return v
  return null
}

function parseServiceGroupAndCategory(name: string): { group: string; category: string } {
  const raw = String(name || '').trim()
  if (!raw) return { group: 'OTROS', category: '' }
  const upper = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  if (upper.startsWith('LAMINA ')) {
    const parts = raw.split(' — ')
    if (parts.length >= 2) return { group: parts[0].trim(), category: parts.slice(1).join(' — ').trim() }
    return { group: raw, category: '' }
  }
  if (upper === 'SOLO QUITAR TINTADO ANTIGUO') return { group: 'OTROS', category: raw }
  return { group: 'OTROS', category: raw }
}

export default function AppointmentForm({ services, initialScheduledAt, returnToBasePath }: AppointmentFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const successBasePath = returnToBasePath || '/appointments'

  // Helper: Get next full hour in YYYY-MM-DDTHH:mm format
  const getNextFullHour = () => {
    const now = new Date()
    now.setHours(now.getHours() + 1)
    now.setMinutes(0)
    now.setSeconds(0)
    now.setMilliseconds(0)
    // Format to local ISO-like string for datetime-local: YYYY-MM-DDTHH:mm
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const hours = String(now.getHours()).padStart(2, '0')
    const minutes = String(now.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day}T${hours}:${minutes}`
  }

  // Form State
  const [customerName, setCustomerName] = useState('')
  const [vendedor, setVendedor] = useState('')
  const [customerVehicle, setCustomerVehicle] = useState('')
  const [taller, setTaller] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [scheduledAt, setScheduledAt] = useState(() => normalizeScheduledAtInput(initialScheduledAt) ?? getNextFullHour())
  const [price, setPrice] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  const serviceById = useMemo(() => {
    const map = new Map<string, { id: string; name: string; price: number }>()
    for (const s of services) map.set(s.id, s)
    return map
  }, [services])

  const laminaGroups = useMemo(() => {
    const byGroup = new Map<string, Array<{ category: string; service: { id: string; name: string; price: number } }>>()
    for (const s of services) {
      const parsed = parseServiceGroupAndCategory(s.name)
      const items = byGroup.get(parsed.group) ?? []
      items.push({ category: parsed.category, service: s })
      byGroup.set(parsed.group, items)
    }

    const keys = Array.from(byGroup.keys())
    const nonOther = keys.filter((k) => k !== 'OTROS')
    const useGrouped = nonOther.length > 0

    const sortedKeys = keys
      .slice()
      .sort((a, b) => {
        if (a === 'OTROS') return 1
        if (b === 'OTROS') return -1
        return a.localeCompare(b)
      })

    const groups = sortedKeys.map((key) => {
      const entries = (byGroup.get(key) ?? []).slice().sort((a, b) => a.category.localeCompare(b.category))
      return { key, entries }
    })

    return { useGrouped, groups }
  }, [services])

  const [laminaGroup, setLaminaGroup] = useState('')
  const [laminaCategory, setLaminaCategory] = useState('')

  const categoriesForSelectedGroup = useMemo(() => {
    if (!laminaGroups.useGrouped) return []
    if (!laminaGroup) return []
    return laminaGroups.groups.find((g) => g.key === laminaGroup)?.entries ?? []
  }, [laminaGroups, laminaGroup])

  const handleServiceIdChange = (nextId: string) => {
    setServiceId(nextId)
    const s = serviceById.get(nextId)
    if (s) setPrice(String(s.price ?? ''))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const formData = new FormData()
    formData.append('customer_name', customerName)
    formData.append('vendedor', vendedor)
    formData.append('customer_vehicle', customerVehicle)
    formData.append('taller', taller)
    formData.append('service_id', serviceId)
    formData.append('scheduled_at', scheduledAt.length === 16 ? scheduledAt + ':00' : scheduledAt)
    formData.append('price', price)
    formData.append('notes', notes)

    startTransition(async () => {
      const result = await createAppointment(formData)
      if (result.success) {
        const date = scheduledAt.split('T')[0]
        router.push(`${successBasePath}?date=${date}`)
      } else {
        setError(result.error || 'Error al crear la cita.')
      }
    })
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-xl shadow-md border border-gray-100">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-4">
          <div className="text-sm font-bold text-gray-900">Datos del cliente</div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Nombre *</label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none"
              placeholder="Nombre del cliente"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Vendedor *</label>
            <select
              required
              value={vendedor}
              onChange={(e) => setVendedor(e.target.value)}
              className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none"
            >
              <option value="">Seleccione un vendedor</option>
              <option value="Maria Clara">Maria Clara</option>
              <option value="Eliel Isaque">Eliel Isaque</option>
              <option value="Leidy Zulay">Leidy Zulay</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Vehículo</label>
            <input
              type="text"
              value={customerVehicle}
              onChange={(e) => setCustomerVehicle(e.target.value)}
              className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none"
              placeholder="Modelo/matrícula (opcional)"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="text-sm font-bold text-gray-900">Detalles del servicio</div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Taller *</label>
            <select
              required
              value={taller}
              onChange={(e) => setTaller(e.target.value)}
              className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none"
            >
              <option value="">Seleccione un taller</option>
              <option value="M3 Car Center">M3 Car Center</option>
              <option value="TLM Carabanchel">TLM Carabanchel</option>
              <option value="Grand Prix">Grand Prix</option>
              <option value="TLM Arroyomolinos">TLM Arroyomolinos</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Selección de servicio */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Lámina *</label>
            {laminaGroups.useGrouped ? (
              <div className="space-y-2">
                <select
                  required
                  value={laminaGroup}
                  onChange={(e) => {
                    const next = e.target.value
                    setLaminaGroup(next)
                    setLaminaCategory('')
                    setServiceId('')
                  }}
                  className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none"
                >
                  <option value="">Tipo de lámina</option>
                  {laminaGroups.groups.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.key === 'OTROS' ? 'Otros' : g.key}
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={laminaCategory}
                  onChange={(e) => {
                    const next = e.target.value
                    setLaminaCategory(next)
                    const match = categoriesForSelectedGroup.find((it) => it.category === next)?.service
                    if (match) handleServiceIdChange(match.id)
                  }}
                  disabled={!laminaGroup}
                  className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none disabled:bg-gray-50 disabled:text-gray-500"
                >
                  <option value="">{laminaGroup === 'OTROS' ? 'Servicio' : 'Categoría de coche'}</option>
                  {categoriesForSelectedGroup.map((it) => (
                    <option key={it.service.id} value={it.category}>
                      {it.category} - {formatCurrency(it.service.price)}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <select
                required
                value={serviceId}
                onChange={(e) => handleServiceIdChange(e.target.value)}
                className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none"
              >
                <option value="">Seleccione una lámina</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} - {formatCurrency(s.price)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Precio */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Precio final (EUR) *</label>
            <input
              type="number"
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Fecha y hora *</label>
          <input
            type="datetime-local"
            required
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none text-sm"
          />
        </div>

        {/* Observaciones */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Observaciones</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border rounded-md shadow-sm focus:ring-1 focus:ring-[color:var(--primary,#3b82f6)] outline-none text-sm"
            placeholder="Detalles sobre el servicio o el vehículo..."
          />
        </div>

        {/* Enviar y error */}
        <div className="pt-4 border-t border-gray-100">
          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-[color:var(--primary,#2563eb)] text-white font-bold py-3 px-4 rounded-md shadow hover:bg-[color:var(--primary-hover,#1d4ed8)] focus:outline-none focus:ring-2 focus:ring-[color:var(--primary,#3b82f6)] focus:ring-offset-2 disabled:opacity-50 transition-colors"
          >
            {isPending ? 'Creando cita...' : 'Confirmar cita'}
          </button>
          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-md">
              <p className="text-center text-sm font-medium text-red-600">{error}</p>
            </div>
          )}
        </div>
      </form>
    </div>
  )
}
