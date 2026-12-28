export type FollowUpStep = {
  _id: string
  label: string
  completed: boolean
}

export type FollowUpAttachment = {
  _id: string
  fileId: string
  fileName: string
  contentType: string
  size: number
  uploadedAt: string
}

export type FollowUp = {
  _id: string
  patientName: string
  care: string
  dueDate: string
  needsReview: boolean
  steps: FollowUpStep[]
  attachments?: FollowUpAttachment[]
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

export type AuthUser = {
  _id: string
  name: string
  email: string
  role: 'staff'
}

export type AuthSession = {
  token: string
  user: AuthUser
}

export type NotificationType =
  | 'step_completed'
  | 'plan_completed'
  | 'needs_review'
  | 'attachment_uploaded'

export type AppNotification = {
  _id: string
  followUpId: string
  patientName: string
  type: NotificationType
  message: string
  read: boolean
  createdAt: string
}

export type NotificationsResponse = {
  items: AppNotification[]
  unreadCount: number
}

export type FollowUpStatusFilter =
  | 'all'
  | 'active'
  | 'on-track'
  | 'in-progress'
  | 'needs-review'
  | 'completed'
  | 'due-today'
  | 'overdue'

export type CreateFollowUpInput = {
  patientName: string
  care: string
  dueDate: string
  needsReview: boolean
  steps: { label: string }[]
}

export type UpdateFollowUpInput = {
  patientName?: string
  care?: string
  dueDate?: string
  needsReview?: boolean
  steps?: { _id?: string; label: string; completed?: boolean }[]
}

type ApiResponse<T> = {
  success: boolean
  message?: string
  data: T
}

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
const AUTH_TOKEN_KEY = 'carepath_auth_token'

let unauthorizedHandler: (() => void) | null = null

export function registerUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token)
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY)
    }
  } catch {
    // Ignore storage errors in restricted browser contexts
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  const isFormData = init?.body instanceof FormData
  const token = getAuthToken()

  const headers: Record<string, string> = {}
  if (!isFormData) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        ...headers,
        ...(init?.headers as Record<string, string> | undefined),
      },
    })
  } catch {
    throw new Error('Could not reach the API. Check that the server is running.')
  }

  const rawText = await response.text()
  let result: ApiResponse<T> | null = null

  if (rawText) {
    try {
      result = JSON.parse(rawText) as ApiResponse<T>
    } catch {
      throw new Error(
        response.ok
          ? 'Received an unexpected response from the server.'
          : `Request failed with status ${response.status}.`,
      )
    }
  }

  if (
    response.status === 401 &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register')
  ) {
    setAuthToken(null)
    unauthorizedHandler?.()
  }

  if (!response.ok || !result || !result.success) {
    throw new Error(result?.message ?? 'The request could not be completed.')
  }

  return result.data
}

export function loginUser(input: { email: string; password: string }) {
  return request<AuthSession>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function registerUser(input: { name: string; email: string; password: string }) {
  return request<AuthSession>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function loginDemoStaff() {
  return request<AuthSession>('/auth/demo', {
    method: 'POST',
  })
}

export function getCurrentUser() {
  return request<AuthUser>('/auth/me')
}

export function getFollowUps(params?: {
  status?: FollowUpStatusFilter
  search?: string
}) {
  const query = new URLSearchParams()
  if (params?.status && params.status !== 'all') {
    query.set('status', params.status)
  }
  if (params?.search?.trim()) {
    query.set('search', params.search.trim())
  }
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return request<FollowUp[]>(`/follow-ups${suffix}`)
}

export function getFollowUp(id: string) {
  return request<FollowUp>(`/follow-ups/${id}`)
}

export function createFollowUp(input: CreateFollowUpInput) {
  return request<FollowUp>('/follow-ups', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function updateFollowUp(id: string, input: UpdateFollowUpInput) {
  return request<FollowUp>(`/follow-ups/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function deleteFollowUp(id: string) {
  return request<{ _id: string }>(`/follow-ups/${id}`, {
    method: 'DELETE',
  })
}

export function updateFollowUpStep(
  followUpId: string,
  stepId: string,
  completed: boolean,
) {
  return request<FollowUp>(`/follow-ups/${followUpId}/steps/${stepId}`, {
    method: 'PATCH',
    body: JSON.stringify({ completed }),
  })
}

export function uploadAttachment(followUpId: string, file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request<FollowUp>(`/follow-ups/${followUpId}/attachments`, {
    method: 'POST',
    body: formData,
  })
}

export function deleteAttachment(followUpId: string, attachmentId: string) {
  return request<FollowUp>(`/follow-ups/${followUpId}/attachments/${attachmentId}`, {
    method: 'DELETE',
  })
}

export function getAttachmentUrl(
  followUpId: string,
  attachmentId: string,
  download = false,
) {
  const suffix = download ? '?download=1' : ''
  return `${API_URL}/follow-ups/${followUpId}/attachments/${attachmentId}${suffix}`
}

export function getNotifications(params?: {
  unreadOnly?: boolean
  limit?: number
}) {
  const query = new URLSearchParams()
  if (params?.unreadOnly !== undefined) {
    query.set('unreadOnly', String(params.unreadOnly))
  }
  if (params?.limit !== undefined) {
    query.set('limit', String(params.limit))
  }
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return request<NotificationsResponse>(`/notifications${suffix}`)
}

export function markNotificationRead(id: string) {
  return request<AppNotification>(`/notifications/${id}/read`, {
    method: 'PATCH',
  })
}

export function markAllNotificationsRead() {
  return request<{ modifiedCount: number }>('/notifications/read-all', {
    method: 'POST',
  })
}
