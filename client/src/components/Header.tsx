export function Header() {
  return (
    <header className="flex h-[72px] items-center justify-between border-b border-[#e9ebf1] bg-white px-6 md:px-[5vw] lg:px-[76px]">
      <a
        className="inline-flex items-center gap-2.5 text-[19px] font-bold tracking-[-0.7px] text-[#24233a] no-underline"
        href="#overview"
        aria-label="Carepath home"
      >
        <span className="grid size-[31px] place-items-center rounded-[10px] bg-[#eeeaff]" aria-hidden="true">
          <svg className="size-[21px] stroke-[#6853d6] stroke-[1.8]" viewBox="0 0 32 32" fill="none">
            <path d="M16 5v22M5 16h22" strokeLinecap="round" />
            <circle cx="16" cy="16" r="13" />
          </svg>
        </span>
        <span>carepath</span>
      </a>
      <div className="flex items-center gap-2.5 sm:gap-[22px]">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#e9e5ff] bg-[#f8f6ff] px-2 py-1.5 text-[10px] font-semibold text-[#6853d6] sm:px-[11px] sm:py-[7px] sm:text-xs">
          <span className="size-[7px] rounded-full bg-[#806be8]" />
          Demo workspace
        </span>
        <span className="hidden h-7 w-px bg-[#e9ebf1] sm:block" aria-hidden="true" />
        <div className="flex items-center gap-2.5">
          <span className="grid size-[34px] place-items-center rounded-full bg-[#e8e3ff] text-[11px] font-bold text-[#5b4ab3]">SC</span>
          <span className="hidden text-[13px] font-semibold text-[#302f42] sm:inline">Sam Carter</span>
          <span className="hidden text-[11px] text-[#9394a4] md:inline">Clinic staff</span>
        </div>
      </div>
    </header>
  )
}
