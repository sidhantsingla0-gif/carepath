import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getInitials } from '../utils/followUp'

type HeaderProps = {
  mode?: 'staff' | 'patient'
  notificationSlot?: ReactNode
}

export function Header({ mode = 'staff', notificationSlot }: HeaderProps) {
  const { user, signOut } = useAuth()
  const displayName = user?.name ?? 'Sam Carter'

  return (
    <header className="flex h-[72px] items-center justify-between border-b border-[#e9ebf1] bg-white px-6 md:px-[5vw] lg:px-[76px]">
      <Link
        className="inline-flex items-center gap-2.5 text-[19px] font-bold tracking-[-0.7px] text-[#24233a] no-underline"
        to="/"
        aria-label="Carepath home"
      >
        <span className="grid size-[31px] place-items-center rounded-[10px] bg-[#eeeaff]" aria-hidden="true">
          <svg className="size-[21px] stroke-[#6853d6] stroke-[1.8]" viewBox="0 0 32 32" fill="none">
            <path d="M16 5v22M5 16h22" strokeLinecap="round" />
            <circle cx="16" cy="16" r="13" />
          </svg>
        </span>
        <span>carepath</span>
      </Link>
      <div className="flex items-center gap-2.5 sm:gap-[18px]">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#e9e5ff] bg-[#f8f6ff] px-2 py-1.5 text-[10px] font-semibold text-[#6853d6] sm:px-[11px] sm:py-[7px] sm:text-xs">
          <span className="size-[7px] rounded-full bg-[#806be8]" />
          {mode === 'patient' ? 'Patient checklist' : 'Demo workspace'}
        </span>
        <span className="hidden h-7 w-px bg-[#e9ebf1] sm:block" aria-hidden="true" />
        {mode === 'patient' ? (
          <Link
            className="rounded-md border border-[#e4e5ec] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#48475a] no-underline hover:bg-[#f7f8fb]"
            to="/"
          >
            {user ? 'Staff dashboard' : 'Staff sign in'}
          </Link>
        ) : (
          <div className="flex items-center gap-3">
            {notificationSlot}
            <div className="flex items-center gap-2.5">
              <span className="grid size-[34px] place-items-center rounded-full bg-[#e8e3ff] text-[11px] font-bold text-[#5b4ab3]">
                {getInitials(displayName)}
              </span>
              <span className="hidden text-[13px] font-semibold text-[#302f42] sm:inline">
                {displayName}
              </span>
              <span className="hidden text-[11px] text-[#9394a4] md:inline">Clinic staff</span>
            </div>
            <button
              className="rounded-md border border-[#e4e5ec] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#48475a] hover:bg-[#f7f8fb]"
              type="button"
              onClick={signOut}
            >
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
