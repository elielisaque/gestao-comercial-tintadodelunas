'use client'

import { useMemo, useState, useTransition } from 'react'
import { updateVendedorGoals } from '@/features/auth/actions'

type RowState = {
  daily: string
  weekly: string
}

export type VendorGoalRow = {
  key: string
  id?: string
  name: string
  target_count?: number | null
  target_weekly_count?: number | null
  found: boolean
}

export default function VendorGoalsTable({ vendedores }: { vendedores: VendorGoalRow[] }) {
  const [isPending, startTransition] = useTransition()

  const initialByKey = useMemo(() => {
    const map: Record<string, RowState> = {}
    for (const v of vendedores) {
      map[v.key] = {
        daily: v.target_count != null ? String(v.target_count) : '',
        weekly: v.target_weekly_count != null ? String(v.target_weekly_count) : '',
      }
    }
    return map
  }, [vendedores])

  const [rows, setRows] = useState<Record<string, RowState>>(initialByKey)
  const [message, setMessage] = useState<string | null>(null)

  function setRow(key: string, patch: Partial<RowState>) {
    setRows((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }))
  }

  function parseNullableInt(value: string): number | null {
    const raw = value.trim()
    if (!raw) return null
    const n = Number.parseInt(raw, 10)
    if (Number.isNaN(n)) return null
    return n
  }

  function handleSave(vendedorId: string, key: string) {
    setMessage(null)
    const row = rows[key]
    const daily = parseNullableInt(row?.daily ?? '')
    const weekly = parseNullableInt(row?.weekly ?? '')

    startTransition(async () => {
      const result = await updateVendedorGoals(vendedorId, {
        target_count: daily,
        target_weekly_count: weekly,
      })
      if (result.success) {
        setMessage('Metas guardadas.')
      } else {
        setMessage(result.error)
      }
    })
  }

  return (
    <div className="space-y-4">
      {vendedores.some((v) => !v.found) ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
          Algunos vendedores no tienen perfil registrado en Supabase (tabla profiles). Cree el perfil para habilitar la edición de metas.
        </div>
      ) : null}

      {message ? (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
          {message}
        </div>
      ) : null}

      <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Vendedor</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Meta diaria (citas)</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Meta semanal (citas)</th>
              <th className="px-6 py-3 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {vendedores.map((v) => (
              <tr key={v.key} className="hover:bg-slate-50/60">
                <td className="px-6 py-4 text-sm font-semibold text-slate-900">{v.name}</td>
                <td className="px-6 py-4">
                  <input
                    inputMode="numeric"
                    value={rows[v.key]?.daily ?? ''}
                    onChange={(e) => setRow(v.key, { daily: e.target.value })}
                    disabled={!v.id}
                    className="w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-[color:var(--primary,#d21b07)]/20 disabled:bg-slate-50 disabled:text-slate-400"
                    placeholder="Ej: 5"
                  />
                </td>
                <td className="px-6 py-4">
                  <input
                    inputMode="numeric"
                    value={rows[v.key]?.weekly ?? ''}
                    onChange={(e) => setRow(v.key, { weekly: e.target.value })}
                    disabled={!v.id}
                    className="w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-[color:var(--primary,#d21b07)]/20 disabled:bg-slate-50 disabled:text-slate-400"
                    placeholder="Ej: 25"
                  />
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => (v.id ? handleSave(v.id, v.key) : null)}
                    disabled={isPending || !v.id}
                    className="inline-flex items-center justify-center rounded-lg bg-[color:var(--primary,#d21b07)] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[color:var(--primary-hover,#a91505)] disabled:opacity-60"
                  >
                    {v.id ? 'Guardar' : 'Sin perfil'}
                  </button>
                </td>
              </tr>
            ))}
            {vendedores.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-10 text-center text-sm text-slate-400 italic">
                  Ningún vendedor encontrado.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  )
}
