import { Link } from 'react-router-dom'
import type { FollowUp, FollowUpStep } from '../api'
import { getDueLabel, getStatus } from '../utils/followUp'
import { AttachmentSection } from './AttachmentSection'
import { ModalFrame } from './ModalFrame'

type ChecklistModalProps = {
  followUp: FollowUp
  updatingStepId: string | null
  progressError: string | null
  copied: boolean
  onCopyPatientLink: () => void
  onClose: () => void
  onStepChange: (step: FollowUpStep, completed: boolean) => Promise<void>
  onFollowUpUpdated: (updated: FollowUp) => void
}

export function ChecklistModal({
  followUp,
  updatingStepId,
  progressError,
  copied,
  onCopyPatientLink,
  onClose,
  onStepChange,
  onFollowUpUpdated,
}: ChecklistModalProps) {
  return (
    <ModalFrame
      titleId="patient-checklist-title"
      maxWidthClass="max-w-[520px]"
      canClose={updatingStepId === null}
      onClose={onClose}
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-[10px] font-bold tracking-[1.1px] text-[#8b8b9e]">PATIENT CHECKLIST PREVIEW</p>
          <h2 className="m-0 text-lg font-semibold text-[#302f43]" id="patient-checklist-title">{followUp.patientName}</h2>
          <p className="mt-1 text-xs text-[#9696a5]">{followUp.care} · Due {getDueLabel(followUp.dueDate)}</p>
        </div>
        <button
          className="rounded-md px-2 py-1 text-lg text-[#88889a] hover:bg-[#f7f8fb]"
          type="button"
          onClick={onClose}
          disabled={updatingStepId !== null}
          aria-label="Close checklist"
        >
          ×
        </button>
      </div>
      <p className="mb-4 text-xs leading-relaxed text-[#858697]">This preview simulates how a patient can mark steps complete. Updates are saved to MongoDB.</p>
      <div className="grid gap-2">
        {followUp.steps.map((step, index) => (
          <label className={`flex items-start gap-3 rounded-lg border px-3 py-3 ${step.completed ? 'border-[#dcefe5] bg-[#f6fbf8]' : 'border-[#e9ebf1] bg-white'}`} key={step._id}>
            <input
              className="mt-0.5 size-4 accent-[#6b58d3]"
              type="checkbox"
              checked={step.completed}
              disabled={updatingStepId !== null}
              onChange={(event) => void onStepChange(step, event.target.checked)}
            />
            <span className="grid gap-1">
              <span className="text-[10px] font-bold tracking-wide text-[#a0a0ae]">STEP {index + 1}</span>
              <span className={`text-sm ${step.completed ? 'text-[#7c8e83] line-through' : 'text-[#48475a]'}`}>{step.label}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-[#858697]">
        <span>{followUp.steps.filter((step) => step.completed).length} of {followUp.steps.length} completed</span>
        {getStatus(followUp) === 'Completed' && <span className="font-semibold text-[#348064]">All done!</span>}
      </div>

      <div className="mt-5 border-t border-[#f0f0f4] pt-4">
        <AttachmentSection
          followUpId={followUp._id}
          attachments={followUp.attachments ?? []}
          editable
          onUpdated={onFollowUpUpdated}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#f0f0f4] pt-4">
        <button
          className="rounded-md border border-[#e4e5ec] bg-white px-3 py-1.5 text-xs font-semibold text-[#48475a] hover:bg-[#f7f8fb]"
          type="button"
          onClick={onCopyPatientLink}
        >
          {copied ? 'Link copied!' : 'Copy patient link'}
        </button>
        <Link
          className="rounded-md bg-[#6b58d3] px-3 py-1.5 text-xs font-semibold text-white no-underline hover:bg-[#5845c1]"
          to={`/patient/${followUp._id}`}
        >
          Open patient view
        </Link>
      </div>
      {progressError && <p className="mt-3 rounded-md bg-[#fff7f7] px-3 py-2 text-xs text-[#9a4141]" role="alert">{progressError}</p>}
    </ModalFrame>
  )
}
