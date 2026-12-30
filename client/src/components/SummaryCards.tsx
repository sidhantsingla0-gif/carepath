import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  ClockAlert,
  type LucideIcon,
} from 'lucide-react'

type SummaryCardProps = {
  Icon: LucideIcon
  iconWrapClass: string
  label: string
  value: number
  note: string
}

function SummaryCard({ Icon, iconWrapClass, label, value, note }: SummaryCardProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg ${iconWrapClass}`}
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mb-0 mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-slate-900 sm:text-[28px]">
        {value}
      </p>
      <p className="mb-0 mt-1 text-xs text-slate-500">{note}</p>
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
      : `${needsReviewCount} awaiting review`

  return (
    <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" aria-label="Follow-up summary">
      <SummaryCard
        Icon={Activity}
        iconWrapClass="bg-teal-50 text-teal-700"
        label="Active plans"
        value={activeCount}
        note="Currently in progress"
      />
      <SummaryCard
        Icon={ClockAlert}
        iconWrapClass="bg-amber-50 text-amber-700"
        label="Due today"
        value={dueTodayCount}
        note={dueTodayNote}
      />
      <SummaryCard
        Icon={ClipboardCheck}
        iconWrapClass="bg-slate-100 text-slate-700"
        label="On track"
        value={onTrackCount}
        note="Not started yet"
      />
      <SummaryCard
        Icon={CheckCircle2}
        iconWrapClass="bg-emerald-50 text-emerald-700"
        label="Completed"
        value={completedCount}
        note="All steps finished"
      />
    </section>
  )
}
