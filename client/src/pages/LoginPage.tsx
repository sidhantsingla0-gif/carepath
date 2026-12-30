import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { loginDemoStaff, loginUser, registerUser } from '../api'
import { BrandLogo } from '../components/BrandLogo'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { user, isCheckingAuth, signInWithSession } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const fromPath =
    (location.state as { from?: string } | null)?.from &&
    (location.state as { from?: string }).from !== '/login'
      ? (location.state as { from: string }).from
      : '/'

  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isCheckingAuth && user) {
    return <Navigate to={fromPath} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedEmail = email.trim()
    const trimmedName = name.trim()

    if (mode === 'register' && !trimmedName) {
      setError('Enter your full name (up to 80 characters).')
      return
    }
    if (!trimmedEmail) {
      setError('Enter a valid email address.')
      return
    }
    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      const session =
        mode === 'register'
          ? await registerUser({ name: trimmedName, email: trimmedEmail, password })
          : await loginUser({ email: trimmedEmail, password })
      signInWithSession(session)
      navigate(fromPath, { replace: true })
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Could not sign in.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDemoLogin() {
    setIsSubmitting(true)
    setError(null)
    try {
      const session = await loginDemoStaff()
      signInWithSession(session)
      navigate(fromPath, { replace: true })
    } catch (demoError) {
      setError(demoError instanceof Error ? demoError.message : 'Could not sign in to demo workspace.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-8 text-slate-900">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo />
          <p className="mb-0 mt-2 text-xs text-slate-500">
            Clinic follow-up coordination workspace
          </p>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
          <div
            className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login')
                setError(null)
              }}
              className={`rounded-md py-2 text-xs font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register')
                setError(null)
              }}
              className={`rounded-md py-2 text-xs font-medium transition-colors ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create account
            </button>
          </div>

          <h1 className="m-0 text-lg font-semibold text-slate-900">
            {mode === 'login' ? 'Sign in to Carepath' : 'Create staff account'}
          </h1>
          <p className="mb-0 mt-1 text-xs text-slate-500">
            {mode === 'login'
              ? 'Access follow-up plans, checklists, and review notifications.'
              : 'Create a coordinator account to manage sample follow-up plans.'}
          </p>

          <form className="mt-5 grid gap-3.5" onSubmit={(event) => void handleSubmit(event)}>
            {mode === 'register' && (
              <label className="grid gap-1.5 text-xs font-medium text-slate-700">
                Full name
                <input
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-teal-700"
                  type="text"
                  placeholder="e.g. Sam Carter"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  required
                />
              </label>
            )}

            <label className="grid gap-1.5 text-xs font-medium text-slate-700">
              Email
              <input
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-teal-700"
                type="email"
                placeholder="coordinator@carepath.example"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={160}
                required
              />
            </label>

            <label className="grid gap-1.5 text-xs font-medium text-slate-700">
              Password
              <input
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-teal-700"
                type="password"
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                maxLength={100}
                required
              />
            </label>

            {error && (
              <p className="m-0 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
                {error}
              </p>
            )}

            <button
              className="mt-1 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">or</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-wait disabled:opacity-60"
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleDemoLogin()}
          >
            Continue as Demo Staff (Sam Carter)
          </button>
        </section>

        <p className="mt-4 text-center text-xs text-slate-500">
          Fictional sample data only — not for real patient records or clinical use.
        </p>
      </div>
    </main>
  )
}
