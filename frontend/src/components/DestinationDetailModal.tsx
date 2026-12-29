import React, { useEffect, useRef, useState } from 'react';
import type {
  CapeTownDestination,
  DiscoveryCategorySlug,
} from '../data/catalogueTypes';
import {
  formatCostTierBadge,
  formatEntityKindLabel,
  formatSettingLabel,
  getCategoryMeta,
  getNearbyDestinations,
} from '../data/capeTownCatalogue';
import { isMediaUrlMarkedBroken, markMediaUrlBroken } from '../services/mediaCache';
import {
  IconArrowRight,
  IconArrowUpRight,
  IconCheck,
  IconClock,
  IconCompass,
  IconExternalLink,
  IconMapPin,
  IconNavigation,
  IconPlus,
  IconSparkles,
  IconWallet,
  IconX,
} from './Icons';

interface SafeDestinationImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  fallbackLabel: string;
  fallbackSuburb: string;
  priority?: boolean;
}

export const SafeDestinationImage: React.FC<SafeDestinationImageProps> = ({
  src,
  alt,
  width,
  height,
  className = '',
  fallbackLabel,
  fallbackSuburb,
  priority = false,
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = !src || failedSrc === src || isMediaUrlMarkedBroken(src);

  if (failed) {
    return (
      <div
        className={`df-img-fallback-plate ${className}`.trim()}
        role="img"
        aria-label={alt || fallbackLabel}
      >
        <span className="df-img-fallback-eyebrow">Cape Town Field Plate · {fallbackSuburb}</span>
        <span className="df-img-fallback-title">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? undefined : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={className}
      onError={() => {
        markMediaUrlBroken(src);
        setFailedSrc(src);
      }}
    />
  );
};

interface DestinationDetailModalProps {
  destination: CapeTownDestination | null;
  onClose: () => void;
  onSelectDestination: (destination: CapeTownDestination) => void;
  onPlanAroundDestination: (destination: CapeTownDestination) => void;
  onExploreCategory?: (category: DiscoveryCategorySlug) => void;
  shortlistIds?: string[];
  onToggleShortlist?: (destination: CapeTownDestination) => void;
  hasActivePlan?: boolean;
  onWeaveIntoActivePlan?: (destination: CapeTownDestination) => void;
}

/**
 * Native `<dialog closedby="any">` Destination Detail Experience.
 * Follows Modern Web Guidance for accessible light-dismiss modal dialogs.
 */
export const DestinationDetailModal: React.FC<DestinationDetailModalProps> = ({
  destination,
  onClose,
  onSelectDestination,
  onPlanAroundDestination,
  onExploreCategory,
  shortlistIds = [],
  onToggleShortlist,
  hasActivePlan = false,
  onWeaveIntoActivePlan,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [mediaSelection, setMediaSelection] = useState<{ destId: string; idx: number }>({
    destId: '',
    idx: 0,
  });
  const activeMediaIdx =
    destination && mediaSelection.destId === destination.id ? mediaSelection.idx : 0;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (destination) {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          dialog.setAttribute('open', '');
        }
      }
      dialog.scrollTop = 0;
    } else if (dialog.open) {
      dialog.close();
    }
  }, [destination]);

  // Fallback light-dismiss click handler for browsers where `closedby="any"` is not yet implemented
  const handleDialogClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const clickedOutside =
      event.clientY < rect.top ||
      event.clientY > rect.bottom ||
      event.clientX < rect.left ||
      event.clientX > rect.right;
    if (clickedOutside) {
      dialog.close();
    }
  };

  const activeMedia =
    destination && destination.media.length > 0
      ? destination.media[Math.min(activeMediaIdx, destination.media.length - 1)]
      : null;

  const categoryMeta = destination ? getCategoryMeta(destination.category) : null;
  const nearbyPlaces = destination ? getNearbyDestinations(destination, 4) : [];
  const isShortlisted = destination ? shortlistIds.includes(destination.id) : false;
  const isDynamicDestination = Boolean(
    destination &&
      (destination.id.startsWith('dynamic-') || destination.facts.verifiedAt === 'Live open data')
  );

  const mapsQuery = destination
    ? encodeURIComponent(
        destination.facts.address || `${destination.name}, ${destination.neighbourhood}, Cape Town`
      )
    : '';

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      className="df-dest-dialog"
      aria-labelledby={destination ? 'df-dest-dialog-title' : undefined}
      onClose={onClose}
      onClick={handleDialogClick}
    >
      {destination && (
        <div className="df-dest-dialog-shell">
          {/* Sticky Top Bar */}
          <div className="df-dest-dialog-topbar">
            <div className="df-dest-dialog-breadcrumbs">
              {isDynamicDestination && (
                <span className="df-dest-live-source-pill">Live Open-Data Place</span>
              )}
              <span className="df-dest-entity-pill">{formatEntityKindLabel(destination.entityKind)}</span>
              {categoryMeta && (
                <button
                  type="button"
                  className="df-dest-cat-crumb"
                  onClick={() => {
                    onClose();
                    onExploreCategory?.(destination.category);
                  }}
                >
                  {categoryMeta.shortLabel}
                </button>
              )}
              <span className="df-eyebrow-sep">·</span>
              <span className="df-dest-region-crumb">{destination.region}</span>
            </div>

            <button
              type="button"
              className="df-dest-dialog-close"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close destination guide"
            >
              <IconX size={18} />
            </button>
          </div>

          {/* Media Gallery Hero */}
          {activeMedia && (
            <div className="df-dest-gallery-block">
              <figure className="df-dest-hero-figure">
                <SafeDestinationImage
                  src={activeMedia.src}
                  alt={activeMedia.alt}
                  width={activeMedia.width}
                  height={activeMedia.height}
                  className="df-dest-hero-img"
                  fallbackLabel={destination.name}
                  fallbackSuburb={destination.neighbourhood}
                  priority
                />
                <figcaption className="df-dest-hero-caption">
                  <div className="df-dest-caption-left">
                    <span
                      className={`df-media-kind-badge kind-${activeMedia.mediaKind}`}
                    >
                      {activeMedia.mediaKind === 'verified_place_photo'
                        ? 'Landmark photograph'
                        : activeMedia.mediaKind === 'neighbourhood_context'
                          ? 'Neighbourhood view'
                          : 'Editorial mood plate'}
                    </span>
                    <span>{activeMedia.caption}</span>
                  </div>
                  <span className="df-dest-caption-credit">
                    {activeMedia.sourceUrl ? (
                      <a
                        href={activeMedia.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="df-dest-caption-source-link"
                      >
                        <span>
                          {activeMedia.credit}
                          {activeMedia.license && !activeMedia.credit.includes(activeMedia.license)
                            ? ` (${activeMedia.license})`
                            : ''}
                        </span>
                        <IconArrowUpRight size={11} />
                      </a>
                    ) : (
                      <>
                        {activeMedia.credit}
                        {activeMedia.license ? ` (${activeMedia.license})` : ''}
                      </>
                    )}
                  </span>
                </figcaption>
              </figure>

              {destination.media.length > 1 && (
                <div className="df-dest-thumb-strip" role="list" aria-label="Destination gallery">
                  {destination.media.map((item, idx) => (
                    <button
                      key={`${item.src}-${idx}`}
                      type="button"
                      className={`df-dest-thumb-btn ${idx === activeMediaIdx ? 'is-active' : ''}`}
                      onClick={() =>
                        setMediaSelection({ destId: destination.id, idx })
                      }
                      aria-label={`View image ${idx + 1}: ${item.caption}`}
                    >
                      <SafeDestinationImage
                        src={item.src}
                        alt={item.alt}
                        width={160}
                        height={110}
                        className="df-dest-thumb-img"
                        fallbackLabel={destination.name}
                        fallbackSuburb={destination.neighbourhood}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Main Content Body */}
          <div className="df-dest-dialog-body">
            <header className="df-dest-header">
              <div className="df-dest-kicker-row">
                <span className="df-dest-subcat">{destination.subcategory}</span>
                <span className="df-eyebrow-sep">·</span>
                <span className="df-dest-suburb">
                  <IconMapPin size={13} />
                  {destination.neighbourhood}
                </span>
              </div>

              <h2 id="df-dest-dialog-title" className="df-dest-title">
                {destination.name}
              </h2>

              <p className="df-dest-lede">{destination.editorial.shortDescription}</p>

              <div className="df-dest-quick-pills">
                <span className={`df-dest-cost-pill ${destination.facts.isFree ? 'is-free' : ''}`}>
                  <IconWallet size={13} />
                  <span>{formatCostTierBadge(destination)}</span>
                </span>
                {destination.facts.recommendedDuration && (
                  <span className="df-dest-meta-pill">
                    <IconClock size={13} />
                    <span>{destination.facts.recommendedDuration.label}</span>
                  </span>
                )}
                <span className="df-dest-meta-pill">
                  <IconCompass size={13} />
                  <span>{formatSettingLabel(destination.facts.setting)}</span>
                </span>
                <span className="df-dest-meta-pill">
                  Best: {destination.editorial.bestTimeOfDay}
                </span>
              </div>

              {/* Primary Planning Actions */}
              <div className="df-dest-cta-bar">
                <button
                  type="button"
                  className="df-btn-primary-forest"
                  onClick={() => {
                    dialogRef.current?.close();
                    onPlanAroundDestination(destination);
                  }}
                >
                  <span>Plan a day around this</span>
                  <IconArrowRight size={15} />
                </button>

                {onToggleShortlist && (
                  <button
                    type="button"
                    className={`df-btn-outline-forest ${isShortlisted ? 'is-shortlisted' : ''}`}
                    onClick={() => onToggleShortlist(destination)}
                  >
                    {isShortlisted ? <IconCheck size={14} /> : <IconPlus size={14} />}
                    <span>{isShortlisted ? 'In your day shortlist' : 'Add to day shortlist'}</span>
                  </button>
                )}

                {hasActivePlan && onWeaveIntoActivePlan && (
                  <button
                    type="button"
                    className="df-btn-outline-forest"
                    onClick={() => {
                      dialogRef.current?.close();
                      onWeaveIntoActivePlan(destination);
                    }}
                  >
                    <IconSparkles size={14} />
                    <span>Weave into active itinerary</span>
                  </button>
                )}
              </div>
            </header>

            <div className="df-dest-two-col">
              {/* Left Column: Editorial Narrative or Grounded Open-Data Context */}
              <div className="df-dest-editorial-col">
                <section className="df-dest-section">
                  <span className="df-dest-section-kicker">
                    {isDynamicDestination ? 'Open-Data Summary & Context' : 'Editorial Field Note'}
                  </span>
                  <h3 className="df-dest-section-heading">
                    {isDynamicDestination ? 'About this discovered place' : 'What makes it special'}
                  </h3>
                  <p className="df-dest-prose">{destination.editorial.longDescription}</p>
                  <p className="df-dest-worth-callout">
                    <strong>Why go:</strong> {destination.editorial.whyWorthVisiting}
                  </p>
                </section>

                <section className="df-dest-section">
                  <span className="df-dest-section-kicker">Atmosphere &amp; Experience</span>
                  <h3 className="df-dest-section-heading">{destination.editorial.atmosphere}</h3>
                  <ul className="df-dest-expect-list">
                    {destination.editorial.whatToExpect.map((point, idx) => (
                      <li key={idx}>{point}</li>
                    ))}
                  </ul>
                </section>

                <section className="df-dest-caveat-box" aria-label="Local timing and practical caveat">
                  <span className="df-dest-section-kicker">Honest Local Advice</span>
                  <p>{destination.editorial.honestCaveat}</p>
                </section>

                {destination.visitorContext && (
                  <section
                    className="df-dest-section df-dest-visitor-context"
                    aria-label="Practical visitor and access guidance"
                  >
                    <span className="df-dest-section-kicker">Practical Visitor &amp; Access Guidance</span>
                    <ul className="df-dest-expect-list">
                      <li>
                        <strong>Access &amp; visit mode:</strong> {destination.visitorContext.visitMode}
                      </li>
                      <li>
                        <strong>Schedule &amp; hours status:</strong> {destination.visitorContext.scheduleGuidance}
                      </li>
                      <li>
                        <strong>Transport &amp; access:</strong> {destination.visitorContext.transportAndAccess}
                      </li>
                      {destination.visitorContext.officialGuidanceNote && (
                        <li>
                          <strong>Venue guidance:</strong> {destination.visitorContext.officialGuidanceNote}
                          {destination.visitorContext.officialGuidanceSource
                            ? ` (Source: ${destination.visitorContext.officialGuidanceSource})`
                            : ''}
                        </li>
                      )}
                      <li>
                        <strong>Safety &amp; visitor advisories:</strong> {destination.visitorContext.practicalTimingNote}
                      </li>
                    </ul>
                  </section>
                )}

                <div className="df-dest-tags-wrap" aria-label="Experience tags">
                  {destination.experienceTags.map((tag) => (
                    <span key={tag} className="df-dest-tag-chip">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Right Column: Verified Facts Ledger */}
              <aside className="df-dest-facts-col" aria-label="Verified visitor information">
                <div className="df-dest-facts-card">
                  <div className="df-dest-facts-head">
                    <span className="df-dest-facts-title">Verified Visitor Details</span>
                    <span className="df-dest-verified-stamp">
                      Checked {destination.facts.verifiedAt}
                    </span>
                  </div>

                  <dl className="df-dest-facts-dl">
                    <div className="df-dest-fact-row">
                      <dt>Location</dt>
                      <dd>{destination.facts.address || `${destination.neighbourhood}, ${destination.region}`}</dd>
                    </div>

                    {destination.facts.verifiedPriceNote && (
                      <div className="df-dest-fact-row">
                        <dt>Cost &amp; tariffs</dt>
                        <dd>{destination.facts.verifiedPriceNote}</dd>
                      </div>
                    )}

                    {(destination.facts.openingHours || destination.facts.hoursSourceNote) && (
                      <div className="df-dest-fact-row">
                        <dt>Hours</dt>
                        <dd>
                          {destination.facts.openingHours && (
                            <strong className="df-fact-hours-val">{destination.facts.openingHours}</strong>
                          )}
                          {destination.facts.hoursSourceNote && (
                            <span className="df-fact-hours-note">{destination.facts.hoursSourceNote}</span>
                          )}
                        </dd>
                      </div>
                    )}

                    {destination.facts.recommendedDuration && (
                      <div className="df-dest-fact-row">
                        <dt>Suggested time</dt>
                        <dd>{destination.facts.recommendedDuration.label}</dd>
                      </div>
                    )}

                    {destination.facts.accessibilityNote && (
                      <div className="df-dest-fact-row">
                        <dt>Access</dt>
                        <dd>{destination.facts.accessibilityNote}</dd>
                      </div>
                    )}
                  </dl>

                  {destination.facts.practicalNotes.length > 0 && (
                    <div className="df-dest-practical-block">
                      <span className="df-dest-practical-label">Before you set out</span>
                      <ul>
                        {destination.facts.practicalNotes.map((note, idx) => (
                          <li key={idx}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="df-dest-external-links">
                    {destination.facts.officialUrl && (
                      <a
                        href={destination.facts.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="df-dest-ext-link"
                      >
                        <IconExternalLink size={14} />
                        <span>Official website</span>
                        <IconArrowUpRight size={13} />
                      </a>
                    )}
                    {destination.facts.bookingUrl &&
                      destination.facts.bookingUrl !== destination.facts.officialUrl && (
                        <a
                          href={destination.facts.bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="df-dest-ext-link"
                        >
                          <IconExternalLink size={14} />
                          <span>Bookings &amp; tickets</span>
                          <IconArrowUpRight size={13} />
                        </a>
                      )}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="df-dest-ext-link"
                    >
                      <IconNavigation size={14} />
                      <span>Open in Google Maps</span>
                      <IconArrowUpRight size={13} />
                    </a>
                  </div>
                </div>
              </aside>
            </div>

            {/* Nearby Places Worth Combining */}
            {nearbyPlaces.length > 0 && (
              <section className="df-dest-nearby-section" aria-labelledby="df-nearby-heading">
                <div className="df-dest-nearby-head">
                  <div>
                    <span className="df-dest-section-kicker">Pair Into One Outing</span>
                    <h3 id="df-nearby-heading" className="df-dest-section-heading">
                      Nearby places worth combining
                    </h3>
                  </div>
                </div>

                <div className="df-dest-nearby-grid">
                  {nearbyPlaces.map((near) => {
                    const thumb = near.media[0];
                    return (
                      <button
                        key={near.id}
                        type="button"
                        className="df-dest-nearby-card"
                        onClick={() => onSelectDestination(near)}
                      >
                        {thumb && (
                          <SafeDestinationImage
                            src={thumb.src}
                            alt={thumb.alt}
                            width={220}
                            height={150}
                            className="df-dest-nearby-img"
                            fallbackLabel={near.name}
                            fallbackSuburb={near.neighbourhood}
                          />
                        )}
                        <div className="df-dest-nearby-copy">
                          <span className="df-dest-nearby-suburb">{near.neighbourhood}</span>
                          <span className="df-dest-nearby-name">{near.name}</span>
                          <span className="df-dest-nearby-sub">{near.subcategory}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
};
