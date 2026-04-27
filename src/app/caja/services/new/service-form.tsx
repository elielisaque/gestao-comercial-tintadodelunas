'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createService } from '@/features/services/actions'

export default function CajaServiceForm({ returnTo }: { returnTo: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        setError(null)
        const formData = new FormData(e.currentTarget)
        startTransition(async () => {
          const res = await createService(formData)
          if (!res.success) {
            setError(res.error || 'No se pudo crear el servicio.')
            return
          }
          router.push(returnTo)
        })
      }}
      className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>
      ) : null}

      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700">Nombre *</label>
          <input
            name="name"
            required
            className="mt-1 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700">Precio (EUR, IVA incluido) *</label>
          <input
            name="price"
            type="number"
            step="0.01"
            required
            className="mt-1 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className="h-11 rounded-lg border border-slate-200 bg-white px-4 text-sm font-extrabold text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="h-11 rounded-lg bg-[color:var(--primary,#4f46e5)] px-4 text-sm font-extrabold text-white hover:bg-[color:var(--primary-hover,#6366f1)] disabled:opacity-50"
        >
          Guardar
        </button>
      </div>
    </form>
  )
}
