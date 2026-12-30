import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as api from '../src/api'
import { FollowUpFormModal } from '../src/components/FollowUpFormModal'
import { FollowUpTable } from '../src/components/FollowUpTable'
import { NotificationBell } from '../src/components/NotificationBell'

const samplePlans: api.FollowUp[] = [
  {
    _id: 'plan-1',
    patientName: 'Avery Brooks',
    care: 'Welcome checklist',
    dueDate: '2026-12-30',
    needsReview: false,
    steps: [{ _id: 's1', label: 'Confirm email', completed: false }],
    attachments: [],
    completedAt: null,
    createdAt: '2026-12-28T10:00:00.000Z',
    updatedAt: '2026-12-28T10:00:00.000Z',
  },
]

describe('FollowUpTable, FollowUpFormModal, and NotificationBell', () => {
  it('renders follow-up rows, triggers filter/search callbacks, and shows empty filter state', async () => {
    const user = userEvent.setup()
    const onStatusFilterChange = vi.fn()
    const onClearFilters = vi.fn()

    const { rerender } = render(
      <MemoryRouter>
        <FollowUpTable
          followUps={samplePlans}
          totalCount={1}
          isLoading={false}
          loadError={null}
          statusFilter="all"
          searchQuery=""
          copiedId={null}
          onStatusFilterChange={onStatusFilterChange}
          onSearchQueryChange={vi.fn()}
          onClearFilters={onClearFilters}
          onOpenChecklist={vi.fn()}
          onCopyPatientLink={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('Avery Brooks')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Needs review' }))
    expect(onStatusFilterChange).toHaveBeenCalledWith('needs-review')

    rerender(
      <MemoryRouter>
        <FollowUpTable
          followUps={[]}
          totalCount={1}
          isLoading={false}
          loadError={null}
          statusFilter="needs-review"
          searchQuery=""
          copiedId={null}
          onStatusFilterChange={onStatusFilterChange}
          onSearchQueryChange={vi.fn()}
          onClearFilters={onClearFilters}
          onOpenChecklist={vi.fn()}
          onCopyPatientLink={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('No matching follow-ups')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onClearFilters).toHaveBeenCalledTimes(1)
  })

  it('validates whitespace in FollowUpFormModal and submits trimmed data on create', async () => {
    const user = userEvent.setup()
    const onSaved = vi.fn()
    const createSpy = vi.spyOn(api, 'createFollowUp').mockResolvedValueOnce(samplePlans[0])

    render(<FollowUpFormModal onClose={vi.fn()} onSaved={onSaved} />)

    await user.type(screen.getByLabelText('Patient name'), '   ')
    await user.type(screen.getByLabelText('Follow-up title'), 'Check-in')
    await user.type(screen.getByLabelText('Checklist step 1'), 'Step 1')
    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/Enter a patient name/i)
    expect(createSpy).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('Patient name'))
    await user.type(screen.getByLabelText('Patient name'), '  Avery Brooks  ')
    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          patientName: 'Avery Brooks',
          care: 'Check-in',
          steps: [{ label: 'Step 1' }],
        }),
      )
    })
    expect(onSaved).toHaveBeenCalledWith(samplePlans[0], 'create')
  })

  it('opens NotificationBell, marks individual or all notifications read, and jumps on click', async () => {
    const user = userEvent.setup()
    const onMarkRead = vi.fn().mockResolvedValue(undefined)
    const onMarkAllRead = vi.fn().mockResolvedValue(undefined)
    const onSelectNotification = vi.fn()

    const notifications: api.AppNotification[] = [
      {
        _id: 'n1',
        followUpId: 'plan-1',
        patientName: 'Avery Brooks',
        type: 'step_completed',
        message: 'Avery Brooks completed "Confirm email" (1/1).',
        read: false,
        createdAt: new Date().toISOString(),
      },
      {
        _id: 'n2',
        followUpId: 'plan-2',
        patientName: 'Maya Lin',
        type: 'needs_review',
        message: 'Maya Lin needs staff review.',
        read: true,
        createdAt: new Date().toISOString(),
      },
    ]

    render(
      <NotificationBell
        notifications={notifications}
        unreadCount={1}
        isLoading={false}
        error={null}
        onRefresh={vi.fn()}
        onMarkRead={onMarkRead}
        onMarkAllRead={onMarkAllRead}
        onSelectNotification={onSelectNotification}
      />,
    )

    const bellBtn = screen.getByRole('button', { name: 'Notifications (1 unread)' })
    await user.click(bellBtn)

    expect(screen.getByText(/Avery Brooks completed/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mark notification for Avery Brooks as read' }))
    expect(onMarkRead).toHaveBeenCalledWith('n1')

    await user.click(screen.getByRole('button', { name: 'Mark all read' }))
    expect(onMarkAllRead).toHaveBeenCalledTimes(1)

    await user.click(screen.getByText(/Avery Brooks completed/i))
    expect(onSelectNotification).toHaveBeenCalledWith(notifications[0])
  })
})
