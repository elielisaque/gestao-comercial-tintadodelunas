import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/features/auth/queries'

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const profile = await getProfile(supabase, user.id)
  const role = String(profile?.role || '').trim().toLowerCase()
  if (role !== 'caja' && role !== 'admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const iotUrl = String(process.env.ODOO_IOT_BOX_URL || '').trim().replace(/\/+$/, '')
  if (!iotUrl) return NextResponse.json({ error: 'iot_not_configured' }, { status: 400 })

  let payload: { receipt?: string } = {}
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const receipt = String(payload.receipt || '')
  if (!receipt) return NextResponse.json({ error: 'missing_receipt' }, { status: 400 })

  const res = await fetch(`${iotUrl}/hw_proxy/print_xml_receipt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'call',
      params: { receipt },
    }),
  })

  const text = await res.text()
  if (!res.ok) {
    return NextResponse.json({ error: 'iot_error', status: res.status, body: text }, { status: 502 })
  }

  return NextResponse.json({ ok: true, body: text })
}

