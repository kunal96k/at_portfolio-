import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDebouncedThrottledSearch } from '../../../src/hooks/useDebouncedThrottledValue';
import { videosAdminService } from '../services/videosService';
import type {
  VideoFormPayload,
  VideoItem,
  VideoPageResult,
  VideoQueryState,
} from '../types/video';

const DEFAULT_QUERY: VideoQueryState = {
  search: '',
  status: 'All',
  category: 'All',
  videoType: 'All',
  visibilityFilter: 'all',
  sortBy: 'displayOrder',
  sortDir: 'asc',
  page: 1,
  pageSize: 5,
};

const EMPTY_PAGE: VideoPageResult = {
  items: [],
  page: 0,
  size: 5,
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

export function useVideos(
  onCountChange?: (totalCount: number, publishedCount: number) => void
) {
  const [pageData, setPageData] = useState<VideoPageResult>(EMPTY_PAGE);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [query, setQuery] = useState<VideoQueryState>(DEFAULT_QUERY);
  const [refreshTick, setRefreshTick] = useState(0);

  const abortRef = useRef<AbortController | null>(null);
  const onCountChangeRef = useRef(onCountChange);
  onCountChangeRef.current = onCountChange;

  const {
    committedValue: debouncedSearch,
    isDebouncing,
    flushNow,
  } = useDebouncedThrottledSearch(query.search, {
    debounceMs: 320,
    throttleMs: 400,
  });

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSearching(true);
    setError(null);

    void videosAdminService
      .searchPage(
        {
          search: debouncedSearch,
          status: query.status,
          category: query.category,
          videoType: query.videoType,
          featuredOnly: query.visibilityFilter === 'featured',
          page: Math.max(0, query.page - 1),
          size: query.pageSize,
          sortBy: query.sortBy,
          sortDir: query.sortDir,
        },
        controller.signal
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        setPageData(res);
        const clampedUiPage = Math.max(1, res.page + 1);
        if (clampedUiPage !== query.page && res.totalItems > 0) {
          setQuery((prev) =>
            prev.page !== clampedUiPage ? { ...prev, page: clampedUiPage } : prev
          );
        }
        onCountChangeRef.current?.(res.stats.total, res.stats.published);
        setLoading(false);
        setSearching(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : 'Unable to load videos.'
          );
          setLoading(false);
          setSearching(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [
    debouncedSearch,
    query.status,
    query.category,
    query.videoType,
    query.visibilityFilter,
    query.page,
    query.pageSize,
    query.sortBy,
    query.sortDir,
    refreshTick,
  ]);

  const updateQuery = useCallback((patch: Partial<VideoQueryState>) => {
    setQuery((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    flushNow('');
    setQuery(DEFAULT_QUERY);
  }, [flushNow]);

  const reload = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  const stats = pageData.stats;
  const startIndex =
    pageData.totalItems === 0 ? 0 : pageData.page * pageData.size;
  const endIndex = startIndex + pageData.items.length;

  const paginated = useMemo(
    () => ({
      items: pageData.items,
      totalItems: pageData.totalItems,
      totalPages: pageData.totalPages,
      currentPage: pageData.page + 1,
      startIndex,
      endIndex,
    }),
    [
      pageData.items,
      pageData.totalItems,
      pageData.totalPages,
      pageData.page,
      startIndex,
      endIndex,
    ]
  );

  const availableCategories = useMemo(
    () => pageData.availableCategories,
    [pageData.availableCategories]
  );

  const existingCodes = useMemo(
    () => pageData.items.map((v) => v.videoCode),
    [pageData.items]
  );

  const nextDisplayOrder = useMemo(() => {
    const maxPageOrder = pageData.items.reduce(
      (max, item) => Math.max(max, item.displayOrder),
      0
    );
    return Math.max(pageData.stats.total + 1, maxPageOrder + 1);
  }, [pageData.items, pageData.stats.total]);

  const createItem = useCallback(
    async (values: VideoFormPayload): Promise<VideoItem> => {
      if (submitting) {
        throw new Error('Submission already in progress.');
      }
      setSubmitting(true);
      try {
        const created = await videosAdminService.createItem(values);
        flushNow('');
        setQuery((prev) => ({
          ...prev,
          search: '',
          status: 'All',
          category: 'All',
          videoType: 'All',
          visibilityFilter: 'all',
          sortBy: 'updatedAt',
          sortDir: 'desc',
          page: 1,
        }));
        reload();
        return created;
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, flushNow, reload]
  );

  const updateItem = useCallback(
    async (id: string, values: VideoFormPayload): Promise<VideoItem> => {
      if (submitting) {
        throw new Error('Submission already in progress.');
      }
      setSubmitting(true);
      try {
        const updated = await videosAdminService.updateItem(id, values);
        reload();
        return updated;
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, reload]
  );

  const toggleStatus = useCallback(
    async (item: VideoItem): Promise<VideoItem> => {
      const next = item.status === 'Published' ? 'Draft' : 'Published';
      const updated = await videosAdminService.toggleStatus(item.id, next);
      reload();
      return updated;
    },
    [reload]
  );

  const toggleFeatured = useCallback(
    async (item: VideoItem): Promise<VideoItem> => {
      const updated = await videosAdminService.toggleFeatured(
        item.id,
        !item.featured
      );
      reload();
      return updated;
    },
    [reload]
  );

  const toggleDownloadAccess = useCallback(
    async (item: VideoItem): Promise<VideoItem> => {
      const updated = await videosAdminService.updateDownloadAccess(
        item.id,
        !item.downloadable
      );
      reload();
      return updated;
    },
    [reload]
  );

  const deleteItem = useCallback(
    async (id: string): Promise<void> => {
      await videosAdminService.deleteItem(id);
      reload();
    },
    [reload]
  );

  return {
    items: pageData.items,
    paginated,
    stats,
    availableCategories,
    query,
    loading,
    searching: searching || isDebouncing,
    error,
    submitting,
    existingCodes,
    nextDisplayOrder,
    updateQuery,
    flushSearch: flushNow,
    resetFilters,
    reload,
    createItem,
    updateItem,
    toggleStatus,
    toggleFeatured,
    toggleDownloadAccess,
    deleteItem,
  };
}
