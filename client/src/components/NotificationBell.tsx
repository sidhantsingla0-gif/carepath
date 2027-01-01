import { Bell, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { AppNotification, NotificationType } from '../api'

function getNotificationBadge(type: NotificationType): { label: string; className: string } {
  switch (type) {
    case 'plan_completed':
      return { label: 'Completed', className: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200' }
    case 'needs_review':
      return { label: 'Needs review', className: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200' }
    case 'attachment_uploaded':
      return { label: 'Document', className: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200' }
    case 'step_completed':
      return { label: 'Progress', className: 'bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200' }
  }
}

function formatNotificationTime(isoDate: string, nowMs: number): string {
  const timestamp = new Date(isoDate).getTime()
  if (Number.isNaN(timestamp)) return ''

  const diffMinutes = Math.floor((nowMs - timestamp) / 60000)
  if (diffMinutes < 1) return 'Just now'
  if (diffMinutes < 60) return `${diffMinutes}m ago`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(timestamp))
}

type NotificationBellProps = {
  notifications: AppNotification[]
  unreadCount: number
  isLoading: boolean
  error: string | null
  onRefresh: () => void
  onMarkRead: (id: string) => Promise<void>
  onMarkAllRead: () => Promise<void>
  onSelectNotification: (notification: AppNotification) => void
}

export function NotificationBell({
  notifications,
  unreadCount,
  isLoading,
  error,
  onRefresh,
  onMarkRead,
  onMarkAllRead,
  onSelectNotification,
}: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isOpen) return

    function handleMouseDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  async function handleMarkAllClick() {
    setIsMarkingAll(true)
    try {
      await onMarkAllRead()
    } finally {
      setIsMarkingAll(false)
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          const nextOpen = !isOpen
          setIsOpen(nextOpen)
          if (nextOpen) {
            setNowMs(Date.now())
            onRefresh()
          }
        }}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls="staff-notifications-panel"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        className="relative grid size-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
      >
        <Bell className="size-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid min-w-[18px] place-items-center rounded-full bg-teal-700 px-1 py-0.5 text-[10px] font-semibold leading-none text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          id="staff-notifications-panel"
          role="dialog"
          aria-labelledby="staff-notifications-title"
          className="absolute right-0 z-20 mt-2 w-[min(370px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div>
              <h2 className="m-0 text-sm font-semibold text-slate-900" id="staff-notifications-title">
                Notifications
              </h2>
              <p className="m-0 text-xs text-slate-500">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                <RefreshCw className={`size-3 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => void handleMarkAllClick()}
                disabled={unreadCount === 0 || isMarkingAll}
                className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isMarkingAll ? 'Marking…' : 'Mark all read'}
              </button>
            </div>
          </div>

          {error && (
            <p className="m-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
              {error}
            </p>
          )}

          <div className="max-h-[340px] overflow-y-auto">
            {!isLoading && notifications.length === 0 && !error && (
              <div className="px-4 py-8 text-center">
                <p className="m-0 text-xs font-medium text-slate-700">No notifications yet</p>
                <p className="mb-0 mt-1 text-xs text-slate-500">
                  Patient checklist completions, document uploads, and review flags appear here.
                </p>
              </div>
            )}

            {notifications.length > 0 && (
              <ul className="m-0 list-none divide-y divide-slate-100 p-0">
                {notifications.map((item) => {
                  const badge = getNotificationBadge(item.type)
                  return (
                    <li
                      key={item._id}
                      className={item.read ? 'bg-white' : 'bg-teal-50/40'}
                    >
                      <div className="flex items-start justify-between gap-2 px-4 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (!item.read) {
                              void onMarkRead(item._id)
                            }
                            setIsOpen(false)
                            onSelectNotification(item)
                          }}
                          className="min-w-0 flex-1 border-0 bg-transparent p-0 text-left"
                        >
                          <div className="mb-1 flex items-center gap-1.5">
                            {!item.read && (
                              <span className="size-1.5 shrink-0 rounded-full bg-teal-600" aria-label="Unread" />
                            )}
                            <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${badge.className}`}>
                              {badge.label}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {formatNotificationTime(item.createdAt, nowMs)}
                            </span>
                          </div>
                          <p className="m-0 text-[13px] leading-snug text-slate-700 hover:text-teal-800">
                            {item.message}
                          </p>
                        </button>
                        {!item.read && (
                          <button
                            type="button"
                            onClick={() => void onMarkRead(item._id)}
                            className="shrink-0 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                            aria-label={`Mark notification for ${item.patientName} as read`}
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
