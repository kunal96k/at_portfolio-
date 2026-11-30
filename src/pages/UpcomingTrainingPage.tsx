import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  ChevronDown,
  Clock,
  Download,
  MapPin,
  Users,
} from 'lucide-react';
import { BatchEmptyStateCard } from '../components/BatchEmptyStateCard';
import { BatchEmptyStateModal } from '../components/BatchEmptyStateModal';
import { ContactSection } from '../components/ContactSection';
import { FeaturedBadge } from '../components/FeaturedBadge';
import { OutlineButton } from '../components/OutlineButton';
import { PublicDetailModal } from '../components/PublicDetailModal';
import { PublicFilterToolbar } from '../components/PublicFilterToolbar';
import { PublicPagination } from '../components/PublicPagination';
import { SafeImage } from '../components/SafeImage';
import { TruncatedTextWithMore } from '../components/TruncatedTextWithMore';
import {
  usePublicBatches,
  type PublicBatchSortBy,
} from '../hooks/usePublicBatches';
import {
  formatBatchDateDisplay,
  formatBatchTimeDisplay,
  type ManagedBatch,
} from '../services/batchesService';
import { sanitizeSafeHref } from '../utils/scrollMath';

interface UpcomingTrainingPageProps {
  onContactClick: () => void;
  onNavigate?: (path: string) => void;
}

export function UpcomingTrainingPage({
  onContactClick,
  onNavigate,
}: UpcomingTrainingPageProps) {
  const [selectedBatch, setSelectedBatch] = useState<ManagedBatch | null>(
    null
  );
  const {
    batches,
    query,
    pageData,
    loading,
    isDebouncing,
    setSearch,
    flushSearch,
    setCategory,
    setSort,
    setPage,
    resetFilters,
  } = usePublicBatches();

  const [expandedId, setExpandedId] = useState<string | null>(
    () => batches[0]?.id ?? null
  );
  const [emptyModalOpen, setEmptyModalOpen] = useState(false);
  const autoShownForEmptyRef = useRef(false);

  const hasActiveFilter =
    query.category !== 'All' || query.search.trim() !== '';

  // Sync accordion selection and open empty-state prompt only when DB actually has 0 upcoming batches
  useEffect(() => {
    if (loading) return;

    if (batches.length === 0) {
      setExpandedId(null);
      if (!hasActiveFilter && !autoShownForEmptyRef.current) {
        autoShownForEmptyRef.current = true;
        setEmptyModalOpen(true);
      }
      return;
    }

    autoShownForEmptyRef.current = false;
    setEmptyModalOpen(false);
    setExpandedId((prev) =>
      prev && batches.some((b) => b.id === prev) ? prev : batches[0].id
    );
  }, [batches, loading, hasActiveFilter]);

  const startItem =
    pageData.totalItems === 0 ? 0 : pageData.page * pageData.size + 1;
  const endItem = Math.min(
    pageData.totalItems,
    pageData.page * pageData.size + batches.length
  );

  return (
    <main id="main-content" className="relative z-10">
      <section className="px-5 sm:px-8 pt-32 sm:pt-40 pb-12 sm:pb-16">
        <div className="mx-auto max-w-[1120px]">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-[760px]"
            >
              <h1 className="font-display text-[56px] sm:text-[84px] lg:text-[104px] font-bold leading-[1.02] tracking-[-0.03em] uppercase text-[#303030] dark:text-white">
                UPCOMING BATCHES
              </h1>
              <p className="mt-5 text-[16px] sm:text-[18px] font-light leading-[1.6] text-[#303030] dark:text-white/80 max-w-[600px]">
                Explore upcoming hands-on cohorts in Red Hat Linux (RHEL), Cisco
                CCNA, AWS Cloud Architecture, and DevOps &amp; Automation. Only
                active upcoming schedules open for enrollment are shown here.
              </p>
            </motion.div>
          </div>

          {/* Shared Search, Filter & Sort Toolbar */}
          {(pageData.totalItems > 0 || hasActiveFilter) && (
            <PublicFilterToolbar
              className="mt-10"
              tabsAriaLabel="Filter upcoming training batches"
              tabs={[
                { value: 'All', label: 'All' },
                ...pageData.availableCategories.map((cat) => ({
                  value: cat,
                  label: cat,
                })),
              ]}
              activeTab={query.category}
              onTabChange={setCategory}
              searchValue={query.search}
              searchPlaceholder="Search batches…"
              searchAriaLabel="Search upcoming batches"
              clearSearchAriaLabel="Clear batch search"
              onSearchChange={setSearch}
              onSearchSubmit={() => flushSearch(query.search)}
              onClearSearch={() => {
                setSearch('');
                flushSearch('');
              }}
              isSearching={isDebouncing || (loading && batches.length > 0)}
              sort={{
                ariaLabel: 'Sort upcoming batches',
                value: `${query.sortBy}:${query.sortDir}`,
                options: [
                  { value: 'displayOrder:asc', label: 'Upcoming Schedule' },
                  { value: 'batchStartAt:asc', label: 'Starting Soonest' },
                  { value: 'createdAt:desc', label: 'Latest Batches' },
                  { value: 'title:asc', label: 'Title (A–Z)' },
                ],
                onChange: (value) => {
                  const [sortBy, sortDir] = value.split(':') as [
                    PublicBatchSortBy,
                    'asc' | 'desc',
                  ];
                  setSort(sortBy, sortDir);
                },
              }}
              showReset={hasActiveFilter}
              onReset={resetFilters}
            />
          )}

          {/* Loading Skeleton, Empty State UI, or Upcoming Batch Cards matching Home Layout */}
          <div className="mt-10">
            {loading && batches.length === 0 ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="flex flex-col overflow-hidden rounded-[22px] bg-[#F5F5F5] dark:bg-[#2C2C2D] animate-pulse"
                  >
                    <div className="aspect-[16/10] w-full bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                    <div className="space-y-3 p-6">
                      <div className="flex items-center justify-between">
                        <div className="h-5 w-24 rounded-full bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                        <div className="h-4 w-20 rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                      </div>
                      <div className="h-7 w-3/4 rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                      <div className="h-4 w-full rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                      <div className="h-4 w-2/3 rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : batches.length === 0 ? (
              hasActiveFilter ? (
                <BatchEmptyStateCard
                  variant="category"
                  selectedCategory={
                    query.category !== 'All'
                      ? query.category
                      : `"${query.search.trim()}"`
                  }
                  onOpenModal={() => setEmptyModalOpen(true)}
                  onShowAllCategories={resetFilters}
                  onContactClick={onContactClick}
                />
              ) : (
                <BatchEmptyStateCard
                  variant="all"
                  onOpenModal={() => setEmptyModalOpen(true)}
                  onContactClick={onContactClick}
                  onNavigateResources={
                    onNavigate ? () => onNavigate('/resources') : undefined
                  }
                />
              )
            ) : (
              <div
                className={`grid grid-cols-1 gap-6 ${
                  batches.length === 1
                    ? 'max-w-xl'
                    : batches.length === 2
                      ? 'md:grid-cols-2'
                      : 'md:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {batches.map((program, idx) => {
                  const isOpen = expandedId === program.id;
                  const modules =
                    program.modules.length > 0
                      ? program.modules
                      : program.detailedContent
                          .split(/\r?\n/)
                          .map((l) => l.trim())
                          .filter(Boolean);
                  return (
                    <motion.article
                      key={program.id}
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.5,
                        delay: idx * 0.05,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="group flex h-full flex-col overflow-hidden rounded-[22px] bg-[#F5F5F5] dark:bg-[#2C2C2D]"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#E2E2E5] dark:bg-[#1F1F21]">
                        <SafeImage
                          src={program.coverImage}
                          alt={program.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {program.featured && (
                          <FeaturedBadge className="pointer-events-none absolute top-3 right-3" />
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-block rounded-full bg-[#5E67E6] dark:bg-[#D0FF71] px-3 py-0.5 text-[12px] font-medium text-white dark:text-[#1A1A1B]">
                              {program.category}
                            </span>
                            {program.learningLevel && (
                              <span className="rounded-full bg-white/80 dark:bg-[#1F1F21] px-2.5 py-0.5 text-[11.5px] font-medium text-[#303030] dark:text-white/80">
                                {program.learningLevel}
                              </span>
                            )}
                          </div>
                          <span className="text-[12px] font-medium text-[#5C5C5C] dark:text-white/65">
                            {formatBatchDateDisplay(program.batchDate)}
                          </span>
                        </div>

                        <h2 className="mt-3 font-display text-[24px] sm:text-[26px] font-bold uppercase leading-[1.18] text-[#303030] dark:text-white group-hover:text-[#5E67E6] dark:group-hover:text-[#D0FF71] transition-colors line-clamp-2">
                          {program.title}
                        </h2>

                        {program.relatedCourse && (
                          <p className="mt-1 text-[12.5px] font-medium text-[#5E67E6] dark:text-[#D0FF71] line-clamp-1">
                            {program.relatedCourse}
                          </p>
                        )}

                        <div className="mt-2.5">
                          <TruncatedTextWithMore
                            lines={3}
                            text={program.shortDescription}
                            className="text-[14.5px] font-light leading-[1.6] text-[#5C5C5C] dark:text-white/75"
                            ariaLabel={`Read full batch description for ${program.title}`}
                            onMore={() => setSelectedBatch(program)}
                          />
                        </div>

                        {/* Schedule Metadata */}
                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-light text-[#5C5C5C] dark:text-white/70">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-[#5E67E6] dark:text-[#D0FF71]" />
                            {formatBatchDateDisplay(program.batchDate)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-[#5E67E6] dark:text-[#D0FF71]" />
                            {formatBatchTimeDisplay(program.batchTime)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#5E67E6] dark:text-[#D0FF71]" />
                            {program.mode} · {program.seatsTotal} seats
                          </span>
                          {program.location && (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#5E67E6] dark:text-[#D0FF71]" />
                              {program.location}
                            </span>
                          )}
                        </div>

                        {/* Optional Expandable Syllabus */}
                        {modules.length > 0 && (
                          <div className="mt-4 border-t border-[#E2E2E4] dark:border-[#3A3A3D] pt-3">
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() =>
                                setExpandedId(isOpen ? null : program.id)
                              }
                              className="w-full flex items-center justify-between text-left py-1 text-[14px] font-medium text-[#303030] dark:text-white cursor-pointer"
                            >
                              <span>Key Lab Modules ({modules.length})</span>
                              <ChevronDown
                                className={`w-4 h-4 transition-transform duration-200 ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </button>

                            <AnimatePresence initial={false}>
                              {isOpen && (
                                <motion.ul
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{
                                    duration: 0.24,
                                    ease: [0.16, 1, 0.3, 1],
                                  }}
                                  className="overflow-hidden mt-2.5 space-y-2"
                                >
                                  {modules.map((mod, mIdx) => (
                                    <li
                                      key={`${mod}-${mIdx}`}
                                      className="flex items-start gap-2 text-[13.5px] font-light text-[#303030] dark:text-white/80"
                                    >
                                      <span className="font-display text-[14px] font-bold text-[#5E67E6] dark:text-[#D0FF71] tabular-nums">
                                        {String(mIdx + 1).padStart(2, '0')}.
                                      </span>
                                      <span>{mod}</span>
                                    </li>
                                  ))}
                                </motion.ul>
                              )}
                            </AnimatePresence>
                          </div>
                        )}

                        <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                          <OutlineButton onClick={onContactClick}>
                            ENQUIRE FOR BATCH
                          </OutlineButton>

                          {program.attachments.length > 0 &&
                            sanitizeSafeHref(program.attachments[0]?.url) && (
                              <a
                                href={sanitizeSafeHref(program.attachments[0]?.url)!}
                                download={program.attachments[0].name}
                                className="inline-flex items-center gap-2 rounded-full border border-[#303030]/20 dark:border-white/20 px-4 py-2.5 text-[13px] font-medium text-[#303030] dark:text-white/90 hover:bg-[#303030] hover:text-white dark:hover:bg-white dark:hover:text-[#1A1A1B] transition-colors"
                              >
                                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Syllabus PDF</span>
                              </a>
                            )}
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>

          <PublicDetailModal
            open={Boolean(selectedBatch)}
            onClose={() => setSelectedBatch(null)}
            titleId="upcoming-batch-modal-title"
            closeLabel="Close batch details"
            maxWidthClass="max-w-[700px]"
          >
            {selectedBatch && (() => {
              const modalModules =
                selectedBatch.modules.length > 0
                  ? selectedBatch.modules
                  : selectedBatch.detailedContent
                      .split(/\r?\n/)
                      .map((l) => l.trim())
                      .filter(Boolean);
              return (
                <div>
                  <div className="flex max-h-[460px] aspect-[16/10] w-full items-center justify-center overflow-hidden bg-[#141415]">
                    <SafeImage
                      src={selectedBatch.coverImage}
                      alt={selectedBatch.title}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-block rounded-full bg-[#5E67E6] dark:bg-[#D0FF71] px-3 py-0.5 text-[12px] font-medium text-white dark:text-[#1A1A1B]">
                          {selectedBatch.category}
                        </span>
                        {selectedBatch.learningLevel && (
                          <span className="rounded-full bg-[#F5F5F5] dark:bg-[#2C2C2D] px-2.5 py-0.5 text-[12px] font-medium text-[#303030] dark:text-white/80">
                            {selectedBatch.learningLevel}
                          </span>
                        )}
                        {selectedBatch.featured && <FeaturedBadge />}
                      </div>
                      <span className="text-[12.5px] font-medium text-[#5C5C5C] dark:text-white/70">
                        {formatBatchDateDisplay(selectedBatch.batchDate)}
                      </span>
                    </div>

                    <h3
                      id="upcoming-batch-modal-title"
                      className="mt-3 font-display text-[26px] sm:text-[32px] font-bold uppercase leading-[1.15] text-[#303030] dark:text-white"
                    >
                      {selectedBatch.title}
                    </h3>

                    {selectedBatch.relatedCourse && (
                      <p className="mt-1 text-[13px] font-medium text-[#5E67E6] dark:text-[#D0FF71]">
                        {selectedBatch.relatedCourse}
                      </p>
                    )}

                    <p className="mt-3 whitespace-pre-line text-[15px] font-light leading-[1.65] text-[#303030] dark:text-white/80">
                      {selectedBatch.shortDescription}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-light text-[#5C5C5C] dark:text-white/70">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#5E67E6] dark:text-[#D0FF71]" />
                        {formatBatchDateDisplay(selectedBatch.batchDate)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#5E67E6] dark:text-[#D0FF71]" />
                        {formatBatchTimeDisplay(selectedBatch.batchTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#5E67E6] dark:text-[#D0FF71]" />
                        {selectedBatch.mode} · {selectedBatch.seatsTotal} seats
                      </span>
                      {selectedBatch.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#5E67E6] dark:text-[#D0FF71]" />
                          {selectedBatch.location}
                        </span>
                      )}
                    </div>

                    {modalModules.length > 0 && (
                      <div className="mt-5 border-t border-[#E2E2E4] dark:border-[#3A3A3D] pt-4">
                        <h4 className="text-[14px] font-semibold text-[#303030] dark:text-white">
                          Key Lab Modules ({modalModules.length})
                        </h4>
                        <ul className="mt-2.5 space-y-2">
                          {modalModules.map((mod, mIdx) => (
                            <li
                              key={`${mod}-${mIdx}`}
                              className="flex items-start gap-2 text-[13.5px] font-light text-[#303030] dark:text-white/80"
                            >
                              <span className="font-display text-[14px] font-bold text-[#5E67E6] dark:text-[#D0FF71] tabular-nums">
                                {String(mIdx + 1).padStart(2, '0')}.
                              </span>
                              <span>{mod}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                      <OutlineButton
                        onClick={() => {
                          setSelectedBatch(null);
                          onContactClick();
                        }}
                      >
                        ENQUIRE FOR BATCH
                      </OutlineButton>

                      {selectedBatch.attachments.length > 0 &&
                        sanitizeSafeHref(selectedBatch.attachments[0]?.url) && (
                          <a
                            href={sanitizeSafeHref(selectedBatch.attachments[0]?.url)!}
                            download={selectedBatch.attachments[0].name}
                            className="inline-flex items-center gap-2 rounded-full border border-[#303030]/20 dark:border-white/20 px-4 py-2.5 text-[13px] font-medium text-[#303030] dark:text-white/90 hover:bg-[#303030] hover:text-white dark:hover:bg-white dark:hover:text-[#1A1A1B] transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Syllabus PDF</span>
                          </a>
                        )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </PublicDetailModal>

          {/* Server-Side Pagination UI (5 upcoming batches per page, compact ellipsis when > 10 pages) */}
          <PublicPagination
            ariaLabel="Upcoming batches navigation"
            itemLabel="batches"
            page={pageData.page}
            totalPages={pageData.totalPages}
            totalItems={pageData.totalItems}
            startItem={startItem}
            endItem={endItem}
            hasPrevious={pageData.hasPrevious}
            hasNext={pageData.hasNext}
            onPageChange={setPage}
          />
        </div>
      </section>

      <BatchEmptyStateModal
        open={emptyModalOpen}
        initialCategory={query.category}
        onClose={() => setEmptyModalOpen(false)}
        onContactClick={onContactClick}
        onNavigate={onNavigate}
      />

      <ContactSection />
    </main>
  );
}
