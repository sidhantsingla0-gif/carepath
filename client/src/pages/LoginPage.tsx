import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { loginDemoStaff, loginUser, registerUser } from '../api'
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
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f7f8fb] px-4 py-8 text-[#302f43]">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 inline-flex items-center gap-2.5 text-[22px] font-bold tracking-[-0.7px] text-[#24233a]">
            <span className="grid size-[36px] place-items-center rounded-[11px] bg-[#eeeaff]" aria-hidden="true">
              <svg className="size-[22px] stroke-[#6853d6] stroke-[1.8]" viewBox="0 0 32 32" fill="none">
                <path d="M16 5v22M5 16h22" strokeLinecap="round" />
                <circle cx="16" cy="16" r="13" />
              </svg>
            </span>
            <span>carepath</span>
          </div>
          <p className="m-0 text-xs text-[#858697]">
            Clinic staff workspace · Learning-stage follow-up demo
          </p>
        </div>

        <section className="rounded-[12px] border border-[#e9ebf1] bg-white p-6 shadow-[0_2px_10px_rgba(38,40,66,0.04)] sm:p-7">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-[#f4f5f9] p-1" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login')
                setError(null)
              }}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#27263d] shadow-xs'
                  : 'text-[#676879] hover:text-[#302f43]'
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
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-[#27263d] shadow-xs'
                  : 'text-[#676879] hover:text-[#302f43]'
              }`}
            >
              Create account
            </button>
          </div>

          <h1 className="m-0 text-lg font-semibold text-[#27263d]">
            {mode === 'login' ? 'Sign in to Carepath' : 'Create staff account'}
          </h1>
          <p className="mt-1 text-xs text-[#9696a5]">
            {mode === 'login'
              ? 'Access the staff dashboard to create and review sample follow-ups.'
              : 'Register a demo clinic staff account to manage follow-up plans.'}
          </p>

          <form className="mt-5 grid gap-3.5" onSubmit={(event) => void handleSubmit(event)}>
            {mode === 'register' && (
              <label className="grid gap-1.5 text-xs font-semibold text-[#48475a]">
                Full name
                <input
                  className="rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c79e4]"
                  type="text"
                  placeholder="e.g. Sam Carter"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  required
                />
              </label>
            )}

            <label className="grid gap-1.5 text-xs font-semibold text-[#48475a]">
              Email
              <input
                className="rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c79e4]"
                type="email"
                placeholder="sam@carepath.demo"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={160}
                required
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[#48475a]">
              Password
              <input
                className="rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c79e4]"
                type="password"
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                maxLength={100}
                required
              />
            </label>

            {error && (
              <p className="m-0 rounded-md bg-[#fff7f7] px-3 py-2 text-xs text-[#9a4141]" role="alert">
                {error}
              </p>
            )}

            <button
              className="mt-1 rounded-lg bg-[#6b58d3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5845c1] disabled:cursor-wait disabled:opacity-60"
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
            <span className="h-px flex-1 bg-[#f0f0f4]" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#a0a0ae]">or</span>
            <span className="h-px flex-1 bg-[#f0f0f4]" />
          </div>

          <button
            className="w-full rounded-lg border border-[#e9e5ff] bg-[#f8f6ff] px-4 py-2.5 text-xs font-semibold text-[#6853d6] hover:bg-[#eeeaff] disabled:cursor-wait disabled:opacity-60"
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleDemoLogin()}
          >
            Continue as Demo Staff (Sam Carter)
          </button>
        </section>

        <p className="mt-4 text-center text-[10px] text-[#9696a5]">
          Learning demo only — use fictional details, not real patient health records.
        </p>
      </div>
    </main>
  )
}
