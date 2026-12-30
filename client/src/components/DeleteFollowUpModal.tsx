import { X } from 'lucide-react'
import type { FollowUp } from '../api'
import { ModalFrame } from './ModalFrame'

type DeleteFollowUpModalProps = {
  followUp: FollowUp
  isDeleting: boolean
  error: string | null
  onCancel: () => void
  onConfirm: () => Promise<void>
}

export function DeleteFollowUpModal({
  followUp,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: DeleteFollowUpModalProps) {
  return (
    <ModalFrame
      titleId="delete-follow-up-title"
      maxWidthClass="max-w-[420px]"
      canClose={!isDeleting}
      onClose={onCancel}
    >
      <div className="mb-3 flex items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-rose-700">
            Delete follow-up
          </p>
          <h2 className="m-0 text-base font-semibold text-slate-900" id="delete-follow-up-title">
            Remove {followUp.patientName}’s plan?
          </h2>
        </div>
        <button
          className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          type="button"
          onClick={onCancel}
          disabled={isDeleting}
          aria-label="Close confirmation dialog"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <p className="m-0 text-xs leading-relaxed text-slate-600">
        This permanently removes <strong className="font-semibold text-slate-900">{followUp.care}</strong> and its {followUp.steps.length} checklist {followUp.steps.length === 1 ? 'step' : 'steps'}.
      </p>

      {error && (
        <p className="mb-0 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
          {error}
        </p>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <button
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          type="button"
          onClick={onCancel}
          disabled={isDeleting}
        >
          Cancel
        </button>
        <button
          className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60"
          type="button"
          onClick={() => void onConfirm()}
          disabled={isDeleting}
        >
          {isDeleting ? 'Deleting…' : 'Delete plan'}
        </button>
      </div>
    </ModalFrame>
  )
}
