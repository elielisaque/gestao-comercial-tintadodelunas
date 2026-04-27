import { NextRequest, NextResponse } from 'next/server'
import { createPublicAppointment } from '@/features/booking/actions'
import type { PublicAppointmentInput } from '@/features/booking/types'

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as PublicAppointmentInput

    const result = await createPublicAppointment(body)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({
      appointmentId: result.appointmentId,
      cancelToken: result.cancelToken,
    })
  } catch (err) {
    console.error('[POST /api/booking/appointment]', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}
