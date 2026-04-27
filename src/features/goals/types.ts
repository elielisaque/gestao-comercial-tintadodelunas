export interface Goal {
  id: string
  created_at: string
  created_by: string
  date?: string | null // YYYY-MM-DD
  weekday?: number | null // 0=Dom .. 6=Sab
  target_value?: number | null
  target_count?: number | null
}
