type SummaryCardProps = {
  icon: string
  iconClass: string
  caption: string
  label: string
  value: number
  note: string
  captionClass?: string
}

export function SummaryCard({
  icon,
  iconClass,
  caption,
  label,
  value,
  note,
  captionClass = 'text-[#9999a8]',
}: SummaryCardProps) {
  return (
    <article className="min-h-[136px] rounded-[11px] border border-[#e9ebf1] bg-white p-[13px] shadow-[0_2px_6px_rgba(38,40,66,0.025)] lg:min-h-[151px] lg:p-[16px_18px_15px]">
      <div className="mb-[13px] flex items-center justify-between">
        <span className={`grid size-[29px] place-items-center rounded-lg text-sm font-bold ${iconClass}`} aria-hidden="true">{icon}</span>
        <span className={`max-w-[90px] text-right text-[10px] ${captionClass}`}>{caption}</span>
      </div>
      <p className="mb-1 text-[11px] text-[#858697]">{label}</p>
      <p className="m-0 text-[25px] font-bold leading-tight tracking-[-0.8px] text-[#29283f]">{value}</p>
      <p className="mt-[5px] text-[10px] text-[#a0a0af]">{note}</p>
    </article>
  )
}

type SummaryCardsProps = {
  activeCount: number
  dueTodayCount: number
  overdueCount: number
  needsReviewCount: number
  onTrackCount: number
  completedCount: number
}

export function SummaryCards({
  activeCount,
  dueTodayCount,
  overdueCount,
  needsReviewCount,
  onTrackCount,
  completedCount,
}: SummaryCardsProps) {
  const dueTodayNote =
    overdueCount > 0
      ? `${overdueCount} overdue · ${needsReviewCount} for review`
      : `${needsReviewCount} awaiting staff review`

  return (
    <section className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-[15px]" aria-label="Follow-up summary">
      <SummaryCard icon="↗" iconClass="bg-[#f0edff] text-[#6954d5]" caption="In your workspace" label="Active follow-ups" value={activeCount} note="Open care plans" />
      <SummaryCard icon="!" iconClass="bg-[#fff4df] text-[#bd7d1b]" caption="Needs attention" captionClass="text-[#b27b27]" label="Due today" value={dueTodayCount} note={dueTodayNote} />
      <SummaryCard icon="✓" iconClass="bg-[#e6f7ef] text-[#318b69]" caption="Looking good" label="On track" value={onTrackCount} note="Not started yet" />
      <SummaryCard icon="♡" iconClass="bg-[#eaf2ff] text-[#4677c6]" caption="All time" label="Completed" value={completedCount} note="Plans finished" />
    </section>
  )
}
