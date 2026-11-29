export type FollowUpStep = {
  _id: string
  label: string
  completed: boolean
}

export type FollowUp = {
  _id: string
  patientName: string
  care: string
  dueDate: string
  needsReview: boolean
  steps: FollowUpStep[]
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

type ApiResponse<T> = {
  success: boolean
  message?: string
  data: T
}

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    })
  } catch {
    throw new Error('Could not reach the API. Check that the server is running.')
  }

  const result = (await response.json()) as ApiResponse<T>
  if (!response.ok || !result.success) {
    throw new Error(result.message ?? 'The request could not be completed.')
  }

  return result.data
}

export function getFollowUps() {
  return request<FollowUp[]>('/follow-ups')
}

export function createFollowUp(input: {
  patientName: string
  care: string
  dueDate: string
  needsReview: boolean
  steps: { label: string }[]
}) {
  return request<FollowUp>('/follow-ups', {
    method: 'POST',
    body: JSON.stringify(input),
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
