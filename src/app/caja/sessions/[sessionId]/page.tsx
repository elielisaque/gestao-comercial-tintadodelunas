import { redirect } from 'next/navigation'

export default async function CajaSessionDetailRedirect({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  redirect(`/cash-sessions/${encodeURIComponent(sessionId)}`)
}
