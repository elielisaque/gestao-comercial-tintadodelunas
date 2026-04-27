import { createClient } from '@/lib/supabase/server'
import { getProfile, getVendedores } from '@/features/auth/queries'
import { redirect } from 'next/navigation'
import VendorGoalsTable from '@/features/goals/components/VendorGoalsTable'

const VENDEDORES = ['Maria Clara', 'Eliel Isaque', 'Leidy Zulay']

export default async function GoalsPage() {
  const supabase = await createClient()

  // 1. Verificar permissão admin
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')
  if (profile.role === 'vendedor') redirect('/appointments')
  if (profile.role !== 'admin' && profile.role !== 'gestor') redirect('/dashboard')

  const vendedoresRaw = await getVendedores(supabase)
  const byName = new Map(vendedoresRaw.map((v) => [v.name.trim().toLowerCase(), v]))
  const vendedores = VENDEDORES.map((name) => {
    const keyName = name.trim().toLowerCase()
    const found = byName.get(keyName)
    if (found) {
      return {
        key: found.id,
        id: found.id,
        name: found.name,
        target_count: found.target_count ?? null,
        target_weekly_count: found.target_weekly_count ?? null,
        found: true,
      }
    }
    return {
      key: `missing:${keyName}`,
      name,
      target_count: null,
      target_weekly_count: null,
      found: false,
    }
  })

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Gestionar metas</h1>
        <p className="text-gray-500 mt-1">Defina metas diarias y semanales de citas por vendedor.</p>
      </div>

      <VendorGoalsTable vendedores={vendedores} />
    </div>
  )
}
