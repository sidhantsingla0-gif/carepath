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

  const today = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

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
    <main className="min-h-screen bg-[#f7f8fb] text-[#302f43]" id="overview">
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

      <div className="mx-auto max-w-[1320px] px-4 pb-[25px] pt-[29px] md:px-[5vw] md:pt-[43px] lg:px-[76px]">
        <section className="mb-5 flex flex-col items-start justify-between gap-5 md:mb-[27px] md:flex-row md:items-end" aria-labelledby="page-title">
          <div>
            <p className="mb-2.5 text-[10px] font-bold tracking-[1.15px] text-[#8b8b9e]">{today.toUpperCase()}</p>
            <h1 className="m-0 text-[26px] font-semibold tracking-[-1.05px] text-[#27263d] md:text-[31px]" id="page-title">
              Good morning, {firstName} <span className="align-[3px] text-xl text-[#8a77e8]" aria-hidden="true">✳</span>
            </h1>
            <p className="mt-2 text-[13px] text-[#858697]">Here’s a look at how your patients are doing.</p>
          </div>
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border-0 bg-[#6b58d3] px-[15px] py-[11px] text-xs font-semibold text-white hover:bg-[#5845c1] md:w-auto"
            type="button"
            onClick={() => {
              setEditingFollowUp(null)
              setIsFormOpen(true)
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

        <SummaryCards
          activeCount={activeFollowUps.length}
          dueTodayCount={dueTodayCount}
          overdueCount={overdueCount}
          needsReviewCount={needsReviewCount}
          onTrackCount={onTrackCount}
          completedCount={completedCount}
        />

        <section className="grid grid-cols-1 items-start gap-4 min-[1051px]:grid-cols-[minmax(0,1fr)_260px]" aria-label="Follow-up overview">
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
          <FocusAside needsReviewCount={needsReviewCount} />
        </section>

        <footer className="mt-[19px] flex flex-col gap-[5px] text-[9px] text-[#a0a1ae] md:flex-row md:justify-between md:gap-[14px]">
          <span>Carepath <span className="px-[3px]" aria-hidden="true">·</span> Follow-up workspace</span>
          <span>Learning demo — no real patient data</span>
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
