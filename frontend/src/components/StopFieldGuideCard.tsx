import React, { useMemo, useState } from 'react';
import type { CapeTownDestination } from '../data/catalogueTypes';
import {
  CAPE_TOWN_DESTINATIONS,
  formatEntityKindLabel,
  formatSettingLabel,
  getNearbyDestinations,
} from '../data/capeTownCatalogue';
import { useDestinationEnrichment } from '../hooks/useDestinationEnrichment';
import type { ResolvableDestinationInput } from '../services/destinationResolutionService';
import { SafeDestinationImage } from './DestinationDetailModal';
import {
  IconArrowRight,
  IconArrowUpRight,
  IconCompass,
  IconExternalLink,
  IconMapPin,
  IconPlus,
  IconSparkles,
} from './Icons';

interface StopFieldGuideCardProps {
  stopName: string;
  matchedDestination: CapeTownDestination | null;
  optionId?: string | null;
  providerDescription?: string | null;
  providerLocation?: string | null;
  providerAddress?: string | null;
  providerCategory?: string | null;
  providerOpeningHours?: string | null;
  providerCost?: string | number | null;
  providerOfficialUrl?: string | null;
  providerBookingUrl?: string | null;
  providerPhone?: string | null;
  providerCoordinates?: { lat: number; lng: number } | null;
  providerSource?: string | null;
  providerMetadata?: Record<string, string> | null;
  hasOfficialActionAlready?: boolean;
  isAlternateLayout?: boolean;
  onInspectDestination?: (destination: CapeTownDestination) => void;
  /**
   * Optional callback when a nearby catalogue place also exists in the
   * planner's verified `alternatives` pool and can be added to the draft.
   */
  canAddNearbyIds?: Set<string>;
  onAddNearbyDestination?: (destination: CapeTownDestination) => void;
}

/**
 * Travel-guide enrichment panel rendered inside each itinerary stop.
 *
 * Strict architectural guarantees:
 * - Never blocks itinerary rendering and never replaces the planner's recommended stop name.
 * - Tier 1–3 (`matchedDestination` present): renders Dayform's curated Cape Town editorial
 *   photography, neighbourhood context, "What to expect", local caveat, and nearby extensions.
 * - Tier 4 (`dynamic_provider_enriched`): asynchronously resolves out-of-catalogue destinations
 *   via OpenStreetMap, Wikidata, and Wikimedia Commons with cached open-licensed imagery,
 *   photographer/license attribution, and strict separation of verified provider facts vs
 *   category/locality context.
 * - Tier 5 (`honest_unmatched_fallback`): renders a clean, honest provider summary without
 *   inventing photos, hours, ratings, or prices.
 */
export const StopFieldGuideCard: React.FC<StopFieldGuideCardProps> = ({
  stopName,
  matchedDestination,
  optionId,
  providerDescription,
  providerLocation,
  providerAddress,
  providerCategory,
  providerOpeningHours,
  providerCost,
  providerOfficialUrl,
  providerBookingUrl,
  providerPhone,
  providerCoordinates,
  providerSource,
  providerMetadata,
  hasOfficialActionAlready = false,
  isAlternateLayout = false,
  onInspectDestination,
  canAddNearbyIds,
  onAddNearbyDestination,
}) => {
  const [mediaIdx, setMediaIdx] = useState(0);

  const dynamicInput = useMemo<ResolvableDestinationInput | null>(() => {
    if (matchedDestination) return null;
    return {
      optionId,
      osmId: providerMetadata?.osm_id || null,
      wikidataId: providerMetadata?.wikidata || null,
      name: stopName,
      category: providerCategory,
      subcategoryHint: providerMetadata?.osm_type
        ? providerMetadata.osm_type.replace(/_/g, ' ')
        : null,
      location: providerMetadata?.suburb || providerLocation,
      address: providerAddress,
      description: providerDescription,
      coordinates: providerCoordinates,
      openingHours: providerOpeningHours,
      cost: providerCost,
      officialUrl: providerOfficialUrl,
      bookingUrl: providerBookingUrl,
      phone: providerPhone,
      wheelchair: providerMetadata?.wheelchair || null,
      outdoorSeating: providerMetadata?.outdoor_seating || null,
      cuisine: providerMetadata?.cuisine || null,
      officialGuidanceNote: providerMetadata?.schedule_note || null,
      officialGuidanceSource:
        providerMetadata?.schedule_note
          ? providerOfficialUrl || providerMetadata?.osm_url || 'Venue record'
          : null,
      providerSource: providerMetadata?.provider || providerSource || 'openstreetmap',
    };
  }, [
    matchedDestination,
    optionId,
    providerAddress,
    providerBookingUrl,
    providerCategory,
    providerCoordinates,
    providerCost,
    providerDescription,
    providerLocation,
    providerMetadata,
    providerOfficialUrl,
    providerOpeningHours,
    providerPhone,
    providerSource,
    stopName,
  ]);

  const { profile: dynamicProfile, isLoading: isEnriching } = useDestinationEnrichment(
    dynamicInput,
    CAPE_TOWN_DESTINATIONS,
    { enabled: !matchedDestination }
  );

  // Curated Catalogue Match (Tiers 1–3)
  const resolvedCurated =
    matchedDestination ?? (dynamicProfile?.isCurated ? dynamicProfile.curatedDestination : null);

  if (resolvedCurated) {
    const activeMedia =
      resolvedCurated.media[Math.min(mediaIdx, resolvedCurated.media.length - 1)] ?? null;
    const nearby = getNearbyDestinations(resolvedCurated, 3);

    return (
      <div
        className={`df-stop-travel-guide ${isAlternateLayout ? 'is-alt' : ''}`}
        aria-label={`Travel guide for ${resolvedCurated.name}`}
      >
        {activeMedia && (
          <div className="df-stop-guide-media-col">
            <figure className="df-stop-guide-figure">
              <div
                className="df-stop-guide-img-wrap"
                onClick={() => onInspectDestination?.(resolvedCurated)}
              >
                <SafeDestinationImage
                  src={activeMedia.src}
                  alt={activeMedia.alt}
                  width={activeMedia.width}
                  height={activeMedia.height}
                  className="df-stop-guide-img"
                  fallbackLabel={stopName}
                  fallbackSuburb={resolvedCurated.neighbourhood}
                />
                <span className={`df-stop-media-badge kind-${activeMedia.mediaKind}`}>
                  {activeMedia.mediaKind === 'verified_place_photo'
                    ? 'Place photo'
                    : activeMedia.mediaKind === 'neighbourhood_context'
                      ? 'Area view'
                      : 'Editorial mood'}
                </span>
              </div>
              <figcaption className="df-stop-guide-caption">
                <span>{activeMedia.caption}</span>
              </figcaption>
            </figure>

            {resolvedCurated.media.length > 1 && (
              <div className="df-stop-mini-gallery" aria-label="Additional views">
                {resolvedCurated.media.map((m, i) => (
                  <button
                    key={`${m.src}-${i}`}
                    type="button"
                    className={`df-stop-mini-thumb ${i === mediaIdx ? 'is-active' : ''}`}
                    onClick={() => setMediaIdx(i)}
                    aria-label={`Show photo ${i + 1}`}
                  >
                    <SafeDestinationImage
                      src={m.src}
                      alt={m.alt}
                      width={96}
                      height={68}
                      className="df-stop-mini-thumb-img"
                      fallbackLabel={stopName}
                      fallbackSuburb={resolvedCurated.neighbourhood}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="df-stop-guide-narrative-col">
          <div className="df-stop-guide-eyebrow">
            <span className="df-stop-neighbourhood-pill">
              <IconMapPin size={11} />
              <span>{resolvedCurated.neighbourhood}</span>
            </span>
            <span className="df-stop-subcat-label">
              {resolvedCurated.subcategory} · {formatSettingLabel(resolvedCurated.facts.setting)}
            </span>
          </div>

          <p className="df-stop-editorial-desc">{resolvedCurated.editorial.shortDescription}</p>

          <div className="df-stop-expect-box">
            <span className="df-stop-box-kicker">
              <IconSparkles size={11} />
              <span>What to expect · {resolvedCurated.editorial.atmosphere}</span>
            </span>
            <ul className="df-stop-expect-bullets">
              {resolvedCurated.editorial.whatToExpect.slice(0, 3).map((bullet, bIdx) => (
                <li key={bIdx}>{bullet}</li>
              ))}
            </ul>
          </div>

          <details className="df-stop-expand-details">
            <summary className="df-stop-expand-summary">
              <span>Local field notes &amp; practical details</span>
            </summary>
            <div className="df-stop-expand-body">
              <p className="df-stop-long-prose">{resolvedCurated.editorial.longDescription}</p>
              <p className="df-stop-worth-line">
                <strong>Why it earns its place:</strong> {resolvedCurated.editorial.whyWorthVisiting}
              </p>
              <p className="df-stop-caveat-line">
                <strong>Local tip:</strong> {resolvedCurated.editorial.honestCaveat}
              </p>
              {resolvedCurated.facts.accessibilityNote && (
                <p className="df-stop-access-line">
                  <strong>Access:</strong> {resolvedCurated.facts.accessibilityNote}
                </p>
              )}
              <div className="df-stop-verified-meta">
                <span>{formatEntityKindLabel(resolvedCurated.entityKind)}</span>
                <span>·</span>
                <span>Verified {resolvedCurated.facts.verifiedAt}</span>
                {!hasOfficialActionAlready && resolvedCurated.facts.officialUrl && (
                  <>
                    <span>·</span>
                    <a
                      href={resolvedCurated.facts.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="df-stop-inline-official"
                    >
                      <IconExternalLink size={12} />
                      <span>Official source</span>
                      <IconArrowUpRight size={11} />
                    </a>
                  </>
                )}
              </div>
            </div>
          </details>

          <div className="df-stop-guide-footer">
            {onInspectDestination && (
              <button
                type="button"
                className="df-stop-open-modal-btn"
                onClick={() => onInspectDestination(resolvedCurated)}
              >
                <span>Full destination guide</span>
                <IconArrowRight size={12} />
              </button>
            )}

            {nearby.length > 0 && (
              <div className="df-stop-nearby-strip" aria-label="Nearby places worth combining">
                <span className="df-stop-nearby-label">Nearby:</span>
                <div className="df-stop-nearby-chips">
                  {nearby.map((near) => {
                    const canAddDirectly = Boolean(
                      canAddNearbyIds?.has(near.id) && onAddNearbyDestination
                    );
                    return (
                      <span key={near.id} className="df-stop-nearby-chip-group">
                        <button
                          type="button"
                          className="df-stop-nearby-chip"
                          onClick={() => onInspectDestination?.(near)}
                          title={`Explore nearby: ${near.name} (${near.neighbourhood})`}
                        >
                          <span>{near.name}</span>
                        </button>
                        {canAddDirectly && (
                          <button
                            type="button"
                            className="df-stop-nearby-add-btn"
                            onClick={() => onAddNearbyDestination?.(near)}
                            title={`Add ${near.name} as an extra stop`}
                            aria-label={`Add ${near.name} to itinerary`}
                          >
                            <IconPlus size={11} />
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Tier 4 & Tier 5: Dynamically Resolved Out-of-Catalogue Place or Honest Unmatched Fallback
  const dynPhotos = dynamicProfile?.dynamicMedia || [];
  const activeDynPhoto =
    dynPhotos.length > 0 ? dynPhotos[Math.min(mediaIdx, dynPhotos.length - 1)] : null;
  const facts = dynamicProfile?.verifiedFacts;
  const context = dynamicProfile?.contextualGuidance;

  if (!dynamicProfile || dynamicProfile.tier === 'honest_unmatched_fallback') {
    return (
      <div
        className="df-stop-unmatched-guide"
        aria-label={`Planner details for ${stopName}`}
        aria-busy={isEnriching ? 'true' : undefined}
      >
        <div className="df-stop-unmatched-top">
          <span className="df-stop-live-badge">
            <IconCompass size={12} />
            <span>{isEnriching ? 'Resolving live place context…' : 'Verified Planner Stop'}</span>
          </span>
          {(providerAddress || providerLocation) && (
            <span className="df-stop-unmatched-area">
              <IconMapPin size={12} />
              <span>{providerAddress || providerLocation}</span>
            </span>
          )}
        </div>
        <p className="df-stop-unmatched-copy">
          {providerDescription && providerDescription.trim()
            ? providerDescription.trim()
            : 'Selected directly from live Cape Town place data for its location, category fit, and schedule alignment.'}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`df-stop-travel-guide is-dynamic-place ${!activeDynPhoto ? 'is-text-only' : ''} ${
        isAlternateLayout ? 'is-alt' : ''
      }`}
      aria-label={`Live destination context for ${stopName}`}
      aria-busy={isEnriching ? 'true' : undefined}
    >
      {activeDynPhoto && (
        <div className="df-stop-guide-media-col">
          <figure className="df-stop-guide-figure">
            <div
              className="df-stop-guide-img-wrap"
              onClick={() => onInspectDestination?.(dynamicProfile.destination)}
            >
              <SafeDestinationImage
                src={activeDynPhoto.src}
                alt={activeDynPhoto.alt}
                width={activeDynPhoto.width}
                height={activeDynPhoto.height}
                className="df-stop-guide-img"
                fallbackLabel={stopName}
                fallbackSuburb={facts?.neighbourhood || 'Cape Town'}
              />
              <span className={`df-stop-media-badge kind-${activeDynPhoto.mediaKind}`}>
                {activeDynPhoto.mediaKind === 'verified_place_photo'
                  ? 'Verified place photo'
                  : 'Area context'}
              </span>
            </div>
            <figcaption className="df-stop-guide-caption df-stop-dynamic-attribution">
              <span>{activeDynPhoto.caption}</span>
              <a
                href={activeDynPhoto.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="df-stop-commons-credit"
              >
                <span>{activeDynPhoto.attributionText}</span>
                <IconArrowUpRight size={10} />
              </a>
            </figcaption>
          </figure>
        </div>
      )}

      <div className="df-stop-guide-narrative-col">
        <div className="df-stop-guide-eyebrow">
          <span className="df-stop-live-badge">
            <IconCompass size={11} />
            <span>{isEnriching ? 'Enriching live data…' : 'Live Discovered'}</span>
          </span>
          {facts?.neighbourhood && (
            <span className="df-stop-neighbourhood-pill">
              <IconMapPin size={11} />
              <span>{facts.neighbourhood}</span>
            </span>
          )}
          {facts?.categoryLabel && (
            <span className="df-stop-subcat-label">{facts.categoryLabel}</span>
          )}
        </div>

        <p className="df-stop-editorial-desc">
          {context?.shortSummary ||
            providerDescription ||
            'Discovered dynamically from Cape Town open map data.'}
        </p>

        {context && (
          <div className="df-stop-expect-box is-dynamic-box">
            <span className="df-stop-box-kicker">
              <IconSparkles size={11} />
              <span>Verified facts &amp; area context · {facts?.region}</span>
            </span>
            <ul className="df-stop-expect-bullets">
              {context.whatToExpect.slice(0, 3).map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          </div>
        )}

        <details className="df-stop-expand-details">
          <summary className="df-stop-expand-summary">
            <span>Open-data provenance &amp; practical details</span>
          </summary>
          <div className="df-stop-expand-body">
            {facts?.address && (
              <p className="df-stop-worth-line">
                <strong>Verified address:</strong> {facts.address}
              </p>
            )}
            <p className="df-stop-worth-line">
              <strong>Suggested window:</strong>{' '}
              {context?.typicalDurationLabel || '45–90 mins (typical)'}
            </p>
            {facts && facts.accessibilityTags.length > 0 && (
              <p className="df-stop-access-line">
                <strong>Reported attributes:</strong> {facts.accessibilityTags.join(' · ')}
              </p>
            )}
            {dynamicProfile.visitorContext && (
              <>
                <p className="df-stop-worth-line">
                  <strong>Visit style:</strong> {dynamicProfile.visitorContext.visitMode}
                </p>
                <p className="df-stop-worth-line">
                  <strong>Schedule:</strong> {dynamicProfile.visitorContext.scheduleGuidance}
                </p>
                <p className="df-stop-access-line">
                  <strong>Getting there &amp; access:</strong>{' '}
                  {dynamicProfile.visitorContext.transportAndAccess}
                </p>
                {dynamicProfile.visitorContext.officialGuidanceNote && (
                  <p className="df-stop-worth-line">
                    <strong>Venue guidance:</strong>{' '}
                    {dynamicProfile.visitorContext.officialGuidanceNote}
                    {dynamicProfile.visitorContext.officialGuidanceSource
                      ? ` (Source: ${dynamicProfile.visitorContext.officialGuidanceSource})`
                      : ''}
                  </p>
                )}
                <p className="df-stop-caveat-line">
                  <strong>Visitor note:</strong> {dynamicProfile.visitorContext.practicalTimingNote}
                </p>
              </>
            )}
            {!activeDynPhoto && !isEnriching && (
              <p className="df-stop-caveat-line">
                <strong>Photography note:</strong> No verified open-licensed photograph for{' '}
                {stopName} was found on Wikimedia Commons or Wikidata; Dayform omits unverified
                stock images rather than misrepresenting the venue.
              </p>
            )}
            <div className="df-stop-verified-meta">
              <span>{facts?.providerAttribution || '© OpenStreetMap contributors'}</span>
              {!hasOfficialActionAlready && facts?.officialUrl && (
                <>
                  <span>·</span>
                  <a
                    href={facts.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="df-stop-inline-official"
                  >
                    <IconExternalLink size={12} />
                    <span>Official website</span>
                    <IconArrowUpRight size={11} />
                  </a>
                </>
              )}
              {facts?.osmUrl && (
                <>
                  <span>·</span>
                  <a
                    href={facts.osmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="df-stop-inline-official"
                  >
                    <span>OSM record</span>
                    <IconArrowUpRight size={11} />
                  </a>
                </>
              )}
            </div>
          </div>
        </details>

        <div className="df-stop-guide-footer">
          {onInspectDestination && (
            <button
              type="button"
              className="df-stop-open-modal-btn"
              onClick={() => onInspectDestination(dynamicProfile.destination)}
            >
              <span>Inspect place details</span>
              <IconArrowRight size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
