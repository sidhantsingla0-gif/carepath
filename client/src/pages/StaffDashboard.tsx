import { Plus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  deleteFollowUp,
  getFollowUp,
  getFollowUps,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updateFollowUpStep,
  type AppNotification,
  type FollowUp,
  type FollowUpStatusFilter,
  type FollowUpStep,
} from '../api'
import { ChecklistModal } from '../components/ChecklistModal'
import { DeleteFollowUpModal } from '../components/DeleteFollowUpModal'
import { FocusAside } from '../components/FocusAside'
import { FollowUpFormModal } from '../components/FollowUpFormModal'
import { FollowUpTable } from '../components/FollowUpTable'
import { Header } from '../components/Header'
import { NotificationBell } from '../components/NotificationBell'
import { SummaryCards } from '../components/SummaryCards'
import { useAuth } from '../context/AuthContext'
import { filterFollowUps, getStatus, getTodayDate, isOverdue } from '../utils/followUp'

export function StaffDashboard() {
  const { user } = useAuth()
  const firstName = user?.name.trim().split(/\s+/)[0] || 'Sam'

  const [followUps, setFollowUps] = useState<FollowUp[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingFollowUp, setEditingFollowUp] = useState<FollowUp | null>(null)
  const [deletingFollowUp, setDeletingFollowUp] = useState<FollowUp | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [selectedFollowUp, setSelectedFollowUp] = useState<FollowUp | null>(null)
  const [updatingStepId, setUpdatingStepId] = useState<string | null>(null)
  const [progressError, setProgressError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<FollowUpStatusFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false)
  const [notificationsError, setNotificationsError] = useState<string | null>(null)

  const refreshNotifications = useCallback(async () => {
    setIsLoadingNotifications(true)
    try {
      const data = await getNotifications()
      setNotifications(data.items)
      setUnreadCount(data.unreadCount)
      setNotificationsError(null)
    } catch (error) {
      setNotificationsError(
        error instanceof Error ? error.message : 'Could not load notifications.',
      )
    } finally {
      setIsLoadingNotifications(false)
    }
  }, [])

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

    getNotifications()
      .then((data) => {
        if (active) {
          setNotifications(data.items)
          setUnreadCount(data.unreadCount)
          setNotificationsError(null)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setNotificationsError(
            error instanceof Error ? error.message : 'Could not load notifications.',
          )
        }
      })

    return () => {
      active = false
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const now = new Date()
  const hour = now.getHours()
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const today = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(now)

  const activeFollowUps = followUps.filter((followUp) => getStatus(followUp) !== 'Completed')
  const dueTodayCount = activeFollowUps.filter((followUp) => followUp.dueDate === getTodayDate()).length
  const overdueCount = followUps.filter((followUp) => isOverdue(followUp)).length
  const needsReviewCount = activeFollowUps.filter((followUp) => followUp.needsReview).length
  const onTrackCount = activeFollowUps.filter((followUp) => getStatus(followUp) === 'On track').length
  const completedCount = followUps.length - activeFollowUps.length
  const filteredFollowUps = filterFollowUps(followUps, statusFilter, searchQuery)

  function syncFollowUp(updated: FollowUp) {
    setFollowUps((current) => current.map((item) => (item._id === updated._id ? updated : item)))
    if (selectedFollowUp?._id === updated._id) {
      setSelectedFollowUp(updated)
    }
    if (editingFollowUp?._id === updated._id) {
      setEditingFollowUp(updated)
    }
    void refreshNotifications()
  }

  async function handleStepChange(step: FollowUpStep, completed: boolean) {
    if (!selectedFollowUp) return

    setUpdatingStepId(step._id)
    setProgressError(null)
    try {
      const updated = await updateFollowUpStep(selectedFollowUp._id, step._id, completed)
      syncFollowUp(updated)
    } catch (error) {
      setProgressError(error instanceof Error ? error.message : 'Could not update this step.')
    } finally {
      setUpdatingStepId(null)
    }
  }

  async function handleConfirmDelete() {
    if (!deletingFollowUp) return

    setIsDeleting(true)
    setDeleteError(null)
    try {
      const { _id } = await deleteFollowUp(deletingFollowUp._id)
      setFollowUps((current) => current.filter((item) => item._id !== _id))
      if (selectedFollowUp?._id === _id) {
        setSelectedFollowUp(null)
      }
      setDeletingFollowUp(null)
      void refreshNotifications()
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete this follow-up.')
    } finally {
      setIsDeleting(false)
    }
  }

  async function handleCopyPatientLink(followUpId: string) {
    const url = `${window.location.origin}/patient/${followUpId}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(followUpId)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId((current) => (current === followUpId ? null : current))
      }, 2000)
    } catch {
      window.prompt('Copy patient checklist link:', url)
    }
  }

  async function handleMarkNotificationRead(id: string) {
    try {
      const updated = await markNotificationRead(id)
      setNotifications((current) => {
        const hadUnread = current.some((item) => item._id === id && !item.read)
        if (hadUnread) {
          setUnreadCount((count) => Math.max(0, count - 1))
        }
        return current.map((item) => (item._id === id ? updated : item))
      })
    } catch (error) {
      setNotificationsError(
        error instanceof Error ? error.message : 'Could not mark notification as read.',
      )
    }
  }

  async function handleMarkAllNotificationsRead() {
    try {
      await markAllNotificationsRead()
      setNotifications((current) => current.map((item) => ({ ...item, read: true })))
      setUnreadCount(0)
      setNotificationsError(null)
    } catch (error) {
      setNotificationsError(
        error instanceof Error ? error.message : 'Could not mark notifications as read.',
      )
    }
  }

  async function handleSelectNotification(notification: AppNotification) {
    const existing = followUps.find((item) => item._id === notification.followUpId)
    if (existing) {
      setProgressError(null)
      setSelectedFollowUp(existing)
      return
    }

    try {
      const fetched = await getFollowUp(notification.followUpId)
      setProgressError(null)
      setSelectedFollowUp(fetched)
    } catch (error) {
      setNotificationsError(
        error instanceof Error ? error.message : 'That follow-up plan is no longer available.',
      )
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900" id="overview">
      <Header
        mode="staff"
        notificationSlot={
          <NotificationBell
            notifications={notifications}
            unreadCount={unreadCount}
            isLoading={isLoadingNotifications}
            error={notificationsError}
            onRefresh={() => void refreshNotifications()}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onSelectNotification={(notification) => void handleSelectNotification(notification)}
          />
        }
      />

      <div className="mx-auto max-w-[1320px] px-4 pb-8 pt-7 sm:px-6 lg:px-10 lg:pt-9">
        <section
          className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end"
          aria-labelledby="page-title"
        >
          <div>
            <p className="mb-1 text-xs font-medium text-slate-500">{today}</p>
            <h1
              className="m-0 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]"
              id="page-title"
            >
              {greeting}, {firstName}
            </h1>
            <p className="mb-0 mt-1 text-sm text-slate-600">
              Coordinate post-visit checklists, instruction handouts, and review flags.
            </p>
          </div>
          <button
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-teal-800 sm:w-auto"
            type="button"
            onClick={() => {
              setEditingFollowUp(null)
              setIsFormOpen(true)
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>New follow-up</span>
          </button>
        </section>

        {loadError && (
          <div
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
            role="alert"
          >
            <span>{loadError}</span>
            <button
              className="font-semibold underline"
              type="button"
              onClick={() => window.location.reload()}
            >
              Retry
            </button>
          </div>
        )}

        <SummaryCards
          activeCount={activeFollowUps.length}
          dueTodayCount={dueTodayCount}
          overdueCount={overdueCount}
          needsReviewCount={needsReviewCount}
          onTrackCount={onTrackCount}
          completedCount={completedCount}
        />

        <section
          className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]"
          aria-label="Follow-up overview"
        >
          <FollowUpTable
            followUps={filteredFollowUps}
            totalCount={followUps.length}
            isLoading={isLoading}
            loadError={loadError}
            statusFilter={statusFilter}
            searchQuery={searchQuery}
            copiedId={copiedId}
            onStatusFilterChange={setStatusFilter}
            onSearchQueryChange={setSearchQuery}
            onClearFilters={() => {
              setStatusFilter('all')
              setSearchQuery('')
            }}
            onOpenChecklist={(followUp) => {
              setProgressError(null)
              setSelectedFollowUp(followUp)
            }}
            onCopyPatientLink={(followUpId) => void handleCopyPatientLink(followUpId)}
            onEdit={(followUp) => {
              setEditingFollowUp(followUp)
              setIsFormOpen(true)
            }}
            onDelete={(followUp) => {
              setDeleteError(null)
              setDeletingFollowUp(followUp)
            }}
          />
          <FocusAside
            followUps={followUps}
            onOpenChecklist={(followUp) => {
              setProgressError(null)
              setSelectedFollowUp(followUp)
            }}
          />
        </section>

        <footer className="mt-6 flex flex-col gap-1 border-t border-slate-200 pt-4 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <span>Carepath · Clinic follow-up coordination</span>
          <span>Fictional data only — not for real patient records or clinical decisions</span>
        </footer>
      </div>

      {isFormOpen && (
        <FollowUpFormModal
          initialFollowUp={editingFollowUp}
          onClose={() => {
            setIsFormOpen(false)
            setEditingFollowUp(null)
          }}
          onFollowUpUpdated={syncFollowUp}
          onSaved={(saved, mode) => {
            if (mode === 'edit') {
              syncFollowUp(saved)
            } else {
              setFollowUps((current) => [saved, ...current])
              void refreshNotifications()
            }
            setIsFormOpen(false)
            setEditingFollowUp(null)
          }}
        />
      )}

      {selectedFollowUp && (
        <ChecklistModal
          followUp={selectedFollowUp}
          updatingStepId={updatingStepId}
          progressError={progressError}
          copied={copiedId === selectedFollowUp._id}
          onCopyPatientLink={() => void handleCopyPatientLink(selectedFollowUp._id)}
          onClose={() => setSelectedFollowUp(null)}
          onStepChange={handleStepChange}
          onFollowUpUpdated={syncFollowUp}
        />
      )}

      {deletingFollowUp && (
        <DeleteFollowUpModal
          followUp={deletingFollowUp}
          isDeleting={isDeleting}
          error={deleteError}
          onCancel={() => {
            setDeletingFollowUp(null)
            setDeleteError(null)
          }}
          onConfirm={handleConfirmDelete}
        />
      )}
    </main>
  )
}
