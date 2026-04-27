import { NextRequest, NextResponse } from 'next/server'
import { getAvailableSlots } from '@/features/booking/queries'
import { TALLER_CONFIGS } from '@/features/booking/types'
import type { TallerSlug } from '@/features/booking/types'

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const taller = searchParams.get('taller') as TallerSlug | null
  const date = searchParams.get('date')

  if (!taller || !date) {
    return NextResponse.json({ error: 'Parâmetros taller e date são obrigatórios.' }, { status: 400 })
  }

  if (!TALLER_CONFIGS[taller]) {
    return NextResponse.json({ error: 'Taller não encontrado.' }, { status: 404 })
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Formato de data inválido. Use YYYY-MM-DD.' }, { status: 400 })
  }

  // Não permitir datas no passado
  const today = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .split('/')
    .reverse()
    .join('-')

  if (date < today) {
    return NextResponse.json({ error: 'Não é possível consultar datas no passado.' }, { status: 400 })
  }

  try {
    const slots = await getAvailableSlots(taller, date)
    const config = TALLER_CONFIGS[taller]

    return NextResponse.json({
      date,
      taller: config.name,
      address: config.address,
      slots,
    })
  } catch (err) {
    console.error('[booking/availability]', err)
    return NextResponse.json({ error: 'Erro interno ao calcular disponibilidade.' }, { status: 500 })
  }
}
