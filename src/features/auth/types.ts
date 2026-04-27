export type UserRole = 'admin' | 'gestor' | 'vendedor' | 'caja'

export interface UserProfile {
  id: string
  name: string
  role: UserRole
  active: boolean
  created_at: string
  target_value?: number | null
  target_count?: number | null
  target_weekly_count?: number | null
}
