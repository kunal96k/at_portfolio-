import { Film, Maximize2 } from 'lucide-react';
import { useRef } from 'react';
import { getApiBaseUrl } from '../config/api';
import type { VideoType } from '../services/videoService';
import { sanitizeSafeHref } from '../utils/scrollMath';

export interface VideoPlayerSurfaceProps {
  videoId?: string;
  videoType: VideoType;
  embedUrl?: string | null;
  originalUrl?: string | null;
  fileStreamUrl?: string | null;
  title: string;
  thumbnailUrl?: string | null;
  downloadable?: boolean;
  isAdminPreview?: boolean;
  autoPlay?: boolean;
  showFullscreenButton?: boolean;
  className?: string;
}

/**
 * Shared 16:9 video player renderer for YouTube iframes, Google Drive preview frames,
 * direct MP4/WebM URLs, and Spring Boot SERVER_FILE streams with fullscreen & nodownload controls.
 */
export function VideoPlayerSurface({
  videoId,
  videoType,
  embedUrl,
  originalUrl,
  fileStreamUrl,
  title,
  thumbnailUrl,
  downloadable = false,
  isAdminPreview = false,
  autoPlay = false,
  showFullscreenButton = true,
  className = '',
}: VideoPlayerSurfaceProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const iframeElRef = useRef<HTMLIFrameElement | null>(null);

  const safeEmbed = sanitizeSafeHref(embedUrl);
  const safeOriginal = sanitizeSafeHref(originalUrl);
  const effectiveStreamPath =
    isAdminPreview && videoId && /^\d+$/.test(videoId)
      ? `${getApiBaseUrl()}/api/videos/admin/${encodeURIComponent(videoId)}/file`
      : fileStreamUrl || '';
  const safeStream = sanitizeSafeHref(effectiveStreamPath);
  const safePoster = sanitizeSafeHref(thumbnailUrl, { allowDataImage: true });

  const handleFullscreen = async () => {
    const target: HTMLElement | null =
      videoElRef.current || iframeElRef.current || containerRef.current;
    if (!target || typeof document === 'undefined') return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (typeof target.requestFullscreen === 'function') {
        await target.requestFullscreen();
      } else if (
        videoElRef.current &&
        typeof (
          videoElRef.current as HTMLVideoElement & {
            webkitEnterFullscreen?: () => void;
          }
        ).webkitEnterFullscreen === 'function'
      ) {
        (
          videoElRef.current as HTMLVideoElement & {
            webkitEnterFullscreen: () => void;
          }
        ).webkitEnterFullscreen();
      }
    } catch {
      // Fullscreen denied or unsupported in headless environment
    }
  };

  const renderEmbedSrc = (): string | null => {
    if (!safeEmbed) return null;
    if (videoType === 'YOUTUBE' && autoPlay) {
      return safeEmbed.includes('?')
        ? `${safeEmbed}&autoplay=1`
        : `${safeEmbed}?autoplay=1`;
    }
    return safeEmbed;
  };

  const iframeSrc =
    videoType === 'YOUTUBE' || videoType === 'GOOGLE_DRIVE'
      ? renderEmbedSrc()
      : null;

  const nativeVideoSrc =
    videoType === 'SERVER_FILE'
      ? safeStream
      : videoType === 'DIRECT_URL'
        ? safeOriginal
        : null;

  const hasPlayableMedia = Boolean(iframeSrc || nativeVideoSrc);

  return (
    <div
      ref={containerRef}
      className={`relative aspect-video w-full overflow-hidden bg-[#0F1012] ${className}`}
    >
      {iframeSrc ? (
        <iframe
          ref={iframeElRef}
          src={iframeSrc}
          title={title}
          loading="lazy"
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : nativeVideoSrc ? (
        <video
          ref={videoElRef}
          key={nativeVideoSrc}
          src={nativeVideoSrc}
          poster={safePoster ?? undefined}
          controls
          autoPlay={autoPlay}
          playsInline
          preload={autoPlay ? 'metadata' : 'none'}
          controlsList={downloadable ? undefined : 'nodownload'}
          onContextMenu={(e) => {
            if (!downloadable) e.preventDefault();
          }}
          className="h-full w-full bg-black object-contain"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-white/65">
          <Film className="h-10 w-10 text-white/40" aria-hidden="true" />
          <p className="text-xs sm:text-sm font-medium">
            Video playback source not available yet.
          </p>
        </div>
      )}

      {showFullscreenButton && hasPlayableMedia && (
        <button
          type="button"
          onClick={() => void handleFullscreen()}
          aria-label="Toggle fullscreen video frame"
          title="Fullscreen Frame"
          className="absolute top-3 right-3 z-20 inline-flex h-9 items-center gap-1.5 rounded-full bg-black/70 px-3 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/90 cursor-pointer"
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Fullscreen</span>
        </button>
      )}
    </div>
  );
}
