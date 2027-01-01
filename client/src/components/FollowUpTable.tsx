import { Check, ExternalLink, Link2, Paperclip, Pencil, Search, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { FollowUp, FollowUpStatusFilter } from '../api'
import {
  getDueLabel,
  getInitials,
  getStatus,
  getStatusBadgeClass,
  isOverdue,
} from '../utils/followUp'

const FILTER_OPTIONS: { value: FollowUpStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'needs-review', label: 'Needs review' },
  { value: 'due-today', label: 'Due today' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
]

type FollowUpTableProps = {
  followUps: FollowUp[]
  totalCount: number
  isLoading: boolean
  loadError: string | null
  statusFilter: FollowUpStatusFilter
  searchQuery: string
  copiedId: string | null
  onStatusFilterChange: (filter: FollowUpStatusFilter) => void
  onSearchQueryChange: (query: string) => void
  onClearFilters: () => void
  onOpenChecklist: (followUp: FollowUp) => void
  onCopyPatientLink: (followUpId: string) => void
  onEdit: (followUp: FollowUp) => void
  onDelete: (followUp: FollowUp) => void
}

export function FollowUpTable({
  followUps,
  totalCount,
  isLoading,
  loadError,
  statusFilter,
  searchQuery,
  copiedId,
  onStatusFilterChange,
  onSearchQueryChange,
  onClearFilters,
  onOpenChecklist,
  onCopyPatientLink,
  onEdit,
  onDelete,
}: FollowUpTableProps) {
  const hasActiveFilters = statusFilter !== 'all' || searchQuery.trim().length > 0
  const countLabel = hasActiveFilters ? `${followUps.length} of ${totalCount}` : `${totalCount} total`

  return (
    <article
      className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
      id="follow-ups"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div>
          <h2 className="m-0 text-base font-semibold tracking-tight text-slate-900">
            Follow-up queue
          </h2>
          <p className="mb-0 mt-0.5 text-xs text-slate-500">
            Track checklist progress, documents, and review status.
          </p>
        </div>
        <span className="shrink-0 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-700">
          {countLabel}
        </span>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 sm:px-5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 text-[13px] text-slate-900 placeholder-slate-400 focus:border-teal-700"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.target.value)}
            placeholder="Search by patient name or follow-up title…"
            aria-label="Search follow-ups by patient name or title"
          />
          {searchQuery && (
            <button
              className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              type="button"
              onClick={() => onSearchQueryChange('')}
              aria-label="Clear search"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter follow-ups by status">
          {FILTER_OPTIONS.map((option) => {
            const isSelected = statusFilter === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onStatusFilterChange(option.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-teal-700 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100'
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left whitespace-nowrap">
          <thead className="border-y border-slate-200 bg-slate-50">
            <tr>
              <th className="py-2.5 pl-4 pr-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:pl-5" scope="col">Patient</th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500" scope="col">Next step</th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500" scope="col">Progress</th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500" scope="col">Status</th>
              <th className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500" scope="col">Due</th>
              <th className="py-2.5 pl-3 pr-4 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:pr-5" scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {followUps.map((followUp) => {
              const completedSteps = followUp.steps.filter((step) => step.completed).length
              const nextStep = followUp.steps.find((step) => !step.completed)
              const status = getStatus(followUp)
              const statusClass = getStatusBadgeClass(status)
              const overdue = isOverdue(followUp)
              const isCopied = copiedId === followUp._id
              const docCount = followUp.attachments?.length ?? 0

              return (
                <tr key={followUp._id} className="transition-colors hover:bg-slate-50/70">
                  <td className="py-3.5 pl-4 pr-3 sm:pl-5">
                    <div className="flex items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
                        {getInitials(followUp.patientName)}
                      </span>
                      <div className="grid min-w-0 max-w-[220px] gap-0.5">
                        <strong
                          className="truncate text-[13px] font-semibold text-slate-900"
                          title={followUp.patientName}
                        >
                          {followUp.patientName}
                        </strong>
                        <span className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
                          <span className="truncate" title={followUp.care}>
                            {followUp.care}
                          </span>
                          {docCount > 0 && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                              <Paperclip className="size-3" aria-hidden="true" />
                              {docCount}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td
                    className="max-w-[220px] truncate px-3 py-3.5 text-[13px] text-slate-600"
                    title={nextStep?.label ?? 'All steps complete'}
                  >
                    {nextStep?.label ?? 'All steps complete'}
                  </td>
                  <td className="px-3 py-3.5">
                    <div
                      className="flex items-center gap-2 text-xs tabular-nums text-slate-600"
                      aria-label={`${completedSteps} of ${followUp.steps.length} steps complete`}
                    >
                      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-200">
                        <span
                          className="block h-full rounded-full bg-teal-600"
                          style={{ width: `${(completedSteps / followUp.steps.length) * 100}%` }}
                        />
                      </span>
                      <span>{completedSteps}/{followUp.steps.length}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${statusClass}`}>
                      {status}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-[13px] text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <span className={overdue ? 'font-medium text-rose-700' : undefined}>
                        {getDueLabel(followUp.dueDate)}
                      </span>
                      {overdue && (
                        <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
                          Overdue
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 pl-3 pr-4 text-right sm:pr-5">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        className="rounded-md border border-teal-200 bg-teal-50/70 px-2.5 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100/70"
                        type="button"
                        onClick={() => onOpenChecklist(followUp)}
                        aria-label={`Preview ${followUp.patientName}'s checklist`}
                      >
                        Checklist
                      </button>
                      <Link
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 no-underline transition-colors hover:bg-slate-50"
                        to={`/patient/${followUp._id}`}
                        aria-label={`Open ${followUp.patientName}'s patient view`}
                      >
                        <span>Patient view</span>
                        <ExternalLink className="size-3 text-slate-400" aria-hidden="true" />
                      </Link>
                      <button
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        type="button"
                        onClick={() => onCopyPatientLink(followUp._id)}
                        aria-label={`Copy patient link for ${followUp.patientName}`}
                        title="Copy shareable patient link"
                      >
                        {isCopied ? (
                          <>
                            <Check className="size-3 text-emerald-600" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Link2 className="size-3 text-slate-400" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      <button
                        className="grid size-7 place-items-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                        type="button"
                        onClick={() => onEdit(followUp)}
                        aria-label={`Edit ${followUp.patientName}'s follow-up`}
                        title="Edit plan"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        className="grid size-7 place-items-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                        type="button"
                        onClick={() => onDelete(followUp)}
                        aria-label={`Delete ${followUp.patientName}'s follow-up`}
                        title="Delete plan"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {!isLoading && totalCount === 0 && !loadError && (
        <div className="px-5 py-12 text-center">
          <p className="m-0 text-sm font-semibold text-slate-800">No follow-ups yet</p>
          <p className="mb-0 mt-1 text-xs text-slate-500">
            Create a follow-up plan to track steps and share a checklist link.
          </p>
        </div>
      )}

      {!isLoading && totalCount > 0 && followUps.length === 0 && !loadError && (
        <div className="px-5 py-12 text-center">
          <p className="m-0 text-sm font-semibold text-slate-800">No matching follow-ups</p>
          <p className="mb-0 mt-1 text-xs text-slate-500">
            Try another search term or clear your active filter.
          </p>
          <button
            className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            type="button"
            onClick={onClearFilters}
          >
            Clear filters
          </button>
        </div>
      )}

      {isLoading && (
        <p className="m-0 px-5 py-10 text-center text-xs text-slate-500">
          Loading follow-ups…
        </p>
      )}
    </article>
  )
}
