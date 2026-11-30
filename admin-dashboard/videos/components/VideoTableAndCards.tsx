import {
  Clock,
  Download,
  Edit2,
  Eye,
  Film,
  Layers,
  Lock,
  Play,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { getVideoTypeLabel } from '../../../src/services/videoService';
import {
  ResponsiveDataView,
  type CardField,
  type RowAction,
  type TableColumn,
} from '../../components/ResponsiveDataView';
import { StatusBadge } from '../../components/StatusBadge';
import { formatShortDate } from '../../utils/adminLogic';
import type { VideoItem, VideoSortField, VideoType } from '../types/video';

function sourceBadgeClass(videoType: VideoType): string {
  switch (videoType) {
    case 'YOUTUBE':
      return 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
    case 'GOOGLE_DRIVE':
      return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]';
    case 'SERVER_FILE':
      return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
    default:
      return 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]';
  }
}

interface VideoTableAndCardsProps {
  items: VideoItem[];
  loading: boolean;
  totalRecordsCount: number;
  sortBy: VideoSortField;
  sortDir: 'asc' | 'desc';
  onSort: (field: VideoSortField) => void;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  onPageChange: (page: number) => void;
  onPreview: (item: VideoItem) => void;
  onEdit: (item: VideoItem) => void;
  onToggleFeatured: (item: VideoItem) => void;
  onToggleDownloadAccess: (item: VideoItem) => void;
  onDelete: (item: VideoItem) => void;
  onCreateNew: () => void;
}

export function VideoTableAndCards({
  items,
  loading,
  totalRecordsCount,
  sortBy,
  sortDir,
  onSort,
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  onPageChange,
  onPreview,
  onEdit,
  onToggleFeatured,
  onToggleDownloadAccess,
  onDelete,
  onCreateNew,
}: VideoTableAndCardsProps) {
  const columns: TableColumn<VideoItem>[] = [
    {
      key: 'displayOrder',
      header: 'Order',
      sortable: true,
      render: (item) => (
        <span className="font-mono text-xs font-semibold text-[#475569] tabular-nums">
          #{String(item.displayOrder).padStart(2, '0')}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Video',
      sortable: true,
      render: (item) => (
        <div className="flex max-w-[330px] items-center gap-3 overflow-hidden xl:max-w-[380px]">
          <button
            type="button"
            onClick={() => onPreview(item)}
            aria-label={`Play ${item.title}`}
            className="group relative flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#0F172A]"
          >
            {item.thumbnailUrl ? (
              <img
                src={item.thumbnailUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-75"
              />
            ) : (
              <Film className="h-5 w-5 text-white/60" aria-hidden="true" />
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-black/25">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#0B1736] shadow-xs">
                <Play className="h-3 w-3 translate-x-[0.5px]" fill="currentColor" />
              </span>
            </span>
          </button>

          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onPreview(item)}
                title={item.title}
                className="min-w-0 truncate text-left font-semibold text-[#0B1736] hover:text-[#145BFF]"
              >
                {item.title}
              </button>
              {item.featured && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-bold text-[#145BFF]">
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                  Home
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
              <span className="font-mono">{item.videoCode}</span>
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.25 text-[10px] font-semibold ${sourceBadgeClass(
                  item.videoType
                )}`}
              >
                {getVideoTypeLabel(item.videoType)}
              </span>
              {item.durationFormatted && (
                <span className="inline-flex items-center gap-0.5 tabular-nums">
                  <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                  {item.durationFormatted}
                </span>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category & Tags',
      render: (item) => (
        <div className="min-w-0 max-w-[200px] overflow-hidden">
          <p
            title={item.category}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1736]"
          >
            <Layers className="h-3.5 w-3.5 shrink-0 text-[#145BFF]" />
            <span className="min-w-0 flex-1 truncate">{item.category}</span>
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#64748B]">
            <Tag className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {item.tags.length > 0 ? item.tags.join(', ') : 'No tags'}
            </span>
          </p>
        </div>
      ),
    },
    {
      key: 'downloadable',
      header: 'Access Policy',
      render: (item) =>
        item.downloadable ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <Download className="h-3 w-3" aria-hidden="true" />
            Downloadable
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-semibold text-[#475569]">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Preview Only
          </span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: 'updatedAt',
      header: 'Updated',
      sortable: true,
      align: 'right',
      render: (item) => (
        <div className="text-right text-xs tabular-nums">
          <p className="font-medium text-[#0B1736]">
            {formatShortDate(item.updatedAt)}
          </p>
          <p className="truncate text-[11px] text-[#64748B] max-w-[120px] ml-auto">
            {item.fileSizeLabel || item.publishedAt || 'External URL'}
          </p>
        </div>
      ),
    },
  ];

  const cardPrimaryFields: CardField<VideoItem>[] = [
    { label: 'Category', render: (item) => item.category },
    { label: 'Source', render: (item) => getVideoTypeLabel(item.videoType) },
    {
      label: 'Duration',
      render: (item) => item.durationFormatted || 'Not set',
    },
    {
      label: 'Access',
      render: (item) => (item.downloadable ? 'Downloadable' : 'Preview Only'),
    },
  ];

  const cardExpandedFields: CardField<VideoItem>[] = [
    {
      label: 'Code & Order',
      render: (item) => `${item.videoCode} · #${item.displayOrder}`,
    },
    {
      label: 'Description',
      render: (item) => item.description || 'No description added.',
    },
    {
      label: 'Tags',
      render: (item) => (item.tags.length > 0 ? item.tags.join(', ') : 'None'),
    },
  ];

  const actions: RowAction<VideoItem>[] = [
    {
      id: 'preview',
      label: 'Play & Preview',
      icon: <Eye className="h-4 w-4 text-[#64748B]" />,
      onClick: onPreview,
    },
    {
      id: 'edit',
      label: 'Edit Video',
      icon: <Edit2 className="h-4 w-4 text-[#64748B]" />,
      onClick: onEdit,
    },
    {
      id: 'toggle-featured',
      label: (item) =>
        item.featured ? 'Remove from Homepage' : 'Feature on Homepage',
      icon: <Sparkles className="h-4 w-4 text-[#145BFF]" />,
      onClick: onToggleFeatured,
    },
    {
      id: 'toggle-download',
      label: (item) =>
        item.videoType === 'SERVER_FILE' || item.videoType === 'DIRECT_URL'
          ? item.downloadable
            ? 'Switch to Preview Only'
            : 'Allow Download'
          : 'Preview Only (External Embed)',
      icon: <Lock className="h-4 w-4 text-[#64748B]" />,
      onClick: (item) => {
        if (item.videoType === 'SERVER_FILE' || item.videoType === 'DIRECT_URL') {
          onToggleDownloadAccess(item);
        } else {
          onPreview(item);
        }
      },
    },
    {
      id: 'delete',
      label: 'Delete Video',
      destructive: true,
      icon: <Trash2 className="h-4 w-4 text-[#DC2626]" />,
      onClick: onDelete,
    },
  ];

  const noRecordsAtAll = totalRecordsCount === 0;

  return (
    <ResponsiveDataView
      items={items}
      loading={loading}
      emptyTitle={
        noRecordsAtAll ? 'No videos found in database' : 'No matching videos found'
      }
      emptyDescription={
        noRecordsAtAll
          ? 'Paste YouTube / Google Drive links (recommended for 100 MB–1 GB+ sessions) or upload short clips (<= 50 MB) to publish on the Videos page.'
          : 'Try clearing your search or filters, or add a new video.'
      }
      emptyActionLabel="Add Video"
      onEmptyAction={onCreateNew}
      columns={columns}
      getCardTitle={(item) => item.title}
      getCardSubtitle={(item) =>
        `${item.videoCode} · ${item.category}${item.featured ? ' · Featured on Home' : ''}`
      }
      getCardStatus={(item) => item.status}
      getCardThumbnail={(item) => item.thumbnailUrl}
      cardPrimaryFields={cardPrimaryFields}
      cardExpandedFields={cardExpandedFields}
      actions={actions}
      sortBy={sortBy}
      sortDir={sortDir}
      onSort={(key) => {
        if (
          key === 'displayOrder' ||
          key === 'title' ||
          key === 'updatedAt' ||
          key === 'createdAt' ||
          key === 'publishedAt'
        ) {
          onSort(key);
        }
      }}
      currentPage={currentPage}
      totalPages={totalPages}
      totalItems={totalItems}
      startIndex={startIndex}
      endIndex={endIndex}
      onPageChange={onPageChange}
    />
  );
}
