import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getProfile } from '@/features/auth/queries'
import { signOut } from '@/features/auth/actions'

export default async function CeoLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()

  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (!profile) redirect('/login')
  if (profile.role !== 'gestor') redirect('/dashboard')

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-gray-800">Tintado de Lunas</div>
            <div className="text-xs text-gray-500">Vista del CEO</div>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              Salir
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  )
}
