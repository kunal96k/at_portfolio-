import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Video as VideoIcon } from 'lucide-react';
import { usePublicVideos } from '../hooks/usePublicVideos';
import { useResponsiveReveal } from '../hooks/useResponsiveReveal';
import type { VideoItem } from '../services/videoService';
import { OutlineButton } from './OutlineButton';
import { VideoCard } from './VideoCard';

const LazyVideoModal = lazy(() =>
  import('./VideoModal').then((m) => ({ default: m.VideoModal }))
);

interface VideosCarouselSectionProps {
  onNavigate: (path: string) => void;
}

const HOME_VIDEOS_LIMIT = 10;
const AUTO_SLIDE_MS = 4500;

/**
 * Lazy-loaded homepage carousel for Featured Lab & Training Videos (max 10).
 * Defers network fetching until the section nears the viewport and renders
 * lightweight thumbnail cards until a user clicks to launch the player modal.
 */
export function VideosCarouselSection({
  onNavigate,
}: VideosCarouselSectionProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [itemsPerView, setItemsPerView] = useState(3);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);

  const revealConfig = useResponsiveReveal();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updatePerView = () => {
      const width = window.innerWidth;
      if (width < 640) setItemsPerView(1);
      else if (width < 1024) setItemsPerView(2);
      else setItemsPerView(3);
    };
    updatePerView();
    window.addEventListener('resize', updatePerView, { passive: true });
    return () => window.removeEventListener('resize', updatePerView);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      return;
    }
    const target = sentinelRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const { pageData, loading } = usePublicVideos({
    featuredOnly: true,
    size: HOME_VIDEOS_LIMIT,
    enabled: hasEnteredView,
  });

  const items = pageData.items.slice(0, HOME_VIDEOS_LIMIT);
  const maxSlideIndex = Math.max(0, items.length - itemsPerView);

  useEffect(() => {
    setSlideIndex((prev) => Math.min(prev, maxSlideIndex));
  }, [maxSlideIndex]);

  useEffect(() => {
    if (
      !hasEnteredView ||
      loading ||
      isPaused ||
      selectedVideo !== null ||
      maxSlideIndex <= 0
    ) {
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev >= maxSlideIndex ? 0 : prev + 1));
    }, AUTO_SLIDE_MS);

    return () => window.clearInterval(timer);
  }, [hasEnteredView, loading, isPaused, selectedVideo, maxSlideIndex]);

  const activeModalIndex = useMemo(() => {
    if (!selectedVideo) return -1;
    return items.findIndex((item) => item.id === selectedVideo.id);
  }, [items, selectedVideo]);

  if (!hasEnteredView) {
    return (
      <div
        ref={sentinelRef}
        className="h-px w-full pointer-events-none"
        aria-hidden="true"
      />
    );
  }

  if (loading && items.length === 0) {
    return (
      <section
        id="videos-showcase"
        className="border-t border-black/8 dark:border-white/8 bg-[#FAFAFA] dark:bg-[#161618] py-16 sm:py-24 transition-colors duration-300"
        aria-label="Featured Lab Videos"
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-[22px] bg-[#F5F5F5] dark:bg-[#2C2C2D] animate-pulse"
              >
                <div className="aspect-video w-full bg-black/10 dark:bg-white/10" />
                <div className="space-y-3 p-6">
                  <div className="h-4 w-24 rounded-full bg-black/10 dark:bg-white/10" />
                  <div className="h-5 w-4/5 rounded bg-black/10 dark:bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return null;
  }

  const totalDotSteps = maxSlideIndex + 1;
  const slideShiftPercent = (slideIndex * 100) / items.length;
  const trackWidthPercent = (items.length / itemsPerView) * 100;

  return (
    <section
      id="videos-showcase"
      className="border-t border-black/8 dark:border-white/8 bg-[#FAFAFA] dark:bg-[#161618] py-16 sm:py-24 transition-colors duration-300"
      aria-label="Featured Videos"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={revealConfig.viewport}
          transition={{ duration: revealConfig.duration, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#5E67E6]/10 dark:bg-[#D0FF71]/15 px-3.5 py-1 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#5E67E6] dark:text-[#D0FF71]">
              <VideoIcon className="h-3.5 w-3.5" aria-hidden="true" />
              VIDEO SHOWCASE
            </span>
            <h2 className="mt-3 font-display text-[36px] sm:text-[48px] lg:text-[56px] font-bold uppercase leading-[0.98] tracking-[-0.02em] text-[#303030] dark:text-white">
              FEATURED VIDEOS
            </h2>
            <p className="mt-2.5 max-w-2xl text-[15px] sm:text-[16px] text-[#5C5C5C] dark:text-[#A3A3A3]">
              Curated walkthroughs, demonstrations, highlights, and technical
              recordings.
            </p>
          </div>

          {maxSlideIndex > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSlideIndex((prev) =>
                    prev <= 0 ? maxSlideIndex : prev - 1
                  )
                }
                aria-label="Previous featured video"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/12 dark:border-white/15 bg-white dark:bg-[#232325] text-[#303030] dark:text-white transition-colors hover:border-[#5E67E6] dark:hover:border-[#D0FF71] cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setSlideIndex((prev) =>
                    prev >= maxSlideIndex ? 0 : prev + 1
                  )
                }
                aria-label="Next featured video"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/12 dark:border-white/15 bg-white dark:bg-[#232325] text-[#303030] dark:text-white transition-colors hover:border-[#5E67E6] dark:hover:border-[#D0FF71] cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </motion.div>

        {/* Sliding viewport */}
        <div
          className="mt-10 overflow-hidden"
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const startX = touchStartXRef.current;
            const endX = e.changedTouches[0]?.clientX ?? null;
            touchStartXRef.current = null;
            if (startX === null || endX === null || maxSlideIndex <= 0) return;
            const delta = startX - endX;
            if (Math.abs(delta) < 45) return;
            if (delta > 0) {
              setSlideIndex((prev) => (prev >= maxSlideIndex ? 0 : prev + 1));
            } else {
              setSlideIndex((prev) => (prev <= 0 ? maxSlideIndex : prev - 1));
            }
          }}
        >
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{
              width: `${trackWidthPercent}%`,
              transform: `translate3d(-${slideShiftPercent}%, 0, 0)`,
            }}
          >
            {items.map((video) => (
              <div
                key={video.id}
                className="shrink-0 px-3"
                style={{ width: `${100 / items.length}%` }}
              >
                <VideoCard
                  video={video}
                  onSelect={setSelectedVideo}
                  showFeaturedBadge={false}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Dots & CTA */}
        <div className="mt-9 flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-2" role="tablist" aria-label="Featured video slides">
            {totalDotSteps > 1 &&
              Array.from({ length: totalDotSteps }).map((_, idx) => {
                const isActive = idx === slideIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show slide ${idx + 1}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      isActive
                        ? 'w-7 bg-[#5E67E6] dark:bg-[#D0FF71]'
                        : 'w-2.5 bg-black/15 dark:bg-white/20 hover:bg-black/30 dark:hover:bg-white/35'
                    }`}
                  />
                );
              })}
          </div>

          <OutlineButton onClick={() => onNavigate('/videos')}>
            VIEW ALL VIDEOS
          </OutlineButton>
        </div>
      </div>

      {selectedVideo && (
        <Suspense fallback={null}>
          <LazyVideoModal
            video={selectedVideo}
            onClose={() => setSelectedVideo(null)}
            hasPrev={activeModalIndex > 0}
            hasNext={activeModalIndex >= 0 && activeModalIndex < items.length - 1}
            onPrev={() => {
              if (activeModalIndex > 0) {
                setSelectedVideo(items[activeModalIndex - 1]);
              }
            }}
            onNext={() => {
              if (activeModalIndex >= 0 && activeModalIndex < items.length - 1) {
                setSelectedVideo(items[activeModalIndex + 1]);
              }
            }}
            currentIndex={activeModalIndex >= 0 ? activeModalIndex : undefined}
            totalCount={items.length}
            showFeaturedBadge={false}
          />
        </Suspense>
      )}
    </section>
  );
}
