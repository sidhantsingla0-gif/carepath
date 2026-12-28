import { useEffect, useRef, useState } from 'react'
import type { AppNotification, NotificationType } from '../api'

function getNotificationBadge(type: NotificationType): { label: string; className: string } {
  switch (type) {
    case 'plan_completed':
      return { label: 'Completed', className: 'bg-[#e9f7ef] text-[#348064]' }
    case 'needs_review':
      return { label: 'Needs review', className: 'bg-[#fff5e3] text-[#a36a13]' }
    case 'attachment_uploaded':
      return { label: 'Document', className: 'bg-[#edf4ff] text-[#5275a9]' }
    case 'step_completed':
      return { label: 'Progress', className: 'bg-[#f0edff] text-[#5e51ad]' }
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
        aria-haspopup="true"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : 'Notifications'
        }
        className="relative grid size-[34px] place-items-center rounded-lg border border-[#e4e5ec] bg-white text-[#48475a] hover:bg-[#f7f8fb]"
      >
        <svg className="size-[17px] stroke-current stroke-[1.8]" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M15 17h5l-1.4-1.4a2 2 0 0 1-.6-1.4V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.5 17a2.5 2.5 0 0 0 5 0" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid min-w-[18px] place-items-center rounded-full bg-[#6b58d3] px-1 py-0.5 text-[9px] font-bold leading-none text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          className="absolute right-0 z-20 mt-2 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[#e9ebf1] bg-white shadow-xl"
          aria-label="Staff notifications"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#f0f0f4] px-4 py-3">
            <div>
              <h2 className="m-0 text-xs font-semibold text-[#27263d]">Notifications</h2>
              <p className="m-0 text-[10px] text-[#9696a5]">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                className="rounded px-2 py-1 text-[10px] font-semibold text-[#676879] hover:bg-[#f7f8fb] disabled:opacity-50"
              >
                {isLoading ? 'Syncing…' : 'Refresh'}
              </button>
              <button
                type="button"
                onClick={() => void handleMarkAllClick()}
                disabled={unreadCount === 0 || isMarkingAll}
                className="rounded bg-[#f4f2ff] px-2 py-1 text-[10px] font-semibold text-[#6b58d3] hover:bg-[#eeeaff] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isMarkingAll ? 'Marking…' : 'Mark all read'}
              </button>
            </div>
          </div>

          {error && (
            <p className="m-3 rounded-md bg-[#fff7f7] px-3 py-2 text-[11px] text-[#9a4141]" role="alert">
              {error}
            </p>
          )}

          <div className="max-h-[340px] overflow-y-auto">
            {!isLoading && notifications.length === 0 && !error && (
              <div className="px-4 py-8 text-center">
                <p className="m-0 text-xs font-semibold text-[#48475a]">No notifications yet</p>
                <p className="mt-1 text-[11px] text-[#9696a5]">
                  Patient checklist completions, document uploads, and review flags appear here.
                </p>
              </div>
            )}

            {notifications.length > 0 && (
              <ul className="m-0 divide-y divide-[#f0f0f4] p-0 list-none">
                {notifications.map((item) => {
                  const badge = getNotificationBadge(item.type)
                  return (
                    <li
                      key={item._id}
                      className={item.read ? 'bg-white' : 'bg-[#faf9ff]'}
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
                              <span className="size-1.5 shrink-0 rounded-full bg-[#6b58d3]" aria-label="Unread" />
                            )}
                            <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${badge.className}`}>
                              {badge.label}
                            </span>
                            <span className="text-[10px] text-[#9696a5]">
                              {formatNotificationTime(item.createdAt, nowMs)}
                            </span>
                          </div>
                          <p className="m-0 text-xs leading-snug text-[#302f43] hover:text-[#6b58d3]">
                            {item.message}
                          </p>
                        </button>
                        {!item.read && (
                          <button
                            type="button"
                            onClick={() => void onMarkRead(item._id)}
                            className="shrink-0 rounded border border-[#e9e5ff] bg-white px-1.5 py-1 text-[9px] font-semibold text-[#6b58d3] hover:bg-[#f8f6ff]"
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
