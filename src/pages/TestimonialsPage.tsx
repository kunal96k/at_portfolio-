import { useState } from 'react';
import { motion } from 'motion/react';
import { MessageSquareQuote } from 'lucide-react';
import { ContactSection } from '../components/ContactSection';
import { OutlineButton } from '../components/OutlineButton';
import { PublicFilterToolbar } from '../components/PublicFilterToolbar';
import { PublicPagination } from '../components/PublicPagination';
import {
  TestimonialCard,
  TestimonialDetailModal,
} from '../components/TestimonialCardAndModal';
import { TestimonialsSection } from '../components/TestimonialsSection';
import { usePublicTestimonials } from '../hooks/usePublicTestimonials';
import type { StudentTestimonial } from '../services/testimonialsService';

interface TestimonialsPageProps {
  onNavigate: (path: string) => void;
}

export function TestimonialsPage({ onNavigate }: TestimonialsPageProps) {
  const [selectedTestimonial, setSelectedTestimonial] =
    useState<StudentTestimonial | null>(null);
  const {
    query,
    pageData,
    loading,
    isDebouncing,
    setSearch,
    flushSearch,
    setCourseTrack,
    setFeaturedOnly,
    setSort,
    setPage,
    resetFilters,
  } = usePublicTestimonials({ size: 6 });

  const visibleItems = pageData.items;
  const hasActiveFilter =
    query.courseTrack !== 'All' ||
    query.search.trim() !== '' ||
    query.featuredOnly;

  const startItem =
    pageData.totalItems === 0 ? 0 : pageData.page * pageData.size + 1;
  const endItem = Math.min(
    pageData.totalItems,
    pageData.page * pageData.size + visibleItems.length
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
              className="max-w-[740px]"
            >
              <h1 className="font-display text-[56px] sm:text-[84px] lg:text-[104px] font-bold leading-[1.02] tracking-[-0.03em] uppercase text-[#303030] dark:text-white">
                STUDENT TESTIMONIALS
              </h1>
              <p className="mt-5 text-[16px] sm:text-[18px] font-light leading-[1.6] text-[#303030] dark:text-white/80 max-w-[600px]">
                Real placed learner photos and written testimonials from alumni trained across Linux,
                Cisco networking, Windows Server, virtualization, and cloud batches.
              </p>
            </motion.div>
          </div>

          {/* Shared Search, Filter & Sort Toolbar */}
          {(pageData.totalItems > 0 || hasActiveFilter) && (
            <PublicFilterToolbar
              className="mt-10"
              tabsAriaLabel="Filter student testimonials by course track"
              tabs={[
                { value: 'All', label: 'All' },
                ...pageData.availableCourseTracks.map((track) => ({
                  value: track,
                  label: track,
                })),
              ]}
              activeTab={query.courseTrack}
              onTabChange={setCourseTrack}
              featuredToggle={{
                active: query.featuredOnly,
                onToggle: () => setFeaturedOnly(!query.featuredOnly),
              }}
              searchValue={query.search}
              searchPlaceholder="Search students, roles, companies..."
              searchAriaLabel="Search student testimonials"
              clearSearchAriaLabel="Clear testimonials search"
              onSearchChange={setSearch}
              onSearchSubmit={() => flushSearch(query.search)}
              onClearSearch={() => {
                setSearch('');
                flushSearch('');
              }}
              isSearching={loading || isDebouncing}
              sort={{
                ariaLabel: 'Sort student testimonials',
                value: `${query.sortBy}:${query.sortDir}`,
                options: [
                  { value: 'displayOrder:asc', label: 'Featured & Order' },
                  { value: 'createdAt:desc', label: 'Recently Added' },
                  { value: 'studentName:asc', label: 'Student Name (A–Z)' },
                ],
                onChange: (value) => {
                  const [sortBy, sortDir] = value.split(':') as [
                    'displayOrder' | 'createdAt' | 'studentName',
                    'asc' | 'desc',
                  ];
                  setSort(sortBy, sortDir);
                },
              }}
              showReset={hasActiveFilter}
              onReset={resetFilters}
            />
          )}

          {/* Testimonials Grid, Skeleton Loaders, or Verified Empty State */}
          <div className="mt-10">
            {loading && visibleItems.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="animate-pulse rounded-[22px] bg-[#F5F5F5] dark:bg-[#2C2C2D] p-7 space-y-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-16 h-16 rounded-full bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                      <div className="space-y-2 flex-1">
                        <div className="h-4 w-32 rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                        <div className="h-3 w-44 rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                      </div>
                    </div>
                    <div className="h-3.5 w-36 rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                    <div className="space-y-2">
                      <div className="h-3 w-full rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                      <div className="h-3 w-5/6 rounded bg-[#E2E2E6] dark:bg-[#3A3A3D]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-[#D6D6DA] dark:border-[#3A3A3D] bg-[#F8F8FA] dark:bg-[#232325] p-8 sm:p-12 text-center">
                <div className="mx-auto w-12 h-12 rounded-full bg-[#5E67E6]/10 dark:bg-[#D0FF71]/15 text-[#5E67E6] dark:text-[#D0FF71] flex items-center justify-center">
                  <MessageSquareQuote className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-display text-[30px] font-bold uppercase text-[#303030] dark:text-white">
                  {hasActiveFilter
                    ? 'NO MATCHING TESTIMONIALS FOUND'
                    : 'VERIFIED STUDENT TESTIMONIALS'}
                </h2>
                <p className="mt-2 mx-auto max-w-[520px] text-[15px] sm:text-[16px] font-light leading-[1.6] text-[#5C5C5C] dark:text-white/75">
                  {hasActiveFilter
                    ? 'No student reviews match your selected track, search keyword, or featured filter. Reset filters to view all placed alumni stories.'
                    : 'Verified student reviews and placement outcomes published from the Admin Dashboard will appear here automatically.'}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  {hasActiveFilter ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center justify-center rounded-full bg-[#5E67E6] dark:bg-[#D0FF71] px-6 py-2.5 text-[14px] font-medium text-white dark:text-[#1A1A1B] cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  ) : (
                    <>
                      <OutlineButton onClick={() => onNavigate('/upcoming-batches')}>
                        EXPLORE TRAINING
                      </OutlineButton>
                      <OutlineButton onClick={() => onNavigate('/contact')}>
                        BOOK CONSULTATION
                      </OutlineButton>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleItems.map((item) => (
                  <TestimonialCard
                    key={item.id}
                    testimonial={item}
                    onOpenModal={setSelectedTestimonial}
                    avatarSizeClass="w-16 h-16"
                  />
                ))}
              </div>
            )}
          </div>

          <TestimonialDetailModal
            testimonial={selectedTestimonial}
            onClose={() => setSelectedTestimonial(null)}
          />

          {/* Server-Side Pagination UI (6 stories per page, compact ellipsis when > 10 pages) */}
          <PublicPagination
            ariaLabel="Testimonials pagination"
            itemLabel="testimonials"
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

      {/* Corporate Partners & Why Learn Credibility Section (no duplicate student cards) */}
      <TestimonialsSection onNavigate={onNavigate} showStudentCards={false} />

      <ContactSection />
    </main>
  );
}
