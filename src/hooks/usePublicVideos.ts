import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildEmptyPublicVideoPage,
  fetchPublicVideoPageAsync,
  VIDEO_STORAGE_KEY,
  VIDEO_UPDATED_EVENT,
  type VideoPageResult,
  type VideoSearchParams,
} from '../services/videoService';
import { useDebouncedThrottledSearch } from './useDebouncedThrottledValue';

interface PublicVideosQueryState {
  search: string;
  category: string;
  videoType: string;
  featuredOnly: boolean;
  sortBy: 'displayOrder' | 'createdAt' | 'publishedAt';
  sortDir: 'asc' | 'desc';
  page: number;
  size: number;
}

interface UsePublicVideosOptions {
  featuredOnly?: boolean;
  size?: number;
  enabled?: boolean;
}

/**
 * Dynamic hook for the public Training & Lab Videos page (/videos) and HomePage carousel.
 * Fetches 12 videos per page by default from the Spring Boot backend via JPA Specifications.
 */
export function usePublicVideos(options: UsePublicVideosOptions = {}) {
  const defaultQuery: PublicVideosQueryState = {
    search: '',
    category: 'All',
    videoType: 'All',
    featuredOnly: Boolean(options.featuredOnly),
    sortBy: 'displayOrder',
    sortDir: 'asc',
    page: 0,
    size: options.size ?? 12,
  };
  const enabled = options.enabled ?? true;

  const [query, setQuery] = useState<PublicVideosQueryState>(defaultQuery);
  const [pageData, setPageData] = useState<VideoPageResult>(() =>
    buildEmptyPublicVideoPage(defaultQuery)
  );
  const [loading, setLoading] = useState(
    typeof window !== 'undefined' && enabled
  );
  const [refreshTick, setRefreshTick] = useState(0);

  const abortRef = useRef<AbortController | null>(null);

  const {
    committedValue: debouncedSearch,
    isDebouncing,
    flushNow,
  } = useDebouncedThrottledSearch(query.search, {
    debounceMs: 320,
    throttleMs: 400,
  });

  useEffect(() => {
    if (!enabled) return;
    const refresh = () => setRefreshTick((t) => t + 1);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === VIDEO_STORAGE_KEY) {
        refresh();
      }
    };
    window.addEventListener(VIDEO_UPDATED_EVENT, refresh);
    window.addEventListener('storage', handleStorage);
    const timer = window.setInterval(refresh, 60000);
    return () => {
      window.removeEventListener(VIDEO_UPDATED_EVENT, refresh);
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(timer);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const params: VideoSearchParams = {
      search: debouncedSearch,
      category: query.category,
      videoType: query.videoType,
      featuredOnly: query.featuredOnly ? true : undefined,
      page: query.page,
      size: query.size,
      sortBy: query.sortBy,
      sortDir: query.sortDir,
    };

    setLoading(true);
    void fetchPublicVideoPageAsync(params, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setPageData(res.page);
          if (res.page.page !== query.page && res.page.totalItems > 0) {
            setQuery((prev) =>
              prev.page !== res.page.page
                ? { ...prev, page: res.page.page }
                : prev
            );
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setPageData(
            buildEmptyPublicVideoPage({
              page: 0,
              size: options.size ?? 12,
            })
          );
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [
    enabled,
    debouncedSearch,
    query.category,
    query.videoType,
    query.featuredOnly,
    query.sortBy,
    query.sortDir,
    query.page,
    query.size,
    options.size,
    refreshTick,
  ]);

  const setSearch = useCallback((search: string) => {
    setQuery((prev) => ({ ...prev, search, page: 0 }));
  }, []);

  const setCategory = useCallback((category: string) => {
    setQuery((prev) => ({ ...prev, category, page: 0 }));
  }, []);

  const setVideoType = useCallback((videoType: string) => {
    setQuery((prev) => ({ ...prev, videoType, page: 0 }));
  }, []);

  const setFeaturedOnly = useCallback((featuredOnly: boolean) => {
    setQuery((prev) => ({ ...prev, featuredOnly, page: 0 }));
  }, []);

  const setSort = useCallback(
    (
      sortBy: 'displayOrder' | 'createdAt' | 'publishedAt',
      sortDir: 'asc' | 'desc'
    ) => {
      setQuery((prev) => ({ ...prev, sortBy, sortDir, page: 0 }));
    },
    []
  );

  const setPage = useCallback((page: number) => {
    setQuery((prev) => ({ ...prev, page: Math.max(0, page) }));
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const resetFilters = useCallback(() => {
    flushNow('');
    setQuery({
      search: '',
      category: 'All',
      videoType: 'All',
      featuredOnly: Boolean(options.featuredOnly),
      sortBy: 'displayOrder',
      sortDir: 'asc',
      page: 0,
      size: options.size ?? 12,
    });
  }, [flushNow, options.featuredOnly, options.size]);

  return {
    query,
    pageData,
    loading,
    isDebouncing,
    setSearch,
    flushSearch: flushNow,
    setCategory,
    setVideoType,
    setFeaturedOnly,
    setSort,
    setPage,
    resetFilters,
  };
}
