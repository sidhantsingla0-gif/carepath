import type { FollowUp, FollowUpStatusFilter } from '../api'

export type FollowUpStatus = 'Completed' | 'Needs review' | 'In progress' | 'On track'

export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024
export const MAX_ATTACHMENTS_PER_PLAN = 10
export const ALLOWED_ATTACHMENT_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
])

export function validateAttachmentFile(file: File, existingCount: number): string | null {
  if (existingCount >= MAX_ATTACHMENTS_PER_PLAN) {
    return `A follow-up plan can have at most ${MAX_ATTACHMENTS_PER_PLAN} attachments.`
  }
  if (file.size === 0) {
    return 'Selected file is empty.'
  }
  if (!ALLOWED_ATTACHMENT_TYPES.has(file.type)) {
    return 'Only PDF, PNG, and JPEG files are allowed.'
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return 'File is too large. Maximum size is 5 MB.'
  }
  return null
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function getTodayDate(): string {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

export function getDueLabel(date: string): string {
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

export function getStatus(followUp: FollowUp): FollowUpStatus {
  if (followUp.steps.every((step) => step.completed)) return 'Completed'
  if (followUp.needsReview) return 'Needs review'
  if (followUp.steps.some((step) => step.completed)) return 'In progress'
  return 'On track'
}

export function isOverdue(followUp: FollowUp): boolean {
  return getStatus(followUp) !== 'Completed' && followUp.dueDate < getTodayDate()
}

export function filterFollowUps(
  followUps: FollowUp[],
  statusFilter: FollowUpStatusFilter,
  searchQuery: string,
): FollowUp[] {
  const query = searchQuery.trim().toLowerCase()
  const today = getTodayDate()

  return followUps.filter((followUp) => {
    if (query) {
      const matchesSearch =
        followUp.patientName.toLowerCase().includes(query) ||
        followUp.care.toLowerCase().includes(query)
      if (!matchesSearch) return false
    }

    const status = getStatus(followUp)
    switch (statusFilter) {
      case 'all':
        return true
      case 'active':
        return status !== 'Completed'
      case 'on-track':
        return status === 'On track'
      case 'in-progress':
        return status === 'In progress'
      case 'needs-review':
        return status === 'Needs review'
      case 'completed':
        return status === 'Completed'
      case 'due-today':
        return status !== 'Completed' && followUp.dueDate === today
      case 'overdue':
        return status !== 'Completed' && followUp.dueDate < today
    }
  })
}

export function getStatusBadgeClass(status: FollowUpStatus): string {
  switch (status) {
    case 'Needs review':
      return 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200'
    case 'In progress':
      return 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200'
    case 'Completed':
      return 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
    case 'On track':
      return 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200'
  }
}

export function getInitials(name: string): string {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return initials || '?'
}
