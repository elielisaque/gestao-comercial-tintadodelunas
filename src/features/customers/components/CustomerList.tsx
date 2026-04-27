'use client'

import { useState } from 'react'
import { Customer } from '@/features/customers/types'
import Link from 'next/link'

interface CustomerListProps {
  initialCustomers: Customer[]
  canManage?: boolean
}

export default function CustomerList({ initialCustomers, canManage = true }: CustomerListProps) {
  const [searchTerm, setSearchTerm] = useState('')

  const filteredCustomers = initialCustomers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (customer.phone ?? '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <input
          type="text"
          placeholder="Buscar por nombre o teléfono..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full max-w-sm px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-[color:var(--primary,#d21b07)]"
        />
        {canManage ? (
          <Link
            href="/customers/new"
            className="inline-flex items-center justify-center px-4 py-2 bg-[color:var(--primary,#d21b07)] text-white font-semibold rounded-md shadow-sm hover:bg-[color:var(--primary-hover,#a91505)] transition-colors"
          >
            Nuevo cliente
          </Link>
        ) : null}
      </div>

      <div className="overflow-x-auto bg-white rounded-lg shadow border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teléfono</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehículo</th>
              {canManage ? (
                <th className="relative px-6 py-3">
                  <span className="sr-only">Editar</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredCustomers.length > 0 ? (
              filteredCustomers.map((customer) => (
                <tr key={customer.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{customer.phone || '—'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{customer.vehicle || 'N/A'}</td>
                  {canManage ? (
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Link href={`/customers/${customer.id}/edit`}>
                        <span className="text-[color:var(--primary,#d21b07)] hover:text-[color:var(--primary-hover,#a91505)]">Editar</span>
                      </Link>
                    </td>
                  ) : null}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={canManage ? 4 : 3} className="px-6 py-12 text-center text-sm text-gray-500">
                  Ningún cliente encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
