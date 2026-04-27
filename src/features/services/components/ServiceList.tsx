'use client'

import { useTransition } from 'react'
import { Service } from '@/features/services/types'
import { toggleServiceActive } from '@/features/services/actions'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'

interface ServiceListProps {
  services: Service[]
  canManage?: boolean
}

export default function ServiceList({ services, canManage = true }: ServiceListProps) {
  const [isPending, startTransition] = useTransition()

  function handleToggleActive(id: string, currentState: boolean) {
    startTransition(async () => {
      await toggleServiceActive(id, currentState)
    })
  }

  return (
    <div className="overflow-x-auto bg-white rounded-lg shadow border border-gray-200">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Descripción</th>
            {canManage ? (
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Precio</th>
            ) : null}
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
            {canManage ? <th className="relative px-6 py-3"></th> : null}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {services.map((service) => (
            <tr key={service.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{service.name}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 max-w-xs truncate">{service.description || 'N/A'}</td>
              {canManage ? (
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{formatCurrency(service.price)}</td>
              ) : null}
              <td className="px-6 py-4 whitespace-nowrap text-sm">
                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${service.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {service.active ? 'Activo' : 'Inactivo'}
                </span>
              </td>
              {canManage ? (
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-4">
                  <Link
                    href={`/services/${service.id}/edit`}
                    className="text-[color:var(--primary,#d21b07)] hover:text-[color:var(--primary-hover,#a91505)]"
                  >
                    Editar
                  </Link>
                  <button onClick={() => handleToggleActive(service.id, service.active)} disabled={isPending} className="text-red-600 hover:text-red-800 disabled:opacity-50">
                    {service.active ? 'Archivar' : 'Reactivar'}
                  </button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
