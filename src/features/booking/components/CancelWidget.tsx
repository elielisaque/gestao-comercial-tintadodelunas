'use client'

import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import { cancelPublicAppointment } from '@/features/booking/actions'
import { TALLER_CONFIGS } from '@/features/booking/types'

type Appointment = {
  id: string
  scheduled_at: string
  status: string
  taller: string
  service: { id: string; name: string } | null
}

function formatMadrid(isoString: string) {
  const dt = new Date(isoString)
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dt)
}

export function CancelWidget({ token, appointment }: { token: string; appointment: Appointment }) {
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const whenLabel = useMemo(() => formatMadrid(appointment.scheduled_at), [appointment.scheduled_at])
  const config = useMemo(() => {
    const values = Object.values(TALLER_CONFIGS)
    return values.find((c) => c.name === appointment.taller || c.availabilityName === appointment.taller) ?? null
  }, [appointment.taller])
  const themeStyle = useMemo(() => {
    const primary = config?.primaryColor ?? '#EA7100'
    const primaryHover = primary.toUpperCase() === '#EA7100' ? '#C96000' : '#A91505'
    return {
      ['--primary' as any]: primary,
      ['--primary-hover' as any]: primaryHover,
    } as CSSProperties
  }, [config?.primaryColor])

  async function onCancel() {
    setSubmitting(true)
    setErrorMessage(null)
    try {
      const res = await cancelPublicAppointment(token)
      if (!res.success) {
        setErrorMessage(res.error)
        return
      }
      setSuccess(true)
    } catch {
      setErrorMessage('Erro ao cancelar a cita.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5] px-4 py-6" style={themeStyle}>
      <div className="mx-auto w-full max-w-[480px]">
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-sm">
          <div>
            <div className="text-[18px] font-bold text-[#1C1C1C]">{appointment.taller}</div>
            {config ? (
              <>
                <div className="mt-1 text-[13px] text-[#4F4F4F]">{config.address}</div>
                <a
                  href={config.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-[13px] font-semibold text-[var(--primary)]"
                >
                  Ver en Google Maps
                </a>
              </>
            ) : null}
            <div className="mt-4 h-px w-full bg-[#E5E5E5]" />
          </div>

          <div className="mt-6 transition-opacity duration-200">
            <h1 className="text-[15px] font-bold text-[#1C1C1C]">Cancelar cita</h1>
            <div className="mt-4 rounded-[10px] border border-[#E5E5E5] bg-[#F5F5F5] px-4 py-3 text-sm">
              <div className="text-[14px] font-bold text-[#1C1C1C]">{appointment.service?.name ?? 'Servicio'}</div>
              <div className="mt-1 text-[14px] text-[#4F4F4F]">{whenLabel}</div>
            </div>

            {errorMessage ? (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {errorMessage}
              </div>
            ) : null}

            {success ? (
              <div className="mt-5">
                <div className="text-center text-4xl text-[var(--primary)]">✅</div>
                <div className="mt-3 text-center text-[18px] font-bold text-[#1C1C1C]">Cita cancelada con éxito.</div>
                <Link
                  href="/booking"
                  className="mt-5 inline-flex w-full items-center justify-center rounded-[10px] border border-[var(--primary)] px-4 py-3 text-[15px] font-bold text-[var(--primary)]"
                >
                  Volver al inicio
                </Link>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void onCancel()}
                  disabled={submitting}
                  className={[
                    'mt-5 w-full rounded-[10px] bg-[var(--primary)] px-4 py-4 text-[16px] font-bold text-white transition',
                    submitting ? 'opacity-70' : 'hover:bg-[var(--primary-hover)]',
                  ].join(' ')}
                >
                  {submitting ? 'Cancelando…' : 'Cancelar mi cita'}
                </button>
                <div className="mt-4 text-center">
                  <Link href="/booking" className="text-[13px] font-semibold text-[var(--primary)]">
                    Volver
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
