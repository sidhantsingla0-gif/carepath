import { Check, ExternalLink, Link2, X } from 'lucide-react'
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
  const completedCount = followUp.steps.filter((step) => step.completed).length

  return (
    <ModalFrame
      titleId="patient-checklist-title"
      maxWidthClass="max-w-[540px]"
      canClose={updatingStepId === null}
      onClose={onClose}
    >
      <div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Patient checklist
          </p>
          <h2 className="m-0 text-lg font-semibold text-slate-900" id="patient-checklist-title">
            {followUp.patientName}
          </h2>
          <p className="mb-0 mt-1 text-xs text-slate-500">
            {followUp.care} · Due {getDueLabel(followUp.dueDate)}
          </p>
        </div>
        <button
          className="grid size-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          type="button"
          onClick={onClose}
          disabled={updatingStepId !== null}
          aria-label="Close checklist"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-2">
        {followUp.steps.map((step, index) => (
          <label
            key={step._id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors ${
              step.completed
                ? 'border-emerald-200 bg-emerald-50/50'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <input
              className="mt-0.5 size-4 accent-teal-700"
              type="checkbox"
              checked={step.completed}
              disabled={updatingStepId !== null}
              onChange={(event) => void onStepChange(step, event.target.checked)}
            />
            <span className="grid gap-0.5">
              <span className="text-[11px] font-medium text-slate-400">
                Step {index + 1}
              </span>
              <span
                className={`text-sm ${
                  step.completed ? 'text-slate-500 line-through' : 'text-slate-800'
                }`}
              >
                {step.label}
              </span>
            </span>
          </label>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <span className="tabular-nums">
          {completedCount} of {followUp.steps.length} completed
        </span>
        {getStatus(followUp) === 'Completed' && (
          <span className="font-semibold text-emerald-700">All steps complete</span>
        )}
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <AttachmentSection
          followUpId={followUp._id}
          attachments={followUp.attachments ?? []}
          editable
          onUpdated={onFollowUpUpdated}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
        <button
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          type="button"
          onClick={onCopyPatientLink}
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-600" aria-hidden="true" />
              <span>Link copied</span>
            </>
          ) : (
            <>
              <Link2 className="size-3.5 text-slate-400" aria-hidden="true" />
              <span>Copy patient link</span>
            </>
          )}
        </button>
        <Link
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white no-underline hover:bg-teal-800"
          to={`/patient/${followUp._id}`}
        >
          <span>Open patient view</span>
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
      {progressError && (
        <p className="mb-0 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
          {progressError}
        </p>
      )}
    </ModalFrame>
  )
}
