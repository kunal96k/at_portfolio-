import type {
  VideoFormPayload,
  VideoItem,
  VideoPageResult,
  VideoSearchParams,
  VideoStats,
  VideoStatus,
  VideoType,
  VideoUrlInspectResult,
} from '../../../src/services/videoService';

export type {
  VideoFormPayload,
  VideoItem,
  VideoPageResult,
  VideoSearchParams,
  VideoStats,
  VideoStatus,
  VideoType,
  VideoUrlInspectResult,
};

export type VideoSortField =
  | 'displayOrder'
  | 'updatedAt'
  | 'createdAt'
  | 'title'
  | 'videoCode'
  | 'publishedAt';

export type VideoVisibilityFilter = 'all' | 'featured';

export interface VideoQueryState {
  search: string;
  status: 'All' | VideoStatus;
  category: string;
  videoType: 'All' | VideoType;
  visibilityFilter: VideoVisibilityFilter;
  sortBy: VideoSortField;
  sortDir: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export interface VideoValidationErrors {
  title?: string;
  category?: string;
  description?: string;
  originalUrl?: string;
  storedFilePath?: string;
  durationSecs?: string;
  displayOrder?: string;
}
