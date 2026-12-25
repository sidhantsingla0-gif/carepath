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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  const isFormData = init?.body instanceof FormData

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: isFormData
        ? init?.headers
        : {
            'Content-Type': 'application/json',
            ...init?.headers,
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

  if (!response.ok || !result || !result.success) {
    throw new Error(result?.message ?? 'The request could not be completed.')
  }

  return result.data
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
