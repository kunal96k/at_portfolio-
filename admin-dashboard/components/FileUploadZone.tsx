import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  FileText,
  Image as ImageIcon,
  Info,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import {
  resolveResourceUrl,
  uploadProjectFileBackend,
} from '../../src/services/resourcesService';
import {
  analyzeImageDimensions,
  resolveImageGuidePreset,
  type ImageDimensionCheckResult,
  type ImageGuidePresetId,
  type ImageUploadGuidePreset,
} from '../constants/imageUploadGuides';
import {
  formatFileSize,
  MAX_DOCUMENT_UPLOAD_BYTES,
  MAX_UPLOAD_BYTES,
  validateUploadFile,
} from '../utils/adminLogic';

const ALLOWED_IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const ALLOWED_DOC_EXTS = [
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.txt',
  '.md',
  '.zip',
  '.pkt',
];

/**
 * Collapsible Visual Dimension Guide + Sample Aspect Frame + Copyable AI Prompt
 * tailored to ChatGPT, Gemini, and Canva for exact non-overflowing card banners.
 */
export function ModuleMediaGuidePanel({
  guide,
  defaultOpen = false,
}: {
  guide: ImageUploadGuidePreset;
  defaultOpen?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleCopyPrompt = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(guide.aiPromptTemplate);
        setCopiedPrompt(true);
        window.setTimeout(() => setCopiedPrompt(false), 1800);
      }
    } catch {
      // Clipboard blocked in non-secure context
    }
  };

  return (
    <div className="rounded-xl border border-[#DBEAFE] bg-[#F8FAFF] text-xs text-[#1E3A8A]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left font-semibold text-[#1E40AF] hover:bg-[#EFF6FF] rounded-xl transition-colors"
      >
        <span className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#145BFF]" />
          <span>
            Size Guide &amp; AI Generator Prompt ({guide.aspectRatioLabel} ·{' '}
            {guide.recommendedDimensions})
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-[#DBEAFE] px-3 py-3 text-[11.5px] text-[#334155]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-center">
            {/* Visual Wireframe Sample Frame */}
            <div className="sm:col-span-5">
              <div className="flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white p-2.5">
                {guide.isCircularAvatar ? (
                  <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#145BFF]/50 bg-[#EFF6FF] text-center">
                    <div className="flex h-[74%] w-[74%] items-center justify-center rounded-full border border-dashed border-[#145BFF] p-1 text-[9.5px] font-semibold leading-tight text-[#1E40AF]">
                      Face Centered (15% Headroom)
                    </div>
                  </div>
                ) : (
                  <div
                    className={`relative w-full max-w-[190px] overflow-hidden rounded-md border-2 border-[#145BFF]/50 bg-[#EFF6FF] ${guide.previewAspectClass}`}
                  >
                    <div className="absolute inset-[10%] flex flex-col items-center justify-center rounded border border-dashed border-[#145BFF] bg-white/75 p-1 text-center">
                      <span className="text-[9.5px] font-bold text-[#0B1736]">
                        {guide.aspectRatioLabel}
                      </span>
                      <span className="text-[9px] text-[#1E40AF]">
                        Safe Zone (Keep Text Inside)
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <p className="mt-1 text-center text-[10.5px] font-medium text-[#64748B]">
                {guide.sampleLayoutLabel}
              </p>
            </div>

            {/* Key Specifications */}
            <div className="space-y-1.5 sm:col-span-7">
              <p>
                <strong className="text-[#0B1736]">Dimensions:</strong>{' '}
                {guide.recommendedDimensions}
              </p>
              <p>
                <strong className="text-[#0B1736]">Aspect Ratio:</strong>{' '}
                {guide.aspectRatioLabel} ·{' '}
                <strong className="text-[#0B1736]">Max Size:</strong>{' '}
                {guide.maxFileSizeMb} MB
              </p>
              <p>
                <strong className="text-[#0B1736]">Displayed In:</strong>{' '}
                {guide.whereShown}
              </p>
              <p className="rounded-lg bg-white px-2.5 py-1.5 text-[#1E3A8A] border border-[#E2E8F0]">
                <strong>Safe-Zone Rule:</strong> {guide.safeZoneNote}
              </p>
            </div>
          </div>

          {/* Copyable Prompt for ChatGPT / Gemini / Canva */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-semibold text-[#0B1736]">
                Ready AI Prompt (ChatGPT / Gemini / Canva):
              </span>
              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 text-[11px] font-semibold text-[#145BFF] hover:bg-[#EFF6FF]"
              >
                {copiedPrompt ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy Prompt</span>
                  </>
                )}
              </button>
            </div>
            <p className="select-all rounded border border-[#F1F5F9] bg-[#F8FAFC] p-2 font-mono text-[10.5px] leading-relaxed text-[#334155]">
              {guide.aiPromptTemplate}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

interface ImageUploadZoneProps {
  label: string;
  helperText?: string;
  valueUrl: string;
  fileName?: string;
  maxBytes?: number;
  guideId?: ImageGuidePresetId;
  uploadFolder?:
  | 'courses'
  | 'batches'
  | 'blogs'
  | 'gallery'
  | 'media'
  | 'testimonials'
  | 'video-thumbnails';
  onChange: (url: string, fileName: string) => void;
  onRemove?: () => void;
}

export function ImageUploadZone({
  label,
  helperText,
  valueUrl,
  fileName,
  maxBytes = MAX_UPLOAD_BYTES,
  guideId,
  uploadFolder = 'media',
  onChange,
  onRemove,
}: ImageUploadZoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [imgError, setImgError] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dimensionCheck, setDimensionCheck] =
    useState<ImageDimensionCheckResult | null>(null);
  const [showSafeOverlay, setShowSafeOverlay] = useState(false);

  const guide = resolveImageGuidePreset(guideId, uploadFolder);
  const maxMbLabel = Math.max(1, Math.round(maxBytes / (1024 * 1024)));
  const resolvedHelperText =
    helperText ??
    `JPG, PNG, or WebP · Max ${maxMbLabel} MB · Recommended ${guide.aspectRatioLabel} (${guide.recommendedDimensions})`;

  useEffect(() => {
    setDimensionCheck(null);
    setShowSafeOverlay(false);
    setImgError(false);
  }, [valueUrl]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size <= 0) {
      setUploadError('Selected image file is empty (0 bytes).');
      return;
    }
    const check = validateUploadFile(file, ALLOWED_IMAGE_EXTS, maxBytes);
    if (!check.valid) {
      setUploadError(check.error ?? `File exceeds ${maxMbLabel} MB limit.`);
      return;
    }
    setUploadError(null);
    setImgError(false);
    setProgress(35);

    try {
      const saved = await uploadProjectFileBackend(file, uploadFolder);
      setProgress(100);
      onChange(saved.url || `/api/files/${saved.storedPath}`, saved.fileName);
      window.setTimeout(() => setProgress(null), 250);
    } catch (err) {
      setUploadError(
        err instanceof TypeError
          ? 'Unable to upload file to Spring Boot backend (/api/files/upload). Please verify the backend server is running.'
          : err instanceof Error
            ? err.message
            : 'Unable to upload image file.'
      );
      setProgress(null);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <label htmlFor={inputId} className="text-[12.5px] font-semibold text-[#334155]">
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <span className="rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#145BFF]">
            {guide.aspectRatioLabel}
          </span>
          <span className="text-[11px] font-semibold text-[#64748B]">
            Max {maxMbLabel} MB
          </span>
        </div>
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {uploadError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs font-medium text-[#B91C1C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {valueUrl ? (
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F5F7FC]">
          {guide.isCircularAvatar ? (
            <div className="flex items-center justify-center bg-[#0B1736]/5 p-4">
              <div className="relative h-36 w-36 overflow-hidden rounded-full border-2 border-white shadow-sm bg-white">
                {!imgError ? (
                  <img
                    src={resolveResourceUrl(valueUrl)}
                    alt={fileName || label}
                    referrerPolicy="no-referrer"
                    onLoad={(e) => {
                      const analysis = analyzeImageDimensions(
                        e.currentTarget.naturalWidth,
                        e.currentTarget.naturalHeight,
                        guide
                      );
                      setDimensionCheck(analysis);
                      if (analysis?.aspectMismatch) {
                        setShowSafeOverlay(true);
                      }
                    }}
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#64748B]">
                    <ImageIcon className="h-7 w-7" />
                    <span className="text-[11px] font-medium">Preview unavailable</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div
              className={`relative w-full overflow-hidden bg-[#0B1736]/5 ${guide.previewAspectClass}`}
            >
              {!imgError ? (
                <img
                  src={resolveResourceUrl(valueUrl)}
                  alt={fileName || label}
                  referrerPolicy="no-referrer"
                  onLoad={(e) => {
                    const analysis = analyzeImageDimensions(
                      e.currentTarget.naturalWidth,
                      e.currentTarget.naturalHeight,
                      guide
                    );
                    setDimensionCheck(analysis);
                    if (analysis?.aspectMismatch) {
                      setShowSafeOverlay(true);
                    }
                  }}
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#64748B]">
                  <ImageIcon className="h-7 w-7" />
                  <span className="text-xs font-medium">Preview unavailable</span>
                </div>
              )}

              {!imgError && showSafeOverlay && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[10%] rounded-lg border-2 border-dashed border-[#D0FF71] shadow-[0_0_0_9999px_rgba(11,23,54,0.45)]"
                >
                  <span className="absolute top-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-[#D0FF71]">
                    Safe Zone (Inner 80%)
                  </span>
                </div>
              )}

              {!imgError && (
                <button
                  type="button"
                  onClick={() => setShowSafeOverlay((prev) => !prev)}
                  className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-xs hover:bg-black/85"
                >
                  <Eye className="h-3 w-3" />
                  <span>{showSafeOverlay ? 'Hide Safe Zone' : 'Check Crop'}</span>
                </button>
              )}
            </div>
          )}

          {dimensionCheck && (
            <div
              role={dimensionCheck.mismatchSeverity === 'warning' ? 'alert' : undefined}
              className={`flex items-start gap-2 border-t px-3 py-2 text-[11.5px] leading-snug ${
                dimensionCheck.mismatchSeverity === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              {dimensionCheck.mismatchSeverity === 'warning' ? (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              )}
              <span>{dimensionCheck.message}</span>
            </div>
          )}

          {progress !== null && (
            <div className="px-3 pt-2.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className="h-full rounded-full bg-[#145BFF] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1 text-xs font-medium text-[#145BFF] tabular-nums">
                Uploading {progress}%
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-[#E2E8F0] bg-white p-2.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#334155]">
              {fileName || 'cover-image.jpg'}
            </span>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0B1736] hover:bg-[#F5F7FC]"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span>Replace</span>
              </button>
              {onRemove && (
                <button
                  type="button"
                  onClick={onRemove}
                  aria-label={`Remove ${label}`}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex min-h-[116px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F5F7FC] px-4 py-4 text-center transition-colors hover:border-[#145BFF] hover:bg-[#EFF6FF]/60"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#145BFF]">
            <Upload className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[#0F172A]">
              Tap to upload image
            </p>
            <p className="mt-0.5 text-xs text-[#64748B]">{resolvedHelperText}</p>
          </div>
          {progress !== null && (
            <div className="mt-1 w-full max-w-xs">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className="h-full rounded-full bg-[#145BFF] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </button>
      )}

      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[#64748B]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#145BFF]" />
        <span>Guideline: {resolvedHelperText}</span>
      </p>

      <ModuleMediaGuidePanel guide={guide} />
    </div>
  );
}

export interface UploadedDocItem {
  id: string;
  name: string;
  type: string;
  sizeBytes: number;
  url?: string;
  storedPath?: string;
  uploadedAt: string;
}

interface DocumentUploadListProps {
  label: string;
  helperText?: string;
  files: UploadedDocItem[];
  multiple?: boolean;
  maxBytes?: number;
  uploadFolder?: 'resources' | 'courses' | 'batches' | 'blogs' | 'media';
  onAddFiles: (newFiles: UploadedDocItem[]) => void;
  onRemoveFile: (id: string) => void;
  onReplaceFile?: (id: string, replacement: UploadedDocItem) => void;
}

export function DocumentUploadList({
  label,
  helperText = 'PDF, DOCX, PPTX, TXT, PKT, or ZIP · Max 50 MB per file',
  files,
  multiple = true,
  maxBytes = MAX_DOCUMENT_UPLOAD_BYTES,
  uploadFolder,
  onAddFiles,
  onRemoveFile,
  onReplaceFile,
}: DocumentUploadListProps) {
  const inputId = useId();
  const addRef = useRef<HTMLInputElement | null>(null);
  const replaceRef = useRef<HTMLInputElement | null>(null);
  const activeReplaceIdRef = useRef<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileSelection = async (
    selected: FileList | null,
    targetReplaceId?: string
  ) => {
    if (!selected || selected.length === 0) return;
    const validFiles: File[] = [];
    const rejectedMessages: string[] = [];

    Array.from(selected).forEach((file) => {
      if (file.size <= 0) {
        rejectedMessages.push(
          `"${file.name}" is empty (0 bytes). Please choose a valid non-empty file.`
        );
        return;
      }
      const check = validateUploadFile(file, ALLOWED_DOC_EXTS, maxBytes);
      if (check.valid) {
        validFiles.push(file);
      } else if (check.error) {
        rejectedMessages.push(check.error);
      }
    });

    if (rejectedMessages.length > 0) {
      setUploadError(rejectedMessages[0]);
    } else {
      setUploadError(null);
    }

    if (validFiles.length === 0) return;

    setUploadProgress(40);
    const items: UploadedDocItem[] = [];
    for (let idx = 0; idx < validFiles.length; idx++) {
      const file = validFiles[idx];
      let savedPath: string | undefined;
      let savedUrl = '';
      let savedName = file.name;
      let savedMime = file.type || 'application/octet-stream';
      let savedSize = file.size;

      if (!uploadFolder) {
        setUploadError(
          `Backend upload folder is required to save "${file.name}".`
        );
        setUploadProgress(null);
        return;
      }

      try {
        const uploaded = await uploadProjectFileBackend(file, uploadFolder);
        savedPath = uploaded.storedPath;
        savedUrl = uploaded.url;
        savedName = uploaded.fileName;
        savedMime = uploaded.mimeType;
        savedSize = uploaded.sizeBytes;
      } catch (err) {
        setUploadError(
          err instanceof TypeError
            ? `Unable to upload "${file.name}" to Spring Boot backend (/api/files/upload).`
            : err instanceof Error
              ? err.message
              : `Could not save "${file.name}" into backend storage.`
        );
        setUploadProgress(null);
        return;
      }

      if (!savedPath) {
        setUploadError(
          `Could not save "${file.name}" into backend storage.`
        );
        setUploadProgress(null);
        return;
      }

      items.push({
        id: `doc-${Date.now()}-${idx}`,
        name: savedName,
        type: savedMime,
        sizeBytes: savedSize,
        url: savedUrl,
        storedPath: savedPath,
        uploadedAt: new Date().toISOString(),
      });
    }

    setUploadProgress(100);
    if (targetReplaceId && onReplaceFile && items[0]) {
      onReplaceFile(targetReplaceId, items[0]);
    } else if (!multiple && files.length > 0 && onReplaceFile && items[0]) {
      onReplaceFile(files[0].id, items[0]);
    } else {
      onAddFiles(items);
    }
    window.setTimeout(() => {
      setUploadProgress(null);
    }, 220);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-[12.5px] font-semibold text-[#334155]">
          {label}
        </label>
        <span className="text-[11px] font-semibold text-[#145BFF] tabular-nums">
          Max {Math.round(maxBytes / (1024 * 1024))} MB · {files.length} {files.length === 1 ? 'file' : 'files'}
        </span>
      </div>

      <input
        ref={addRef}
        id={inputId}
        type="file"
        multiple={multiple}
        accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.zip,.pkt"
        className="sr-only"
        onChange={(e) => {
          void handleFileSelection(e.target.files);
          e.target.value = '';
        }}
      />

      <input
        ref={replaceRef}
        type="file"
        accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.zip,.pkt"
        className="sr-only"
        onChange={(e) => {
          const targetId = activeReplaceIdRef.current;
          activeReplaceIdRef.current = null;
          if (targetId) {
            void handleFileSelection(e.target.files, targetId);
          }
          e.target.value = '';
        }}
      />

      {uploadError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs font-medium text-[#B91C1C]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {(multiple || files.length === 0) && (
        <button
          type="button"
          onClick={() => addRef.current?.click()}
          className="flex min-h-[88px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F5F7FC] px-4 py-4 text-center transition-colors hover:border-[#145BFF] hover:bg-[#EFF6FF]/60"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#145BFF]">
            <Upload className="h-4 w-4 shrink-0" />
            <span>Choose PDF, Notes or Document</span>
          </div>
          <span className="text-xs text-[#64748B]">{helperText}</span>
        </button>
      )}

      {uploadProgress !== null && (
        <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#145BFF]">
            <span>Uploading file…</span>
            <span className="tabular-nums">{uploadProgress}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white">
            <div
              className="h-full rounded-full bg-[#145BFF] transition-all duration-150"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {files.length > 0 && (
        <ul className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#145BFF]">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#0B1736]">
                    {file.name}
                  </p>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    {formatFileSize(file.sizeBytes)}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                {onReplaceFile && (
                  <button
                    type="button"
                    onClick={() => {
                      activeReplaceIdRef.current = file.id;
                      replaceRef.current?.click();
                    }}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#0B1736] hover:bg-[#F5F7FC]"
                  >
                    <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                    <span>Replace</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setUploadError(null);
                    onRemoveFile(file.id);
                  }}
                  aria-label={`Remove ${file.name}`}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 text-xs font-semibold text-[#DC2626] hover:bg-[#FEE2E2]"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Remove</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[#64748B]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#145BFF]" />
        <span>
          Upload guideline: Keep each file under {Math.round(maxBytes / (1024 * 1024))} MB. Use clear lowercase names
          like <span className="font-mono">rhel-lab-notes.pdf</span>.
        </span>
      </p>
    </div>
  );
}
