type FocusAsideProps = {
  needsReviewCount: number
}

export function FocusAside({ needsReviewCount }: FocusAsideProps) {
  return (
    <aside className="hidden rounded-[11px] border border-[#e9ebf1] bg-white p-5 shadow-[0_2px_6px_rgba(38,40,66,0.025)] min-[1051px]:block min-[1051px]:max-w-[260px]" aria-labelledby="attention-title">
      <div className="mb-5 grid size-[33px] place-items-center rounded-[10px] bg-[#f0edff] text-base text-[#6c59d4]" aria-hidden="true">✳</div>
      <p className="mb-2 text-[9px] font-bold tracking-[1.15px] text-[#8b8b9e]">TODAY’S FOCUS</p>
      <h2 className="m-0 max-w-[190px] text-base font-semibold leading-[1.4] text-[#302f43]" id="attention-title">Small steps, steady progress.</h2>
      <p className="mb-[18px] mt-[9px] text-[10px] leading-[1.7] text-[#8c8d9c]">Patients can open their checklist and mark each step as they go. Progress updates are saved to the demo database.</p>
      <div className="h-px bg-[#f0f0f4]" />
      <div className="flex items-center gap-2.5 pt-[14px]">
        <span className="grid size-[29px] place-items-center rounded-lg bg-[#fff4df] text-xs font-bold text-[#ad741c]">{needsReviewCount}</span>
        <span className="grid gap-[3px]">
          <strong className="text-[10px] font-semibold text-[#48475a]">Plans to review</strong>
          <small className="text-[9px] text-[#a0a0ae]">Flagged by clinic staff</small>
        </span>
      </div>
    </aside>
  )
}
