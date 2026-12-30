import { Calendar, CheckCircle2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getFollowUp, updateFollowUpStep, type FollowUp, type FollowUpStep } from '../api'
import { AttachmentSection } from '../components/AttachmentSection'
import { Header } from '../components/Header'
import {
  getDueLabel,
  getStatus,
  getStatusBadgeClass,
  isOverdue,
} from '../utils/followUp'

type FetchState = {
  resolvedForId: string | null
  followUp: FollowUp | null
  error: string | null
}

export function PatientChecklistPage() {
  const { id } = useParams<{ id: string }>()
  const [fetchState, setFetchState] = useState<FetchState>({
    resolvedForId: null,
    followUp: null,
    error: null,
  })
  const [updatingStepId, setUpdatingStepId] = useState<string | null>(null)
  const [progressError, setProgressError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return

    let active = true
    getFollowUp(id)
      .then((data) => {
        if (active) {
          setFetchState({ resolvedForId: id, followUp: data, error: null })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setFetchState({
            resolvedForId: id,
            followUp: null,
            error: error instanceof Error ? error.message : 'Could not load this checklist.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [id])

  const isLoading = Boolean(id) && fetchState.resolvedForId !== id
  const loadError = !id
    ? 'Follow-up plan ID is missing.'
    : fetchState.resolvedForId === id
      ? fetchState.error
      : null
  const followUp = id && fetchState.resolvedForId === id ? fetchState.followUp : null

  async function handleStepChange(step: FollowUpStep, completed: boolean) {
    if (!followUp || !id) return

    setUpdatingStepId(step._id)
    setProgressError(null)
    try {
      const updated = await updateFollowUpStep(followUp._id, step._id, completed)
      setFetchState({ resolvedForId: id, followUp: updated, error: null })
    } catch (error) {
      setProgressError(error instanceof Error ? error.message : 'Could not update this step.')
    } finally {
      setUpdatingStepId(null)
    }
  }

  const completedSteps = followUp ? followUp.steps.filter((step) => step.completed).length : 0
  const totalSteps = followUp ? followUp.steps.length : 0
  const status = followUp ? getStatus(followUp) : null
  const overdue = followUp ? isOverdue(followUp) : false

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900" id="patient-checklist-page">
      <Header mode="patient" />

      <div className="mx-auto max-w-[720px] px-4 pb-10 pt-7 sm:pt-10">
        {isLoading && (
          <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-2xs">
            <p className="m-0 text-xs text-slate-500">Loading your follow-up checklist…</p>
          </section>
        )}

        {!isLoading && loadError && (
          <section
            className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-xs text-rose-800"
            role="alert"
          >
            <h1 className="m-0 text-base font-semibold text-rose-900">Checklist unavailable</h1>
            <p className="mt-2">{loadError}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-medium text-rose-800 hover:bg-rose-100/50"
                type="button"
                onClick={() => window.location.reload()}
              >
                Retry
              </button>
              <Link
                className="rounded-lg bg-teal-700 px-3 py-1.5 font-medium text-white no-underline hover:bg-teal-800"
                to="/"
              >
                Back to staff dashboard
              </Link>
            </div>
          </section>
        )}

        {!isLoading && !loadError && followUp && status && (
          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-5">
              <div>
                <p className="mb-1 text-xs font-medium text-slate-500">
                  Follow-up checklist
                </p>
                <h1 className="m-0 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                  {followUp.patientName}
                </h1>
                <p className="mb-0 mt-1 text-sm text-slate-600">{followUp.care}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium ${getStatusBadgeClass(status)}`}>
                  {status}
                </span>
                {overdue && (
                  <span className="inline-flex items-center rounded-md bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200">
                    Overdue
                  </span>
                )}
              </div>
            </div>

            <div className="my-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5 text-slate-400" aria-hidden="true" />
                <span>
                  Due{' '}
                  <strong className={overdue ? 'text-rose-700' : 'text-slate-900'}>
                    {getDueLabel(followUp.dueDate)}
                  </strong>{' '}
                  ({followUp.dueDate})
                </span>
              </span>
              <span className="tabular-nums font-medium text-slate-700" aria-live="polite">
                {completedSteps} of {totalSteps} steps completed
              </span>
            </div>

            <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
              <div
                className="h-full rounded-full bg-teal-600 transition-all"
                style={{ width: `${totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0}%` }}
              />
            </div>

            <div className="grid gap-2.5">
              {followUp.steps.map((step, index) => (
                <label
                  key={step._id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3.5 transition-colors ${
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
                    onChange={(event) => void handleStepChange(step, event.target.checked)}
                  />
                  <span className="grid gap-0.5">
                    <span className="text-[11px] font-medium text-slate-400">
                      Step {index + 1}
                    </span>
                    <span
                      className={`text-sm ${
                        step.completed ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {step.label}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            {status === 'Completed' && (
              <div className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>All checklist steps are complete. Your coordinator can view this status.</span>
              </div>
            )}

            {progressError && (
              <p className="mb-0 mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
                {progressError}
              </p>
            )}

            <div className="mt-6 border-t border-slate-100 pt-5">
              <AttachmentSection
                followUpId={followUp._id}
                attachments={followUp.attachments ?? []}
              />
            </div>
          </article>
        )}

        <footer className="mt-5 flex flex-col gap-1 border-t border-slate-200 pt-4 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <span>Carepath · Patient checklist</span>
          <span>
            Fictional sample data — Carepath does not diagnose, prescribe, or make medical decisions.
          </span>
        </footer>
      </div>
    </main>
  )
}
