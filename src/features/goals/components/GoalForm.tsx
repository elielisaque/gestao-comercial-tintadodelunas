'use client'

import { useState, useTransition } from 'react'
import { upsertGoal } from '../actions'
import { useRouter } from 'next/navigation'

const WEEKDAYS = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
]

export default function GoalForm() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [type, setType] = useState<'weekday' | 'date'>('weekday')
  const [weekday, setWeekday] = useState('1')
  const [date, setDate] = useState('')
  const [targetValue, setTargetValue] = useState('')
  const [targetCount, setTargetCount] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const formData = new FormData()
    formData.append('type', type)
    if (type === 'weekday') formData.append('weekday', weekday)
    if (type === 'date') formData.append('date', date)
    formData.append('target_value', targetValue)
    formData.append('target_count', targetCount)

    startTransition(async () => {
      const result = await upsertGoal(formData)
      if (result.success) {
        setTargetValue('')
        setTargetCount('')
        setDate('')
        router.refresh()
      } else {
        setError(result.error || 'Error al guardar la meta')
      }
    })
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Configurar nueva meta</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex gap-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input 
              type="radio" 
              name="type" 
              value="weekday" 
              checked={type === 'weekday'} 
              onChange={() => setType('weekday')}
              className="w-4 h-4 text-[color:var(--primary,#d21b07)]"
            />
            <span className="text-sm font-medium text-gray-700">Por día de la semana</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input 
              type="radio" 
              name="type" 
              value="date" 
              checked={type === 'date'} 
              onChange={() => setType('date')}
              className="w-4 h-4 text-[color:var(--primary,#d21b07)]"
            />
            <span className="text-sm font-medium text-gray-700">Para fecha específica</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {type === 'weekday' ? (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Día de la semana</label>
              <select 
                value={weekday} 
                onChange={(e) => setWeekday(e.target.value)}
                className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-[color:var(--primary,#d21b07)]"
              >
                {WEEKDAYS.map(d => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Fecha específica</label>
              <input 
                type="date" 
                value={date} 
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-[color:var(--primary,#d21b07)]"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Facturación (EUR)</label>
              <input 
                type="number" 
                step="0.01" 
                value={targetValue} 
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-[color:var(--primary,#d21b07)]"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Citas (cant.)</label>
              <input 
                type="number" 
                value={targetCount} 
                onChange={(e) => setTargetCount(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 border rounded-md outline-none focus:ring-1 focus:ring-[color:var(--primary,#d21b07)]"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-50 flex items-center justify-between">
          {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
          <button 
            type="submit" 
            disabled={isPending}
            className="ml-auto bg-[color:var(--primary,#d21b07)] hover:bg-[color:var(--primary-hover,#a91505)] text-white font-bold py-2 px-6 rounded-lg shadow transition-colors disabled:opacity-50"
          >
            {isPending ? 'Guardando...' : 'Guardar meta'}
          </button>
        </div>
      </form>
    </div>
  )
}
