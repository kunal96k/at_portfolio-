import { Suspense, lazy, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Film, Sparkles, Video as VideoIcon } from 'lucide-react';
import { ContactSection } from '../components/ContactSection';
import { OutlineButton } from '../components/OutlineButton';
import { PublicFilterToolbar } from '../components/PublicFilterToolbar';
import { PublicPagination } from '../components/PublicPagination';
import { VideoCard } from '../components/VideoCard';
import { usePublicVideos } from '../hooks/usePublicVideos';
import { useResponsiveReveal } from '../hooks/useResponsiveReveal';
import type { VideoItem } from '../services/videoService';

const LazyVideoModal = lazy(() =>
  import('../components/VideoModal').then((m) => ({ default: m.VideoModal }))
);

interface VideosPageProps {
  onNavigate: (path: string) => void;
}

const SOURCE_OPTIONS = [
  { value: 'All', label: 'All Sources' },
  { value: 'YOUTUBE', label: 'YouTube' },
  { value: 'GOOGLE_DRIVE', label: 'Google Drive' },
  { value: 'SERVER_FILE', label: 'Uploaded Clips' },
  { value: 'DIRECT_URL', label: 'Direct Video' },
];

export function VideosPage({ onNavigate }: VideosPageProps) {
  const {
    query,
    pageData,
    loading,
    isDebouncing,
    setSearch,
    flushSearch,
    setCategory,
    setVideoType,
    setFeaturedOnly,
    setSort,
    setPage,
    resetFilters,
  } = usePublicVideos({ size: 12 });

  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const revealConfig = useResponsiveReveal();

  const categories = useMemo(() => {
    const unique = new Set<string>(['All', ...pageData.availableCategories]);
    if (query.category && query.category !== 'All') {
      unique.add(query.category);
    }
    return Array.from(unique);
  }, [pageData.availableCategories, query.category]);

  const activeModalIndex = useMemo(() => {
    if (!selectedVideo) return -1;
    return pageData.items.findIndex((item) => item.id === selectedVideo.id);
  }, [pageData.items, selectedVideo]);

  const hasActiveFilter =
    Boolean(query.search.trim()) ||
    query.category !== 'All' ||
    query.videoType !== 'All' ||
    query.featuredOnly ||
    query.sortBy !== 'displayOrder' ||
    query.sortDir !== 'asc';

  const sortSelectValue = `${query.sortBy}:${query.sortDir}`;
  const startItem =
    pageData.totalItems > 0 ? pageData.page * pageData.size + 1 : 0;
  const endItem = Math.min(
    pageData.totalItems,
    (pageData.page + 1) * pageData.size
  );

  return (
    <main className="min-h-screen bg-white dark:bg-[#1A1A1B] transition-colors duration-300">
      {/* Hero section matching GalleryPage */}
      <section className="relative pt-28 pb-10 sm:pt-36 sm:pb-14 lg:pt-40 lg:pb-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
          >
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#5E67E6]/10 dark:bg-[#D0FF71]/15 px-3.5 py-1 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#5E67E6] dark:text-[#D0FF71]">
                <VideoIcon className="h-3.5 w-3.5" aria-hidden="true" />
                VIDEO LIBRARY
              </span>
              <h1 className="mt-4 font-display text-[44px] sm:text-[64px] lg:text-[76px] font-bold uppercase leading-[0.95] tracking-[-0.02em] text-[#303030] dark:text-white">
                VIDEOS
              </h1>
              <p className="mt-4 max-w-2xl text-[15px] sm:text-[17px] leading-relaxed text-[#5C5C5C] dark:text-[#A3A3A3]">
                Explore curated walkthroughs, lab sessions, event highlights,
                and technical showcases inside our fullscreen interactive video
                player.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[13px] font-medium text-[#5C5C5C] dark:text-white/75">
              <div className="rounded-2xl bg-[#F5F5F5] dark:bg-[#2C2C2D] px-4 py-2.5">
                <span className="font-bold text-[#303030] dark:text-white tabular-nums">
                  {pageData.stats.published}
                </span>{' '}
                Published Videos
              </div>
              {pageData.stats.featured > 0 && (
                <div className="rounded-2xl bg-[#F5F5F5] dark:bg-[#2C2C2D] px-4 py-2.5">
                  <span className="font-bold text-[#5E67E6] dark:text-[#D0FF71] tabular-nums">
                    {pageData.stats.featured}
                  </span>{' '}
                  Featured
                </div>
              )}
            </div>
          </motion.div>

          {/* Shared Search, Filter & Sort Toolbar */}
          <PublicFilterToolbar
            className="mt-10"
            tabsAriaLabel="Filter videos by category"
            tabs={categories.map((category) => ({
              value: category,
              label: category,
            }))}
            activeTab={query.category}
            onTabChange={setCategory}
            featuredToggle={{
              active: query.featuredOnly,
              onToggle: () => setFeaturedOnly(!query.featuredOnly),
            }}
            searchValue={query.search}
            searchPlaceholder="Search videos, topics, tags..."
            searchAriaLabel="Search videos"
            onSearchChange={setSearch}
            onSearchSubmit={() => flushSearch()}
            onClearSearch={() => {
              setSearch('');
              flushSearch('');
            }}
            isSearching={isDebouncing || (loading && pageData.items.length > 0)}
            extraSelects={[
              {
                ariaLabel: 'Filter videos by source type',
                value: query.videoType,
                options: SOURCE_OPTIONS,
                onChange: setVideoType,
              },
            ]}
            sort={{
              ariaLabel: 'Sort videos',
              value: sortSelectValue,
              options: [
                { value: 'displayOrder:asc', label: 'Curated Order' },
                { value: 'publishedAt:desc', label: 'Newest First' },
                { value: 'createdAt:desc', label: 'Recently Added' },
              ],
              onChange: (value) => {
                const [sortBy, sortDir] = value.split(':') as [
                  'displayOrder' | 'createdAt' | 'publishedAt',
                  'asc' | 'desc',
                ];
                setSort(sortBy, sortDir);
              },
            }}
            showReset={hasActiveFilter}
            onReset={resetFilters}
          />
        </div>
      </section>

      {/* Video Grid */}
      <section className="pb-20 sm:pb-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
          {loading && pageData.items.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-[22px] bg-[#F5F5F5] dark:bg-[#2C2C2D] animate-pulse"
                >
                  <div className="aspect-video w-full bg-black/10 dark:bg-white/10" />
                  <div className="space-y-3 p-6">
                    <div className="h-4 w-24 rounded-full bg-black/10 dark:bg-white/10" />
                    <div className="h-5 w-4/5 rounded bg-black/10 dark:bg-white/10" />
                    <div className="h-4 w-full rounded bg-black/10 dark:bg-white/10" />
                    <div className="h-4 w-2/3 rounded bg-black/10 dark:bg-white/10" />
                  </div>
                </div>
              ))}
            </div>
          ) : pageData.items.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={revealConfig.viewport}
              transition={{ duration: revealConfig.duration }}
              className="flex flex-col items-center justify-center rounded-[24px] border border-dashed border-black/15 dark:border-white/15 bg-[#FAFAFA] dark:bg-[#242426] px-6 py-16 text-center"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5E67E6]/10 dark:bg-[#D0FF71]/15 text-[#5E67E6] dark:text-[#D0FF71]">
                {hasActiveFilter ? (
                  <Sparkles className="h-7 w-7" aria-hidden="true" />
                ) : (
                  <Film className="h-7 w-7" aria-hidden="true" />
                )}
              </div>
              <h2 className="mt-4 text-[20px] font-bold text-[#303030] dark:text-white">
                {hasActiveFilter
                  ? 'No matching videos found'
                  : 'Videos are coming soon'}
              </h2>
              <p className="mt-2 max-w-md text-[14.5px] text-[#5C5C5C] dark:text-[#A3A3A3]">
                {hasActiveFilter
                  ? 'Try adjusting your category, source type, or search keywords to browse all published videos.'
                  : 'New video uploads, demos, highlights, and recordings will appear here once published.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {hasActiveFilter ? (
                  <OutlineButton onClick={resetFilters}>
                    Reset Filters
                  </OutlineButton>
                ) : (
                  <OutlineButton onClick={() => onNavigate('/')}>
                    Back To Home
                  </OutlineButton>
                )}
              </div>
            </motion.div>
          ) : (
            <>
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 transition-opacity duration-200 ${
                  loading ? 'opacity-65' : 'opacity-100'
                }`}
              >
                {pageData.items.map((video) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    onSelect={setSelectedVideo}
                  />
                ))}
              </div>

              <PublicPagination
                ariaLabel="Videos pagination"
                itemLabel="videos"
                page={pageData.page}
                totalPages={pageData.totalPages}
                totalItems={pageData.totalItems}
                startItem={startItem}
                endItem={endItem}
                hasPrevious={pageData.hasPrevious}
                hasNext={pageData.hasNext}
                onPageChange={(nextPage) => {
                  setSelectedVideo(null);
                  setPage(nextPage);
                }}
              />
            </>
          )}
        </div>
      </section>

      {selectedVideo && (
        <Suspense fallback={null}>
          <LazyVideoModal
            video={selectedVideo}
            onClose={() => setSelectedVideo(null)}
            hasPrev={activeModalIndex > 0}
            hasNext={
              activeModalIndex >= 0 && activeModalIndex < pageData.items.length - 1
            }
            onPrev={() => {
              if (activeModalIndex > 0) {
                setSelectedVideo(pageData.items[activeModalIndex - 1]);
              }
            }}
            onNext={() => {
              if (
                activeModalIndex >= 0 &&
                activeModalIndex < pageData.items.length - 1
              ) {
                setSelectedVideo(pageData.items[activeModalIndex + 1]);
              }
            }}
            currentIndex={activeModalIndex >= 0 ? activeModalIndex : undefined}
            totalCount={pageData.items.length}
          />
        </Suspense>
      )}

      <ContactSection />
    </main>
  );
}
