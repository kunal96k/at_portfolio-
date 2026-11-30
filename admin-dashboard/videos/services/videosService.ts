import {
  createVideoBackend,
  deleteVideoBackend,
  fetchAdminVideoPageBackend,
  fetchAllVideosBackend,
  fetchNextVideoCodeBackend,
  inspectVideoUrlBackend,
  toggleVideoFeaturedBackend,
  toggleVideoStatusBackend,
  updateVideoBackend,
  updateVideoDownloadAccessBackend,
  uploadVideoFileBackend,
  uploadVideoThumbnailBackend,
  type VideoFormPayload,
  type VideoItem,
  type VideoPageResult,
  type VideoSearchParams,
  type VideoStatus,
  type VideoUrlInspectResult,
} from '../../../src/services/videoService';

export const videosAdminService = {
  searchPage(
    params: VideoSearchParams,
    signal?: AbortSignal
  ): Promise<VideoPageResult> {
    return fetchAdminVideoPageBackend(params, signal);
  },

  listAll(): Promise<VideoItem[]> {
    return fetchAllVideosBackend();
  },

  getNextCode(): Promise<string> {
    return fetchNextVideoCodeBackend();
  },

  inspectUrl(
    url: string,
    signal?: AbortSignal
  ): Promise<VideoUrlInspectResult> {
    return inspectVideoUrlBackend(url, signal);
  },

  uploadVideo(file: File, onProgress?: (percent: number) => void) {
    return uploadVideoFileBackend(file, onProgress);
  },

  uploadThumbnail(file: File) {
    return uploadVideoThumbnailBackend(file);
  },

  createItem(payload: VideoFormPayload): Promise<VideoItem> {
    return createVideoBackend(payload);
  },

  updateItem(id: string, payload: VideoFormPayload): Promise<VideoItem> {
    return updateVideoBackend(id, payload);
  },

  toggleStatus(id: string, status?: VideoStatus): Promise<VideoItem> {
    return toggleVideoStatusBackend(id, status);
  },

  toggleFeatured(id: string, featured?: boolean): Promise<VideoItem> {
    return toggleVideoFeaturedBackend(id, featured);
  },

  updateDownloadAccess(id: string, downloadable: boolean): Promise<VideoItem> {
    return updateVideoDownloadAccessBackend(id, downloadable);
  },

  deleteItem(id: string): Promise<void> {
    return deleteVideoBackend(id);
  },
};
