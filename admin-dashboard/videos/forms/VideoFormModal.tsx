import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  Film,
  HardDrive,
  Link2,
  Loader2,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { VideoPlayerSurface } from '../../../src/components/VideoPlayerSurface';
import {
  COURSES_UPDATED_EVENT,
  fetchAllCoursesBackend,
} from '../../../src/services/coursesService';
import {
  formatDurationSecs,
  getVideoTypeLabel,
  parseVideoDurationInput,
} from '../../../src/services/videoService';
import { ImageUploadZone } from '../../components/FileUploadZone';
import { MobileModalShell } from '../../components/MobileModalShell';
import {
  clampToMaxWords,
  countWords,
  formatFileSize,
  generateNextVideoCode,
  MAX_DOCUMENT_UPLOAD_BYTES,
  MAX_VIDEO_THUMBNAIL_BYTES,
  validateUploadFile,
  validateVideoForm,
  VIDEO_FIELD_LIMITS,
} from '../../utils/adminLogic';
import { videosAdminService } from '../services/videosService';
import type {
  VideoFormPayload,
  VideoItem,
  VideoStatus,
  VideoType,
  VideoValidationErrors,
} from '../types/video';

interface VideoFormModalProps {
  open: boolean;
  editingItem: VideoItem | null;
  existingCodes: string[];
  availableCategories?: string[];
  defaultDisplayOrder: number;
  featuredCount?: number;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: VideoFormPayload) => Promise<void>;
  onPreviewDraft: (
    values: VideoFormPayload,
    previewType: VideoType,
    previewEmbedUrl: string,
    previewStreamUrl?: string
  ) => void;
}

type VideoFormTabId = 'identity' | 'source';

const ALLOWED_VIDEO_EXTS = ['.mp4', '.webm', '.ogg', '.m4v'];

const DEFAULT_VIDEO_CATEGORIES = [
  'General',
  'Highlights',
  'Training',
  'Lab Demo',
  'Tutorial',
  'Workshop',
];

function getCounterTone(current: number, max: number): string {
  if (current >= max) return 'text-[#DC2626] font-semibold';
  if (current >= Math.floor(max * 0.85)) return 'text-[#D97706] font-semibold';
  return 'text-[#64748B]';
}

function buildInitialValues(
  editingItem: VideoItem | null,
  defaultDisplayOrder: number,
  existingCodes: string[]
): VideoFormPayload {
  if (editingItem) {
    return {
      videoCode: editingItem.videoCode,
      title: editingItem.title,
      description: editingItem.description,
      category: editingItem.category,
      tags: [...editingItem.tags],
      originalUrl: editingItem.originalUrl,
      storedFilePath: editingItem.hasFile ? editingItem.fileName : '',
      filePath: editingItem.hasFile ? 'existing' : '',
      fileName: editingItem.fileName,
      mimeType: editingItem.mimeType,
      fileSizeBytes: editingItem.fileSizeBytes,
      removeFile: false,
      thumbnailUrl: editingItem.thumbnailUrl,
      thumbnailName: editingItem.thumbnailName,
      durationSecs: editingItem.durationSecs,
      downloadable: Boolean(editingItem.downloadable),
      featured: Boolean(editingItem.featured),
      displayOrder: editingItem.displayOrder,
      status: editingItem.status,
      publishedAt: editingItem.publishedAt ?? '',
    };
  }

  return {
    videoCode: generateNextVideoCode(existingCodes),
    title: '',
    description: '',
    category: 'General',
    tags: [],
    originalUrl: '',
    storedFilePath: '',
    filePath: '',
    fileName: '',
    mimeType: '',
    fileSizeBytes: null,
    removeFile: false,
    thumbnailUrl: '',
    thumbnailName: '',
    durationSecs: null,
    downloadable: false,
    featured: false,
    displayOrder: defaultDisplayOrder,
    status: 'Published',
    publishedAt: new Date().toISOString().slice(0, 10),
  };
}

export function VideoFormModal({
  open,
  editingItem,
  existingCodes,
  availableCategories = [],
  defaultDisplayOrder,
  featuredCount = 0,
  submitting,
  onClose,
  onSubmit,
  onPreviewDraft,
}: VideoFormModalProps) {
  const [values, setValues] = useState<VideoFormPayload>(() =>
    buildInitialValues(editingItem, defaultDisplayOrder, existingCodes)
  );
  const [sourceMode, setSourceMode] = useState<'url' | 'upload'>('url');
  const [activeTab, setActiveTab] = useState<VideoFormTabId>('identity');
  const [customCategoryMode, setCustomCategoryMode] = useState(false);
  const [durationText, setDurationText] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState<VideoValidationErrors>({});
  const [featuredLimitWarning, setFeaturedLimitWarning] = useState(false);

  const [detectedType, setDetectedType] = useState<VideoType>('YOUTUBE');
  const [detectedEmbedUrl, setDetectedEmbedUrl] = useState('');
  const [autoYoutubeThumb, setAutoYoutubeThumb] = useState('');
  const [inspectingUrl, setInspectingUrl] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);

  const [videoUploadProgress, setVideoUploadProgress] = useState<number | null>(null);
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);
  const [localPreviewBlobUrl, setLocalPreviewBlobUrl] = useState<string | null>(null);

  const [liveCourseCategories, setLiveCourseCategories] = useState<string[]>([]);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const activeSessionKeyRef = useRef<string | null>(null);

  const otherFeaturedCount = editingItem?.featured
    ? Math.max(0, featuredCount - 1)
    : featuredCount;
  const isMaxFeaturedReached =
    otherFeaturedCount >= VIDEO_FIELD_LIMITS.maxFeaturedHomepage;
  const selectedFeaturedTotal = otherFeaturedCount + (values.featured ? 1 : 0);

  useEffect(() => {
    return () => {
      if (localPreviewBlobUrl) {
        URL.revokeObjectURL(localPreviewBlobUrl);
      }
    };
  }, [localPreviewBlobUrl]);

  useEffect(() => {
    let active = true;
    const syncCourses = () => {
      void fetchAllCoursesBackend()
        .then((items) => {
          if (!active) return;
          setLiveCourseCategories(
            items.map((c) => c.category.trim()).filter(Boolean)
          );
        })
        .catch(() => {
          if (active) setLiveCourseCategories([]);
        });
    };
    syncCourses();
    window.addEventListener(COURSES_UPDATED_EVENT, syncCourses);
    return () => {
      active = false;
      window.removeEventListener(COURSES_UPDATED_EVENT, syncCourses);
    };
  }, []);

  const mergedCategoryOptions = useMemo(
    () =>
      Array.from(
        new Map(
          [
            ...DEFAULT_VIDEO_CATEGORIES,
            ...availableCategories,
            ...liveCourseCategories,
          ]
            .map((c) => c.trim())
            .filter(Boolean)
            .map((c) => [c.toLowerCase(), c])
        ).values()
      ),
    [availableCategories, liveCourseCategories]
  );

  useEffect(() => {
    if (!open) {
      activeSessionKeyRef.current = null;
      return;
    }
    const sessionKey = editingItem ? `edit:${editingItem.id}` : 'create';
    if (activeSessionKeyRef.current === sessionKey) {
      return;
    }
    activeSessionKeyRef.current = sessionKey;

    const initial = buildInitialValues(
      editingItem,
      defaultDisplayOrder,
      existingCodes
    );
    setValues(initial);
    setSourceMode(
      editingItem?.videoType === 'SERVER_FILE' ? 'upload' : 'url'
    );
    setActiveTab('identity');
    const matchesCatalog =
      initial.category.trim() === '' ||
      mergedCategoryOptions.some(
        (cat) => cat.toLowerCase() === initial.category.trim().toLowerCase()
      );
    setCustomCategoryMode(!matchesCatalog);
    setDurationText(
      editingItem?.durationFormatted ??
        (editingItem?.durationSecs ? String(editingItem.durationSecs) : '')
    );
    setTagInput('');
    setErrors({});
    setFeaturedLimitWarning(false);
    setDetectedType(editingItem?.videoType ?? 'YOUTUBE');
    setDetectedEmbedUrl(editingItem?.embedUrl ?? '');
    setAutoYoutubeThumb(
      editingItem?.videoType === 'YOUTUBE' ? editingItem.thumbnailUrl : ''
    );
    setInspectError(null);
    setVideoUploadProgress(null);
    setVideoUploadError(null);
    if (localPreviewBlobUrl) {
      URL.revokeObjectURL(localPreviewBlobUrl);
      setLocalPreviewBlobUrl(null);
    }

    if (!editingItem) {
      let active = true;
      void videosAdminService
        .getNextCode()
        .then((code) => {
          if (active && code) {
            setValues((prev) => ({ ...prev, videoCode: code }));
          }
        })
        .catch(() => {
          // fallback already set
        });
      return () => {
        active = false;
      };
    }
  }, [
    open,
    editingItem,
    defaultDisplayOrder,
    existingCodes,
    mergedCategoryOptions,
    localPreviewBlobUrl,
  ]);

  // Debounced URL inspection via backend VideoUrlUtils when admin pastes external URL
  useEffect(() => {
    if (!open || sourceMode !== 'url') return;
    const rawUrl = values.originalUrl.trim();
    if (!rawUrl || !/^https?:\/\/.+/i.test(rawUrl)) {
      setInspectError(null);
      if (!rawUrl) {
        setDetectedEmbedUrl('');
        setAutoYoutubeThumb('');
      }
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setInspectingUrl(true);
      setInspectError(null);
      void videosAdminService
        .inspectUrl(rawUrl, controller.signal)
        .then((info) => {
          if (controller.signal.aborted) return;
          setDetectedType(info.videoType);
          setDetectedEmbedUrl(info.embedUrl);
          setAutoYoutubeThumb(info.thumbnailUrl);
          setInspectError(null);
          setValues((prev) => {
            const isAutoOrEmptyThumb =
              !prev.thumbnailUrl.trim() ||
              prev.thumbnailUrl.includes('img.youtube.com/vi/');
            const nextThumb =
              info.thumbnailUrl && isAutoOrEmptyThumb
                ? info.thumbnailUrl
                : prev.thumbnailUrl;
            const nextDownloadable =
              info.videoType === 'YOUTUBE' || info.videoType === 'GOOGLE_DRIVE'
                ? false
                : prev.downloadable;
            return {
              ...prev,
              thumbnailUrl: nextThumb,
              downloadable: nextDownloadable,
            };
          });
          setInspectingUrl(false);
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (!controller.signal.aborted) {
            setInspectError(
              err instanceof Error ? err.message : 'Unable to verify video URL.'
            );
            setDetectedEmbedUrl('');
            setInspectingUrl(false);
          }
        });
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, sourceMode, values.originalUrl]);

  const updateField = <K extends keyof VideoFormPayload>(
    field: K,
    val: VideoFormPayload[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleDurationChange = (raw: string) => {
    setDurationText(raw);
    const parsed = parseVideoDurationInput(raw);
    updateField('durationSecs', parsed.seconds);
    setErrors((prev) => ({ ...prev, durationSecs: parsed.error }));
  };

  const handleAddTag = () => {
    const cleaned = tagInput.trim().slice(0, VIDEO_FIELD_LIMITS.tagMaxChars);
    if (!cleaned || values.tags.length >= VIDEO_FIELD_LIMITS.maxTags) return;
    if (values.tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setTagInput('');
      return;
    }
    updateField('tags', [...values.tags, cleaned]);
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    updateField(
      'tags',
      values.tags.filter((t) => t !== tagToRemove)
    );
  };

  const handleSelectVideoFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size <= 0) {
      setVideoUploadError('Selected video file is empty (0 bytes).');
      return;
    }
    if (file.size > MAX_DOCUMENT_UPLOAD_BYTES) {
      setVideoUploadError(
        `"${file.name}" (${formatFileSize(file.size)}) exceeds the 50 MB server limit. For large videos (100 MB–1 GB+), upload to YouTube (Unlisted) or Google Drive and switch to External URL.`
      );
      return;
    }
    const check = validateUploadFile(
      file,
      ALLOWED_VIDEO_EXTS,
      MAX_DOCUMENT_UPLOAD_BYTES
    );
    if (!check.valid) {
      setVideoUploadError(
        check.error ?? 'Video uploads support MP4, WebM, OGG, or M4V files.'
      );
      return;
    }

    setVideoUploadError(null);
    setVideoUploadProgress(1);

    try {
      const uploaded = await videosAdminService.uploadVideo(file, (pct) =>
        setVideoUploadProgress(pct)
      );
      if (localPreviewBlobUrl) {
        URL.revokeObjectURL(localPreviewBlobUrl);
      }
      const nextBlob = URL.createObjectURL(file);
      setLocalPreviewBlobUrl(nextBlob);
      setDetectedType('SERVER_FILE');
      setDetectedEmbedUrl('');

      setValues((prev) => ({
        ...prev,
        storedFilePath: uploaded.storedPath,
        filePath: uploaded.storedPath,
        fileName: uploaded.fileName,
        mimeType: uploaded.mimeType,
        fileSizeBytes: uploaded.sizeBytes,
        originalUrl: '',
        removeFile: false,
      }));
      setErrors((prev) => ({
        ...prev,
        storedFilePath: undefined,
        originalUrl: undefined,
      }));
      window.setTimeout(() => setVideoUploadProgress(null), 350);
    } catch (err) {
      setVideoUploadError(
        err instanceof Error ? err.message : 'Unable to upload video file.'
      );
      setVideoUploadProgress(null);
    }
  };

  const handleSwitchSourceMode = (mode: 'url' | 'upload') => {
    setSourceMode(mode);
    setErrors((prev) => ({
      ...prev,
      originalUrl: undefined,
      storedFilePath: undefined,
    }));
    if (mode === 'upload') {
      setDetectedType('SERVER_FILE');
    } else if (values.originalUrl.trim()) {
      setDetectedType(editingItem?.videoType ?? 'YOUTUBE');
    }
  };

  const handleSubmitWithStatus = async (
    targetStatus: VideoStatus,
    e?: FormEvent
  ) => {
    e?.preventDefault();
    if (submitting || videoUploadProgress !== null) return;

    const parsedDuration = parseVideoDurationInput(durationText);
    const keepingExistingServerFile =
      sourceMode === 'upload' &&
      editingItem?.hasFile &&
      values.filePath === 'existing';

    const payload: VideoFormPayload = {
      ...values,
      durationSecs: parsedDuration.seconds,
      status: targetStatus,
      originalUrl: sourceMode === 'url' ? values.originalUrl.trim() : '',
      storedFilePath:
        sourceMode === 'upload' && !keepingExistingServerFile
          ? values.storedFilePath?.trim()
          : undefined,
      filePath:
        sourceMode === 'upload' && !keepingExistingServerFile
          ? values.filePath?.trim()
          : undefined,
      removeFile: sourceMode === 'url' && Boolean(editingItem?.hasFile),
      publishedAt:
        values.publishedAt && values.publishedAt.trim()
          ? values.publishedAt.trim()
          : null,
    };

    const nextErrors = validateVideoForm(payload, sourceMode);
    if (keepingExistingServerFile) {
      delete nextErrors.storedFilePath;
    }
    if (parsedDuration.error) {
      nextErrors.durationSecs = parsedDuration.error;
    }
    if (sourceMode === 'url' && inspectError) {
      nextErrors.originalUrl = inspectError;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (
        nextErrors.title ||
        nextErrors.category ||
        nextErrors.description ||
        nextErrors.durationSecs ||
        nextErrors.displayOrder
      ) {
        setActiveTab('identity');
      } else {
        setActiveTab('source');
      }
      return;
    }

    if (payload.featured && isMaxFeaturedReached) {
      setFeaturedLimitWarning(true);
      setActiveTab('source');
      return;
    }

    await onSubmit(payload);
  };

  const hasIdentityErrors = Boolean(
    errors.title ||
      errors.category ||
      errors.description ||
      errors.durationSecs ||
      errors.displayOrder
  );
  const hasSourceErrors = Boolean(errors.originalUrl || errors.storedFilePath);

  const tabs: Array<{
    id: VideoFormTabId;
    stepNum: number;
    label: string;
    icon: typeof FileText;
    hasError: boolean;
  }> = [
    {
      id: 'identity',
      stepNum: 1,
      label: 'Identity & Metadata',
      icon: FileText,
      hasError: hasIdentityErrors,
    },
    {
      id: 'source',
      stepNum: 2,
      label: 'Video Source, Thumbnail & Publish',
      icon: Film,
      hasError: hasSourceErrors,
    },
  ];

  const currentTabIndex = tabs.findIndex((t) => t.id === activeTab);
  const selectClass =
    'mt-1 h-[40px] w-full min-w-0 appearance-none rounded-lg border border-[#CBD5E1] bg-white py-1.5 pr-8 pl-3 text-[13px] font-medium text-[#0F172A] transition-colors focus:border-[#145BFF] focus:ring-1 focus:ring-[#145BFF] focus:outline-none';

  const supportsDownloadToggle =
    sourceMode === 'upload' || detectedType === 'DIRECT_URL';

  const previewStreamOrBlob =
    sourceMode === 'upload'
      ? localPreviewBlobUrl ||
        (editingItem?.hasFile ? editingItem.fileStreamUrl : '')
      : '';

  const formattedDurationPreview = formatDurationSecs(values.durationSecs);

  return (
    <MobileModalShell
      open={open}
      fullScreen
      title={editingItem ? 'Edit Video' : 'Add Video'}
      subtitle="Attach YouTube / Google Drive links (unlimited size) or upload video clips (<= 50 MB) to publish on /videos and Homepage carousel."
      titleId="video-form-modal-title"
      busy={submitting || videoUploadProgress !== null}
      onClose={onClose}
      asForm
      onFormSubmit={(e) => void handleSubmitWithStatus(values.status, e)}
      footer={
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {currentTabIndex > 0 && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setActiveTab(tabs[currentTabIndex - 1].id)}
                className="inline-flex h-[40px] items-center justify-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-[13px] font-semibold text-[#0F172A] shadow-xs hover:bg-[#F8FAFC] disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4 text-[#475569]" />
                <span>Previous</span>
              </button>
            )}
            {currentTabIndex < tabs.length - 1 && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => setActiveTab(tabs[currentTabIndex + 1].id)}
                className="inline-flex h-[40px] items-center justify-center gap-1 rounded-lg border border-[#145BFF]/30 bg-[#EFF6FF] px-4 text-[13px] font-semibold text-[#145BFF] shadow-xs hover:bg-[#DBEAFE] disabled:opacity-50"
              >
                <span>Next: Video &amp; Publish</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onPreviewDraft(
                  values,
                  sourceMode === 'upload' ? 'SERVER_FILE' : detectedType,
                  detectedEmbedUrl,
                  previewStreamOrBlob
                )
              }
              className="inline-flex h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-[13px] font-semibold text-[#0F172A] shadow-xs hover:bg-[#F8FAFC]"
            >
              <Eye className="h-4 w-4 text-[#145BFF]" />
              <span>Preview</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-[40px] w-full min-w-0 rounded-lg border border-[#CBD5E1] bg-white px-4 text-[13px] font-semibold text-[#475569] shadow-xs transition-colors hover:bg-[#F8FAFC] disabled:opacity-50 sm:w-auto"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || videoUploadProgress !== null}
              onClick={() => void handleSubmitWithStatus('Draft')}
              className="h-[40px] w-full min-w-0 rounded-lg border border-[#145BFF] bg-white px-4 text-[13px] font-semibold text-[#145BFF] shadow-xs transition-colors hover:bg-[#EFF6FF] disabled:opacity-50 sm:w-auto whitespace-nowrap"
            >
              {submitting ? 'Saving…' : 'Save Draft'}
            </button>
            <button
              type="button"
              disabled={submitting || videoUploadProgress !== null}
              onClick={() => void handleSubmitWithStatus('Published')}
              className="col-span-2 h-[40px] w-full min-w-0 rounded-lg bg-[#145BFF] px-5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#0F4AD6] disabled:opacity-50 sm:col-span-1 sm:w-auto whitespace-nowrap"
            >
              {submitting
                ? 'Saving…'
                : editingItem
                  ? 'Save & Publish'
                  : 'Publish Video'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="Video editor sections"
          className="grid grid-cols-1 gap-2 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 sm:grid-cols-2"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#145BFF] text-white shadow-xs'
                    : 'bg-white text-[#334155] hover:bg-[#EFF6FF] hover:text-[#145BFF]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {tab.stepNum}. {tab.label}
                  </span>
                </span>
                {tab.hasError && (
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      isActive ? 'bg-[#FECACA]' : 'bg-[#DC2626]'
                    }`}
                    title="Needs attention"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: IDENTITY & METADATA */}
        {activeTab === 'identity' && (
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs sm:p-5">
            <h3 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Video Title, Custom Category, Duration &amp; Description
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
                <div className="md:col-span-6">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="vid-title"
                      className="block text-[12.5px] font-semibold text-[#334155]"
                    >
                      Video Title <span className="text-[#DC2626]">*</span>
                    </label>
                    <span
                      className={`text-[11px] tabular-nums ${getCounterTone(
                        countWords(values.title),
                        VIDEO_FIELD_LIMITS.titleMaxWords
                      )}`}
                    >
                      {countWords(values.title)}/
                      {VIDEO_FIELD_LIMITS.titleMaxWords} words
                    </span>
                  </div>
                  <input
                    id="vid-title"
                    type="text"
                    required
                    maxLength={VIDEO_FIELD_LIMITS.titleMaxChars}
                    value={values.title}
                    onChange={(e) =>
                      updateField(
                        'title',
                        clampToMaxWords(
                          e.target.value,
                          VIDEO_FIELD_LIMITS.titleMaxWords
                        )
                      )
                    }
                    placeholder="Enter a clear, descriptive video title…"
                    className={`mt-1 h-[40px] w-full rounded-lg border bg-white px-3 text-[13px] text-[#0F172A] focus:ring-1 focus:ring-[#145BFF] focus:outline-none ${
                      errors.title
                        ? 'border-[#DC2626]'
                        : 'border-[#CBD5E1] focus:border-[#145BFF]'
                    }`}
                  />
                  {errors.title && (
                    <p className="mt-1 text-xs font-medium text-[#DC2626]">
                      {errors.title}
                    </p>
                  )}
                </div>

                <div className="md:col-span-3">
                  <label
                    htmlFor="vid-code"
                    className="block text-[12.5px] font-semibold text-[#334155]"
                  >
                    Video Code
                  </label>
                  <input
                    id="vid-code"
                    type="text"
                    readOnly
                    aria-readonly="true"
                    value={values.videoCode}
                    className="mt-1 h-[40px] w-full cursor-not-allowed rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 font-mono text-[13px] font-semibold text-[#475569] focus:outline-none"
                  />
                </div>

                <div className="md:col-span-3">
                  <label
                    htmlFor="vid-order"
                    className="block text-[12.5px] font-semibold text-[#334155]"
                  >
                    Display Order <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="vid-order"
                    type="number"
                    min={1}
                    max={9999}
                    value={values.displayOrder}
                    onChange={(e) =>
                      updateField(
                        'displayOrder',
                        Math.min(9999, Math.max(0, Number(e.target.value) || 0))
                      )
                    }
                    className={`mt-1 h-[40px] w-full rounded-lg border bg-white px-3 text-[13px] text-[#0F172A] tabular-nums focus:outline-none ${
                      errors.displayOrder
                        ? 'border-[#DC2626]'
                        : 'border-[#CBD5E1] focus:border-[#145BFF]'
                    }`}
                  />
                  {errors.displayOrder && (
                    <p className="mt-1 text-xs font-medium text-[#DC2626]">
                      {errors.displayOrder}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <label
                    htmlFor="vid-category-select"
                    className="block text-[12.5px] font-semibold text-[#334155]"
                  >
                    Category <span className="text-[#DC2626]">*</span>
                  </label>
                  {(() => {
                    const matched = mergedCategoryOptions.find(
                      (c) =>
                        c.toLowerCase() === values.category.trim().toLowerCase()
                    );
                    const selectValue = customCategoryMode
                      ? '__custom__'
                      : matched ?? (values.category.trim() ? '__custom__' : '');
                    return (
                      <>
                        <div className="relative">
                          <select
                            id="vid-category-select"
                            value={selectValue}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              if (nextVal === '__custom__') {
                                setCustomCategoryMode(true);
                                if (matched) {
                                  updateField('category', '');
                                }
                              } else {
                                setCustomCategoryMode(false);
                                updateField('category', nextVal);
                              }
                            }}
                            className={`${selectClass} ${
                              errors.category ? 'border-[#DC2626]' : ''
                            }`}
                          >
                            <option value="" disabled>
                              Select category…
                            </option>
                            {mergedCategoryOptions.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                            <option value="__custom__">
                              + Custom Category (Type any name)
                            </option>
                          </select>
                          <ChevronRight
                            className="pointer-events-none absolute top-1/2 right-2.5 mt-0.5 h-3.5 w-3.5 -translate-y-1/2 rotate-90 text-[#64748B]"
                            aria-hidden="true"
                          />
                        </div>
                        {(customCategoryMode ||
                          selectValue === '__custom__') && (
                          <input
                            id="vid-category-custom"
                            type="text"
                            maxLength={VIDEO_FIELD_LIMITS.categoryMaxChars}
                            value={values.category}
                            onChange={(e) =>
                              updateField('category', e.target.value)
                            }
                            placeholder="Type any category (e.g., Firewall Labs, Cloud Demo)"
                            className={`mt-2 h-[40px] w-full rounded-lg border bg-white px-3 text-[13px] text-[#0F172A] focus:ring-1 focus:ring-[#145BFF] focus:outline-none ${
                              errors.category
                                ? 'border-[#DC2626]'
                                : 'border-[#CBD5E1] focus:border-[#145BFF]'
                            }`}
                          />
                        )}
                      </>
                    );
                  })()}
                  {errors.category && (
                    <p className="mt-1 text-xs font-medium text-[#DC2626]">
                      {errors.category}
                    </p>
                  )}
                </div>

                <div className="lg:col-span-4">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="vid-duration"
                      className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#334155]"
                    >
                      <Clock className="h-3.5 w-3.5 text-[#145BFF]" />
                      <span>Duration (Optional)</span>
                    </label>
                    {formattedDurationPreview && (
                      <span className="text-[11px] font-semibold text-[#145BFF] tabular-nums">
                        {formattedDurationPreview}
                      </span>
                    )}
                  </div>
                  <input
                    id="vid-duration"
                    type="text"
                    maxLength={20}
                    value={durationText}
                    onChange={(e) => handleDurationChange(e.target.value)}
                    placeholder="e.g. 12:30, 1:05:00, or 15m"
                    className={`mt-1 h-[40px] w-full rounded-lg border bg-white px-3 text-[13px] text-[#0F172A] tabular-nums focus:ring-1 focus:ring-[#145BFF] focus:outline-none ${
                      errors.durationSecs
                        ? 'border-[#DC2626]'
                        : 'border-[#CBD5E1] focus:border-[#145BFF]'
                    }`}
                  />
                  {errors.durationSecs && (
                    <p className="mt-1 text-xs font-medium text-[#DC2626]">
                      {errors.durationSecs}
                    </p>
                  )}
                </div>

                <div className="lg:col-span-3">
                  <label
                    htmlFor="vid-published-at"
                    className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#334155]"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#145BFF]" />
                    <span>Publish Date</span>
                  </label>
                  <input
                    id="vid-published-at"
                    type="date"
                    value={values.publishedAt ?? ''}
                    onChange={(e) => updateField('publishedAt', e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#0F172A] focus:border-[#145BFF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="vid-description"
                    className="block text-[12.5px] font-semibold text-[#334155]"
                  >
                    Video Description{' '}
                    <span className="font-normal text-[#64748B]">
                      (Optional)
                    </span>
                  </label>
                  <span
                    className={`text-[11px] tabular-nums ${getCounterTone(
                      countWords(values.description),
                      VIDEO_FIELD_LIMITS.descriptionMaxWords
                    )}`}
                  >
                    {countWords(values.description)}/
                    {VIDEO_FIELD_LIMITS.descriptionMaxWords} words
                  </span>
                </div>
                <textarea
                  id="vid-description"
                  rows={3}
                  maxLength={VIDEO_FIELD_LIMITS.descriptionMaxChars}
                  value={values.description}
                  onChange={(e) =>
                    updateField(
                      'description',
                      clampToMaxWords(
                        e.target.value,
                        VIDEO_FIELD_LIMITS.descriptionMaxWords
                      )
                    )
                  }
                  placeholder="Add a short description, key highlights, or notes for this video…"
                  className={`mt-1 w-full rounded-lg border bg-white p-3 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:ring-1 focus:ring-[#145BFF] focus:outline-none ${
                    errors.description
                      ? 'border-[#DC2626]'
                      : 'border-[#CBD5E1] focus:border-[#145BFF]'
                  }`}
                />
                {errors.description && (
                  <p className="mt-1 text-xs font-medium text-[#DC2626]">
                    {errors.description}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="vid-tag-input"
                  className="block text-[12.5px] font-semibold text-[#334155]"
                >
                  Tags ({values.tags.length}/{VIDEO_FIELD_LIMITS.maxTags})
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    id="vid-tag-input"
                    type="text"
                    maxLength={VIDEO_FIELD_LIMITS.tagMaxChars}
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder="Type tag (e.g., CCNA, RHEL9, BGP) and press Enter…"
                    className="h-[40px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-[13px] text-[#0F172A] focus:border-[#145BFF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="inline-flex h-[40px] shrink-0 items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#0B1736] hover:bg-[#F8FAFC]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#145BFF]" />
                    <span>Add</span>
                  </button>
                </div>
                {values.tags.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {values.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="inline-flex h-[28px] items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 text-xs font-medium text-[#334155] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      >
                        <span>{tag}</span>
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: VIDEO SOURCE, THUMBNAIL & PUBLISH */}
        {activeTab === 'source' && (
          <section className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs sm:p-5">
            {/* Storage Recommendation Banner */}
            <div className="flex items-start gap-2.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-xs text-[#1E3A8A]">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#145BFF]"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  Storage Guide (30 GB EC2 Server):
                </p>
                <p className="mt-0.5 text-[#1E40AF]">
                  For larger videos (<strong>100 MB – 1 GB+</strong>), upload
                  to <strong>YouTube (Unlisted)</strong> or{' '}
                  <strong>Google Drive</strong> and paste the URL — it plays
                  inside our video modal using{' '}
                  <strong>zero server disk</strong>. Use Server Upload only for
                  smaller clips <strong>≤ 50 MB</strong>.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Left 7 cols: Source + Live Player Preview */}
              <div className="space-y-4 lg:col-span-7">
                <div>
                  <span className="block text-[12.5px] font-semibold text-[#334155]">
                    Video Source <span className="text-[#DC2626]">*</span>
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSwitchSourceMode('url')}
                      className={`flex h-[42px] items-center justify-center gap-2 rounded-xl border text-xs sm:text-[13px] font-semibold transition-colors ${
                        sourceMode === 'url'
                          ? 'border-[#145BFF] bg-[#EFF6FF] text-[#145BFF]'
                          : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <Link2 className="h-4 w-4 shrink-0" />
                      <span>External URL (YouTube / Drive)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchSourceMode('upload')}
                      className={`flex h-[42px] items-center justify-center gap-2 rounded-xl border text-xs sm:text-[13px] font-semibold transition-colors ${
                        sourceMode === 'upload'
                          ? 'border-[#145BFF] bg-[#EFF6FF] text-[#145BFF]'
                          : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <HardDrive className="h-4 w-4 shrink-0" />
                      <span>Upload Clip (≤ 50 MB)</span>
                    </button>
                  </div>
                </div>

                {sourceMode === 'url' ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="vid-original-url"
                        className="block text-[12.5px] font-semibold text-[#334155]"
                      >
                        YouTube, Google Drive, or Direct MP4 URL *
                      </label>
                      {inspectingUrl ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#145BFF]">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Detecting source…
                        </span>
                      ) : values.originalUrl.trim() && !inspectError ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          {getVideoTypeLabel(detectedType)}
                        </span>
                      ) : null}
                    </div>
                    <input
                      id="vid-original-url"
                      type="url"
                      value={values.originalUrl}
                      onChange={(e) =>
                        updateField('originalUrl', e.target.value)
                      }
                      placeholder="https://www.youtube.com/watch?v=... or https://drive.google.com/file/d/.../view"
                      className={`h-[42px] w-full rounded-xl border bg-white px-3 font-mono text-[12.5px] text-[#0F172A] focus:ring-1 focus:ring-[#145BFF] focus:outline-none ${
                        errors.originalUrl || inspectError
                          ? 'border-[#DC2626]'
                          : 'border-[#CBD5E1] focus:border-[#145BFF]'
                      }`}
                    />
                    {(errors.originalUrl || inspectError) && (
                      <p className="text-xs font-medium text-[#DC2626]">
                        {errors.originalUrl || inspectError}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/mp4,video/webm,video/ogg,.mp4,.webm,.ogg,.m4v"
                      className="sr-only"
                      onChange={(e) => {
                        void handleSelectVideoFile(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />

                    {videoUploadError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs font-medium text-[#B91C1C]"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{videoUploadError}</span>
                      </div>
                    )}

                    {values.fileName || values.storedFilePath ? (
                      <div className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#0B1736]">
                            {values.fileName || 'Uploaded video clip'}
                          </p>
                          <p className="text-xs text-[#64748B] tabular-nums">
                            {values.fileSizeBytes
                              ? formatFileSize(values.fileSizeBytes)
                              : 'Stored on server'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => videoInputRef.current?.click()}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0B1736] hover:bg-[#F5F7FC]"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>Replace Clip</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setValues((prev) => ({
                                ...prev,
                                storedFilePath: '',
                                filePath: '',
                                fileName: '',
                                fileSizeBytes: null,
                                mimeType: '',
                                removeFile: true,
                              }));
                              if (localPreviewBlobUrl) {
                                URL.revokeObjectURL(localPreviewBlobUrl);
                                setLocalPreviewBlobUrl(null);
                              }
                            }}
                            aria-label="Remove uploaded video"
                            className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => videoInputRef.current?.click()}
                        className="flex min-h-[110px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F5F7FC] px-4 py-4 text-center transition-colors hover:border-[#145BFF] hover:bg-[#EFF6FF]/60"
                      >
                        <Upload className="h-5 w-5 text-[#145BFF]" />
                        <p className="text-[13px] font-semibold text-[#0F172A]">
                          Choose MP4, WebM, or OGG Video Clip
                        </p>
                        <p className="text-xs text-[#64748B]">
                          Maximum 50 MB · Stored securely in uploads/videos/
                        </p>
                      </button>
                    )}

                    {videoUploadProgress !== null && (
                      <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#145BFF]">
                          <span>Uploading video to server…</span>
                          <span className="tabular-nums">
                            {videoUploadProgress}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
                          <div
                            className="h-full rounded-full bg-[#145BFF] transition-all duration-150"
                            style={{ width: `${videoUploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {errors.storedFilePath && (
                      <p className="text-xs font-medium text-[#DC2626]">
                        {errors.storedFilePath}
                      </p>
                    )}
                  </div>
                )}

                {/* Live Embedded Frame / Video Player Preview */}
                <div className="space-y-1.5">
                  <span className="block text-[12px] font-semibold text-[#64748B]">
                    Live Frame / Player Preview
                  </span>
                  <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
                    <VideoPlayerSurface
                      videoId={editingItem?.id}
                      videoType={
                        sourceMode === 'upload' ? 'SERVER_FILE' : detectedType
                      }
                      embedUrl={detectedEmbedUrl}
                      originalUrl={values.originalUrl}
                      fileStreamUrl={previewStreamOrBlob}
                      thumbnailUrl={values.thumbnailUrl}
                      title={values.title || 'Video preview'}
                      downloadable={values.downloadable}
                      isAdminPreview={
                        sourceMode === 'upload' &&
                        Boolean(editingItem?.hasFile) &&
                        !localPreviewBlobUrl
                      }
                      showFullscreenButton
                    />
                  </div>
                </div>
              </div>

              {/* Right 5 cols: Thumbnail (max 10 MB) + Visibility + Download Policy + Feature on Home */}
              <div className="space-y-4 lg:col-span-5">
                <div className="space-y-2">
                  <ImageUploadZone
                    label="Video Thumbnail (Optional — max 10 MB)"
                    helperText="JPG, PNG, or WebP · Max 10 MB · Recommended 16:9 (1280×720 px) · Auto-fetched for YouTube if blank"
                    guideId="video-thumbnails"
                    uploadFolder="video-thumbnails"
                    maxBytes={MAX_VIDEO_THUMBNAIL_BYTES}
                    valueUrl={values.thumbnailUrl}
                    fileName={values.thumbnailName}
                    onChange={(url, name) => {
                      updateField('thumbnailUrl', url);
                      updateField('thumbnailName', name);
                    }}
                    onRemove={() => {
                      updateField('thumbnailUrl', '');
                      updateField('thumbnailName', '');
                    }}
                  />
                  {autoYoutubeThumb &&
                    values.thumbnailUrl !== autoYoutubeThumb && (
                      <button
                        type="button"
                        onClick={() => {
                          updateField('thumbnailUrl', autoYoutubeThumb);
                          updateField('thumbnailName', 'youtube-hqdefault.jpg');
                        }}
                        className="text-xs font-semibold text-[#145BFF] hover:underline"
                      >
                        Reset to YouTube Auto-Thumbnail
                      </button>
                    )}
                </div>

                <div>
                  <label
                    htmlFor="vid-status"
                    className="block text-[12.5px] font-semibold text-[#334155]"
                  >
                    Publish Status
                  </label>
                  <div className="relative">
                    <select
                      id="vid-status"
                      value={values.status}
                      onChange={(e) =>
                        updateField('status', e.target.value as VideoStatus)
                      }
                      className={selectClass}
                    >
                      <option value="Published">Published (Visible Live)</option>
                      <option value="Draft">Draft (Admin Only)</option>
                    </select>
                    <ChevronRight
                      className="pointer-events-none absolute top-1/2 right-2.5 mt-0.5 h-3.5 w-3.5 -translate-y-1/2 rotate-90 text-[#64748B]"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Preview-Only vs Download Policy */}
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {values.downloadable && supportsDownloadToggle ? (
                        <Download className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Lock className="h-4 w-4 text-[#145BFF]" />
                      )}
                      <span className="text-[13px] font-semibold text-[#0B1736]">
                        Public Access Policy
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      aria-label="Allow public video download"
                      disabled={!supportsDownloadToggle}
                      checked={
                        supportsDownloadToggle ? values.downloadable : false
                      }
                      onChange={(e) =>
                        updateField('downloadable', e.target.checked)
                      }
                      className="h-4 w-4 accent-[#145BFF] disabled:cursor-not-allowed disabled:opacity-45"
                    />
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-[#64748B]">
                    {supportsDownloadToggle
                      ? values.downloadable
                        ? 'Download button enabled for visitors alongside video playback.'
                        : 'Preview Only — visitors can watch in the modal player; download button is hidden.'
                      : 'External YouTube & Google Drive embeds are always Preview-Only inside the video frame.'}
                  </p>
                </div>

                {/* Feature on Homepage (Max 10) */}
                <div className="space-y-2">
                  <label
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-[#F8FAFC] p-3.5 transition-colors ${
                      featuredLimitWarning
                        ? 'border-amber-500 ring-1 ring-amber-400'
                        : isMaxFeaturedReached && !values.featured
                          ? 'cursor-not-allowed border-[#E2E8F0] opacity-75'
                          : 'cursor-pointer border-[#E2E8F0] hover:border-[#145BFF]/40'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#145BFF]" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-semibold text-[#0B1736]">
                            Feature on Homepage
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                              isMaxFeaturedReached
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-[#EFF6FF] text-[#145BFF]'
                            }`}
                          >
                            {selectedFeaturedTotal}/
                            {VIDEO_FIELD_LIMITS.maxFeaturedHomepage}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                          Featured videos appear in the Homepage Videos carousel
                          (max {VIDEO_FIELD_LIMITS.maxFeaturedHomepage}).
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={values.featured}
                      disabled={isMaxFeaturedReached && !values.featured}
                      onChange={(e) => {
                        const nextChecked = e.target.checked;
                        if (nextChecked && isMaxFeaturedReached) {
                          setFeaturedLimitWarning(true);
                          return;
                        }
                        setFeaturedLimitWarning(false);
                        updateField('featured', nextChecked);
                      }}
                      className="h-4.5 w-4.5 accent-[#145BFF] disabled:cursor-not-allowed"
                    />
                  </label>

                  {(isMaxFeaturedReached || featuredLimitWarning) && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
                    >
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                        aria-hidden="true"
                      />
                      <span>
                        Maximum {VIDEO_FIELD_LIMITS.maxFeaturedHomepage}{' '}
                        <strong>Feature on Homepage</strong> videos reached (
                        {otherFeaturedCount}/
                        {VIDEO_FIELD_LIMITS.maxFeaturedHomepage}). Unfeature an
                        existing featured video first.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </MobileModalShell>
  );
}
