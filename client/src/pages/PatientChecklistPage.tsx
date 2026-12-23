import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getFollowUp, updateFollowUpStep, type FollowUp, type FollowUpStep } from '../api'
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
    <main className="min-h-screen bg-[#f7f8fb] text-[#302f43]" id="patient-checklist-page">
      <Header mode="patient" />

      <div className="mx-auto max-w-[720px] px-4 pb-10 pt-7 md:pt-10">
        <div
          className="mb-5 rounded-lg border border-[#e9e5ff] bg-[#f8f6ff] px-4 py-3 text-xs leading-relaxed text-[#5b4ab3]"
          role="note"
        >
          <strong className="font-semibold">Learning demo only:</strong> Uses fictional patient details. Carepath does not diagnose, prescribe, or make medical decisions.
        </div>

        {isLoading && (
          <section className="rounded-[11px] border border-[#e9ebf1] bg-white p-6 text-center shadow-[0_2px_6px_rgba(38,40,66,0.025)]">
            <p className="m-0 text-xs text-[#9696a5]">Loading your follow-up checklist…</p>
          </section>
        )}

        {!isLoading && loadError && (
          <section
            className="rounded-[11px] border border-[#f1d5d5] bg-[#fff7f7] p-6 text-xs text-[#9a4141]"
            role="alert"
          >
            <h1 className="m-0 text-base font-semibold text-[#7d2e2e]">Checklist unavailable</h1>
            <p className="mt-2">{loadError}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                className="rounded-md border border-[#e4bcbc] bg-white px-3 py-1.5 font-semibold text-[#9a4141] hover:bg-[#fff2f2]"
                type="button"
                onClick={() => window.location.reload()}
              >
                Retry
              </button>
              <Link
                className="rounded-md bg-[#6b58d3] px-3 py-1.5 font-semibold text-white no-underline hover:bg-[#5845c1]"
                to="/"
              >
                Back to staff dashboard
              </Link>
            </div>
          </section>
        )}

        {!isLoading && !loadError && followUp && status && (
          <article className="rounded-[11px] border border-[#e9ebf1] bg-white p-5 shadow-[0_2px_6px_rgba(38,40,66,0.025)] sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f0f0f4] pb-5">
              <div>
                <p className="mb-1 text-[10px] font-bold tracking-[1.1px] text-[#8b8b9e]">
                  PATIENT FOLLOW-UP PLAN
                </p>
                <h1 className="m-0 text-xl font-semibold tracking-[-0.4px] text-[#27263d] sm:text-2xl">
                  {followUp.patientName}
                </h1>
                <p className="mt-1 text-sm text-[#676879]">{followUp.care}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${getStatusBadgeClass(status)}`}>
                  {status}
                </span>
                {overdue && (
                  <span className="inline-block rounded-full bg-[#fff0f0] px-2.5 py-1 text-[11px] font-semibold text-[#b43c3c]">
                    Overdue
                  </span>
                )}
              </div>
            </div>

            <div className="my-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#676879]">
              <span>
                Due: <strong className={overdue ? 'text-[#b43c3c]' : 'text-[#302f43]'}>{getDueLabel(followUp.dueDate)}</strong> ({followUp.dueDate})
              </span>
              <span aria-live="polite">
                {completedSteps} of {totalSteps} steps completed
              </span>
            </div>

            <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-[#efeff4]" aria-hidden="true">
              <div
                className="h-full rounded-full bg-[#8c79e4] transition-all"
                style={{ width: `${totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0}%` }}
              />
            </div>

            <div className="grid gap-2.5">
              {followUp.steps.map((step, index) => (
                <label
                  key={step._id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3.5 transition-colors ${
                    step.completed
                      ? 'border-[#dcefe5] bg-[#f6fbf8]'
                      : 'border-[#e9ebf1] bg-white hover:border-[#d6d2f5]'
                  }`}
                >
                  <input
                    className="mt-0.5 size-4 accent-[#6b58d3]"
                    type="checkbox"
                    checked={step.completed}
                    disabled={updatingStepId !== null}
                    onChange={(event) => void handleStepChange(step, event.target.checked)}
                  />
                  <span className="grid gap-1">
                    <span className="text-[10px] font-bold tracking-wide text-[#a0a0ae]">
                      STEP {index + 1}
                    </span>
                    <span className={`text-sm ${step.completed ? 'text-[#7c8e83] line-through' : 'text-[#302f43]'}`}>
                      {step.label}
                    </span>
                  </span>
                </label>
              ))}
            </div>

            {status === 'Completed' && (
              <div className="mt-5 rounded-lg border border-[#dcefe5] bg-[#f6fbf8] px-4 py-3 text-xs font-semibold text-[#348064]">
                All checklist steps are complete. Clinic staff can see your progress on the dashboard.
              </div>
            )}

            {progressError && (
              <p className="mt-4 rounded-md bg-[#fff7f7] px-3 py-2 text-xs text-[#9a4141]" role="alert">
                {progressError}
              </p>
            )}

            <section className="mt-6 border-t border-[#f0f0f4] pt-5" aria-label="Care instructions and documents">
              <h2 className="m-0 text-xs font-bold tracking-[0.8px] text-[#8b8b9e]">
                CARE DOCUMENTS
              </h2>
              <p className="mt-2 text-xs text-[#9696a5]">
                No documents attached to this plan yet.
              </p>
            </section>
          </article>
        )}

        <footer className="mt-5 flex flex-col gap-1 text-[10px] text-[#a0a1ae] sm:flex-row sm:justify-between">
          <span>Carepath · Patient checklist view</span>
          <span>Learning demo — fictional data only</span>
        </footer>
      </div>
    </main>
  )
}
