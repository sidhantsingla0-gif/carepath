import { useRef, useState, type ChangeEvent } from 'react'
import {
  deleteAttachment,
  getAttachmentUrl,
  uploadAttachment,
  type FollowUp,
  type FollowUpAttachment,
} from '../api'
import {
  formatFileSize,
  MAX_ATTACHMENTS_PER_PLAN,
  validateAttachmentFile,
} from '../utils/followUp'

function getTypeLabel(contentType: string): string {
  switch (contentType) {
    case 'application/pdf':
      return 'PDF'
    case 'image/png':
      return 'PNG'
    case 'image/jpeg':
      return 'JPEG'
    default:
      return 'FILE'
  }
}

type AttachmentSectionProps = {
  followUpId: string
  attachments: FollowUpAttachment[]
  editable?: boolean
  onUpdated?: (updated: FollowUp) => void
}

export function AttachmentSection({
  followUpId,
  attachments,
  editable = false,
  onUpdated,
}: AttachmentSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const validationError = validateAttachmentFile(file, attachments.length)
    if (validationError) {
      setError(validationError)
      return
    }

    setIsUploading(true)
    setError(null)
    try {
      const updated = await uploadAttachment(followUpId, file)
      onUpdated?.(updated)
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'Could not upload this file.',
      )
    } finally {
      setIsUploading(false)
    }
  }

  async function handleDelete(attachmentId: string) {
    setDeletingId(attachmentId)
    setError(null)
    try {
      const updated = await deleteAttachment(followUpId, attachmentId)
      onUpdated?.(updated)
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : 'Could not remove this attachment.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  const isBusy = isUploading || deletingId !== null

  return (
    <section className="grid gap-3" aria-label="Care documents">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="m-0 text-xs font-bold tracking-[0.8px] text-[#8b8b9e]">
            CARE DOCUMENTS ({attachments.length})
          </h3>
          {editable && (
            <p className="mt-0.5 text-[10px] text-[#9696a5]">
              PDF, PNG, or JPEG up to 5 MB (max {MAX_ATTACHMENTS_PER_PLAN}).
            </p>
          )}
        </div>
        {editable && (
          <div>
            <input
              ref={inputRef}
              className="sr-only"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              disabled={isBusy || attachments.length >= MAX_ATTACHMENTS_PER_PLAN}
              onChange={(event) => void handleFileChange(event)}
              aria-label="Upload care document"
            />
            <button
              className="rounded-md border border-[#e9e5ff] bg-[#f8f6ff] px-3 py-1.5 text-[11px] font-semibold text-[#6b58d3] hover:bg-[#eeeaff] disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              disabled={isBusy || attachments.length >= MAX_ATTACHMENTS_PER_PLAN}
              onClick={() => inputRef.current?.click()}
            >
              {isUploading ? 'Uploading…' : '＋ Upload document'}
            </button>
          </div>
        )}
      </div>

      {attachments.length === 0 ? (
        <p className="m-0 rounded-lg border border-dashed border-[#e4e5ec] bg-[#fafafd] px-3 py-3 text-xs text-[#9696a5]">
          No documents attached to this plan yet.
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-2 p-0">
          {attachments.map((attachment) => (
            <li
              key={attachment._id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e9ebf1] bg-[#fafafd] px-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="shrink-0 rounded bg-[#eeeaff] px-1.5 py-0.5 text-[9px] font-bold text-[#6853d6]">
                  {getTypeLabel(attachment.contentType)}
                </span>
                <div className="min-w-0">
                  <p className="m-0 truncate text-xs font-semibold text-[#302f43]">
                    {attachment.fileName}
                  </p>
                  <p className="m-0 text-[10px] text-[#9696a5]">
                    {formatFileSize(attachment.size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  className="rounded border border-[#e4e5ec] bg-white px-2 py-1 text-[10px] font-semibold text-[#48475a] no-underline hover:bg-[#f7f8fb]"
                  href={getAttachmentUrl(followUpId, attachment._id, false)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View
                </a>
                <a
                  className="rounded border border-[#e9e5ff] bg-white px-2 py-1 text-[10px] font-semibold text-[#6b58d3] no-underline hover:bg-[#f8f6ff]"
                  href={getAttachmentUrl(followUpId, attachment._id, true)}
                  download={attachment.fileName}
                >
                  Download
                </a>
                {editable && (
                  <button
                    className="rounded border border-[#f1d5d5] bg-white px-2 py-1 text-[10px] font-semibold text-[#9a4141] hover:bg-[#fff7f7] disabled:cursor-wait disabled:opacity-50"
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(attachment._id)}
                    aria-label={`Remove ${attachment.fileName}`}
                  >
                    {deletingId === attachment._id ? 'Removing…' : 'Remove'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="m-0 rounded-md bg-[#fff7f7] px-3 py-2 text-xs text-[#9a4141]" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
