'use client'

import { createCustomer } from '@/features/customers/actions'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

export default function NewCustomerForm() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setError(null)

    startTransition(async () => {
      const result = await createCustomer(formData)
      if (result.success) {
        router.push('/customers')
      } else {
        setError(result.error || 'No se pudo guardar el cliente.')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-lg shadow-sm border border-gray-200">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">Nombre completo *</label>
          <input
            type="text"
            name="name"
            id="name"
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[color:var(--primary,#d21b07)] focus:ring-[color:var(--primary,#d21b07)]"
          />
        </div>
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700">Teléfono *</label>
          <input
            type="tel"
            name="phone"
            id="phone"
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[color:var(--primary,#d21b07)] focus:ring-[color:var(--primary,#d21b07)]"
          />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700">E-mail</label>
          <input
            type="email"
            name="email"
            id="email"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[color:var(--primary,#d21b07)] focus:ring-[color:var(--primary,#d21b07)]"
          />
        </div>
        <div>
          <label htmlFor="vehicle" className="block text-sm font-medium text-gray-700">Vehículo</label>
          <input
            type="text"
            name="vehicle"
            id="vehicle"
            placeholder="Ej: Toyota Corolla 2020 - 0000XXX"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[color:var(--primary,#d21b07)] focus:ring-[color:var(--primary,#d21b07)]"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="notes" className="block text-sm font-medium text-gray-700">Observaciones</label>
          <textarea
            name="notes"
            id="notes"
            rows={4}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-[color:var(--primary,#d21b07)] focus:ring-[color:var(--primary,#d21b07)]"
          ></textarea>
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {error ? (
          <div role="alert" aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700">
            {error}
          </div>
        ) : (
          <div />
        )}
        <div className="flex justify-end space-x-4">
          <button type="button" onClick={() => router.back()} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50">
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-[color:var(--primary,#d21b07)] border border-transparent rounded-md shadow-sm hover:bg-[color:var(--primary-hover,#a91505)] disabled:opacity-50"
          >
            {isPending ? 'Guardando...' : 'Guardar cliente'}
          </button>
        </div>
      </div>
    </form>
  )
}
