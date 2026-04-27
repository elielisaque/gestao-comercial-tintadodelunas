import { createClient } from '@/lib/supabase/server'
import { searchCustomers } from '@/features/customers/queries'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')

  // Se q tiver menos de 2 caracteres, retorna array vazio
  if (!query || query.length < 2) {
    return NextResponse.json([])
  }

  const supabase = await createClient()
  const customers = await searchCustomers(supabase, query)

  // Retorna apenas os campos id, name, phone, vehicle
  const formattedCustomers = customers.map(c => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    vehicle: c.vehicle
  }))

  return NextResponse.json(formattedCustomers)
}
