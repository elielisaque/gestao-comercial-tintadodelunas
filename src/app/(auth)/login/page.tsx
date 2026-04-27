import { signInAndRedirect } from '@/features/auth/actions'
import LoginForm from './LoginForm'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const resolved = await searchParams
  const errorCode = resolved.error
  const error =
    errorCode === 'invalid_credentials'
      ? 'Error al iniciar sesión. Verifique sus credenciales.'
      : errorCode
        ? 'No se pudo iniciar sesión. Inténtelo de nuevo.'
        : null

  return (
    <div
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-zinc-950 via-zinc-950 to-black p-6"
      style={{
        ['--primary' as any]: '#D21B07',
        ['--primary-hover' as any]: '#A91505',
        ['--primary-soft' as any]: '#FFF1F0',
      }}
    >
      <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-[color:var(--primary)]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -left-28 h-80 w-80 rounded-full bg-[color:var(--primary)]/10 blur-3xl" />
      <div className="pointer-events-none absolute -top-28 -right-28 h-80 w-80 rounded-full bg-white/5 blur-3xl" />

      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 shadow-2xl shadow-black/40 backdrop-blur ring-1 ring-white/5">
        <div className="flex flex-col items-center text-center">
          <img
            src="/m3%20app.png"
            alt="M3 Car Center"
            className="h-12 w-auto select-none"
            loading="eager"
            decoding="async"
          />
          <div className="mt-4">
            <div className="text-lg font-bold text-white">M3 Car Center</div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-white/60">Agenda Citas</div>
          </div>
        </div>

        <div className="mt-8">
          <h1 className="text-2xl font-bold text-white">Iniciar sesión</h1>
          <p className="mt-2 text-sm text-white/70">Acceda a su cuenta para gestionar las citas</p>
        </div>

        <LoginForm action={signInAndRedirect} error={error} />
      </div>
    </div>
  )
}
