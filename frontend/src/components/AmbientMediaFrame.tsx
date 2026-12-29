import React, { useEffect, useRef, useState } from 'react';
import type { AmbientMediaLoop } from '../data/catalogueTypes';

interface AmbientMediaFrameProps {
  media: AmbientMediaLoop;
  className?: string;
  showCaption?: boolean;
  priorityPoster?: boolean;
}

/**
 * Lazy-loaded, muted, reduced-motion-safe ambient video/cinemagraph frame.
 * Follows Modern Web Guidance for lazy-loading video (`preload="none"`,
 * `IntersectionObserver` attachment, explicit dimensions, `poster` fallback,
 * zero audio, and automatic pause/static fallback under `prefers-reduced-motion`).
 */
export const AmbientMediaFrame: React.FC<AmbientMediaFrameProps> = ({
  media,
  className = '',
  showCaption = true,
  priorityPoster = false,
}) => {
  const containerRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [isPausedByUser, setIsPausedByUser] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsNearViewport(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const hasVideoSource = Boolean(media.videoWebmSrc || media.videoMp4Src);
  const shouldRenderVideo = hasVideoSource && !prefersReducedMotion && !videoFailed;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !shouldRenderVideo || !isNearViewport) return;

    if (isPausedByUser) {
      vid.pause();
    } else {
      vid.play().catch(() => {
        // Autoplay blocked by browser power-saver mode: fall back cleanly to poster
      });
    }
  }, [shouldRenderVideo, isNearViewport, isPausedByUser]);

  const handleTogglePlayback = () => {
    setIsPausedByUser((prev) => !prev);
  };

  return (
    <figure ref={containerRef} className={`df-ambient-media-frame ${className}`.trim()}>
      <div className="df-ambient-media-stage">
        {shouldRenderVideo ? (
          <video
            ref={videoRef}
            className="df-ambient-video"
            muted
            loop
            playsInline
            preload="none"
            poster={media.posterSrc}
            width={media.width}
            height={media.height}
            aria-label={media.posterAlt}
            onError={() => setVideoFailed(true)}
          >
            {isNearViewport && media.videoWebmSrc && (
              <source src={media.videoWebmSrc} type="video/webm" />
            )}
            {isNearViewport && media.videoMp4Src && (
              <source src={media.videoMp4Src} type="video/mp4" />
            )}
          </video>
        ) : (
          <img
            src={media.posterSrc}
            alt={media.posterAlt}
            width={media.width}
            height={media.height}
            loading={priorityPoster ? undefined : 'lazy'}
            fetchPriority={priorityPoster ? 'high' : undefined}
            decoding="async"
            className="df-ambient-poster-img"
          />
        )}

        <div className="df-ambient-overlay-pills">
          <span className="df-ambient-eyebrow-pill">{media.eyebrow}</span>
          {shouldRenderVideo && (
            <button
              type="button"
              className="df-ambient-motion-btn"
              onClick={handleTogglePlayback}
              aria-pressed={isPausedByUser}
              aria-label={isPausedByUser ? `Play ambient clip: ${media.title}` : `Pause ambient clip: ${media.title}`}
            >
              <span>{isPausedByUser ? 'Play motion' : 'Pause motion'}</span>
            </button>
          )}
        </div>
      </div>

      {showCaption && (
        <figcaption className="df-ambient-caption">
          <span className="df-ambient-caption-main">{media.caption}</span>
          <span className="df-ambient-caption-credit">
            {media.credit}
            {media.license ? ` · ${media.license}` : ''}
          </span>
        </figcaption>
      )}
    </figure>
  );
};
