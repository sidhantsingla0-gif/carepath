import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react'

type ModalFrameProps = {
  titleId: string
  maxWidthClass?: string
  canClose?: boolean
  onClose: () => void
  children: ReactNode
}

export function ModalFrame({
  titleId,
  maxWidthClass = 'max-w-[520px]',
  canClose = true,
  onClose,
  children,
}: ModalFrameProps) {
  const dialogRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  const canCloseRef = useRef(canClose)

  useEffect(() => {
    onCloseRef.current = onClose
    canCloseRef.current = canClose
  }, [onClose, canClose])

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const dialog = dialogRef.current
    if (dialog && !dialog.contains(document.activeElement)) {
      dialog.focus({ preventScroll: true })
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && canCloseRef.current) {
        event.preventDefault()
        onCloseRef.current()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [])

  function handleBackdropMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget && canClose) {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="presentation"
      onMouseDown={handleBackdropMouseDown}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        className={`my-auto max-h-[calc(100vh-32px)] w-full ${maxWidthClass} overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl outline-none sm:p-6`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {children}
      </section>
    </div>
  )
}
