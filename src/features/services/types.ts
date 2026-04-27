export interface Service {
  id: string
  name: string
  description?: string | null
  price: number
  active: boolean
  created_at: string
}
