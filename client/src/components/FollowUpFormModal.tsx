import { Plus, Trash2, X } from 'lucide-react'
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
      <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="m-0 text-lg font-semibold text-slate-900" id="follow-up-form-title">
            {isEditMode ? 'Edit follow-up' : 'New follow-up plan'}
          </h2>
          <p className="mb-0 mt-1 text-xs text-slate-500">
            Assign a due date and checklist steps for this patient.
          </p>
        </div>
        <button
          className="grid size-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          type="button"
          onClick={handleClose}
          disabled={isSaving}
          aria-label="Close dialog"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
        <label className="grid gap-1.5 text-xs font-medium text-slate-700">
          Patient name
          <input
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-teal-700"
            placeholder="Fictional sample name"
            value={patientName}
            onChange={(event) => setPatientName(event.target.value)}
            maxLength={100}
            required
            autoFocus
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
          <label className="grid gap-1.5 text-xs font-medium text-slate-700">
            Follow-up title
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-teal-700"
              placeholder="e.g. Post-visit check-in"
              value={care}
              onChange={(event) => setCare(event.target.value)}
              maxLength={120}
              required
            />
          </label>
          <label className="grid gap-1.5 text-xs font-medium text-slate-700">
            Due date
            <input
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 outline-none focus:border-teal-700"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              required
            />
          </label>
        </div>

        <fieldset className="grid gap-2 border-0 p-0">
          <legend className="mb-1 text-xs font-medium text-slate-700">Checklist steps</legend>
          {draftSteps.map((step, index) => (
            <div className="flex items-center gap-2" key={step.key}>
              <input
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-700"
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
                  className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  type="button"
                  onClick={() =>
                    setDraftSteps((current) => current.filter((item) => item.key !== step.key))
                  }
                  aria-label={`Remove step ${index + 1}`}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
          <button
            className="inline-flex items-center gap-1 justify-self-start text-xs font-medium text-teal-700 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            type="button"
            onClick={() => setDraftSteps((current) => [...current, createDraftStep()])}
            disabled={draftSteps.length >= 20}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Add a step</span>
          </button>
        </fieldset>

        <label className="flex items-center gap-2 text-xs text-slate-600">
          <input
            className="size-4 accent-teal-700"
            type="checkbox"
            checked={needsReview}
            onChange={(event) => setNeedsReview(event.target.checked)}
          />
          Flag this plan for staff review
        </label>
        {formError && (
          <p className="m-0 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
            {formError}
          </p>
        )}
        <div className="mt-1 flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            type="button"
            onClick={handleClose}
            disabled={isSaving}
          >
            Cancel
          </button>
          <button
            className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60"
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? 'Saving…' : isEditMode ? 'Save changes' : 'Create plan'}
          </button>
        </div>
      </form>

      {initialFollowUp ? (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <AttachmentSection
            followUpId={initialFollowUp._id}
            attachments={initialFollowUp.attachments ?? []}
            editable
            onUpdated={onFollowUpUpdated}
          />
        </div>
      ) : (
        <p className="mb-0 mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
          You can attach PDF, PNG, or JPEG instruction files right after saving.
        </p>
      )}
    </ModalFrame>
  )
}
