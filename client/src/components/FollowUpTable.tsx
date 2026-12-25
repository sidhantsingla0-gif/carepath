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
    <article className="min-w-0 overflow-hidden rounded-[11px] border border-[#e9ebf1] bg-white shadow-[0_2px_6px_rgba(38,40,66,0.025)]" id="follow-ups">
      <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-5 md:pb-3 md:pt-[19px]">
        <div>
          <h2 className="m-0 text-[15px] font-semibold tracking-[-0.2px] text-[#302f43]">Follow-up queue</h2>
          <p className="mt-[5px] text-[11px] text-[#9696a5]">Create plans and keep track of each patient’s checklist.</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#f4f2ff] px-2.5 py-1 text-[10px] font-medium text-[#6954d5]">{countLabel}</span>
      </div>

      <div className="flex flex-col gap-3 border-t border-[#f4f5f8] px-4 py-3 md:px-5">
        <div className="relative">
          <input
            className="w-full rounded-lg border border-[#e4e5ec] bg-[#fafafd] py-2 pl-3 pr-8 text-xs text-[#302f43] placeholder-[#9b9cab] outline-none focus:border-[#8c79e4] focus:bg-white"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.target.value)}
            placeholder="Search by patient name or follow-up title…"
            aria-label="Search follow-ups by patient name or title"
          />
          {searchQuery && (
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-xs text-[#8b8b9e] hover:bg-[#efeff6] hover:text-[#302f43]"
              type="button"
              onClick={() => onSearchQueryChange('')}
              aria-label="Clear search"
            >
              ×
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
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                  isSelected
                    ? 'bg-[#6b58d3] text-white'
                    : 'bg-[#f4f5f9] text-[#676879] hover:bg-[#eaeaf2]'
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
          <thead className="bg-[#fafafd]">
            <tr>
              <th className="h-[34px] pl-[14px] text-[9px] font-bold tracking-[0.55px] text-[#a1a1af] md:pl-5" scope="col">PATIENT</th>
              <th className="h-[34px] text-[9px] font-bold tracking-[0.55px] text-[#a1a1af]" scope="col">NEXT STEP</th>
              <th className="h-[34px] text-[9px] font-bold tracking-[0.55px] text-[#a1a1af]" scope="col">PROGRESS</th>
              <th className="h-[34px] text-[9px] font-bold tracking-[0.55px] text-[#a1a1af]" scope="col">STATUS</th>
              <th className="h-[34px] pr-[14px] text-[9px] font-bold tracking-[0.55px] text-[#a1a1af] md:pr-[17px]" scope="col">DUE</th>
              <th className="h-[34px] pr-[14px] text-right text-[9px] font-bold tracking-[0.55px] text-[#a1a1af] md:pr-5" scope="col"><span className="sr-only">ACTIONS</span></th>
            </tr>
          </thead>
          <tbody>
            {followUps.map((followUp) => {
              const completedSteps = followUp.steps.filter((step) => step.completed).length
              const nextStep = followUp.steps.find((step) => !step.completed)
              const status = getStatus(followUp)
              const statusClass = getStatusBadgeClass(status)
              const overdue = isOverdue(followUp)
              const isCopied = copiedId === followUp._id

              return (
                <tr key={followUp._id}>
                  <td className="h-[66px] border-b border-[#f0f0f4] pl-[14px] text-[10px] text-[#676879] md:pl-5">
                    <div className="flex items-center gap-[9px]">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#eeeaff] text-[9px] font-bold text-[#6656bb]">
                        {getInitials(followUp.patientName)}
                      </span>
                      <span className="grid gap-[3px]">
                        <strong className="text-[10px] font-semibold text-[#363548]">{followUp.patientName}</strong>
                        <span className="text-[9px] text-[#a0a0ae]">
                          {followUp.care}
                          {(followUp.attachments?.length ?? 0) > 0 && (
                            <span className="ml-1.5 rounded bg-[#f4f2ff] px-1.5 py-0.5 text-[8px] font-semibold text-[#6853d6]">
                              {followUp.attachments!.length} {followUp.attachments!.length === 1 ? 'doc' : 'docs'}
                            </span>
                          )}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="h-[66px] border-b border-[#f0f0f4] pr-[13px] text-[10px] text-[#676879]">{nextStep?.label ?? 'All steps complete'}</td>
                  <td className="h-[66px] border-b border-[#f0f0f4] text-[10px] text-[#676879]">
                    <div className="flex items-center gap-[7px] text-[9px] text-[#9191a0]" aria-label={`${completedSteps} of ${followUp.steps.length} steps complete`}>
                      <span className="h-[5px] w-[49px] overflow-hidden rounded-full bg-[#efeff4]">
                        <span className="block h-full rounded-full bg-[#8c79e4]" style={{ width: `${(completedSteps / followUp.steps.length) * 100}%` }} />
                      </span>
                      <span>{completedSteps}/{followUp.steps.length}</span>
                    </div>
                  </td>
                  <td className="h-[66px] border-b border-[#f0f0f4] text-[10px] text-[#676879]">
                    <span className={`inline-block rounded-full px-[7px] py-[5px] text-[9px] font-semibold ${statusClass}`}>{status}</span>
                  </td>
                  <td className="h-[66px] border-b border-[#f0f0f4] pr-[14px] text-[10px] text-[#777888] md:pr-[17px]">
                    <div className="flex items-center gap-1.5">
                      <span className={overdue ? 'font-semibold text-[#b43c3c]' : undefined}>{getDueLabel(followUp.dueDate)}</span>
                      {overdue && (
                        <span className="rounded-full bg-[#fff0f0] px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-[#b43c3c]">
                          Overdue
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="h-[66px] border-b border-[#f0f0f4] pr-[14px] text-right md:pr-5">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        className="rounded-md border border-[#e9e5ff] bg-white px-2 py-1.5 text-[10px] font-semibold text-[#6b58d3] hover:bg-[#f8f6ff]"
                        type="button"
                        onClick={() => onOpenChecklist(followUp)}
                        aria-label={`Preview ${followUp.patientName}'s checklist`}
                      >
                        Checklist
                      </button>
                      <Link
                        className="rounded-md border border-[#e4e5ec] bg-white px-2 py-1.5 text-[10px] font-semibold text-[#48475a] no-underline hover:bg-[#f7f8fb]"
                        to={`/patient/${followUp._id}`}
                        aria-label={`Open ${followUp.patientName}'s patient view`}
                      >
                        Patient view
                      </Link>
                      <button
                        className="rounded-md border border-[#e4e5ec] bg-white px-2 py-1.5 text-[10px] font-semibold text-[#48475a] hover:bg-[#f7f8fb]"
                        type="button"
                        onClick={() => onCopyPatientLink(followUp._id)}
                        aria-label={`Copy patient link for ${followUp.patientName}`}
                      >
                        {isCopied ? 'Copied!' : 'Copy link'}
                      </button>
                      <button
                        className="rounded-md border border-[#e4e5ec] bg-white px-2 py-1.5 text-[10px] font-semibold text-[#48475a] hover:bg-[#f7f8fb]"
                        type="button"
                        onClick={() => onEdit(followUp)}
                        aria-label={`Edit ${followUp.patientName}'s follow-up`}
                      >
                        Edit
                      </button>
                      <button
                        className="rounded-md border border-[#f1d5d5] bg-white px-2 py-1.5 text-[10px] font-semibold text-[#9a4141] hover:bg-[#fff7f7]"
                        type="button"
                        onClick={() => onDelete(followUp)}
                        aria-label={`Delete ${followUp.patientName}'s follow-up`}
                      >
                        Delete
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
          <p className="text-sm font-semibold text-[#48475a]">No follow-ups yet</p>
          <p className="mt-1 text-xs text-[#9696a5]">Create a plan to start tracking a sample patient’s progress.</p>
        </div>
      )}
      {!isLoading && totalCount > 0 && followUps.length === 0 && !loadError && (
        <div className="px-5 py-12 text-center">
          <p className="text-sm font-semibold text-[#48475a]">No matching follow-ups</p>
          <p className="mt-1 text-xs text-[#9696a5]">Try another search term or clear your active filter.</p>
          <button
            className="mt-3 rounded-md border border-[#e9e5ff] bg-[#f8f6ff] px-3 py-1.5 text-xs font-semibold text-[#6b58d3] hover:bg-[#eeeaff]"
            type="button"
            onClick={onClearFilters}
          >
            Clear filters
          </button>
        </div>
      )}
      {isLoading && <p className="m-0 px-5 py-8 text-center text-xs text-[#9696a5]">Loading follow-ups…</p>}
      <p className="m-0 border-t border-[#f0f0f4] px-5 py-3 text-[9px] text-[#a0a0ad]">Demo only — use fictional patient information, not real health records.</p>
    </article>
  )
}
