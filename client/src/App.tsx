type FollowUp = {
  initials: string
  name: string
  care: string
  nextStep: string
  due: string
  status: 'Needs review' | 'In progress' | 'On track'
  progress: number
  avatarClass: string
  statusClass: string
}

const followUps: FollowUp[] = [
  {
    initials: 'AM',
    name: 'Alex Morgan',
    care: 'Post-visit follow-up',
    nextStep: 'Review care instructions',
    due: 'Today',
    status: 'Needs review',
    progress: 2,
    avatarClass: 'bg-[#eeeaff] text-[#6656bb]',
    statusClass: 'bg-[#fff5e3] text-[#a36a13]',
  },
  {
    initials: 'JL',
    name: 'Jamie Lee',
    care: 'Recovery check-in',
    nextStep: 'Complete 3-day check-in',
    due: 'Today',
    status: 'In progress',
    progress: 3,
    avatarClass: 'bg-[#fff0e8] text-[#a85e42]',
    statusClass: 'bg-[#f0edff] text-[#5e51ad]',
  },
  {
    initials: 'RK',
    name: 'Riley Kim',
    care: 'Medication follow-up',
    nextStep: 'Confirm pharmacy pickup',
    due: 'Tomorrow',
    status: 'On track',
    progress: 1,
    avatarClass: 'bg-[#e5f5ec] text-[#3c8065]',
    statusClass: 'bg-[#e9f7ef] text-[#348064]',
  },
  {
    initials: 'TS',
    name: 'Taylor Smith',
    care: 'Post-visit follow-up',
    nextStep: 'Schedule a follow-up visit',
    due: 'Tomorrow',
    status: 'In progress',
    progress: 2,
    avatarClass: 'bg-[#e8f0ff] text-[#4a70ad]',
    statusClass: 'bg-[#f0edff] text-[#5e51ad]',
  },
]

function App() {
  const today = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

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
            className="inline-flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border-0 bg-[#6b58d3] px-[15px] py-[11px] text-xs font-semibold text-white opacity-80 md:w-auto"
            type="button"
            disabled
            title="Available in a later stage"
          >
            <span className="text-lg leading-3" aria-hidden="true">＋</span> New follow-up
          </button>
        </section>

        <section className="mb-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-[15px]" aria-label="Follow-up summary">
          <article className="min-h-[136px] rounded-[11px] border border-[#e9ebf1] bg-white p-[13px] shadow-[0_2px_6px_rgba(38,40,66,0.025)] lg:min-h-[151px] lg:p-[16px_18px_15px]">
            <div className="mb-[13px] flex items-center justify-between">
              <span className="grid size-[29px] place-items-center rounded-lg bg-[#f0edff] text-sm font-bold text-[#6954d5]" aria-hidden="true">↗</span>
              <span className="text-right text-[10px] text-[#9999a8]">This week</span>
            </div>
            <p className="mb-1 text-[11px] text-[#858697]">Active follow-ups</p>
            <p className="m-0 text-[25px] font-bold leading-tight tracking-[-0.8px] text-[#29283f]">24</p>
            <p className="mt-[5px] text-[10px] text-[#a0a0af]">Across your care team</p>
          </article>
          <article className="min-h-[136px] rounded-[11px] border border-[#e9ebf1] bg-white p-[13px] shadow-[0_2px_6px_rgba(38,40,66,0.025)] lg:min-h-[151px] lg:p-[16px_18px_15px]">
            <div className="mb-[13px] flex items-center justify-between">
              <span className="grid size-[29px] place-items-center rounded-lg bg-[#fff4df] text-sm font-bold text-[#bd7d1b]" aria-hidden="true">!</span>
              <span className="max-w-[75px] text-right text-[10px] text-[#b27b27]">Needs attention</span>
            </div>
            <p className="mb-1 text-[11px] text-[#858697]">Due today</p>
            <p className="m-0 text-[25px] font-bold leading-tight tracking-[-0.8px] text-[#29283f]">6</p>
            <p className="mt-[5px] text-[10px] text-[#a0a0af]">2 awaiting your review</p>
          </article>
          <article className="min-h-[136px] rounded-[11px] border border-[#e9ebf1] bg-white p-[13px] shadow-[0_2px_6px_rgba(38,40,66,0.025)] lg:min-h-[151px] lg:p-[16px_18px_15px]">
            <div className="mb-[13px] flex items-center justify-between">
              <span className="grid size-[29px] place-items-center rounded-lg bg-[#e6f7ef] text-sm font-bold text-[#318b69]" aria-hidden="true">✓</span>
              <span className="text-right text-[10px] text-[#9999a8]">Looking good</span>
            </div>
            <p className="mb-1 text-[11px] text-[#858697]">On track</p>
            <p className="m-0 text-[25px] font-bold leading-tight tracking-[-0.8px] text-[#29283f]">18</p>
            <p className="mt-[5px] text-[10px] text-[#a0a0af]">Patients making progress</p>
          </article>
          <article className="min-h-[136px] rounded-[11px] border border-[#e9ebf1] bg-white p-[13px] shadow-[0_2px_6px_rgba(38,40,66,0.025)] lg:min-h-[151px] lg:p-[16px_18px_15px]">
            <div className="mb-[13px] flex items-center justify-between">
              <span className="grid size-[29px] place-items-center rounded-lg bg-[#eaf2ff] text-sm font-bold text-[#4677c6]" aria-hidden="true">♡</span>
              <span className="text-right text-[10px] text-[#9999a8]">Past 30 days</span>
            </div>
            <p className="mb-1 text-[11px] text-[#858697]">Completed</p>
            <p className="m-0 text-[25px] font-bold leading-tight tracking-[-0.8px] text-[#29283f]">42</p>
            <p className="mt-[5px] text-[10px] text-[#a0a0af]">Follow-up plans finished</p>
          </article>
        </section>

        <section className="grid grid-cols-1 items-start gap-4 min-[1051px]:grid-cols-[minmax(0,1fr)_260px]" aria-label="Follow-up overview">
          <article className="min-w-0 overflow-hidden rounded-[11px] border border-[#e9ebf1] bg-white shadow-[0_2px_6px_rgba(38,40,66,0.025)]" id="follow-ups">
            <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-5 md:pb-[17px] md:pt-[19px]">
              <div>
                <h2 className="m-0 text-[15px] font-semibold tracking-[-0.2px] text-[#302f43]">Follow-up queue</h2>
                <p className="mt-[5px] text-[11px] text-[#9696a5]">A quick view of your patients’ next steps.</p>
              </div>
              <button
                className="cursor-not-allowed border-0 bg-transparent py-[5px] pl-2 text-[11px] font-semibold text-[#6b58d3] opacity-80"
                type="button"
                disabled
                title="Queue controls will be added in a later stage"
              >
                View all <span className="ml-1 text-[15px]" aria-hidden="true">→</span>
              </button>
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
                  </tr>
                </thead>
                <tbody>
                  {followUps.map((followUp) => (
                    <tr key={followUp.initials}>
                      <td className="h-[66px] border-b border-[#f0f0f4] pl-[14px] text-[10px] text-[#676879] md:pl-5">
                        <div className="flex items-center gap-[9px]">
                          <span className={`grid size-8 shrink-0 place-items-center rounded-full text-[9px] font-bold ${followUp.avatarClass}`}>{followUp.initials}</span>
                          <span className="grid gap-[3px]">
                            <strong className="text-[10px] font-semibold text-[#363548]">{followUp.name}</strong>
                            <span className="text-[9px] text-[#a0a0ae]">{followUp.care}</span>
                          </span>
                        </div>
                      </td>
                      <td className="h-[66px] border-b border-[#f0f0f4] pr-[13px] text-[10px] text-[#676879]">{followUp.nextStep}</td>
                      <td className="h-[66px] border-b border-[#f0f0f4] text-[10px] text-[#676879]">
                        <div className="flex items-center gap-[7px] text-[9px] text-[#9191a0]" aria-label={`${followUp.progress} of 4 steps complete`}>
                          <span className="h-[5px] w-[49px] overflow-hidden rounded-full bg-[#efeff4]">
                            <span className="block h-full rounded-full bg-[#8c79e4]" style={{ width: `${(followUp.progress / 4) * 100}%` }} />
                          </span>
                          <span>{followUp.progress}/4</span>
                        </div>
                      </td>
                      <td className="h-[66px] border-b border-[#f0f0f4] text-[10px] text-[#676879]">
                        <span className={`inline-block rounded-full px-[7px] py-[5px] text-[9px] font-semibold ${followUp.statusClass}`}>{followUp.status}</span>
                      </td>
                      <td className="h-[66px] border-b border-[#f0f0f4] pr-[14px] text-[10px] text-[#777888] md:pr-[17px]">{followUp.due}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="m-0 border-t border-[#f0f0f4] px-5 py-3 text-[9px] text-[#a0a0ad]">Showing sample follow-ups for this demo workspace.</p>
          </article>

          <aside className="hidden rounded-[11px] border border-[#e9ebf1] bg-white p-5 shadow-[0_2px_6px_rgba(38,40,66,0.025)] min-[1051px]:block min-[1051px]:max-w-[260px]" aria-labelledby="attention-title">
            <div className="mb-5 grid size-[33px] place-items-center rounded-[10px] bg-[#f0edff] text-base text-[#6c59d4]" aria-hidden="true">✳</div>
            <p className="mb-2 text-[9px] font-bold tracking-[1.15px] text-[#8b8b9e]">TODAY’S FOCUS</p>
            <h2 className="m-0 max-w-[190px] text-base font-semibold leading-[1.4] text-[#302f43]" id="attention-title">A little follow-up goes a long way.</h2>
            <p className="mb-[18px] mt-[9px] text-[10px] leading-[1.7] text-[#8c8d9c]">Two sample care plans are waiting for a staff review. Checking in can help patients feel supported and stay informed.</p>
            <div className="h-px bg-[#f0f0f4]" />
            <div className="flex items-center gap-2.5 pt-[14px]">
              <span className="grid size-[29px] place-items-center rounded-lg bg-[#fff4df] text-xs font-bold text-[#ad741c]">2</span>
              <span className="grid gap-[3px]">
                <strong className="text-[10px] font-semibold text-[#48475a]">Plans to review</strong>
                <small className="text-[9px] text-[#a0a0ae]">Sample items in this demo</small>
              </span>
              <span className="ml-auto text-sm text-[#9893b9]" aria-hidden="true">→</span>
            </div>
          </aside>
        </section>

        <footer className="mt-[19px] flex flex-col gap-[5px] text-[9px] text-[#a0a1ae] md:flex-row md:justify-between md:gap-[14px]">
          <span>Carepath <span className="px-[3px]" aria-hidden="true">·</span> Follow-up workspace</span>
          <span>Demo only — sample data, not for clinical use</span>
        </footer>
      </div>
    </main>
  )
}

export default App
