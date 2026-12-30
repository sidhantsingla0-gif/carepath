import { describe, expect, it } from 'vitest'
import type { FollowUp } from '../src/api'
import {
  filterFollowUps,
  formatFileSize,
  getDueLabel,
  getInitials,
  getStatus,
  getTodayDate,
  isOverdue,
  validateAttachmentFile,
} from '../src/utils/followUp'

function makeDateOffset(days: number): string {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function makePlan(overrides: Partial<FollowUp> = {}): FollowUp {
  return {
    _id: 'plan-1',
    patientName: 'Avery Brooks',
    care: 'Welcome check-in',
    dueDate: getTodayDate(),
    needsReview: false,
    steps: [
      { _id: 's1', label: 'Step 1', completed: false },
      { _id: 's2', label: 'Step 2', completed: false },
    ],
    attachments: [],
    completedAt: null,
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    ...overrides,
  }
}

describe('followUp helper utilities', () => {
  it('formats due labels for Today, Tomorrow, and other dates', () => {
    expect(getDueLabel(getTodayDate())).toBe('Today')
    expect(getDueLabel(makeDateOffset(1))).toBe('Tomorrow')
    expect(getDueLabel('2026-06-15')).toContain('Jun')
  })

  it('derives follow-up status and overdue state accurately', () => {
    const onTrack = makePlan()
    expect(getStatus(onTrack)).toBe('On track')

    const inProgress = makePlan({
      steps: [
        { _id: 's1', label: 'Step 1', completed: true },
        { _id: 's2', label: 'Step 2', completed: false },
      ],
    })
    expect(getStatus(inProgress)).toBe('In progress')

    const needsReview = makePlan({ needsReview: true })
    expect(getStatus(needsReview)).toBe('Needs review')

    const completedPast = makePlan({
      dueDate: makeDateOffset(-2),
      steps: [
        { _id: 's1', label: 'Step 1', completed: true },
        { _id: 's2', label: 'Step 2', completed: true },
      ],
    })
    expect(getStatus(completedPast)).toBe('Completed')
    expect(isOverdue(completedPast)).toBe(false)

    const overdue = makePlan({ dueDate: makeDateOffset(-2) })
    expect(isOverdue(overdue)).toBe(true)
  })

  it('filters follow-ups by search query and status filter pills', () => {
    const plans: FollowUp[] = [
      makePlan({ _id: '1', patientName: 'Avery Brooks', care: 'Welcome', dueDate: makeDateOffset(2) }),
      makePlan({ _id: '2', patientName: 'Maya Lin', care: 'Scheduling', needsReview: true, dueDate: getTodayDate() }),
      makePlan({ _id: '3', patientName: 'Liam OConnor', care: 'Intake', dueDate: makeDateOffset(-3) }),
      makePlan({
        _id: '4',
        patientName: 'Sofia Reyes',
        care: 'Feedback',
        dueDate: makeDateOffset(-1),
        steps: [{ _id: 's1', label: 'Done', completed: true }],
      }),
    ]

    expect(filterFollowUps(plans, 'all', 'maya')).toHaveLength(1)
    expect(filterFollowUps(plans, 'active', '')).toHaveLength(3)
    expect(filterFollowUps(plans, 'needs-review', '')).toHaveLength(1)
    expect(filterFollowUps(plans, 'due-today', '')).toHaveLength(1)
    expect(filterFollowUps(plans, 'overdue', '')).toHaveLength(1)
    expect(filterFollowUps(plans, 'completed', '')).toHaveLength(1)
  })

  it('formats initials and file sizes and validates upload files', () => {
    expect(getInitials('  Sam   Carter ')).toBe('SC')
    expect(getInitials('')).toBe('?')
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(2048)).toBe('2.0 KB')

    const validPdf = new File(['%PDF-1.4'], 'guide.pdf', { type: 'application/pdf' })
    expect(validateAttachmentFile(validPdf, 0)).toBeNull()

    const badType = new File(['hello'], 'note.txt', { type: 'text/plain' })
    expect(validateAttachmentFile(badType, 0)).toMatch(/Only PDF, PNG, and JPEG/)

    const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' })
    expect(validateAttachmentFile(emptyFile, 0)).toMatch(/empty/)

    expect(validateAttachmentFile(validPdf, 10)).toMatch(/at most 10/)
  })
})
