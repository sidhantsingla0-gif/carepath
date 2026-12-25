import { useState, type FormEvent } from 'react'
import { createFollowUp, updateFollowUp, type FollowUp } from '../api'
import { getTodayDate } from '../utils/followUp'
import { AttachmentSection } from './AttachmentSection'
import { ModalFrame } from './ModalFrame'

type DraftStep = {
  key: string
  _id?: string
  label: string
  completed?: boolean
}

let draftCounter = 0

function createDraftStep(initial?: { _id?: string; label?: string; completed?: boolean }): DraftStep {
  draftCounter += 1
  const key =
    initial?._id ??
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `step-${draftCounter}`)
  return {
    key,
    _id: initial?._id,
    label: initial?.label ?? '',
    completed: initial?.completed,
  }
}

type FollowUpFormModalProps = {
  initialFollowUp?: FollowUp | null
  onClose: () => void
  onSaved: (followUp: FollowUp, mode: 'create' | 'edit') => void
  onFollowUpUpdated?: (updated: FollowUp) => void
}

export function FollowUpFormModal({
  initialFollowUp = null,
  onClose,
  onSaved,
  onFollowUpUpdated,
}: FollowUpFormModalProps) {
  const isEditMode = Boolean(initialFollowUp)
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [patientName, setPatientName] = useState(() => initialFollowUp?.patientName ?? '')
  const [care, setCare] = useState(() => initialFollowUp?.care ?? '')
  const [dueDate, setDueDate] = useState(() => initialFollowUp?.dueDate ?? getTodayDate())
  const [needsReview, setNeedsReview] = useState(() => initialFollowUp?.needsReview ?? false)
  const [draftSteps, setDraftSteps] = useState<DraftStep[]>(() =>
    initialFollowUp && initialFollowUp.steps.length > 0
      ? initialFollowUp.steps.map((step) => createDraftStep(step))
      : [createDraftStep()],
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedPatientName = patientName.trim()
    const trimmedCare = care.trim()
    const trimmedSteps = draftSteps
      .map((step) => ({
        _id: step._id,
        label: step.label.trim(),
        completed: step.completed,
      }))
      .filter((step) => step.label.length > 0)

    if (!trimmedPatientName) {
      setFormError('Enter a patient name (up to 100 characters).')
      return
    }

    if (!trimmedCare) {
      setFormError('Enter a follow-up title (up to 120 characters).')
      return
    }

    if (!dueDate) {
      setFormError('Choose a valid due date.')
      return
    }

    if (trimmedSteps.length === 0) {
      setFormError('Add at least one checklist step with a description.')
      return
    }

    setIsSaving(true)
    setFormError(null)

    try {
      if (initialFollowUp) {
        const updated = await updateFollowUp(initialFollowUp._id, {
          patientName: trimmedPatientName,
          care: trimmedCare,
          dueDate,
          needsReview,
          steps: trimmedSteps,
        })
        onSaved(updated, 'edit')
      } else {
        const created = await createFollowUp({
          patientName: trimmedPatientName,
          care: trimmedCare,
          dueDate,
          needsReview,
          steps: trimmedSteps.map(({ label }) => ({ label })),
        })
        onSaved(created, 'create')
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save this follow-up.')
    } finally {
      setIsSaving(false)
    }
  }

  function handleClose() {
    if (!isSaving) {
      onClose()
    }
  }

  return (
    <ModalFrame titleId="follow-up-form-title" canClose={!isSaving} onClose={handleClose}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-[10px] font-bold tracking-[1.1px] text-[#8b8b9e]">STAFF WORKSPACE</p>
          <h2 className="m-0 text-lg font-semibold text-[#302f43]" id="follow-up-form-title">
            {isEditMode ? 'Edit follow-up' : 'Create a follow-up'}
          </h2>
          <p className="mt-1 text-xs text-[#9696a5]">Use fictional details for this learning demo.</p>
        </div>
        <button
          className="rounded-md px-2 py-1 text-lg text-[#88889a] hover:bg-[#f7f8fb]"
          type="button"
          onClick={handleClose}
          disabled={isSaving}
          aria-label="Close dialog"
        >
          ×
        </button>
      </div>

      <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
        <label className="grid gap-1.5 text-xs font-semibold text-[#48475a]">
          Patient name
          <input
            className="rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c79e4]"
            value={patientName}
            onChange={(event) => setPatientName(event.target.value)}
            maxLength={100}
            required
            autoFocus
          />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#48475a]">
          Follow-up title
          <input
            className="rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c79e4]"
            placeholder="e.g. Recovery check-in"
            value={care}
            onChange={(event) => setCare(event.target.value)}
            maxLength={120}
            required
          />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-[#48475a]">
          Due date
          <input
            className="rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c79e4]"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
            required
          />
        </label>

        <fieldset className="grid gap-2 border-0 p-0">
          <legend className="mb-1 text-xs font-semibold text-[#48475a]">Checklist steps</legend>
          {draftSteps.map((step, index) => (
            <div className="flex items-center gap-2" key={step.key}>
              <input
                className="min-w-0 flex-1 rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm outline-none focus:border-[#8c79e4]"
                aria-label={`Checklist step ${index + 1}`}
                placeholder={`Step ${index + 1}`}
                value={step.label}
                onChange={(event) =>
                  setDraftSteps((current) =>
                    current.map((item) =>
                      item.key === step.key ? { ...item, label: event.target.value } : item,
                    ),
                  )
                }
                maxLength={160}
                required={index === 0}
              />
              {draftSteps.length > 1 && (
                <button
                  className="rounded-md px-2 py-2 text-xs text-[#8b8b9e] hover:bg-[#f7f8fb]"
                  type="button"
                  onClick={() =>
                    setDraftSteps((current) => current.filter((item) => item.key !== step.key))
                  }
                  aria-label={`Remove step ${index + 1}`}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <button
            className="justify-self-start text-xs font-semibold text-[#6b58d3] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            type="button"
            onClick={() => setDraftSteps((current) => [...current, createDraftStep()])}
            disabled={draftSteps.length >= 20}
          >
            ＋ Add a step
          </button>
        </fieldset>

        <label className="flex items-center gap-2 text-xs text-[#676879]">
          <input
            className="accent-[#6b58d3]"
            type="checkbox"
            checked={needsReview}
            onChange={(event) => setNeedsReview(event.target.checked)}
          />
          Flag this plan for staff review
        </label>
        {formError && (
          <p className="m-0 rounded-md bg-[#fff7f7] px-3 py-2 text-xs text-[#9a4141]" role="alert">
            {formError}
          </p>
        )}
        <div className="mt-1 flex justify-end gap-2">
          <button
            className="rounded-md border border-[#e4e5ec] bg-white px-4 py-2.5 text-xs font-semibold text-[#676879] hover:bg-[#f7f8fb]"
            type="button"
            onClick={handleClose}
            disabled={isSaving}
          >
            Cancel
          </button>
          <button
            className="rounded-md bg-[#6b58d3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5845c1] disabled:cursor-wait disabled:opacity-60"
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? 'Saving…' : isEditMode ? 'Save changes' : 'Create plan'}
          </button>
        </div>
      </form>

      {initialFollowUp ? (
        <div className="mt-5 border-t border-[#f0f0f4] pt-4">
          <AttachmentSection
            followUpId={initialFollowUp._id}
            attachments={initialFollowUp.attachments ?? []}
            editable
            onUpdated={onFollowUpUpdated}
          />
        </div>
      ) : (
        <p className="mb-0 mt-4 border-t border-[#f0f0f4] pt-3 text-[11px] text-[#9696a5]">
          After creating this plan, you can attach PDF, PNG, or JPEG instruction files via Edit or Checklist.
        </p>
      )}
    </ModalFrame>
  )
}
