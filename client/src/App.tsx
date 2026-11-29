import { useEffect, useState, type FormEvent } from 'react'
import {
  createFollowUp,
  getFollowUps,
  updateFollowUpStep,
  type FollowUp,
  type FollowUpStep,
} from './api'

function getTodayDate() {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

function getDueLabel(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  const dueDate = new Date(year, month - 1, day)
  const today = new Date()
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)

  if (date === getTodayDate()) return 'Today'
  if (
    dueDate.getFullYear() === tomorrow.getFullYear() &&
    dueDate.getMonth() === tomorrow.getMonth() &&
    dueDate.getDate() === tomorrow.getDate()
  ) {
    return 'Tomorrow'
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: dueDate.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  }).format(dueDate)
}

function getStatus(followUp: FollowUp) {
  if (followUp.steps.every((step) => step.completed)) return 'Completed'
  if (followUp.needsReview) return 'Needs review'
  if (followUp.steps.some((step) => step.completed)) return 'In progress'
  return 'On track'
}

function SummaryCard({
  icon,
  iconClass,
  caption,
  label,
  value,
  note,
  captionClass = 'text-[#9999a8]',
}: {
  icon: string
  iconClass: string
  caption: string
  label: string
  value: number
  note: string
  captionClass?: string
}) {
  return (
    <article className="min-h-[136px] rounded-[11px] border border-[#e9ebf1] bg-white p-[13px] shadow-[0_2px_6px_rgba(38,40,66,0.025)] lg:min-h-[151px] lg:p-[16px_18px_15px]">
      <div className="mb-[13px] flex items-center justify-between">
        <span className={`grid size-[29px] place-items-center rounded-lg text-sm font-bold ${iconClass}`} aria-hidden="true">{icon}</span>
        <span className={`max-w-[90px] text-right text-[10px] ${captionClass}`}>{caption}</span>
      </div>
      <p className="mb-1 text-[11px] text-[#858697]">{label}</p>
      <p className="m-0 text-[25px] font-bold leading-tight tracking-[-0.8px] text-[#29283f]">{value}</p>
      <p className="mt-[5px] text-[10px] text-[#a0a0af]">{note}</p>
    </article>
  )
}

function App() {
  const [followUps, setFollowUps] = useState<FollowUp[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [patientName, setPatientName] = useState('')
  const [care, setCare] = useState('')
  const [dueDate, setDueDate] = useState(getTodayDate)
  const [needsReview, setNeedsReview] = useState(false)
  const [stepLabels, setStepLabels] = useState([''])
  const [selectedFollowUp, setSelectedFollowUp] = useState<FollowUp | null>(null)
  const [updatingStepId, setUpdatingStepId] = useState<string | null>(null)
  const [progressError, setProgressError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getFollowUps()
      .then((data) => {
        if (active) {
          setFollowUps(data)
          setLoadError(null)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Could not load follow-ups.')
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const today = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())
  const activeFollowUps = followUps.filter((followUp) => getStatus(followUp) !== 'Completed')
  const dueTodayCount = activeFollowUps.filter((followUp) => followUp.dueDate === getTodayDate()).length
  const needsReviewCount = activeFollowUps.filter((followUp) => followUp.needsReview).length
  const onTrackCount = activeFollowUps.filter((followUp) => getStatus(followUp) === 'On track').length
  const completedCount = followUps.length - activeFollowUps.length

  function resetForm() {
    setPatientName('')
    setCare('')
    setDueDate(getTodayDate())
    setNeedsReview(false)
    setStepLabels([''])
    setFormError(null)
  }

  async function handleCreateFollowUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setFormError(null)

    try {
      const created = await createFollowUp({
        patientName,
        care,
        dueDate,
        needsReview,
        steps: stepLabels.map((label) => ({ label: label.trim() })).filter((step) => step.label),
      })
      setFollowUps((current) => [created, ...current])
      setIsCreateOpen(false)
      resetForm()
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not save this follow-up.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleStepChange(step: FollowUpStep, completed: boolean) {
    if (!selectedFollowUp) return

    setUpdatingStepId(step._id)
    setProgressError(null)
    try {
      const updated = await updateFollowUpStep(selectedFollowUp._id, step._id, completed)
      setFollowUps((current) => current.map((item) => item._id === updated._id ? updated : item))
      setSelectedFollowUp(updated)
    } catch (error) {
      setProgressError(error instanceof Error ? error.message : 'Could not update this step.')
    } finally {
      setUpdatingStepId(null)
    }
  }

  function closeCreateDialog() {
    if (!isSaving) {
      setIsCreateOpen(false)
      resetForm()
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fb] text-[#302f43]" id="overview">
      <header className="flex h-[72px] items-center justify-between border-b border-[#e9ebf1] bg-white px-6 md:px-[5vw] lg:px-[76px]">
        <a
          className="inline-flex items-center gap-2.5 text-[19px] font-bold tracking-[-0.7px] text-[#24233a] no-underline"
          href="#overview"
          aria-label="Carepath home"
        >
          <span className="grid size-[31px] place-items-center rounded-[10px] bg-[#eeeaff]" aria-hidden="true">
            <svg className="size-[21px] stroke-[#6853d6] stroke-[1.8]" viewBox="0 0 32 32" fill="none">
              <path d="M16 5v22M5 16h22" strokeLinecap="round" />
              <circle cx="16" cy="16" r="13" />
            </svg>
          </span>
          <span>carepath</span>
        </a>
        <div className="flex items-center gap-2.5 sm:gap-[22px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e9e5ff] bg-[#f8f6ff] px-2 py-1.5 text-[10px] font-semibold text-[#6853d6] sm:px-[11px] sm:py-[7px] sm:text-xs">
            <span className="size-[7px] rounded-full bg-[#806be8]" />
            Demo workspace
          </span>
          <span className="hidden h-7 w-px bg-[#e9ebf1] sm:block" aria-hidden="true" />
          <div className="flex items-center gap-2.5">
            <span className="grid size-[34px] place-items-center rounded-full bg-[#e8e3ff] text-[11px] font-bold text-[#5b4ab3]">SC</span>
            <span className="hidden text-[13px] font-semibold text-[#302f42] sm:inline">Sam Carter</span>
            <span className="hidden text-[11px] text-[#9394a4] md:inline">Clinic staff</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-4 pb-[25px] pt-[29px] md:px-[5vw] md:pt-[43px] lg:px-[76px]">
        <section className="mb-5 flex flex-col items-start justify-between gap-5 md:mb-[27px] md:flex-row md:items-end" aria-labelledby="page-title">
          <div>
            <p className="mb-2.5 text-[10px] font-bold tracking-[1.15px] text-[#8b8b9e]">{today.toUpperCase()}</p>
            <h1 className="m-0 text-[26px] font-semibold tracking-[-1.05px] text-[#27263d] md:text-[31px]">
              Good morning, Sam <span className="align-[3px] text-xl text-[#8a77e8]" aria-hidden="true">✳</span>
            </h1>
            <p className="mt-2 text-[13px] text-[#858697]">Here’s a look at how your patients are doing.</p>
          </div>
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border-0 bg-[#6b58d3] px-[15px] py-[11px] text-xs font-semibold text-white hover:bg-[#5845c1] md:w-auto"
            type="button"
            onClick={() => {
              setFormError(null)
              setIsCreateOpen(true)
            }}
          >
            <span className="text-lg leading-3" aria-hidden="true">＋</span> New follow-up
          </button>
        </section>

        {loadError && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#f1d5d5] bg-[#fff7f7] px-4 py-3 text-xs text-[#9a4141]" role="alert">
            <span>{loadError} Configure MongoDB and the API to load saved follow-ups.</span>
            <button className="font-semibold underline" type="button" onClick={() => window.location.reload()}>Retry</button>
          </div>
        )}

        <section className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-[15px]" aria-label="Follow-up summary">
          <SummaryCard icon="↗" iconClass="bg-[#f0edff] text-[#6954d5]" caption="In your workspace" label="Active follow-ups" value={activeFollowUps.length} note="Open care plans" />
          <SummaryCard icon="!" iconClass="bg-[#fff4df] text-[#bd7d1b]" caption="Needs attention" captionClass="text-[#b27b27]" label="Due today" value={dueTodayCount} note={`${needsReviewCount} awaiting staff review`} />
          <SummaryCard icon="✓" iconClass="bg-[#e6f7ef] text-[#318b69]" caption="Looking good" label="On track" value={onTrackCount} note="Not started yet" />
          <SummaryCard icon="♡" iconClass="bg-[#eaf2ff] text-[#4677c6]" caption="All time" label="Completed" value={completedCount} note="Plans finished" />
        </section>

        <section className="grid grid-cols-1 items-start gap-4 min-[1051px]:grid-cols-[minmax(0,1fr)_260px]" aria-label="Follow-up overview">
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
                    const statusClass = status === 'Needs review'
                      ? 'bg-[#fff5e3] text-[#a36a13]'
                      : status === 'In progress'
                        ? 'bg-[#f0edff] text-[#5e51ad]'
                        : status === 'Completed'
                          ? 'bg-[#e9f7ef] text-[#348064]'
                          : 'bg-[#edf4ff] text-[#5275a9]'

                    return (
                      <tr key={followUp._id}>
                        <td className="h-[66px] border-b border-[#f0f0f4] pl-[14px] text-[10px] text-[#676879] md:pl-5">
                          <div className="flex items-center gap-[9px]">
                            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#eeeaff] text-[9px] font-bold text-[#6656bb]">
                              {followUp.patientName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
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
                            onClick={() => {
                              setProgressError(null)
                              setSelectedFollowUp(followUp)
                            }}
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

          <aside className="hidden rounded-[11px] border border-[#e9ebf1] bg-white p-5 shadow-[0_2px_6px_rgba(38,40,66,0.025)] min-[1051px]:block min-[1051px]:max-w-[260px]" aria-labelledby="attention-title">
            <div className="mb-5 grid size-[33px] place-items-center rounded-[10px] bg-[#f0edff] text-base text-[#6c59d4]" aria-hidden="true">✳</div>
            <p className="mb-2 text-[9px] font-bold tracking-[1.15px] text-[#8b8b9e]">TODAY’S FOCUS</p>
            <h2 className="m-0 max-w-[190px] text-base font-semibold leading-[1.4] text-[#302f43]" id="attention-title">Small steps, steady progress.</h2>
            <p className="mb-[18px] mt-[9px] text-[10px] leading-[1.7] text-[#8c8d9c]">Patients can open their checklist and mark each step as they go. Progress updates are saved to the demo database.</p>
            <div className="h-px bg-[#f0f0f4]" />
            <div className="flex items-center gap-2.5 pt-[14px]">
              <span className="grid size-[29px] place-items-center rounded-lg bg-[#fff4df] text-xs font-bold text-[#ad741c]">{needsReviewCount}</span>
              <span className="grid gap-[3px]">
                <strong className="text-[10px] font-semibold text-[#48475a]">Plans to review</strong>
                <small className="text-[9px] text-[#a0a0ae]">Flagged by clinic staff</small>
              </span>
            </div>
          </aside>
        </section>

        <footer className="mt-[19px] flex flex-col gap-[5px] text-[9px] text-[#a0a1ae] md:flex-row md:justify-between md:gap-[14px]">
          <span>Carepath <span className="px-[3px]" aria-hidden="true">·</span> Follow-up workspace</span>
          <span>Learning demo — no real patient data</span>
        </footer>
      </div>

      {isCreateOpen && (
        <div className="fixed inset-0 z-10 flex items-center justify-center overflow-y-auto bg-[#24233a]/40 p-4" role="presentation">
          <section className="my-auto max-h-[calc(100vh-32px)] w-full max-w-[520px] overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-7" role="dialog" aria-modal="true" aria-labelledby="create-title">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="mb-1 text-[10px] font-bold tracking-[1.1px] text-[#8b8b9e]">STAFF WORKSPACE</p>
                <h2 className="m-0 text-lg font-semibold text-[#302f43]" id="create-title">Create a follow-up</h2>
                <p className="mt-1 text-xs text-[#9696a5]">Use fictional details for this learning demo.</p>
              </div>
              <button className="rounded-md px-2 py-1 text-lg text-[#88889a] hover:bg-[#f7f8fb]" type="button" onClick={closeCreateDialog} aria-label="Close dialog">×</button>
            </div>

            <form className="grid gap-4" onSubmit={handleCreateFollowUp}>
              <label className="grid gap-1.5 text-xs font-semibold text-[#48475a]">
                Patient name
                <input className="rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c79e4]" value={patientName} onChange={(event) => setPatientName(event.target.value)} maxLength={100} required />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-[#48475a]">
                Follow-up title
                <input className="rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c79e4]" placeholder="e.g. Recovery check-in" value={care} onChange={(event) => setCare(event.target.value)} maxLength={120} required />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-[#48475a]">
                Due date
                <input className="rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#8c79e4]" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} required />
              </label>

              <fieldset className="grid gap-2 border-0 p-0">
                <legend className="mb-1 text-xs font-semibold text-[#48475a]">Checklist steps</legend>
                {stepLabels.map((label, index) => (
                  <div className="flex items-center gap-2" key={index}>
                    <input
                      className="min-w-0 flex-1 rounded-md border border-[#e4e5ec] px-3 py-2.5 text-sm outline-none focus:border-[#8c79e4]"
                      aria-label={`Checklist step ${index + 1}`}
                      placeholder={`Step ${index + 1}`}
                      value={label}
                      onChange={(event) => setStepLabels((current) => current.map((step, stepIndex) => stepIndex === index ? event.target.value : step))}
                      maxLength={160}
                      required={index === 0}
                    />
                    {stepLabels.length > 1 && (
                      <button className="rounded-md px-2 py-2 text-xs text-[#8b8b9e] hover:bg-[#f7f8fb]" type="button" onClick={() => setStepLabels((current) => current.filter((_, stepIndex) => stepIndex !== index))} aria-label={`Remove step ${index + 1}`}>Remove</button>
                    )}
                  </div>
                ))}
                <button className="justify-self-start text-xs font-semibold text-[#6b58d3] hover:underline disabled:cursor-not-allowed disabled:opacity-50" type="button" onClick={() => setStepLabels((current) => [...current, ''])} disabled={stepLabels.length >= 20}>＋ Add a step</button>
              </fieldset>

              <label className="flex items-center gap-2 text-xs text-[#676879]">
                <input className="accent-[#6b58d3]" type="checkbox" checked={needsReview} onChange={(event) => setNeedsReview(event.target.checked)} />
                Flag this plan for staff review
              </label>
              {formError && <p className="m-0 rounded-md bg-[#fff7f7] px-3 py-2 text-xs text-[#9a4141]" role="alert">{formError}</p>}
              <div className="mt-1 flex justify-end gap-2">
                <button className="rounded-md border border-[#e4e5ec] bg-white px-4 py-2.5 text-xs font-semibold text-[#676879] hover:bg-[#f7f8fb]" type="button" onClick={closeCreateDialog} disabled={isSaving}>Cancel</button>
                <button className="rounded-md bg-[#6b58d3] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5845c1] disabled:cursor-wait disabled:opacity-60" type="submit" disabled={isSaving}>{isSaving ? 'Saving…' : 'Create plan'}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedFollowUp && (
        <div className="fixed inset-0 z-10 flex items-center justify-center overflow-y-auto bg-[#24233a]/40 p-4" role="presentation">
          <section className="my-auto max-h-[calc(100vh-32px)] w-full max-w-[480px] overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-7" role="dialog" aria-modal="true" aria-labelledby="patient-checklist-title">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="mb-1 text-[10px] font-bold tracking-[1.1px] text-[#8b8b9e]">PATIENT CHECKLIST PREVIEW</p>
                <h2 className="m-0 text-lg font-semibold text-[#302f43]" id="patient-checklist-title">{selectedFollowUp.patientName}</h2>
                <p className="mt-1 text-xs text-[#9696a5]">{selectedFollowUp.care} · Due {getDueLabel(selectedFollowUp.dueDate)}</p>
              </div>
              <button className="rounded-md px-2 py-1 text-lg text-[#88889a] hover:bg-[#f7f8fb]" type="button" onClick={() => setSelectedFollowUp(null)} aria-label="Close checklist">×</button>
            </div>
            <p className="mb-4 text-xs leading-relaxed text-[#858697]">This preview simulates how a patient can mark steps complete. Updates are saved to MongoDB.</p>
            <div className="grid gap-2">
              {selectedFollowUp.steps.map((step, index) => (
                <label className={`flex items-start gap-3 rounded-lg border px-3 py-3 ${step.completed ? 'border-[#dcefe5] bg-[#f6fbf8]' : 'border-[#e9ebf1] bg-white'}`} key={step._id}>
                  <input
                    className="mt-0.5 size-4 accent-[#6b58d3]"
                    type="checkbox"
                    checked={step.completed}
                    disabled={updatingStepId !== null}
                    onChange={(event) => void handleStepChange(step, event.target.checked)}
                  />
                  <span className="grid gap-1">
                    <span className="text-[10px] font-bold tracking-wide text-[#a0a0ae]">STEP {index + 1}</span>
                    <span className={`text-sm ${step.completed ? 'text-[#7c8e83] line-through' : 'text-[#48475a]'}`}>{step.label}</span>
                  </span>
                </label>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-[#858697]">
              <span>{selectedFollowUp.steps.filter((step) => step.completed).length} of {selectedFollowUp.steps.length} completed</span>
              {getStatus(selectedFollowUp) === 'Completed' && <span className="font-semibold text-[#348064]">All done!</span>}
            </div>
            {progressError && <p className="mt-3 rounded-md bg-[#fff7f7] px-3 py-2 text-xs text-[#9a4141]" role="alert">{progressError}</p>}
          </section>
        </div>
      )}
    </main>
  )
}

export default App
