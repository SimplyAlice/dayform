import React from 'react';
import type { CapeTownDestination } from '../data/catalogueTypes';
import {
  CAPE_TOWN_DESTINATIONS,
  CURATED_COLLECTIONS,
  formatCostTierBadge,
  getCategoryMeta,
} from '../data/capeTownCatalogue';
import { SafeDestinationImage } from './DestinationDetailModal';
import { IconArrowRight, IconCompass, IconMapPin } from './Icons';

interface HomeDiscoveryGatewayProps {
  onOpenDiscovery: (options?: { collectionId?: string }) => void;
  onPlanAroundDestination: (destination: CapeTownDestination) => void;
}

const FEATURED_HOME_DESTINATION_IDS = [
  'kirstenbosch-botanical-garden',
  'kalk-bay-village',
  'zeitz-mocaa',
  'bo-kaap-quarter',
];

const FEATURED_HOME_COLLECTION_IDS = [
  'slow-mornings-coffee',
  'ocean-side-escapes',
  'cape-town-after-dark',
  'free-things-to-do',
];

export const HomeDiscoveryGateway: React.FC<HomeDiscoveryGatewayProps> = ({
  onOpenDiscovery,
  onPlanAroundDestination,
}) => {
  const featuredDestinations = FEATURED_HOME_DESTINATION_IDS.map((id) =>
    CAPE_TOWN_DESTINATIONS.find((d) => d.id === id)
  ).filter((d): d is CapeTownDestination => Boolean(d));

  const featuredCollections = FEATURED_HOME_COLLECTION_IDS.map((id) =>
    CURATED_COLLECTIONS.find((c) => c.id === id)
  ).filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <section className="df-home-discovery-gateway" aria-labelledby="df-home-gateway-heading">
      <div className="df-section-shell">
        <div className="df-section-header-split">
          <div>
            <span className="df-section-eyebrow">
              <IconCompass size={13} />
              <span>Cape Town Discovery Guide · {CAPE_TOWN_DESTINATIONS.length} Curated Places</span>
            </span>
            <h2 id="df-home-gateway-heading" className="df-section-heading">
              Your next favourite place is <em>closer than you think.</em>
            </h2>
          </div>

          <div className="df-home-gateway-intro">
            <p className="df-section-subcopy">
              Not sure where to go yet? Browse fourteen editorial collections across landmarks,
              tidal pools, forests, markets, neighbourhoods, and hidden gems—then build a day
              around whatever catches your eye.
            </p>
            <button
              type="button"
              className="df-btn-primary-forest"
              onClick={() => onOpenDiscovery()}
            >
              <span>Explore all {CAPE_TOWN_DESTINATIONS.length} places</span>
              <IconArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* 4 Highlighted Curated Collections */}
        <div className="df-home-collections-strip">
          {featuredCollections.map((col) => (
            <button
              key={col.id}
              type="button"
              className={`df-home-col-pill-card tone-${col.accentTone}`}
              onClick={() => onOpenDiscovery({ collectionId: col.id })}
            >
              <SafeDestinationImage
                src={col.coverImage.src}
                alt={col.coverImage.alt}
                width={180}
                height={130}
                className="df-home-col-thumb"
                fallbackLabel={col.title}
                fallbackSuburb={col.suggestedDestinationArea}
              />
              <div className="df-home-col-copy">
                <span className="df-home-col-folio">
                  {col.folio} · {col.destinationIds.length} places
                </span>
                <span className="df-home-col-title">{col.title}</span>
                <span className="df-home-col-sub">{col.subtitle}</span>
              </div>
            </button>
          ))}
        </div>

        {/* 4 Editorial Destination Previews */}
        <div className="df-home-dest-preview-grid">
          {featuredDestinations.map((dest) => {
            const media = dest.media[0];
            const cat = getCategoryMeta(dest.category);
            return (
              <article key={dest.id} className="df-home-dest-card">
                <div
                  className="df-home-dest-media"
                  onClick={() => onOpenDiscovery()}
                >
                  {media && (
                    <SafeDestinationImage
                      src={media.src}
                      alt={media.alt}
                      width={media.width}
                      height={media.height}
                      className="df-home-dest-img"
                      fallbackLabel={dest.name}
                      fallbackSuburb={dest.neighbourhood}
                    />
                  )}
                  <span className="df-home-dest-cat">{cat.shortLabel}</span>
                </div>
                <div className="df-home-dest-body">
                  <div className="df-home-dest-meta">
                    <span>
                      <IconMapPin size={12} /> {dest.neighbourhood}
                    </span>
                    <span>·</span>
                    <span>{formatCostTierBadge(dest)}</span>
                  </div>
                  <h3 className="df-home-dest-title">{dest.name}</h3>
                  <p className="df-home-dest-desc">{dest.editorial.shortDescription}</p>
                  <div className="df-home-dest-actions">
                    <button
                      type="button"
                      className="df-link-button"
                      onClick={() => onPlanAroundDestination(dest)}
                    >
                      <span>Plan around this</span>
                      <IconArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
