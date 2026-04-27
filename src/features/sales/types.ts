export type SalePaymentMethod = 'dinheiro' | 'cartao_credito'

export interface CashSession {
  id: string
  opened_by: string
  opened_at: string
  closed_at: string | null
  created_at: string
}

export interface Sale {
  id: string
  ticket_number: number
  session_id: string | null
  appointment_id: string | null
  customer_id: string | null
  taller: string | null
  vehicle: string | null
  license_plate: string | null
  total_gross: number
  vat_rate: number
  total_net: number
  vat_amount: number
  payment_method: SalePaymentMethod
  created_at: string
}

export interface SaleItem {
  id: string
  sale_id: string
  service_id: string | null
  name: string
  qty: number
  unit_price_gross: number
  line_total_gross: number
}

export interface SaleWithItems extends Sale {
  items: SaleItem[]
  customer?: {
    name: string | null
    phone: string | null
    vehicle: string | null
  } | null
}
