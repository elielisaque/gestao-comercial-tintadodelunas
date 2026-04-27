'use client'

import { AppointmentWithRelations } from '@/features/appointments/types'
import { exportAppointmentsToCsv } from '@/lib/utils/exportCsv'

export default function ExportCsvButton({ appointments }: { appointments: AppointmentWithRelations[] }) {
  return (
    <button
      type="button"
      onClick={() => exportAppointmentsToCsv(appointments)}
      className="rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-800 shadow-sm hover:bg-gray-50"
    >
      Exportar CSV
    </button>
  )
}

