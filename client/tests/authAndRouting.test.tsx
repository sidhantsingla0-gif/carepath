import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as api from '../src/api'
import App from '../src/App'
import { AuthProvider } from '../src/context/AuthContext'

function renderApp(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('authentication routing and patient checklist page', () => {
  it('redirects unauthenticated staff visits to /login and supports demo sign-in', async () => {
    const user = userEvent.setup()
    vi.spyOn(api, 'loginDemoStaff').mockResolvedValueOnce({
      token: 'demo-jwt-token',
      user: {
        _id: 'u1',
        name: 'Sam Carter',
        email: 'sam@carepath.demo',
        role: 'staff',
      },
    })
    vi.spyOn(api, 'getFollowUps').mockResolvedValueOnce([])
    vi.spyOn(api, 'getNotifications').mockResolvedValueOnce({ items: [], unreadCount: 0 })

    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Sign in to Carepath' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Continue as Demo Staff/i }))

    expect(await screen.findByRole('heading', { name: 'Follow-up queue' })).toBeInTheDocument()
    expect(screen.getByText(/Good (morning|afternoon|evening), Sam/i)).toBeInTheDocument()
  })

  it('validates registration inputs on /login before calling registerUser', async () => {
    const user = userEvent.setup()
    const registerSpy = vi.spyOn(api, 'registerUser')

    renderApp('/login')

    await user.click(screen.getByRole('tab', { name: 'Create account' }))
    await user.type(screen.getByLabelText('Full name'), '   ')
    await user.type(screen.getByLabelText('Email'), 'alex@carepath.demo')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/Enter your full name/i)
    expect(registerSpy).not.toHaveBeenCalled()
  })

  it('renders public /patient/:id checklist without login and toggles steps', async () => {
    const user = userEvent.setup()
    const initialPlan: api.FollowUp = {
      _id: 'plan-123',
      patientName: 'Maya Lin',
      care: 'Clinic intake prep',
      dueDate: '2026-12-30',
      needsReview: false,
      steps: [
        { _id: 'step-1', label: 'Confirm contact details', completed: false },
        { _id: 'step-2', label: 'Review parking guide', completed: false },
      ],
      attachments: [
        {
          _id: 'att-1',
          fileId: 'file-1',
          fileName: 'parking-map.pdf',
          contentType: 'application/pdf',
          size: 2048,
          uploadedAt: '2026-12-28T10:00:00.000Z',
        },
      ],
      completedAt: null,
      createdAt: '2026-12-28T10:00:00.000Z',
      updatedAt: '2026-12-28T10:00:00.000Z',
    }

    const updatedPlan: api.FollowUp = {
      ...initialPlan,
      steps: [
        { _id: 'step-1', label: 'Confirm contact details', completed: true },
        { _id: 'step-2', label: 'Review parking guide', completed: false },
      ],
    }

    vi.spyOn(api, 'getFollowUp').mockResolvedValueOnce(initialPlan)
    const toggleSpy = vi.spyOn(api, 'updateFollowUpStep').mockResolvedValueOnce(updatedPlan)

    renderApp('/patient/plan-123')

    expect(await screen.findByRole('heading', { name: 'Maya Lin' })).toBeInTheDocument()
    expect(screen.getByText(/Carepath does not diagnose, prescribe/i)).toBeInTheDocument()
    expect(screen.getByText('parking-map.pdf')).toBeInTheDocument()
    expect(screen.getByText('0 of 2 steps completed')).toBeInTheDocument()

    const checkboxes = screen.getAllByRole('checkbox')
    await user.click(checkboxes[0])

    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith('plan-123', 'step-1', true)
    })
    expect(await screen.findByText('1 of 2 steps completed')).toBeInTheDocument()
  })
})
