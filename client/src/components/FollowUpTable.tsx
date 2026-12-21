import type { FollowUp } from '../api'
import { getDueLabel, getInitials, getStatus, getStatusBadgeClass } from '../utils/followUp'

type FollowUpTableProps = {
  followUps: FollowUp[]
  isLoading: boolean
  loadError: string | null
  onOpenChecklist: (followUp: FollowUp) => void
}

export function FollowUpTable({
  followUps,
  isLoading,
  loadError,
  onOpenChecklist,
}: FollowUpTableProps) {
  return (
    <article className="min-w-0 overflow-hidden rounded-[11px] border border-[#e9ebf1] bg-white shadow-[0_2px_6px_rgba(38,40,66,0.025)]" id="follow-ups">
      <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-5 md:pb-[17px] md:pt-[19px]">
        <div>
          <h2 className="m-0 text-[15px] font-semibold tracking-[-0.2px] text-[#302f43]">Follow-up queue</h2>
          <p className="mt-[5px] text-[11px] text-[#9696a5]">Create plans and keep track of each patient’s checklist.</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#f4f2ff] px-2.5 py-1 text-[10px] font-medium text-[#6954d5]">{followUps.length} total</span>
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
              <th className="h-[34px] pr-[14px] text-[9px] font-bold tracking-[0.55px] text-[#a1a1af] md:pr-5" scope="col"><span className="sr-only">ACTIONS</span></th>
            </tr>
          </thead>
          <tbody>
            {followUps.map((followUp) => {
              const completedSteps = followUp.steps.filter((step) => step.completed).length
              const nextStep = followUp.steps.find((step) => !step.completed)
              const status = getStatus(followUp)
              const statusClass = getStatusBadgeClass(status)

              return (
                <tr key={followUp._id}>
                  <td className="h-[66px] border-b border-[#f0f0f4] pl-[14px] text-[10px] text-[#676879] md:pl-5">
                    <div className="flex items-center gap-[9px]">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#eeeaff] text-[9px] font-bold text-[#6656bb]">
                        {getInitials(followUp.patientName)}
                      </span>
                      <span className="grid gap-[3px]">
                        <strong className="text-[10px] font-semibold text-[#363548]">{followUp.patientName}</strong>
                        <span className="text-[9px] text-[#a0a0ae]">{followUp.care}</span>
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
                  <td className="h-[66px] border-b border-[#f0f0f4] pr-[14px] text-[10px] text-[#777888] md:pr-[17px]">{getDueLabel(followUp.dueDate)}</td>
                  <td className="h-[66px] border-b border-[#f0f0f4] pr-[14px] md:pr-5">
                    <button
                      className="rounded-md border border-[#e9e5ff] bg-white px-2 py-1.5 text-[10px] font-semibold text-[#6b58d3] hover:bg-[#f8f6ff]"
                      type="button"
                      onClick={() => onOpenChecklist(followUp)}
                      aria-label={`Open ${followUp.patientName}'s patient checklist`}
                    >
                      Checklist
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!isLoading && followUps.length === 0 && !loadError && (
        <div className="px-5 py-12 text-center">
          <p className="text-sm font-semibold text-[#48475a]">No follow-ups yet</p>
          <p className="mt-1 text-xs text-[#9696a5]">Create a plan to start tracking a sample patient’s progress.</p>
        </div>
      )}
      {isLoading && <p className="m-0 px-5 py-8 text-center text-xs text-[#9696a5]">Loading follow-ups…</p>}
      <p className="m-0 border-t border-[#f0f0f4] px-5 py-3 text-[9px] text-[#a0a0ad]">Demo only — use fictional patient information, not real health records.</p>
    </article>
  )
}
