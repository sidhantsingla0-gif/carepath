import { LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getInitials } from '../utils/followUp'
import { BrandLogo } from './BrandLogo'

type HeaderProps = {
  mode?: 'staff' | 'patient'
  notificationSlot?: ReactNode
}

export function Header({ mode = 'staff', notificationSlot }: HeaderProps) {
  const { user, signOut } = useAuth()
  const displayName = user?.name ?? 'Sam Carter'

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <div className="flex items-center gap-3">
          <Link className="no-underline" to="/" aria-label="Carepath home">
            <BrandLogo size="sm" />
          </Link>
          <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
            {mode === 'patient' ? 'Patient Checklist' : 'Follow-Up Desk'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {mode === 'patient' ? (
            <Link
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 no-underline transition-colors hover:bg-slate-50"
              to="/"
            >
              {user ? 'Staff dashboard' : 'Staff sign in'}
            </Link>
          ) : (
            <>
              {notificationSlot}
              <span className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden="true" />
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
                  {getInitials(displayName)}
                </span>
                <div className="hidden leading-tight sm:block">
                  <p className="m-0 text-[13px] font-medium text-slate-900">{displayName}</p>
                  <p className="m-0 text-[11px] text-slate-500">Coordinator</p>
                </div>
              </div>
              <button
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                type="button"
                onClick={signOut}
              >
                <LogOut className="size-3.5 text-slate-500" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
