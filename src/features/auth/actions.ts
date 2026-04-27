'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

/**
 * Inicia sesión del usuario usando email y contraseña.
 */
export async function signIn(email: string, password: string) {
  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { success: false, error: error.message }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle()

    if (!existingProfile) {
      const { error: insertError } = await supabase.from('profiles').insert({
        id: user.id,
        name: user.email || 'Usuario',
        role: 'vendedor',
        active: true,
      })

      if (insertError) {
        await supabase.auth.signOut()
        return {
          success: false,
          error:
            'Tu perfil no está configurado en el sistema (tabla profiles). Pide al administrador que cree tu perfil o ajusta las policies/RLS.',
        }
      }
    }
  }

  return { success: true }
}

export async function signInAndRedirect(formData: FormData) {
  const email = String(formData.get('email') || '')
  const password = String(formData.get('password') || '')

  const result = await signIn(email, password)
  if (!result.success) {
    redirect('/login?error=invalid_credentials')
  }
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role === 'caja') redirect('/caja')
  redirect('/dashboard')
}

/**
 * Cierra sesión del usuario y redirige a la página de inicio de sesión.
 */
export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}

export async function updateVendedorGoals(
  vendedorId: string,
  payload: { target_count: number | null; target_weekly_count: number | null }
): Promise<{ success: true } | { success: false; error: string }> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { success: false, error: 'Usuario no autenticado.' }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) return { success: false, error: 'Perfil no encontrado.' }

  const role = String(profile.role || '').trim().toLowerCase()
  if (role !== 'admin') return { success: false, error: 'Sin permiso.' }

  const { error } = await supabase
    .from('profiles')
    .update({
      target_count: payload.target_count,
      target_weekly_count: payload.target_weekly_count,
    })
    .eq('id', vendedorId)

  if (error) return { success: false, error: error.message || 'No se pudieron guardar las metas.' }

  return { success: true }
}
