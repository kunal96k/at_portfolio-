import { buildApiEndpointUrl, getApiBaseUrl } from '../config/api';
import {
  ADMIN_SESSION_EXPIRED_EVENT,
  adminFetch,
  clearCachedCsrfToken,
  fetchAdminSessionBackend,
  getCachedCsrfToken,
} from './authService';
import {
  resolveResourceUrl,
  uploadProjectFileBackend,
  type ProjectUploadedFileResult,
} from './resourcesService';

export type VideoType = 'YOUTUBE' | 'GOOGLE_DRIVE' | 'DIRECT_URL' | 'SERVER_FILE';
export type VideoStatus = 'Published' | 'Draft';

export interface VideoItem {
  id: string;
  videoCode: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  videoType: VideoType;
  originalUrl: string;
  embedUrl: string;
  fileStreamUrl: string;
  fileName: string;
  fileSizeBytes: number | null;
  fileSizeLabel: string;
  mimeType: string;
  hasFile: boolean;
  durationSecs: number | null;
  durationFormatted: string | null;
  thumbnailUrl: string;
  thumbnailName: string;
  downloadable: boolean;
  featured: boolean;
  displayOrder: number;
  status: VideoStatus;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VideoFormPayload {
  videoCode: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  originalUrl: string;
  storedFilePath?: string;
  filePath?: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes?: number | null;
  removeFile?: boolean;
  thumbnailUrl: string;
  thumbnailName: string;
  durationSecs: number | null;
  downloadable: boolean;
  featured: boolean;
  displayOrder: number;
  status: VideoStatus;
  publishedAt?: string | null;
}

export interface VideoSearchParams {
  search?: string;
  status?: string;
  category?: string;
  videoType?: string;
  featuredOnly?: boolean;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface VideoStats {
  total: number;
  published: number;
  drafts: number;
  featured: number;
}

export interface VideoPageResult {
  items: VideoItem[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  stats: VideoStats;
  availableCategories: string[];
}

export interface VideoUrlInspectResult {
  videoType: VideoType;
  originalUrl: string;
  embedUrl: string;
  thumbnailUrl: string;
}

export const VIDEO_STORAGE_KEY = 'arvind_thevar_videos_v1';
export const VIDEO_UPDATED_EVENT = 'arvind-videos-updated';

function videosApiBase(): string {
  return `${getApiBaseUrl()}/api/videos`;
}

function normalizeStatus(rawStatus: unknown): VideoStatus {
  return String(rawStatus ?? '').trim().toLowerCase() === 'draft'
    ? 'Draft'
    : 'Published';
}

function normalizeVideoType(rawType: unknown): VideoType {
  const upper = String(rawType ?? '').trim().toUpperCase();
  if (
    upper === 'YOUTUBE' ||
    upper === 'GOOGLE_DRIVE' ||
    upper === 'DIRECT_URL' ||
    upper === 'SERVER_FILE'
  ) {
    return upper;
  }
  return 'DIRECT_URL';
}

export function formatDurationSecs(secs: number | null | undefined): string | null {
  if (secs === null || secs === undefined || !Number.isFinite(secs) || secs <= 0) {
    return null;
  }
  const total = Math.floor(secs);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Parses manual duration text like "12:30", "1:05:20", "15m", "90s", or integer seconds.
 */
export function parseVideoDurationInput(raw: string): {
  seconds: number | null;
  error?: string;
} {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return { seconds: null };

  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed);
    if (secs <= 0 || secs > 86400) {
      return { seconds: null, error: 'Duration must be between 1 and 86400 seconds.' };
    }
    return { seconds: secs };
  }

  const minMatch = /^(\d+)\s*m(?:in(?:utes?)?)?$/.exec(trimmed);
  if (minMatch) {
    const secs = Number(minMatch[1]) * 60;
    if (secs <= 0 || secs > 86400) {
      return { seconds: null, error: 'Duration cannot exceed 24 hours.' };
    }
    return { seconds: secs };
  }

  const secMatch = /^(\d+)\s*s(?:ec(?:onds?)?)?$/.exec(trimmed);
  if (secMatch) {
    const secs = Number(secMatch[1]);
    if (secs <= 0 || secs > 86400) {
      return { seconds: null, error: 'Duration must be between 1 and 86400 seconds.' };
    }
    return { seconds: secs };
  }

  const parts = trimmed.split(':');
  if (parts.length === 2 && /^\d+$/.test(parts[0]) && /^\d{1,2}$/.test(parts[1])) {
    const mins = Number(parts[0]);
    const secsPart = Number(parts[1]);
    if (secsPart >= 60) {
      return { seconds: null, error: 'Seconds in MM:SS must be 00–59.' };
    }
    const total = mins * 60 + secsPart;
    if (total <= 0 || total > 86400) {
      return { seconds: null, error: 'Duration must be between 1 second and 24 hours.' };
    }
    return { seconds: total };
  }

  if (
    parts.length === 3 &&
    /^\d+$/.test(parts[0]) &&
    /^\d{1,2}$/.test(parts[1]) &&
    /^\d{1,2}$/.test(parts[2])
  ) {
    const hrs = Number(parts[0]);
    const mins = Number(parts[1]);
    const secsPart = Number(parts[2]);
    if (mins >= 60 || secsPart >= 60) {
      return { seconds: null, error: 'Minutes and seconds in HH:MM:SS must be 00–59.' };
    }
    const total = hrs * 3600 + mins * 60 + secsPart;
    if (total <= 0 || total > 86400) {
      return { seconds: null, error: 'Duration cannot exceed 24 hours.' };
    }
    return { seconds: total };
  }

  return {
    seconds: null,
    error: 'Use MM:SS (e.g. 12:30), HH:MM:SS (e.g. 1:05:00), or minutes (e.g. 15m).',
  };
}

export function getVideoTypeLabel(videoType: VideoType): string {
  switch (videoType) {
    case 'YOUTUBE':
      return 'YouTube';
    case 'GOOGLE_DRIVE':
      return 'Google Drive';
    case 'SERVER_FILE':
      return 'Uploaded Clip';
    default:
      return 'Direct Video';
  }
}

function sanitizeVideoRecord(raw: VideoItem): VideoItem {
  const videoType = normalizeVideoType(raw.videoType);
  const durationSecs =
    typeof raw.durationSecs === 'number' && Number.isFinite(raw.durationSecs) && raw.durationSecs > 0
      ? raw.durationSecs
      : null;

  return {
    ...raw,
    id: String(raw.id),
    videoCode: String(raw.videoCode ?? ''),
    title: String(raw.title ?? ''),
    description: String(raw.description ?? ''),
    category: String(raw.category ?? '').trim() || 'Training',
    tags: Array.isArray(raw.tags) ? raw.tags.map((t) => String(t)) : [],
    videoType,
    originalUrl: String(raw.originalUrl ?? ''),
    embedUrl: String(raw.embedUrl ?? ''),
    fileStreamUrl: resolveResourceUrl(String(raw.fileStreamUrl ?? '')),
    fileName: String(raw.fileName ?? ''),
    fileSizeBytes:
      typeof raw.fileSizeBytes === 'number' && Number.isFinite(raw.fileSizeBytes)
        ? raw.fileSizeBytes
        : null,
    fileSizeLabel: String(raw.fileSizeLabel ?? ''),
    mimeType: String(raw.mimeType ?? ''),
    hasFile: Boolean(raw.hasFile),
    durationSecs,
    durationFormatted:
      (raw.durationFormatted ? String(raw.durationFormatted) : null) ??
      formatDurationSecs(durationSecs),
    thumbnailUrl: resolveResourceUrl(String(raw.thumbnailUrl ?? '')),
    thumbnailName: String(raw.thumbnailName ?? ''),
    downloadable:
      (videoType === 'SERVER_FILE' || videoType === 'DIRECT_URL') &&
      Boolean(raw.downloadable),
    featured: Boolean(raw.featured),
    displayOrder: Number(raw.displayOrder ?? 1),
    status: normalizeStatus(raw.status),
    publishedAt: raw.publishedAt ? String(raw.publishedAt).slice(0, 10) : null,
    createdAt: String(raw.createdAt ?? ''),
    updatedAt: String(raw.updatedAt ?? ''),
  };
}

function sanitizeVideoPage(
  raw: VideoPageResult,
  defaultSize = 12
): VideoPageResult {
  return {
    items: (raw.items ?? []).map(sanitizeVideoRecord),
    page: Number(raw.page ?? 0),
    size: Number(raw.size ?? defaultSize),
    totalItems: Number(raw.totalItems ?? 0),
    totalPages: Math.max(1, Number(raw.totalPages ?? 1)),
    hasNext: Boolean(raw.hasNext),
    hasPrevious: Boolean(raw.hasPrevious),
    stats: {
      total: Number(raw.stats?.total ?? 0),
      published: Number(raw.stats?.published ?? 0),
      drafts: Number(raw.stats?.drafts ?? 0),
      featured: Number(raw.stats?.featured ?? 0),
    },
    availableCategories: Array.isArray(raw.availableCategories)
      ? raw.availableCategories.filter(Boolean)
      : [],
  };
}

function buildSearchUrl(
  path: string,
  params: VideoSearchParams,
  defaultSize: number
): string {
  const searchParams = new URLSearchParams();
  if (params.search && params.search.trim()) {
    searchParams.set('search', params.search.trim());
  }
  if (params.status && params.status !== 'All') {
    searchParams.set('status', params.status);
  }
  if (params.category && params.category !== 'All') {
    searchParams.set('category', params.category);
  }
  if (params.videoType && params.videoType !== 'All') {
    searchParams.set('videoType', params.videoType);
  }
  if (params.featuredOnly) {
    searchParams.set('featuredOnly', 'true');
  }
  searchParams.set('page', String(Math.max(0, params.page ?? 0)));
  searchParams.set('size', String(Math.max(1, params.size ?? defaultSize)));
  if (params.sortBy) {
    searchParams.set('sortBy', params.sortBy);
  }
  if (params.sortDir) {
    searchParams.set('sortDir', params.sortDir);
  }
  return buildApiEndpointUrl(`${videosApiBase()}${path}`, searchParams);
}

async function parseApiError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      message?: string;
      validationErrors?: Record<string, string>;
    };
    if (data.validationErrors) {
      const firstErr = Object.values(data.validationErrors)[0];
      if (firstErr) return firstErr;
    }
    if (data.message) return data.message;
  } catch {
    // Non-JSON response fallback
  }
  return `Server responded with status ${response.status}`;
}

export function buildEmptyPublicVideoPage(
  params: VideoSearchParams = {}
): VideoPageResult {
  return {
    items: [],
    page: Math.max(0, params.page ?? 0),
    size: Math.max(1, params.size ?? 12),
    totalItems: 0,
    totalPages: 1,
    hasNext: false,
    hasPrevious: false,
    stats: {
      total: 0,
      published: 0,
      drafts: 0,
      featured: 0,
    },
    availableCategories: [],
  };
}

function notifyVideosChanged(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VIDEO_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota issues
  }
  window.dispatchEvent(new CustomEvent(VIDEO_UPDATED_EVENT));
}

export async function fetchPublicVideoPageAsync(
  params: VideoSearchParams = {},
  signal?: AbortSignal
): Promise<{ page: VideoPageResult; fromApi: boolean }> {
  if (typeof window === 'undefined') {
    return { page: buildEmptyPublicVideoPage(params), fromApi: false };
  }
  try {
    const response = await fetch(buildSearchUrl('/public/search', params, 12), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal,
    });
    if (!response.ok) {
      throw new Error(await parseApiError(response));
    }
    const json = (await response.json()) as { data?: VideoPageResult };
    if (json.data) {
      return { page: sanitizeVideoPage(json.data, 12), fromApi: true };
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
  }
  return { page: buildEmptyPublicVideoPage(params), fromApi: false };
}

export async function fetchPublicVideoById(
  id: string,
  signal?: AbortSignal
): Promise<VideoItem | null> {
  if (typeof window === 'undefined') return null;
  try {
    const response = await fetch(
      `${videosApiBase()}/public/${encodeURIComponent(id)}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal,
      }
    );
    if (!response.ok) return null;
    const json = (await response.json()) as { data?: VideoItem };
    return json.data ? sanitizeVideoRecord(json.data) : null;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return null;
  }
}

export async function fetchAdminVideoPageBackend(
  params: VideoSearchParams = {},
  signal?: AbortSignal
): Promise<VideoPageResult> {
  const response = await adminFetch(buildSearchUrl('', params, 5), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal,
  });
  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
  const json = (await response.json()) as { data?: VideoPageResult };
  if (!json.data) {
    throw new Error('Unexpected response format from server.');
  }
  return sanitizeVideoPage(json.data, 5);
}

export async function fetchAllVideosBackend(): Promise<VideoItem[]> {
  try {
    const response = await adminFetch(`${videosApiBase()}/all`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error(await parseApiError(response));
    }
    const json = (await response.json()) as { data?: VideoItem[] };
    if (Array.isArray(json.data)) {
      return json.data.map(sanitizeVideoRecord);
    }
  } catch {
    // Let paginated query surface network/session issues
  }
  return [];
}

export async function fetchNextVideoCodeBackend(): Promise<string> {
  const response = await adminFetch(`${videosApiBase()}/next-code`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
  const json = (await response.json()) as { data?: { videoCode?: string } };
  return json.data?.videoCode ?? 'VIDEO-001';
}

export async function inspectVideoUrlBackend(
  url: string,
  signal?: AbortSignal
): Promise<VideoUrlInspectResult> {
  const params = new URLSearchParams({ url: url.trim() });
  const endpoint = buildApiEndpointUrl(`${videosApiBase()}/inspect-url`, params);
  const response = await adminFetch(endpoint, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal,
  });
  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
  const json = (await response.json()) as { data?: VideoUrlInspectResult };
  if (!json.data) {
    throw new Error('Unable to inspect video URL.');
  }
  return {
    videoType: normalizeVideoType(json.data.videoType),
    originalUrl: String(json.data.originalUrl ?? ''),
    embedUrl: String(json.data.embedUrl ?? ''),
    thumbnailUrl: resolveResourceUrl(String(json.data.thumbnailUrl ?? '')),
  };
}

/**
 * Uploads a server video clip (<= 50 MB) to /api/files/upload?folder=videos
 * using XMLHttpRequest when available for real-time byte upload progress.
 */
export async function uploadVideoFileBackend(
  file: File,
  onProgress?: (percent: number) => void
): Promise<ProjectUploadedFileResult> {
  if (typeof XMLHttpRequest === 'undefined') {
    return uploadProjectFileBackend(file, 'videos');
  }

  let csrf = getCachedCsrfToken();
  if (!csrf) {
    try {
      await fetchAdminSessionBackend();
      csrf = getCachedCsrfToken();
    } catch {
      // Let upload surface actual status error
    }
  }

  const endpoint = `${getApiBaseUrl()}/api/files/upload?folder=videos`;
  const formData = new FormData();
  formData.append('file', file);

  return new Promise<ProjectUploadedFileResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Accept', 'application/json');
    if (csrf) {
      xhr.setRequestHeader('X-CSRF-TOKEN', csrf);
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0 && onProgress) {
        const pct = Math.min(99, Math.round((evt.loaded / evt.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status === 401 && typeof window !== 'undefined') {
        clearCachedCsrfToken();
        window.dispatchEvent(new CustomEvent(ADMIN_SESSION_EXPIRED_EVENT));
      }
      try {
        const json = JSON.parse(xhr.responseText || '{}') as {
          message?: string;
          data?: Record<string, unknown>;
        };
        if (xhr.status >= 200 && xhr.status < 300 && json.data) {
          onProgress?.(100);
          resolve({
            storedPath: String(json.data.storedPath ?? ''),
            fileName: String(json.data.fileName ?? file.name),
            mimeType: String(json.data.mimeType ?? file.type ?? 'video/mp4'),
            sizeBytes: Number(json.data.sizeBytes ?? file.size),
            url: String(json.data.url ?? ''),
          });
          return;
        }
        reject(new Error(json.message || `Video upload failed (${xhr.status})`));
      } catch {
        reject(new Error(`Video upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          'Unable to upload video to backend server. Verify backend connectivity.'
        )
      );
    };

    xhr.send(formData);
  });
}

export async function uploadVideoThumbnailBackend(
  file: File
): Promise<ProjectUploadedFileResult> {
  return uploadProjectFileBackend(file, 'video-thumbnails');
}

function normalizeMutationBody(payload: VideoFormPayload) {
  return {
    ...payload,
    publishedAt:
      payload.publishedAt && payload.publishedAt.trim()
        ? payload.publishedAt.trim()
        : null,
  };
}

export async function createVideoBackend(
  payload: VideoFormPayload
): Promise<VideoItem> {
  const response = await adminFetch(videosApiBase(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(normalizeMutationBody(payload)),
  });
  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
  const json = (await response.json()) as { data?: VideoItem };
  if (!json.data) throw new Error('Unexpected response from server.');
  const saved = sanitizeVideoRecord(json.data);
  notifyVideosChanged();
  return saved;
}

export async function updateVideoBackend(
  id: string,
  payload: VideoFormPayload
): Promise<VideoItem> {
  const response = await adminFetch(
    `${videosApiBase()}/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(normalizeMutationBody(payload)),
    }
  );
  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
  const json = (await response.json()) as { data?: VideoItem };
  if (!json.data) throw new Error('Unexpected response from server.');
  const saved = sanitizeVideoRecord(json.data);
  notifyVideosChanged();
  return saved;
}

export async function toggleVideoStatusBackend(
  id: string,
  status?: VideoStatus
): Promise<VideoItem> {
  const response = await adminFetch(
    `${videosApiBase()}/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(status ? { status } : {}),
    }
  );
  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
  const json = (await response.json()) as { data?: VideoItem };
  if (!json.data) throw new Error('Unexpected response from server.');
  const saved = sanitizeVideoRecord(json.data);
  notifyVideosChanged();
  return saved;
}

export async function toggleVideoFeaturedBackend(
  id: string,
  featured?: boolean
): Promise<VideoItem> {
  const response = await adminFetch(
    `${videosApiBase()}/${encodeURIComponent(id)}/featured`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(typeof featured === 'boolean' ? { featured } : {}),
    }
  );
  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
  const json = (await response.json()) as { data?: VideoItem };
  if (!json.data) throw new Error('Unexpected response from server.');
  const saved = sanitizeVideoRecord(json.data);
  notifyVideosChanged();
  return saved;
}

export async function updateVideoDownloadAccessBackend(
  id: string,
  downloadable: boolean
): Promise<VideoItem> {
  const response = await adminFetch(
    `${videosApiBase()}/${encodeURIComponent(id)}/download-access`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ downloadable }),
    }
  );
  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
  const json = (await response.json()) as { data?: VideoItem };
  if (!json.data) throw new Error('Unexpected response from server.');
  const saved = sanitizeVideoRecord(json.data);
  notifyVideosChanged();
  return saved;
}

export async function deleteVideoBackend(id: string): Promise<void> {
  const response = await adminFetch(
    `${videosApiBase()}/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
    }
  );
  if (!response.ok) {
    throw new Error(await parseApiError(response));
  }
  notifyVideosChanged();
}

export function getPublicVideoDownloadUrl(video: VideoItem): string | null {
  if (!video.downloadable) return null;
  if (video.videoType === 'SERVER_FILE' && video.fileStreamUrl) {
    const separator = video.fileStreamUrl.includes('?') ? '&' : '?';
    return `${video.fileStreamUrl}${separator}download=true`;
  }
  if (video.videoType === 'DIRECT_URL' && video.originalUrl) {
    return video.originalUrl;
  }
  return null;
}
