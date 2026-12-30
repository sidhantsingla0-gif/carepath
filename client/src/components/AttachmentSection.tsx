import { Download, Eye, FileText, Plus, Trash2 } from 'lucide-react'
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
          <h3 className="m-0 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Care documents ({attachments.length})
          </h3>
          {editable && (
            <p className="mb-0 mt-0.5 text-xs text-slate-500">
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              disabled={isBusy || attachments.length >= MAX_ATTACHMENTS_PER_PLAN}
              onClick={() => inputRef.current?.click()}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>{isUploading ? 'Uploading…' : 'Upload document'}</span>
            </button>
          </div>
        )}
      </div>

      {attachments.length === 0 ? (
        <p className="m-0 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
          No documents attached to this plan yet.
        </p>
      ) : (
        <ul className="m-0 grid list-none gap-2 p-0">
          {attachments.map((attachment) => (
            <li
              key={attachment._id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-white text-teal-700 ring-1 ring-slate-200">
                  <FileText className="size-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="m-0 truncate text-xs font-medium text-slate-900">
                    {attachment.fileName}
                  </p>
                  <p className="m-0 text-[11px] text-slate-500">
                    {getTypeLabel(attachment.contentType)} · {formatFileSize(attachment.size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 no-underline hover:bg-slate-50"
                  href={getAttachmentUrl(followUpId, attachment._id, false)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Eye className="size-3 text-slate-400" aria-hidden="true" />
                  <span>View</span>
                </a>
                <a
                  className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-white px-2 py-1 text-xs font-medium text-teal-800 no-underline hover:bg-teal-50"
                  href={getAttachmentUrl(followUpId, attachment._id, true)}
                  download={attachment.fileName}
                >
                  <Download className="size-3" aria-hidden="true" />
                  <span>Download</span>
                </a>
                {editable && (
                  <button
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-rose-700 hover:border-rose-200 hover:bg-rose-50 disabled:cursor-wait disabled:opacity-50"
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(attachment._id)}
                    aria-label={`Remove ${attachment.fileName}`}
                  >
                    <Trash2 className="size-3" aria-hidden="true" />
                    <span>{deletingId === attachment._id ? 'Removing…' : 'Remove'}</span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="m-0 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
