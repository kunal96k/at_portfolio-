import { ArrowLeft, Edit3 } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Header pill indicating a transient unsaved draft preview.
 */
export function UnsavedDraftBadge({ isPersisted }: { isPersisted: boolean }) {
  if (isPersisted) return null;
  return (
    <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
      Unsaved Draft Preview
    </span>
  );
}

interface PreviewModalFooterProps {
  isPersisted: boolean;
  editLabel: string;
  onClose: () => void;
  onEdit: () => void;
  persistedActions?: ReactNode;
}

/**
 * Shared footer for admin preview modals. Hides database-backed mutations
 * (status, featured, download toggles) on unsaved draft previews so API
 * endpoints never receive synthetic IDs like 'preview-draft'.
 */
export function PreviewModalFooter({
  isPersisted,
  editLabel,
  onClose,
  onEdit,
  persistedActions,
}: PreviewModalFooterProps) {
  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
      {isPersisted ? (
        <div className="flex flex-wrap items-center gap-2">{persistedActions}</div>
      ) : (
        <p className="text-xs font-medium text-[#64748B]">
          Unsaved preview — save from the form to publish or change visibility.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
        <button
          type="button"
          onClick={onClose}
          className="h-[40px] w-full min-w-0 rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#475569] shadow-xs transition-colors hover:bg-[#F8FAFC] sm:w-auto"
        >
          Close
        </button>
        {isPersisted ? (
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit();
            }}
            className="inline-flex h-[40px] w-full min-w-0 items-center justify-center gap-1.5 rounded-lg bg-[#145BFF] px-5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#0F4AD6] sm:w-auto whitespace-nowrap"
          >
            <Edit3 className="h-4 w-4 shrink-0" />
            <span>{editLabel}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-[40px] w-full min-w-0 items-center justify-center gap-1.5 rounded-lg bg-[#145BFF] px-5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#0F4AD6] sm:w-auto whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>Back to Form</span>
          </button>
        )}
      </div>
    </div>
  );
}
