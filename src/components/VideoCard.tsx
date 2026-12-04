import { Calendar, Clock, Download, Film, Play } from 'lucide-react';
import {
  getPublicVideoDownloadUrl,
  type VideoItem,
} from '../services/videoService';
import { FeaturedBadge } from './FeaturedBadge';
import { SafeImage } from './SafeImage';
import { TruncatedTextWithMore } from './TruncatedTextWithMore';

export interface VideoCardProps {
  video: VideoItem;
  onSelect: (video: VideoItem) => void;
  className?: string;
  showFeaturedBadge?: boolean;
}

/**
 * Uniform-height video card displaying only thumbnail and metadata (no heavy iframe)
 * until the user opens the interactive playback modal.
 */
export function VideoCard({
  video,
  onSelect,
  className = '',
  showFeaturedBadge = true,
}: VideoCardProps) {
  const canDownload = Boolean(getPublicVideoDownloadUrl(video));

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-[22px] border border-black/8 dark:border-white/10 bg-[#F5F5F5] dark:bg-[#2C2C2D] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#5E67E6]/50 dark:hover:border-[#D0FF71]/50 hover:shadow-[0_14px_34px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_14px_34px_rgba(0,0,0,0.35)] ${className}`}
    >
      <button
        type="button"
        onClick={() => onSelect(video)}
        aria-label={`Watch video: ${video.title}`}
        className="flex flex-1 flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E67E6] dark:focus-visible:ring-[#D0FF71] rounded-[22px]"
      >
        <div className="relative aspect-video w-full overflow-hidden bg-[#151518]">
          {video.thumbnailUrl ? (
            <SafeImage
              src={video.thumbnailUrl}
              alt={video.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#232433] via-[#1C1D24] to-[#131317] text-white/60">
              <Film className="h-9 w-9 text-[#5E67E6] dark:text-[#D0FF71] opacity-85" aria-hidden="true" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
                Video Preview
              </span>
            </div>
          )}

          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/25 opacity-85 transition-opacity group-hover:opacity-95"
            aria-hidden="true"
          />

          {showFeaturedBadge && video.featured && (
            <FeaturedBadge className="pointer-events-none absolute top-3 right-3" />
          )}

          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            aria-hidden="true"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 dark:bg-[#1A1A1B]/90 text-[#5E67E6] dark:text-[#D0FF71] shadow-lg transition-transform duration-300 group-hover:scale-110">
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            </span>
          </div>

          <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
            {canDownload ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-sm">
                <Download className="h-3 w-3 text-[#D0FF71]" aria-hidden="true" />
                Downloadable
              </span>
            ) : (
              <span />
            )}

            {video.durationFormatted && (
              <span className="inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums backdrop-blur-sm">
                <Clock className="h-3 w-3 opacity-85" aria-hidden="true" />
                {video.durationFormatted}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full bg-[#5E67E6]/12 dark:bg-[#D0FF71]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5E67E6] dark:text-[#D0FF71]">
                {video.category}
              </span>
              {video.publishedAt && (
                <span className="inline-flex items-center gap-1 text-[12px] text-[#5C5C5C] dark:text-white/60 tabular-nums">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  {video.publishedAt}
                </span>
              )}
            </div>

            <h3 className="mt-3 text-[18px] sm:text-[19px] font-bold leading-snug text-[#303030] dark:text-white line-clamp-2 transition-colors group-hover:text-[#5E67E6] dark:group-hover:text-[#D0FF71]">
              {video.title}
            </h3>

            {video.description ? (
              <TruncatedTextWithMore
                text={video.description}
                lines={2}
                asSpanTrigger
                moreLabel="Watch & read more"
                className="mt-2 text-[14px] leading-relaxed text-[#5C5C5C] dark:text-[#B4B4BA]"
              />
            ) : (
              <p className="mt-2 text-[13.5px] text-[#5C5C5C] dark:text-white/55">
                Click to watch video in player frame.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 dark:border-white/10 pt-3">
            <div className="flex flex-wrap gap-1.5">
              {video.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-black/5 dark:bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#5C5C5C] dark:text-white/75"
                >
                  #{tag}
                </span>
              ))}
              {video.tags.length > 3 && (
                <span className="rounded-md bg-black/5 dark:bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#5C5C5C] dark:text-white/70">
                  +{video.tags.length - 3}
                </span>
              )}
            </div>

            <span className="text-[12px] font-semibold text-[#5E67E6] dark:text-[#D0FF71] group-hover:underline">
              Watch Video
            </span>
          </div>
        </div>
      </button>
    </article>
  );
}
