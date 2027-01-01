import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react'
import type { FollowUp } from '../api'
import { getDueLabel, getStatus, isOverdue } from '../utils/followUp'

type FocusAsideProps = {
  followUps: FollowUp[]
  onOpenChecklist: (followUp: FollowUp) => void
}

export function FocusAside({
  followUps,
  onOpenChecklist,
}: FocusAsideProps) {
  const allAttentionPlans = followUps.filter((plan) => {
    if (getStatus(plan) === 'Completed') return false
    return isOverdue(plan) || plan.needsReview
  })
  const attentionPlans = allAttentionPlans.slice(0, 5)
  const remainingCount = allAttentionPlans.length - attentionPlans.length

  return (
    <aside
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
      aria-labelledby="attention-title"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertCircle className="size-4 text-amber-600" aria-hidden="true" />
          <h2 className="m-0 text-sm font-semibold text-slate-900" id="attention-title">
            Needs attention
          </h2>
        </div>
        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium tabular-nums text-amber-800 ring-1 ring-inset ring-amber-200">
          {allAttentionPlans.length} open
        </span>
      </div>

      <p className="mb-4 mt-1.5 text-xs leading-relaxed text-slate-500">
        Overdue plans and items flagged for coordinator review.
      </p>

      {attentionPlans.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-5 text-center">
          <CheckCircle2 className="mx-auto size-5 text-emerald-600" aria-hidden="true" />
          <p className="mb-0 mt-2 text-xs font-medium text-slate-700">Queue is clear</p>
          <p className="mb-0 mt-0.5 text-[11px] text-slate-500">
            No overdue or review-flagged plans.
          </p>
        </div>
      ) : (
        <ul className="m-0 grid list-none gap-2 p-0">
          {attentionPlans.map((plan) => {
            const overdue = isOverdue(plan)
            return (
              <li key={plan._id}>
                <button
                  type="button"
                  onClick={() => onOpenChecklist(plan)}
                  className="group flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-left transition-colors hover:border-teal-300 hover:bg-teal-50/40"
                >
                  <div className="min-w-0">
                    <p className="m-0 truncate text-[13px] font-medium text-slate-900">
                      {plan.patientName}
                    </p>
                    <p className="m-0 mt-0.5 truncate text-xs text-slate-500">
                      {overdue
                        ? `Overdue · ${getDueLabel(plan.dueDate)}${plan.needsReview ? ' · Review' : ''}`
                        : 'Staff review'}
                    </p>
                  </div>
                  <ArrowRight
                    className="size-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700"
                    aria-hidden="true"
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {remainingCount > 0 && (
        <p className="mb-0 mt-3 text-center text-xs text-slate-500">
          +{remainingCount} more in follow-up queue
        </p>
      )}
    </aside>
  )
}
