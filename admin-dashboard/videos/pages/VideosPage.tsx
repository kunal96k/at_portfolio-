import {
  AlertCircle,
  CheckCircle2,
  FileEdit,
  Film,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { formatDurationSecs } from '../../../src/services/videoService';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import type { ToastItem } from '../../types/admin';
import {
  isPersistedAdminRecordId,
  VIDEO_FIELD_LIMITS,
} from '../../utils/adminLogic';
import { VideoFiltersBar } from '../components/VideoFiltersBar';
import { VideoPreviewModal } from '../components/VideoPreviewModal';
import { VideoTableAndCards } from '../components/VideoTableAndCards';
import { VideoFormModal } from '../forms/VideoFormModal';
import { useVideos } from '../hooks/useVideos';
import type {
  VideoFormPayload,
  VideoItem,
  VideoSortField,
  VideoType,
} from '../types/video';

interface VideosPageProps {
  onToast: (toast: Omit<ToastItem, 'id'>) => void;
  onCountChange?: (totalCount: number, publishedCount: number) => void;
}

export function VideosPage({ onToast, onCountChange }: VideosPageProps) {
  const {
    items,
    paginated,
    stats,
    availableCategories,
    query,
    loading,
    searching,
    error,
    submitting,
    existingCodes,
    nextDisplayOrder,
    updateQuery,
    flushSearch,
    resetFilters,
    reload,
    createItem,
    updateItem,
    toggleStatus,
    toggleFeatured,
    toggleDownloadAccess,
    deleteItem,
  } = useVideos(onCountChange);

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VideoItem | null>(null);
  const [previewItem, setPreviewItem] = useState<VideoItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VideoItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const combinedCategories = Array.from(
    new Map(
      [
        'General',
        'Highlights',
        'Training',
        'Lab Demo',
        'Tutorial',
        'Workshop',
        ...availableCategories,
      ]
        .map((c) => c.trim())
        .filter(Boolean)
        .map((c) => [c.toLowerCase(), c])
    ).values()
  ).sort((a, b) => a.localeCompare(b));

  const handleSort = (field: VideoSortField) => {
    if (query.sortBy === field) {
      updateQuery({ sortDir: query.sortDir === 'asc' ? 'desc' : 'asc' });
    } else {
      updateQuery({
        sortBy: field,
        sortDir: field === 'displayOrder' ? 'asc' : 'desc',
      });
    }
  };

  const handleSubmitForm = async (values: VideoFormPayload) => {
    try {
      if (editingItem && isPersistedAdminRecordId(editingItem.id)) {
        const updated = await updateItem(editingItem.id, values);
        onToast({
          tone: 'success',
          title: 'Video updated',
          description: `"${updated.title}" saved as ${updated.status}.`,
        });
      } else {
        const created = await createItem(values);
        onToast({
          tone: 'success',
          title:
            created.status === 'Published'
              ? 'Video published live'
              : 'Video draft saved',
          description: `"${created.title}" added (${created.videoCode}).`,
        });
      }
      setFormOpen(false);
      setEditingItem(null);
    } catch (err) {
      onToast({
        tone: 'error',
        title: 'Could not save video',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteItem(deleteTarget.id);
      onToast({
        tone: 'success',
        title: 'Video permanently deleted',
        description: `"${deleteTarget.title}" removed from database and uploads.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      onToast({
        tone: 'error',
        title: 'Delete failed',
        description:
          err instanceof Error
            ? err.message
            : 'Unable to delete this video right now.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleStatus = async (item: VideoItem) => {
    if (!isPersistedAdminRecordId(item.id)) return;
    try {
      const updated = await toggleStatus(item);
      if (previewItem?.id === updated.id) {
        setPreviewItem(updated);
      }
      onToast({
        tone: 'success',
        title:
          updated.status === 'Published'
            ? 'Video published on /videos'
            : 'Video moved to Draft',
        description: updated.title,
      });
    } catch (err) {
      onToast({
        tone: 'error',
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleToggleFeatured = async (item: VideoItem) => {
    if (!isPersistedAdminRecordId(item.id)) return;
    try {
      const updated = await toggleFeatured(item);
      if (previewItem?.id === updated.id) {
        setPreviewItem(updated);
      }
      onToast({
        tone: 'success',
        title: updated.featured
          ? 'Featured on Homepage carousel'
          : 'Removed from Homepage carousel',
        description: updated.title,
      });
    } catch (err) {
      onToast({
        tone: 'error',
        title: 'Featured update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleToggleDownloadAccess = async (item: VideoItem) => {
    if (!isPersistedAdminRecordId(item.id)) return;
    try {
      const updated = await toggleDownloadAccess(item);
      if (previewItem?.id === updated.id) {
        setPreviewItem(updated);
      }
      onToast({
        tone: 'success',
        title: updated.downloadable
          ? 'Public download enabled'
          : 'Switched to Preview-Only mode',
        description: updated.title,
      });
    } catch (err) {
      onToast({
        tone: 'error',
        title: 'Access policy update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handlePreviewDraft = (
    draft: VideoFormPayload,
    previewType: VideoType,
    previewEmbedUrl: string,
    previewStreamUrl?: string
  ) => {
    const now = new Date().toISOString();
    setPreviewItem({
      id: editingItem?.id ?? 'preview-draft',
      videoCode: draft.videoCode.trim() || 'VIDEO-NEW',
      title: draft.title.trim() || 'Untitled Video Draft',
      description: draft.description.trim() || 'No description entered yet.',
      category: draft.category.trim() || 'General',
      tags: draft.tags,
      videoType: previewType,
      originalUrl: draft.originalUrl,
      embedUrl: previewEmbedUrl,
      fileStreamUrl: previewStreamUrl || editingItem?.fileStreamUrl || '',
      fileName: draft.fileName,
      fileSizeBytes: draft.fileSizeBytes ?? null,
      fileSizeLabel: editingItem?.fileSizeLabel ?? '',
      mimeType: draft.mimeType,
      hasFile: Boolean(draft.storedFilePath || editingItem?.hasFile),
      durationSecs: draft.durationSecs,
      durationFormatted: formatDurationSecs(draft.durationSecs),
      thumbnailUrl: draft.thumbnailUrl,
      thumbnailName: draft.thumbnailName,
      downloadable: Boolean(draft.downloadable),
      featured: Boolean(draft.featured),
      displayOrder: draft.displayOrder || 1,
      status: draft.status,
      publishedAt: draft.publishedAt || null,
      createdAt: editingItem?.createdAt ?? now,
      updatedAt: now,
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs transition-colors hover:border-[#CBD5E1]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#64748B]">
              Total Videos
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#145BFF]">
              <Film className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-[#0B1736] tabular-nums">
              {stats.total}
            </p>
            <p className="mt-1 text-[11.5px] font-medium text-[#64748B]">
              Synced with Spring Boot DB
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs transition-colors hover:border-[#CBD5E1]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#64748B]">
              Published Videos
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-emerald-600 tabular-nums">
              {stats.published}
            </p>
            <p className="mt-1 text-[11.5px] font-medium text-[#64748B]">
              Live on /videos page
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs transition-colors hover:border-[#CBD5E1]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#64748B]">
              Draft Videos
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-100 bg-amber-50 text-amber-600">
              <FileEdit className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-amber-600 tabular-nums">
              {stats.drafts}
            </p>
            <p className="mt-1 text-[11.5px] font-medium text-[#64748B]">
              Hidden until published
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs transition-colors hover:border-[#145BFF]/40">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#64748B]">
              Homepage Featured
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-[#145BFF] tabular-nums">
              {stats.featured}{' '}
              <span className="text-xs font-medium text-[#64748B]">
                / {VIDEO_FIELD_LIMITS.maxFeaturedHomepage}
              </span>
            </p>
            <p className="mt-1 text-[11.5px] font-medium text-[#64748B]">
              Max {VIDEO_FIELD_LIMITS.maxFeaturedHomepage} in Home carousel
            </p>
          </div>
        </div>
      </div>

      <VideoFiltersBar
        query={query}
        categories={combinedCategories}
        searching={searching}
        onUpdateQuery={updateQuery}
        onFlushSearch={flushSearch}
        onResetFilters={resetFilters}
        onCreateNew={() => {
          setEditingItem(null);
          setFormOpen(true);
        }}
      />

      {error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#B91C1C]">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#0B1736]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <VideoTableAndCards
        items={items}
        loading={loading}
        totalRecordsCount={stats.total}
        sortBy={query.sortBy}
        sortDir={query.sortDir}
        onSort={handleSort}
        currentPage={paginated.currentPage}
        totalPages={paginated.totalPages}
        totalItems={paginated.totalItems}
        startIndex={paginated.startIndex}
        endIndex={paginated.endIndex}
        onPageChange={(page) => updateQuery({ page })}
        onPreview={(item) => setPreviewItem(item)}
        onEdit={(item) => {
          setEditingItem(item);
          setFormOpen(true);
        }}
        onToggleFeatured={(item) => void handleToggleFeatured(item)}
        onToggleDownloadAccess={(item) => void handleToggleDownloadAccess(item)}
        onDelete={(item) => setDeleteTarget(item)}
        onCreateNew={() => {
          setEditingItem(null);
          setFormOpen(true);
        }}
      />

      <VideoFormModal
        open={formOpen}
        editingItem={editingItem}
        existingCodes={existingCodes}
        availableCategories={combinedCategories}
        defaultDisplayOrder={nextDisplayOrder}
        featuredCount={stats.featured}
        submitting={submitting}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleSubmitForm}
        onPreviewDraft={handlePreviewDraft}
      />

      <VideoPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onEdit={(item) => {
          if (!isPersistedAdminRecordId(item.id)) {
            setPreviewItem(null);
            return;
          }
          setEditingItem(item);
          setFormOpen(true);
        }}
        onToggleStatus={(item) => void handleToggleStatus(item)}
        onToggleFeatured={(item) => void handleToggleFeatured(item)}
        onToggleDownloadAccess={(item) => void handleToggleDownloadAccess(item)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete video permanently?"
        description={
          deleteTarget
            ? `Are you sure you want to permanently remove "${deleteTarget.title}" (${deleteTarget.videoCode}) from the database and any server uploads?`
            : ''
        }
        confirmLabel={deleting ? 'Deleting…' : 'Delete Permanently'}
        destructive
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
