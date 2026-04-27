export interface Customer {
  id: string
  name: string
  phone?: string | null
  email?: string | null
  vehicle?: string | null
  notes?: string | null
  created_at: string
}
