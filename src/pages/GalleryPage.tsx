import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { ContactSection } from '../components/ContactSection';
import { FeaturedBadge } from '../components/FeaturedBadge';
import { OutlineButton } from '../components/OutlineButton';
import { PublicFilterToolbar } from '../components/PublicFilterToolbar';
import { PublicPagination } from '../components/PublicPagination';
import { SafeImage } from '../components/SafeImage';
import { TruncatedTextWithMore } from '../components/TruncatedTextWithMore';
import { usePublicGallery } from '../hooks/usePublicGallery';
import type { GalleryItem } from '../services/galleryService';

interface GalleryPageProps {
  onNavigate?: (path: string) => void;
}

export function GalleryPage({ onNavigate }: GalleryPageProps) {
  const {
    query,
    pageData,
    loading,
    isDebouncing,
    setSearch,
    flushSearch,
    setCategory,
    setFeaturedOnly,
    setSort,
    setPage,
    resetFilters,
  } = usePublicGallery();

  const [selectedPhoto, setSelectedPhoto] = useState<GalleryItem | null>(null);

  const visibleItems = pageData.items;
  const hasActiveFilter =
    query.category !== 'All' ||
    query.search.trim() !== '' ||
    query.featuredOnly;

  const startItem =
    pageData.totalItems === 0 ? 0 : pageData.page * pageData.size + 1;
  const endItem = Math.min(
    pageData.totalItems,
    pageData.page * pageData.size + visibleItems.length
  );

  useEffect(() => {
    if (!selectedPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPhoto(null);
      } else if (e.key === 'ArrowRight') {
        const idx = visibleItems.findIndex((p) => p.id === selectedPhoto.id);
        if (idx >= 0) {
          setSelectedPhoto(visibleItems[(idx + 1) % visibleItems.length]);
        }
      } else if (e.key === 'ArrowLeft') {
        const idx = visibleItems.findIndex((p) => p.id === selectedPhoto.id);
        if (idx >= 0) {
          setSelectedPhoto(
            visibleItems[
              (idx - 1 + visibleItems.length) % visibleItems.length
            ]
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPhoto, visibleItems]);

  const navigateLightbox = (direction: -1 | 1) => {
    if (!selectedPhoto || visibleItems.length === 0) return;
    const idx = visibleItems.findIndex((p) => p.id === selectedPhoto.id);
    if (idx < 0) return;
    const nextIdx =
      (idx + direction + visibleItems.length) % visibleItems.length;
    setSelectedPhoto(visibleItems[nextIdx]);
  };

  return (
    <main id="main-content" className="relative z-10">
      <section className="px-5 sm:px-8 pt-32 sm:pt-40 pb-14 sm:pb-20">
        <div className="mx-auto max-w-[1120px]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-[700px]"
          >
            <h1 className="font-display text-[56px] sm:text-[84px] lg:text-[104px] font-bold leading-[1.02] tracking-[-0.03em] uppercase text-[#303030] dark:text-white">
              GALLERY
            </h1>
            <p className="mt-5 text-[16px] sm:text-[18px] font-light leading-[1.6] text-[#303030] dark:text-white/80 max-w-[540px]">
              Snapshots of live lab environments, hands-on training setups,
              Cisco switch racks, and IT infrastructure workshops.
            </p>
          </motion.div>

          {/* Shared Search, Filter & Sort Toolbar */}
          {(pageData.totalItems > 0 || hasActiveFilter) && (
            <PublicFilterToolbar
              className="mt-10"
              tabsAriaLabel="Filter gallery images"
              tabs={[
                { value: 'All', label: 'All' },
                ...pageData.availableCategories.map((category) => ({
                  value: category,
                  label: category,
                })),
              ]}
              activeTab={query.category}
              onTabChange={setCategory}
              featuredToggle={{
                active: query.featuredOnly,
                onToggle: () => setFeaturedOnly(!query.featuredOnly),
              }}
              searchValue={query.search}
              searchPlaceholder="Search photos, topics, tags..."
              searchAriaLabel="Search gallery photos"
              clearSearchAriaLabel="Clear gallery search"
              onSearchChange={setSearch}
              onSearchSubmit={() => flushSearch(query.search)}
              onClearSearch={() => {
                setSearch('');
                flushSearch('');
              }}
              isSearching={loading || isDebouncing}
              sort={{
                ariaLabel: 'Sort gallery photos',
                value: `${query.sortBy}:${query.sortDir}`,
                options: [
                  { value: 'displayOrder:asc', label: 'Featured & Order' },
                  { value: 'takenAt:desc', label: 'Newest Photo Date' },
                  { value: 'createdAt:desc', label: 'Recently Added' },
                ],
                onChange: (value) => {
                  const [sortBy, sortDir] = value.split(':') as [
                    'displayOrder' | 'createdAt' | 'takenAt',
                    'asc' | 'desc',
                  ];
                  setSort(sortBy, sortDir);
                },
              }}
              showReset={hasActiveFilter}
              onReset={resetFilters}
            />
          )}

          {/* Loading Skeleton or Clean Empty State UI */}
          {loading && visibleItems.length === 0 ? (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2, 3, 4, 5].map((skeleton) => (
                <div
                  key={skeleton}
                  className="animate-pulse rounded-[22px] overflow-hidden bg-[#F5F5F5] dark:bg-[#2C2C2D]"
                >
                  <div className="aspect-[4/3] bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 w-24 rounded-full bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                    <div className="h-6 w-3/4 rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                    <div className="h-4 w-full rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="mt-12 rounded-[24px] border border-dashed border-[#D4D4D8] dark:border-[#3A3A3D] bg-[#F5F5F5] dark:bg-[#2C2C2D] px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white dark:bg-[#1E1E1F] text-[#5E67E6] dark:text-[#D0FF71] shadow-xs">
                <ImageIcon className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-[28px] sm:text-[34px] font-bold uppercase text-[#303030] dark:text-white">
                {hasActiveFilter
                  ? 'No Matching Gallery Photos Found'
                  : 'No Gallery Photos Available Right Now'}
              </h2>
              <p className="mx-auto mt-2.5 max-w-[540px] text-[15px] sm:text-[16px] font-light leading-[1.6] text-[#5C5C5C] dark:text-white/75">
                {hasActiveFilter
                  ? 'No photos match your current category, search, or featured filter. Clear filters to view all training lab snapshots.'
                  : 'Snapshots of Cisco networking racks, RHEL server labs, and workshops published from the Admin Dashboard will appear here automatically.'}
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {hasActiveFilter ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center justify-center rounded-full bg-[#5E67E6] dark:bg-[#D0FF71] px-6 py-2.5 text-[14px] font-medium text-white dark:text-[#1A1A1B] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                ) : (
                  onNavigate && (
                    <>
                      <OutlineButton
                        onClick={() => onNavigate('/upcoming-batches')}
                      >
                        UPCOMING BATCHES
                      </OutlineButton>
                      <OutlineButton onClick={() => onNavigate('/resources')}>
                        EXPLORE STUDY NOTES
                      </OutlineButton>
                    </>
                  )
                )}
              </div>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleItems.map((item, idx) => (
                <motion.button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedPhoto(item)}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: idx * 0.04 }}
                  aria-label={`Open gallery image: ${item.title}`}
                  className="group flex h-full flex-col text-left rounded-[22px] overflow-hidden bg-[#F5F5F5] dark:bg-[#2C2C2D] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E67E6] dark:focus-visible:ring-[#D0FF71]"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E2E2E5] dark:bg-[#1F1F21]">
                    <SafeImage
                      src={
                        item.imageUrl ||
                        '/assets/images/cisco_network_lab_1795164486189.jpg'
                      }
                      alt={item.altText || item.title}
                      className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                    />
                    {item.featured && (
                      <FeaturedBadge className="pointer-events-none absolute top-3 right-3" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-block rounded-full bg-white dark:bg-[#1E1E1F] px-3 py-1 text-[12px] font-medium text-[#5E67E6] dark:text-[#D0FF71]">
                        {item.category}
                      </span>
                      {item.takenAt && (
                        <span className="inline-flex items-center gap-1 text-[12px] font-light text-[#5C5C5C] dark:text-white/65 tabular-nums">
                          <Calendar className="w-3 h-3" aria-hidden="true" />
                          {item.takenAt}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-3 font-display text-[22px] font-bold uppercase leading-[1.2] text-[#303030] dark:text-white group-hover:text-[#5E67E6] dark:group-hover:text-[#D0FF71] transition-colors line-clamp-2">
                      {item.title}
                    </h2>
                    {item.caption && (
                      <div className="mt-1.5">
                        <TruncatedTextWithMore
                          lines={3}
                          text={item.caption}
                          asSpanTrigger
                          className="text-[14px] font-light leading-[1.55] text-[#5C5C5C] dark:text-white/70"
                        />
                      </div>
                    )}
                    {item.tags.length > 0 && (
                      <div className="mt-auto pt-3.5 flex flex-wrap gap-1.5">
                        {item.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-white/80 dark:bg-[#1E1E1F] px-2 py-0.5 text-[11px] font-medium text-[#5C5C5C] dark:text-white/70"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.button>
              ))}
            </div>
          )}

          {/* Server-Side Pagination UI (12 photos per page, compact ellipsis when > 10 pages) */}
          <PublicPagination
            ariaLabel="Gallery pages navigation"
            itemLabel="photos"
            page={pageData.page}
            totalPages={pageData.totalPages}
            totalItems={pageData.totalItems}
            startItem={startItem}
            endItem={endItem}
            hasPrevious={pageData.hasPrevious}
            hasNext={pageData.hasNext}
            onPageChange={setPage}
          />

          {visibleItems.length > 0 && onNavigate && (
            <div className="mt-12 flex flex-wrap items-center gap-4">
              <OutlineButton onClick={() => onNavigate('/blogs')}>
                READ BLOGS &amp; GUIDES
              </OutlineButton>
              <OutlineButton onClick={() => onNavigate('/resources')}>
                NOTES &amp; LAB WORKBOOKS
              </OutlineButton>
            </div>
          )}
        </div>
      </section>

      {/* Lightbox Modal (portaled above Navbar & page stacking contexts) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selectedPhoto && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={selectedPhoto.title}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedPhoto(null)}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 sm:p-8"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 12 }}
                  transition={{ duration: 0.22 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative flex max-h-[88vh] w-full max-w-[880px] flex-col overflow-y-auto rounded-[24px] bg-white dark:bg-[#1E1E1F] shadow-2xl"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPhoto(null)}
                    aria-label="Close image preview"
                    className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="relative flex max-h-[520px] aspect-[16/10] items-center justify-center bg-[#141415]">
                    <SafeImage
                      src={selectedPhoto.imageUrl}
                      alt={selectedPhoto.altText || selectedPhoto.title}
                      className="w-full h-full object-contain"
                    />
                    {visibleItems.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => navigateLightbox(-1)}
                          aria-label="Previous image"
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateLightbox(1)}
                          aria-label="Next image"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 text-white hover:bg-black/80 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="p-6 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[12px] font-medium uppercase tracking-wider text-[#5E67E6] dark:text-[#D0FF71]">
                        {selectedPhoto.category}
                      </span>
                      {selectedPhoto.featured && <FeaturedBadge />}
                      {selectedPhoto.takenAt && (
                        <span className="text-[12px] text-[#5C5C5C] dark:text-white/65 tabular-nums">
                          · {selectedPhoto.takenAt}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-[26px] font-bold uppercase text-[#303030] dark:text-white">
                      {selectedPhoto.title}
                    </h3>
                    {selectedPhoto.caption && (
                      <p className="text-[15px] font-light text-[#5C5C5C] dark:text-white/75">
                        {selectedPhoto.caption}
                      </p>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <ContactSection />
    </main>
  );
}
