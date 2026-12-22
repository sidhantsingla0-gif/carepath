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
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-[10px] font-bold tracking-[1.1px] text-[#9a4141]">DELETE FOLLOW-UP</p>
          <h2 className="m-0 text-lg font-semibold text-[#302f43]" id="delete-follow-up-title">
            Remove {followUp.patientName}’s plan?
          </h2>
        </div>
        <button
          className="rounded-md px-2 py-1 text-lg text-[#88889a] hover:bg-[#f7f8fb]"
          type="button"
          onClick={onCancel}
          disabled={isDeleting}
          aria-label="Close confirmation dialog"
        >
          ×
        </button>
      </div>

      <p className="m-0 text-xs leading-relaxed text-[#676879]">
        This permanently removes <strong className="font-semibold text-[#302f43]">{followUp.care}</strong> and its {followUp.steps.length} checklist {followUp.steps.length === 1 ? 'step' : 'steps'} from the demo database.
      </p>

      {error && (
        <p className="mt-3 rounded-md bg-[#fff7f7] px-3 py-2 text-xs text-[#9a4141]" role="alert">
          {error}
        </p>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <button
          className="rounded-md border border-[#e4e5ec] bg-white px-4 py-2 text-xs font-semibold text-[#676879] hover:bg-[#f7f8fb]"
          type="button"
          onClick={onCancel}
          disabled={isDeleting}
        >
          Cancel
        </button>
        <button
          className="rounded-md bg-[#c53b3b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#a82f2f] disabled:cursor-wait disabled:opacity-60"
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
