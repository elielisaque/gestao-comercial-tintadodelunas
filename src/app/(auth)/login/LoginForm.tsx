'use client'

import { useFormStatus } from 'react-dom'

function SubmitButton() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="relative flex w-full items-center justify-center rounded-xl bg-[color:var(--primary,#D21B07)] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-black/30 transition-colors hover:bg-[color:var(--primary-hover,#A91505)] focus:outline-none focus:ring-2 focus:ring-[color:var(--primary,#D21B07)]/35 focus:ring-offset-2 focus:ring-offset-black disabled:opacity-60"
    >
      {pending ? (
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          Iniciando sesión...
        </span>
      ) : (
        'Iniciar sesión'
      )}
    </button>
  )
}

export default function LoginForm({
  action,
  error,
}: {
  action: (formData: FormData) => void
  error?: string | null
}) {
  return (
    <form action={action} className="mt-8 space-y-6">
      <div className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-white/80">
            E-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="mt-1 block w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-white placeholder:text-white/40 shadow-sm outline-none transition focus:border-white/20 focus:ring-2 focus:ring-[color:var(--primary,#D21B07)]/30 sm:text-sm"
            placeholder="tu@email.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-white/80">
            Contraseña
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            className="mt-1 block w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-white placeholder:text-white/40 shadow-sm outline-none transition focus:border-white/20 focus:ring-2 focus:ring-[color:var(--primary,#D21B07)]/30 sm:text-sm"
            placeholder="••••••••"
          />
        </div>
      </div>

      <SubmitButton />

      {error ? (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-center">
          <p className="text-sm font-medium text-red-200">{error}</p>
        </div>
      ) : null}
    </form>
  )
}
