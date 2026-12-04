import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Lock,
  X,
} from 'lucide-react';
import {
  getPublicVideoDownloadUrl,
  type VideoItem,
} from '../services/videoService';
import { sanitizeSafeHref } from '../utils/scrollMath';
import { FeaturedBadge } from './FeaturedBadge';
import { VideoPlayerSurface } from './VideoPlayerSurface';

export interface VideoModalProps {
  video: VideoItem | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  currentIndex?: number;
  totalCount?: number;
  showFeaturedBadge?: boolean;
}

/**
 * Portaled video playback modal with Fullscreen Frame control, keyboard navigation,
 * responsive scrolling on small screens, and strict Preview-Only vs Download policy.
 */
export function VideoModal({
  video,
  onClose,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
  currentIndex,
  totalCount,
  showFeaturedBadge = true,
}: VideoModalProps) {
  useEffect(() => {
    if (!video || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'VIDEO') return;

      if (event.key === 'ArrowLeft' && hasPrev && onPrev) {
        event.preventDefault();
        onPrev();
      } else if (event.key === 'ArrowRight' && hasNext && onNext) {
        event.preventDefault();
        onNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [video, onClose, onPrev, onNext, hasPrev, hasNext]);

  if (typeof document === 'undefined') return null;

  const downloadUrl = video ? sanitizeSafeHref(getPublicVideoDownloadUrl(video)) : null;

  return createPortal(
    <AnimatePresence>
      {video && (
        <motion.div
          key="video-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="video-modal-title"
        >
          <motion.div
            key={video.id}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[22px] border border-black/10 dark:border-white/12 bg-white dark:bg-[#1E1E20] shadow-2xl"
          >
            {/* Header bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 dark:border-white/10 px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#5E67E6]/12 dark:bg-[#D0FF71]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5E67E6] dark:text-[#D0FF71]">
                  {video.category}
                </span>
                {showFeaturedBadge && video.featured && <FeaturedBadge />}
                {typeof currentIndex === 'number' &&
                  typeof totalCount === 'number' &&
                  totalCount > 1 && (
                    <span className="text-[12px] font-medium text-[#5C5C5C] dark:text-white/60 tabular-nums">
                      {currentIndex + 1} of {totalCount}
                    </span>
                  )}
              </div>

              <div className="flex items-center gap-1.5">
                {onPrev && (
                  <button
                    type="button"
                    onClick={onPrev}
                    disabled={!hasPrev}
                    aria-label="Previous video"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/10 dark:border-white/15 text-[#303030] dark:text-white transition-colors hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                {onNext && (
                  <button
                    type="button"
                    onClick={onNext}
                    disabled={!hasNext}
                    aria-label="Next video"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/10 dark:border-white/15 text-[#303030] dark:text-white transition-colors hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close video modal"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/8 dark:bg-white/10 text-[#303030] dark:text-white transition-colors hover:bg-black/15 dark:hover:bg-white/20 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scrollable modal body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <VideoPlayerSurface
                videoId={video.id}
                videoType={video.videoType}
                embedUrl={video.embedUrl}
                originalUrl={video.originalUrl}
                fileStreamUrl={video.fileStreamUrl}
                title={video.title}
                thumbnailUrl={video.thumbnailUrl}
                downloadable={video.downloadable}
                autoPlay
                showFullscreenButton
                className="rounded-xl shadow-inner"
              />

              <div className="mt-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2
                    id="video-modal-title"
                    className="text-[20px] sm:text-[24px] font-bold leading-snug text-[#303030] dark:text-white"
                  >
                    {video.title}
                  </h2>

                  {downloadUrl ? (
                    <a
                      href={downloadUrl}
                      download={video.fileName || undefined}
                      target={video.videoType === 'DIRECT_URL' ? '_blank' : undefined}
                      rel={
                        video.videoType === 'DIRECT_URL'
                          ? 'noopener noreferrer'
                          : undefined
                      }
                      className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#5E67E6] dark:bg-[#D0FF71] px-4 py-2 text-[13px] font-semibold text-white dark:text-[#1A1A1B] transition-opacity hover:opacity-90"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download Video</span>
                    </a>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-black/10 dark:border-white/15 px-3 py-1.5 text-[12px] font-medium text-[#5C5C5C] dark:text-white/70">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview Only</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#5C5C5C] dark:text-white/65 tabular-nums">
                  {video.durationFormatted && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Duration: {video.durationFormatted}
                    </span>
                  )}
                  {video.publishedAt && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Published {video.publishedAt}
                    </span>
                  )}
                  {video.fileSizeLabel && (
                    <span>Size: {video.fileSizeLabel}</span>
                  )}
                  {video.videoCode && <span>{video.videoCode}</span>}
                </div>

                {video.description && (
                  <p className="mt-1 whitespace-pre-line text-[14.5px] leading-relaxed text-[#4B4B50] dark:text-white/80">
                    {video.description}
                  </p>
                )}

                {video.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {video.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#F5F5F5] dark:bg-[#2C2C2D] px-3 py-1 text-[12px] font-medium text-[#5C5C5C] dark:text-white/75"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
