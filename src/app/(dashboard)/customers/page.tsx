import { createClient } from '@/lib/supabase/server'
import { getCustomers } from '@/features/customers/queries'
import CustomerList from '@/features/customers/components/CustomerList'
import { getProfile } from '@/features/auth/queries'
import { redirect } from 'next/navigation'

export default async function CustomersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')

  const customers = await getCustomers(supabase)
  const canManage = profile.role === 'admin' || profile.role === 'vendedor'

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Clientes</h1>
      </div>
      <CustomerList initialCustomers={customers} canManage={canManage} />
    </div>
  )
}
