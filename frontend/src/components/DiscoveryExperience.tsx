import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CapeTownDestination,
  DiscoveryCategorySlug,
  DiscoveryCollection,
  DiscoveryCostTier,
  DiscoveryMood,
  DiscoveryRegion,
  DiscoverySetting,
} from '../data/catalogueTypes';
import {
  CAPE_TOWN_DESTINATIONS,
  CURATED_COLLECTIONS,
  DEFAULT_DISCOVERY_FILTERS,
  DISCOVERY_CATEGORIES,
  DISCOVERY_MOOD_LABELS,
  DISCOVERY_REGIONS,
  filterDestinations,
  formatCostTierBadge,
  formatEntityKindLabel,
  formatSettingLabel,
  getCategoryCounts,
  getCategoryMeta,
} from '../data/capeTownCatalogue';
import type { DiscoveryFilterState } from '../data/capeTownCatalogue';
import { AMBIENT_CAPE_TOWN_LOOPS } from '../data/capeTownMediaRegistry';
import { useDestinationEnrichment } from '../hooks/useDestinationEnrichment';
import {
  DISCOVERY_THEME_OPTIONS,
} from '../services/communityDiscoverySupplement';
import type { DiscoveryThemeSlug } from '../services/communityDiscoverySupplement';
import type {
  ResolvableDestinationInput,
  ResolvedDestinationProfile,
} from '../services/destinationResolutionService';
import { doesDestinationMatchLocalityScope } from '../services/destinationResolutionService';
import { searchLiveCapeTownDestinations } from '../services/liveDiscoveryClient';
import type { LiveDiscoveryStatus } from '../services/liveDiscoveryClient';
import { buildDiscoveryLiveCopy } from '../utils/discoveryCopy';
import { DESTINATION_AREA_PRESETS } from '../utils/locationUtils';
import { AmbientMediaFrame } from './AmbientMediaFrame';
import {
  DestinationDetailModal,
  SafeDestinationImage,
} from './DestinationDetailModal';
import {
  IconArrowRight,
  IconArrowUpRight,
  IconCheck,
  IconClock,
  IconCompass,
  IconMapPin,
  IconPlus,
  IconSliders,
  IconSparkles,
  IconWallet,
  IconX,
} from './Icons';

const LIVE_DISCOVERY_QUICK_PROBES: Array<{ label: string; query: string }> = [
  { label: 'Rands Cape Town, Khayelitsha', query: 'Rands Cape Town, Khayelitsha' },
  { label: "Guga S'Thebe, Langa", query: "Guga S'Thebe Cultural Centre" },
  { label: 'Langa Heritage Museum', query: 'Langa Heritage Museum' },
  { label: 'Gugulethu Seven Memorial', query: 'Gugulethu Seven Memorial' },
  { label: 'Isivivana Centre, Khayelitsha', query: 'Isivivana Centre' },
  { label: 'Philippi Village', query: 'Philippi Village' },
  { label: "Siki's Kofee Kafe, Khayelitsha", query: "Siki's Kofee Kafe" },
  { label: 'Ink Box Art Gallery, Kalk Bay', query: 'Ink Box Art Gallery, Kalk Bay' },
  { label: "Clarke's Bookshop, Long Street", query: "Clarke's Bookshop, Cape Town" },
];

const CURATED_THEME_KEYWORDS: Record<Exclude<DiscoveryThemeSlug, 'all'>, RegExp> = {
  local_food_shisanyama: /\b(food|shisanyama|braai|coffee|cafe|café|restaurant|bakery|deli|dining|bistro|market)\b/i,
  culture_heritage: /\b(heritage|museum|history|historic|memorial|cultural|culture|community|archive)\b/i,
  arts_creativity: /\b(art|gallery|ceramics|studio|theatre|cinema|creative|design|sculpt|pottery)\b/i,
  markets_community: /\b(market|community|craft|maker|farm|village|exchange|bazaar)\b/i,
  music_entertainment: /\b(music|jazz|cinema|theatre|live|night|evening|dj|performance|concert)\b/i,
  outdoor_activities: /\b(outdoor|park|garden|beach|coastal|trail|hike|walk|forest|kayak|tidal|nature)\b/i,
};

interface LiveDiscoveredDestinationCardProps {
  initialProfile: ResolvedDestinationProfile;
  inShortlist: boolean;
  onInspect: (destination: CapeTownDestination) => void;
  onToggleShortlist: (destination: CapeTownDestination) => void;
  onPlan: (destination: CapeTownDestination) => void;
}

const LiveDiscoveredDestinationCard: React.FC<LiveDiscoveredDestinationCardProps> = ({
  initialProfile,
  inShortlist,
  onInspect,
  onToggleShortlist,
  onPlan,
}) => {
  const facts = initialProfile.verifiedFacts;
  const enrichmentInput = useMemo<ResolvableDestinationInput>(
    () => ({
      name: initialProfile.destination.name,
      category: initialProfile.destination.subcategory,
      subcategoryHint: initialProfile.destination.subcategory,
      location: initialProfile.destination.neighbourhood,
      address: initialProfile.destination.facts.address,
      description: initialProfile.destination.editorial.shortDescription,
      coordinates: initialProfile.destination.facts.coordinates ?? null,
      openingHours: initialProfile.destination.facts.openingHours,
      officialUrl: facts?.officialUrl,
      phone: facts?.phone,
      osmId: facts?.osmUrl
        ? facts.osmUrl.replace(/^https?:\/\/www\.openstreetmap\.org\//i, '')
        : undefined,
      wikidataId: facts?.wikidataUrl
        ? facts.wikidataUrl.replace(/^https?:\/\/www\.wikidata\.org\/wiki\//i, '')
        : undefined,
      cost: initialProfile.destination.facts.isFree ? 0 : undefined,
      officialGuidanceNote: initialProfile.visitorContext?.officialGuidanceNote,
      officialGuidanceSource: initialProfile.visitorContext?.officialGuidanceSource,
      providerSource: 'openstreetmap',
    }),
    [facts, initialProfile.destination, initialProfile.visitorContext]
  );

  const { profile: enriched, isLoading } = useDestinationEnrichment(
    enrichmentInput,
    CAPE_TOWN_DESTINATIONS
  );

  const activeProfile = enriched ?? initialProfile;
  const dest = activeProfile.destination;
  const leadPhoto = activeProfile.dynamicMedia[0] ?? null;
  const catMeta = getCategoryMeta(dest.category);

  return (
    <article
      className="df-dest-card is-live-discovered"
      aria-busy={isLoading ? 'true' : undefined}
    >
      <div
        className="df-dest-card-media"
        onClick={() => onInspect(dest)}
      >
        {leadPhoto ? (
          <SafeDestinationImage
            src={leadPhoto.src}
            alt={leadPhoto.alt}
            width={leadPhoto.width}
            height={leadPhoto.height}
            className="df-dest-card-img"
            fallbackLabel={dest.name}
            fallbackSuburb={dest.neighbourhood}
          />
        ) : (
          <div
            className="df-img-fallback-plate df-dest-card-img is-honest-open-data"
            role="img"
            aria-label={`${dest.name} in ${dest.neighbourhood}`}
          >
            <span className="df-img-fallback-eyebrow">
              {isLoading
                ? `Checking open-licensed imagery · ${dest.neighbourhood}`
                : `Open-Data Place · ${dest.neighbourhood}`}
            </span>
            <span className="df-img-fallback-title">{dest.name}</span>
            {!isLoading && (
              <span className="df-img-fallback-subnote">
                Verified map coordinates · No Commons photo listed
              </span>
            )}
          </div>
        )}

        <div className="df-dest-card-badges">
          <span className="df-dest-card-live-pill">Live Open Data</span>
          <span className="df-dest-card-cat">{catMeta.shortLabel}</span>
        </div>

        {leadPhoto && (
          <span className="df-dest-card-mood-note">
            {leadPhoto.mediaKind === 'verified_place_photo'
              ? `Wikimedia · ${leadPhoto.license}`
              : 'Area context'}
          </span>
        )}
      </div>

      <div className="df-dest-card-body">
        <div className="df-dest-card-meta">
          <span className="df-dest-card-suburb">
            <IconMapPin size={12} />
            {dest.neighbourhood}
          </span>
          <span className="df-eyebrow-sep">·</span>
          <span>{dest.region}</span>
        </div>

        <h3 className="df-dest-card-title">
          <button
            type="button"
            className="df-dest-card-title-btn"
            onClick={() => onInspect(dest)}
          >
            {dest.name}
          </button>
        </h3>

        <span className="df-dest-card-subcat">
          {dest.subcategory} · © OpenStreetMap contributors
        </span>

        <p className="df-dest-card-copy">{dest.editorial.shortDescription}</p>

        {dest.facts.address && (
          <p className="df-dest-card-tariff">
            <IconMapPin size={12} />
            <span>{dest.facts.address}</span>
          </p>
        )}

        {leadPhoto && (
          <a
            href={leadPhoto.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="df-live-card-attribution-link"
          >
            <span>{leadPhoto.attributionText}</span>
            <IconArrowUpRight size={10} />
          </a>
        )}

        <div className="df-dest-card-actions">
          <button
            type="button"
            className="df-btn-card-explore"
            onClick={() => onInspect(dest)}
          >
            <span>Inspect details</span>
            <IconArrowRight size={13} />
          </button>

          <div className="df-dest-card-plan-cluster">
            <button
              type="button"
              className={`df-btn-card-shortlist ${inShortlist ? 'is-active' : ''}`}
              onClick={() => onToggleShortlist(dest)}
              title={
                inShortlist
                  ? 'Remove from prospective day shortlist'
                  : 'Add live discovered place to day shortlist'
              }
            >
              {inShortlist ? <IconCheck size={13} /> : <IconPlus size={13} />}
              <span>{inShortlist ? 'Shortlisted' : 'Add to day'}</span>
            </button>

            <button
              type="button"
              className="df-btn-card-plan"
              onClick={() => onPlan(dest)}
            >
              <span>Plan</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

interface DiscoveryExperienceProps {
  initialCollectionId?: string | null;
  initialCategory?: DiscoveryCategorySlug | 'all';
  onStartPlanWithBrief: (options: {
    prompt: string;
    destinationArea?: string;
    advanceToLocations?: boolean;
  }) => void;
  hasActivePlan: boolean;
  onResumeActivePlan: () => void;
  onWeaveIntoActivePlan?: (destination: CapeTownDestination) => void;
}

export const DiscoveryExperience: React.FC<DiscoveryExperienceProps> = ({
  initialCollectionId = null,
  initialCategory = 'all',
  onStartPlanWithBrief,
  hasActivePlan,
  onResumeActivePlan,
  onWeaveIntoActivePlan,
}) => {
  const [filters, setFilters] = useState<DiscoveryFilterState>(() => ({
    ...DEFAULT_DISCOVERY_FILTERS,
    collectionId: initialCollectionId,
    category: initialCategory,
  }));
  const [selectedDestination, setSelectedDestination] = useState<CapeTownDestination | null>(null);
  const [shortlist, setShortlist] = useState<CapeTownDestination[]>([]);
  const [activeTheme, setActiveTheme] = useState<DiscoveryThemeSlug>('all');
  const [localityFilter, setLocalityFilter] = useState<string>('');
  const [accessibilityOnly, setAccessibilityOnly] = useState<boolean>(false);
  const [liveState, setLiveState] = useState<{
    forKey: string;
    results: ResolvedDestinationProfile[];
    matchedCuratedCount: number;
    status: LiveDiscoveryStatus | null;
    notice: string | null;
  } | null>(null);
  const catalogueSectionRef = useRef<HTMLElement | null>(null);

  const categoryCounts = useMemo(() => getCategoryCounts(CAPE_TOWN_DESTINATIONS), []);
  const filteredDestinations = useMemo(() => {
    const base = filterDestinations(filters, CAPE_TOWN_DESTINATIONS);
    return base.filter((dest) => {
      if (localityFilter.trim()) {
        if (!doesDestinationMatchLocalityScope(dest, localityFilter.trim())) return false;
      }
      if (activeTheme !== 'all') {
        const rx = CURATED_THEME_KEYWORDS[activeTheme];
        const hay = [
          dest.name,
          dest.subcategory,
          dest.editorial.shortDescription,
          ...dest.experienceTags,
        ].join(' ');
        if (!rx.test(hay)) return false;
      }
      if (accessibilityOnly && !dest.facts.accessibilityNote) {
        return false;
      }
      return true;
    });
  }, [accessibilityOnly, activeTheme, filters, localityFilter]);

  const activeCollection: DiscoveryCollection | null = useMemo(
    () =>
      filters.collectionId
        ? CURATED_COLLECTIONS.find((c) => c.id === filters.collectionId) ?? null
        : null,
    [filters.collectionId]
  );

  const trimmedQuery = filters.query.trim();
  const trimmedLocality = localityFilter.trim();
  const shouldSearchLive =
    trimmedQuery.length >= 2 ||
    trimmedLocality.length >= 2 ||
    activeTheme !== 'all' ||
    filters.region !== 'all';
  const activeSearchKey = `${trimmedQuery.toLowerCase()}::${filters.category}::${filters.region}::${trimmedLocality.toLowerCase()}::${activeTheme}::${accessibilityOnly}`;
  const isSearchingLive = Boolean(
    shouldSearchLive && (!liveState || liveState.forKey !== activeSearchKey)
  );
  const liveResults =
    shouldSearchLive && liveState?.forKey === activeSearchKey ? liveState.results : [];
  const liveSearchNotice =
    shouldSearchLive && liveState?.forKey === activeSearchKey ? liveState.notice : null;
  const liveSearchStatus =
    shouldSearchLive && liveState?.forKey === activeSearchKey ? liveState.status : null;
  const liveMatchedCuratedCount =
    shouldSearchLive && liveState?.forKey === activeSearchKey
      ? liveState.matchedCuratedCount
      : 0;
  const liveCopy = buildDiscoveryLiveCopy({
    isSearching: isSearchingLive,
    query: trimmedQuery,
    locality: trimmedLocality,
    liveCount: liveResults.length,
    curatedCount: filteredDestinations.length,
    matchedCuratedCount: liveMatchedCuratedCount,
    status: liveSearchStatus,
    notice: liveSearchNotice,
  });

  useEffect(() => {
    if (!shouldSearchLive) {
      return;
    }

    const controller = new AbortController();
    const targetKey = activeSearchKey;

    const debounceTimer = setTimeout(() => {
      searchLiveCapeTownDestinations(
        {
          query: trimmedQuery,
          category: filters.category,
          region: filters.region,
          locality: trimmedLocality || undefined,
          theme: activeTheme,
          accessibilityOnly,
          signal: controller.signal,
        },
        CAPE_TOWN_DESTINATIONS
      ).then((res) => {
        if (controller.signal.aborted) return;
        setLiveState({
          forKey: targetKey,
          results: res.results,
          matchedCuratedCount: res.matchedCuratedCount,
          status: res.status ?? null,
          notice: res.errorMessage ?? null,
        });
      });
    }, 340);

    return () => {
      clearTimeout(debounceTimer);
      controller.abort();
    };
  }, [
    accessibilityOnly,
    activeSearchKey,
    activeTheme,
    filters.category,
    filters.region,
    shouldSearchLive,
    trimmedLocality,
    trimmedQuery,
  ]);

  const hasAnyFilter =
    Boolean(trimmedQuery) ||
    Boolean(trimmedLocality) ||
    activeTheme !== 'all' ||
    accessibilityOnly ||
    filters.category !== 'all' ||
    filters.region !== 'all' ||
    filters.costTier !== 'all' ||
    filters.mood !== 'all' ||
    filters.setting !== 'all' ||
    filters.freeOnly !== 'all' ||
    filters.collectionId !== null;

  const handleResetFilters = () => {
    setFilters(DEFAULT_DISCOVERY_FILTERS);
    setActiveTheme('all');
    setLocalityFilter('');
    setAccessibilityOnly(false);
  };

  const handleSelectCollection = (collectionId: string) => {
    setFilters((prev) => ({
      ...DEFAULT_DISCOVERY_FILTERS,
      collectionId: prev.collectionId === collectionId ? null : collectionId,
    }));
    setTimeout(() => {
      catalogueSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleToggleShortlist = (dest: CapeTownDestination) => {
    setShortlist((prev) => {
      if (prev.some((item) => item.id === dest.id)) {
        return prev.filter((item) => item.id !== dest.id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), dest];
      }
      return [...prev, dest];
    });
  };

  const handlePlanFromShortlist = () => {
    if (shortlist.length === 0) return;
    if (shortlist.length === 1) {
      onStartPlanWithBrief({
        prompt: shortlist[0].suggestedPlanPrompt,
        destinationArea: shortlist[0].plannerAreaToken,
        advanceToLocations: true,
      });
      return;
    }

    const names = shortlist.map((d) => d.name).join(', ');
    const uniqueAreas = Array.from(
      new Set(shortlist.map((d) => d.plannerAreaToken).filter((a) => a && a !== 'Cape Town'))
    );
    const primaryArea = uniqueAreas.length === 1 ? uniqueAreas[0] : shortlist[0].plannerAreaToken;
    const areaClause =
      primaryArea && primaryArea !== 'Cape Town' ? ` around ${primaryArea}` : ' in Cape Town';

    onStartPlanWithBrief({
      prompt: `A well-paced Cape Town outing${areaClause} weaving together ${names}`,
      destinationArea: primaryArea,
      advanceToLocations: true,
    });
  };

  const shortlistIds = useMemo(() => shortlist.map((d) => d.id), [shortlist]);

  return (
    <div className="df-discovery-page animate-fade-in">
      {/* =====================================================================
          PHASE 3A — IMMERSIVE EDITORIAL DISCOVERY HERO
          ===================================================================== */}
      <section className="df-disc-hero" aria-labelledby="df-disc-hero-heading">
        <div className="df-section-shell df-disc-hero-grid">
          <div className="df-disc-hero-copy">
            <div className="df-hero-kicker-row">
              <span className="df-kicker-dot" aria-hidden="true" />
              <span className="df-hero-eyebrow">
                Cape Town Field Guide · {CAPE_TOWN_DESTINATIONS.length} Curated + Live City-Wide Discovery
              </span>
            </div>

            <h1 id="df-disc-hero-heading" className="df-disc-hero-title">
              Cape Town is <em>calling.</em>
            </h1>

            <p className="df-disc-hero-lede">
              Explore all of Cape Town—from Langa cultural hubs, Khayelitsha shisanyamas and cafés,
              Gugulethu heritage memorials, and Athlone theatres to coastal tidal pools, forest
              trails, and independent bookshops. Browse the curated guide or search live across
              every neighbourhood.
            </p>

            <div className="df-disc-hero-stats" aria-label="Catalogue coverage">
              <div className="df-disc-stat">
                <span className="df-disc-stat-num">{CAPE_TOWN_DESTINATIONS.length}</span>
                <span className="df-disc-stat-label">Curated destinations</span>
              </div>
              <div className="df-disc-stat">
                <span className="df-disc-stat-num">Live</span>
                <span className="df-disc-stat-label">Open-data venue reach</span>
              </div>
              <div className="df-disc-stat">
                <span className="df-disc-stat-num">{CURATED_COLLECTIONS.length}</span>
                <span className="df-disc-stat-label">Editorial collections</span>
              </div>
            </div>

            <div className="df-disc-hero-actions">
              <button
                type="button"
                className="df-btn-primary-forest"
                onClick={() =>
                  catalogueSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                <span>Browse &amp; search Cape Town</span>
                <IconArrowRight size={15} />
              </button>

              {hasActivePlan ? (
                <button
                  type="button"
                  className="df-btn-outline-forest"
                  onClick={onResumeActivePlan}
                >
                  <span>Return to active itinerary</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="df-btn-outline-forest"
                  onClick={() =>
                    onStartPlanWithBrief({
                      prompt: '',
                      advanceToLocations: false,
                    })
                  }
                >
                  <span>Open two-location planner</span>
                </button>
              )}
            </div>
          </div>

          <div className="df-disc-hero-media">
            <AmbientMediaFrame
              media={AMBIENT_CAPE_TOWN_LOOPS.cloudTable}
              className="df-disc-hero-ambient"
              priorityPoster
            />
          </div>
        </div>
      </section>

      {/* =====================================================================
          PHASE 3B — 14 CURATED EDITORIAL COLLECTIONS
          ===================================================================== */}
      <section className="df-disc-collections-section" aria-labelledby="df-collections-heading">
        <div className="df-section-shell">
          <div className="df-section-header-split">
            <div>
              <span className="df-section-eyebrow">Curated Dispatches</span>
              <h2 id="df-collections-heading" className="df-section-heading">
                Fourteen ways into <em>the peninsula.</em>
              </h2>
            </div>
            <p className="df-section-subcopy">
              Select any editorial collection to filter the guide below, or launch a pre-tuned day
              brief directly into the planner.
            </p>
          </div>

          <div
            className="df-collections-rail"
            role="region"
            aria-label="Curated Cape Town collections"
          >
            {CURATED_COLLECTIONS.map((col) => {
              const isActive = filters.collectionId === col.id;
              return (
                <article
                  key={col.id}
                  className={`df-collection-card tone-${col.accentTone} ${isActive ? 'is-active' : ''}`}
                >
                  <button
                    type="button"
                    className="df-collection-card-hit"
                    onClick={() => handleSelectCollection(col.id)}
                    aria-pressed={isActive}
                  >
                    <div className="df-collection-card-media">
                      <SafeDestinationImage
                        src={col.coverImage.src}
                        alt={col.coverImage.alt}
                        width={col.coverImage.width}
                        height={col.coverImage.height}
                        className="df-collection-card-img"
                        fallbackLabel={col.title}
                        fallbackSuburb={col.suggestedDestinationArea}
                      />
                      <span className="df-collection-folio">{col.folio}</span>
                      <span className="df-collection-count">
                        {col.destinationIds.length} places
                      </span>
                    </div>

                    <div className="df-collection-card-body">
                      <h3 className="df-collection-card-title">{col.title}</h3>
                      <p className="df-collection-card-sub">{col.subtitle}</p>
                      <span className="df-collection-card-cta">
                        {isActive ? 'Showing collection ✓' : 'Explore collection →'}
                      </span>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>

          {activeCollection && (
            <div className={`df-active-collection-banner tone-${activeCollection.accentTone}`}>
              <div className="df-active-collection-copy">
                <span className="df-section-eyebrow">
                  {activeCollection.folio} · Active Collection
                </span>
                <h3 className="df-active-collection-title">{activeCollection.title}</h3>
                <p className="df-active-collection-desc">{activeCollection.description}</p>
              </div>
              <div className="df-active-collection-actions">
                <button
                  type="button"
                  className="df-btn-primary-forest"
                  onClick={() =>
                    onStartPlanWithBrief({
                      prompt: activeCollection.suggestedPlanPrompt,
                      destinationArea: activeCollection.suggestedDestinationArea,
                      advanceToLocations: true,
                    })
                  }
                >
                  <span>Plan a day from this collection</span>
                  <IconArrowRight size={15} />
                </button>
                <button
                  type="button"
                  className="df-btn-outline-forest"
                  onClick={() => setFilters((prev) => ({ ...prev, collectionId: null }))}
                >
                  <IconX size={14} />
                  <span>Show all {CAPE_TOWN_DESTINATIONS.length} curated places</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          PHASE 3C, 3E & PHASE 8 — SEARCH, LIVE DISCOVERY BEYOND 85 & CURATED GRID
          ===================================================================== */}
      <section
        ref={catalogueSectionRef}
        id="discovery-catalogue"
        className="df-disc-catalogue-section"
        aria-labelledby="df-catalogue-heading"
      >
        <div className="df-section-shell">
          <div className="df-disc-filter-panel">
            <search aria-label="Search and filter Cape Town destinations">
            <div className="df-disc-filter-top">
              <div>
                <span className="df-section-eyebrow">
                  <IconSliders size={13} />
                  <span>Curated Guide + Live Open-Data Discovery</span>
                </span>
                <h2 id="df-catalogue-heading" className="df-disc-filter-heading">
                  Discover Cape Town as a whole.
                </h2>
              </div>

              <div className="df-disc-search-box">
                <label htmlFor="df-discovery-search" className="df-sr-only">
                  Search any Cape Town destination, shisanyama, gallery, café, museum, or neighbourhood
                </label>
                <input
                  id="df-discovery-search"
                  type="search"
                  className="df-disc-search-input"
                  placeholder="Search any place or community (e.g. Rands, Guga S'Thebe, Khayelitsha, Kalk Bay)…"
                  value={filters.query}
                  onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                />
                {filters.query && (
                  <button
                    type="button"
                    className="df-disc-search-clear"
                    onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                    aria-label="Clear search query"
                  >
                    <IconX size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Experience Theme Filter Chips (Inclusive Community & City-Wide Discovery) */}
            <fieldset className="df-theme-filter-group">
              <legend className="df-theme-filter-legend">Explore by experience</legend>
              <div className="df-theme-chip-row">
                {DISCOVERY_THEME_OPTIONS.map((opt) => {
                  const pressed = activeTheme === opt.slug;
                  return (
                    <button
                      key={opt.slug}
                      type="button"
                      aria-pressed={pressed}
                      className={`df-theme-chip ${pressed ? 'is-active' : ''}`}
                      onClick={() => setActiveTheme(pressed && opt.slug !== 'all' ? 'all' : opt.slug)}
                    >
                      <span>{opt.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Quick Live-Discovery Probes Beyond the 85 Curated Entries */}
            <div className="df-live-probe-strip" aria-label="Try live discovery across Cape Town">
              <span className="df-live-probe-label">
                <IconCompass size={12} />
                <span>Try live search:</span>
              </span>
              <div className="df-live-probe-chips">
                {LIVE_DISCOVERY_QUICK_PROBES.map((probe) => {
                  const isActiveProbe =
                    trimmedQuery.toLowerCase() === probe.query.toLowerCase();
                  return (
                    <button
                      key={probe.query}
                      type="button"
                      className={`df-live-probe-chip ${isActiveProbe ? 'is-active' : ''}`}
                      onClick={() => {
                        setActiveTheme('all');
                        setLocalityFilter('');
                        setAccessibilityOnly(false);
                        setFilters((prev) => ({
                          ...DEFAULT_DISCOVERY_FILTERS,
                          query: prev.query === probe.query ? '' : probe.query,
                        }));
                      }}
                    >
                      <span>{probe.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Tab Strip */}
            <div
              className="df-disc-category-tabs"
              role="tablist"
              aria-label="Destination categories"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filters.category === 'all'}
                className={`df-disc-cat-tab ${filters.category === 'all' ? 'is-selected' : ''}`}
                onClick={() => setFilters((prev) => ({ ...prev, category: 'all' }))}
              >
                <span>All Chapters</span>
                <span className="df-cat-count">{CAPE_TOWN_DESTINATIONS.length}</span>
              </button>

              {DISCOVERY_CATEGORIES.map((cat) => {
                const selected = filters.category === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    className={`df-disc-cat-tab ${selected ? 'is-selected' : ''}`}
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        category: prev.category === cat.slug ? 'all' : cat.slug,
                      }))
                    }
                  >
                    <span>{cat.shortLabel}</span>
                    <span className="df-cat-count">{categoryCounts[cat.slug]}</span>
                  </button>
                );
              })}
            </div>

            {/* Multi-Faceted Select Controls */}
            <div className="df-disc-facet-row" role="group" aria-label="Filter destinations">
              <div className="df-disc-facet">
                <label htmlFor="df-filter-locality">Neighbourhood / community</label>
                <input
                  id="df-filter-locality"
                  type="text"
                  list="df-discover-localities-list"
                  className="df-disc-locality-input"
                  placeholder="Any suburb (e.g. Khayelitsha, Langa, Gugulethu…)"
                  value={localityFilter}
                  onChange={(e) => setLocalityFilter(e.target.value)}
                />
                <datalist id="df-discover-localities-list">
                  {DESTINATION_AREA_PRESETS.filter((p) => p.engineToken).map((p) => (
                    <option key={p.id} value={p.engineToken}>
                      {p.label}
                    </option>
                  ))}
                </datalist>
              </div>

              <div className="df-disc-facet">
                <label htmlFor="df-filter-region">Region</label>
                <select
                  id="df-filter-region"
                  value={filters.region}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      region: e.target.value as DiscoveryRegion | 'all',
                    }))
                  }
                >
                  <option value="all">All Cape Town areas</option>
                  {DISCOVERY_REGIONS.map((reg) => (
                    <option key={reg} value={reg}>
                      {reg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="df-disc-facet">
                <label htmlFor="df-filter-budget">Budget tier</label>
                <select
                  id="df-filter-budget"
                  value={filters.costTier}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      costTier: e.target.value as DiscoveryCostTier | 'all',
                    }))
                  }
                >
                  <option value="all">Any budget</option>
                  <option value="free">Free entry</option>
                  <option value="budget">Gentle spend ($)</option>
                  <option value="moderate">Moderate ($$)</option>
                  <option value="splurge">Special occasion ($$$)</option>
                  <option value="varies">Flexible precinct</option>
                </select>
              </div>

              <div className="df-disc-facet">
                <label htmlFor="df-filter-mood">Mood &amp; occasion</label>
                <select
                  id="df-filter-mood"
                  value={filters.mood}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      mood: e.target.value as DiscoveryMood | 'all',
                    }))
                  }
                >
                  <option value="all">Any mood or occasion</option>
                  {(Object.entries(DISCOVERY_MOOD_LABELS) as Array<[DiscoveryMood, string]>).map(
                    ([slug, label]) => (
                      <option key={slug} value={slug}>
                        {label}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="df-disc-facet">
                <label htmlFor="df-filter-setting">Setting</label>
                <select
                  id="df-filter-setting"
                  value={filters.setting}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      setting: e.target.value as DiscoverySetting | 'all',
                    }))
                  }
                >
                  <option value="all">Indoor &amp; Outdoor</option>
                  <option value="outdoor">Outdoor &amp; open-air</option>
                  <option value="indoor">Indoor / sheltered</option>
                  <option value="hybrid">Hybrid courtyard &amp; indoor</option>
                </select>
              </div>

              <div className="df-disc-facet">
                <label htmlFor="df-filter-free">Entry cost</label>
                <select
                  id="df-filter-free"
                  value={filters.freeOnly}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      freeOnly: e.target.value as 'all' | 'free' | 'paid',
                    }))
                  }
                >
                  <option value="all">Free &amp; ticketed</option>
                  <option value="free">Free entry only</option>
                  <option value="paid">Ticketed / menu spend</option>
                </select>
              </div>

              <div className="df-disc-facet">
                <label htmlFor="df-filter-accessibility">Access info</label>
                <select
                  id="df-filter-accessibility"
                  value={accessibilityOnly ? 'notes' : 'all'}
                  onChange={(e) => setAccessibilityOnly(e.target.value === 'notes')}
                >
                  <option value="all">All venues</option>
                  <option value="notes">With accessibility notes</option>
                </select>
              </div>
            </div>
            </search>

            <div className="df-disc-results-bar">
              <span className="df-disc-results-count">
                Showing <strong>{filteredDestinations.length}</strong> of{' '}
                {CAPE_TOWN_DESTINATIONS.length} curated editorial places
                {filters.category !== 'all'
                  ? ` in ${getCategoryMeta(filters.category).label}`
                  : ''}
                {shouldSearchLive && !isSearchingLive && liveResults.length > 0 && (
                  <>
                    {' '}
                    + <strong>{liveResults.length}</strong> live open-data{' '}
                    {liveResults.length === 1 ? 'discovery' : 'discoveries'}
                  </>
                )}
              </span>

              {hasAnyFilter && (
                <button
                  type="button"
                  className="df-link-button"
                  onClick={handleResetFilters}
                >
                  <span>Reset all filters</span>
                </button>
              )}
            </div>
          </div>

          {/* =================================================================
              PHASE 8 — LIVE OPEN-DATA DISCOVERY RESULTS (BEYOND THE 85)
              ================================================================= */}
          {shouldSearchLive && (
            <div
              className="df-live-discovery-band"
              aria-labelledby="df-live-discovery-heading"
              aria-busy={isSearchingLive ? 'true' : undefined}
            >
              <div className="df-live-discovery-head">
                <div>
                  <span className="df-live-band-eyebrow">
                    <IconCompass size={13} />
                    <span>Live Cape Town Discovery · OpenStreetMap &amp; Wikimedia</span>
                  </span>
                  <h3 id="df-live-discovery-heading" className="df-live-band-title">
                    {liveCopy.liveHeading}
                  </h3>
                </div>
                <p className="df-live-band-note">
                  Real venues resolved dynamically outside Dayform’s 85 hand-curated entries.
                  Add any place directly to your day shortlist or inspect its verified map details.
                </p>
              </div>

              {liveSearchNotice && (
                <p className="df-live-band-warning" role="status">
                  {liveSearchNotice}
                </p>
              )}

              {isSearchingLive && (
                <div className="df-disc-magazine-grid df-live-skeleton-grid" aria-hidden="true">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="df-dest-card is-live-skeleton">
                      <div className="df-dest-card-media df-skeleton-shimmer" />
                      <div className="df-dest-card-body">
                        <div className="df-skeleton-line is-short" />
                        <div className="df-skeleton-line is-title" />
                        <div className="df-skeleton-line" />
                        <div className="df-skeleton-line is-medium" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!isSearchingLive && liveResults.length > 0 && (
                <div className="df-disc-magazine-grid df-live-results-grid">
                  {liveResults.map((profile) => (
                    <LiveDiscoveredDestinationCard
                      key={profile.cacheKey}
                      initialProfile={profile}
                      inShortlist={shortlistIds.includes(profile.destination.id)}
                      onInspect={(dest) => setSelectedDestination(dest)}
                      onToggleShortlist={handleToggleShortlist}
                      onPlan={(dest) =>
                        onStartPlanWithBrief({
                          prompt: dest.suggestedPlanPrompt,
                          destinationArea: dest.plannerAreaToken,
                          advanceToLocations: true,
                        })
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* =================================================================
              CURATED 85-DESTINATION EDITORIAL MAGAZINE GRID
              ================================================================= */}
          {filteredDestinations.length > 0 && shouldSearchLive && (
            <div className="df-curated-subsection-head">
              <span className="df-section-eyebrow">Curated Editorial Guide</span>
              <h3 className="df-curated-subsection-title">
                Matching hand-curated Cape Town places ({filteredDestinations.length})
              </h3>
            </div>
          )}

          {filteredDestinations.length === 0 ? (
            !shouldSearchLive || (!isSearchingLive && liveResults.length === 0) ? (
              <div className="df-disc-empty-state">
                <h3>{liveCopy.emptyStateHeading}</h3>
                <p>{liveCopy.emptyStateBody}</p>
                <button
                  type="button"
                  className="df-btn-primary-forest"
                  onClick={handleResetFilters}
                >
                  <span>Show all {CAPE_TOWN_DESTINATIONS.length} curated destinations</span>
                </button>
              </div>
            ) : null
          ) : (
            <div className="df-disc-magazine-grid">
              {filteredDestinations.map((dest, index) => {
                const leadMedia = dest.media[0];
                const catMeta = getCategoryMeta(dest.category);
                const inShortlist = shortlistIds.includes(dest.id);
                const layoutVariant =
                  dest.cardLayout === 'feature_wide'
                    ? 'is-wide'
                    : dest.cardLayout === 'portrait_tall'
                      ? 'is-portrait'
                      : index % 7 === 3
                        ? 'is-accent-sage'
                        : 'is-standard';

                return (
                  <article
                    key={dest.id}
                    className={`df-dest-card ${layoutVariant}`}
                  >
                    <div
                      className="df-dest-card-media"
                      onClick={() => setSelectedDestination(dest)}
                    >
                      {leadMedia && (
                        <SafeDestinationImage
                          src={leadMedia.src}
                          alt={leadMedia.alt}
                          width={leadMedia.width}
                          height={leadMedia.height}
                          className="df-dest-card-img"
                          fallbackLabel={dest.name}
                          fallbackSuburb={dest.neighbourhood}
                        />
                      )}
                      <div className="df-dest-card-badges">
                        <span className="df-dest-card-cat">{catMeta.shortLabel}</span>
                        <span
                          className={`df-dest-card-price ${dest.facts.isFree ? 'is-free' : ''}`}
                        >
                          {formatCostTierBadge(dest)}
                        </span>
                      </div>
                      {leadMedia && leadMedia.mediaKind === 'editorial_mood' && (
                        <span className="df-dest-card-mood-note">Editorial mood</span>
                      )}
                    </div>

                    <div className="df-dest-card-body">
                      <div className="df-dest-card-meta">
                        <span className="df-dest-card-suburb">
                          <IconMapPin size={12} />
                          {dest.neighbourhood}
                        </span>
                        <span className="df-eyebrow-sep">·</span>
                        <span>{formatSettingLabel(dest.facts.setting)}</span>
                        {dest.facts.recommendedDuration && (
                          <>
                            <span className="df-eyebrow-sep">·</span>
                            <span>
                              <IconClock size={11} /> {dest.facts.recommendedDuration.label}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="df-dest-card-title">
                        <button
                          type="button"
                          className="df-dest-card-title-btn"
                          onClick={() => setSelectedDestination(dest)}
                        >
                          {dest.name}
                        </button>
                      </h3>

                      <span className="df-dest-card-subcat">
                        {dest.subcategory} · {formatEntityKindLabel(dest.entityKind)}
                      </span>

                      <p className="df-dest-card-copy">{dest.editorial.shortDescription}</p>

                      {dest.facts.verifiedPriceNote && (
                        <p className="df-dest-card-tariff">
                          <IconWallet size={12} />
                          <span>{dest.facts.verifiedPriceNote}</span>
                        </p>
                      )}

                      <div className="df-dest-card-tags">
                        {dest.experienceTags.slice(0, 3).map((tag) => (
                          <span key={tag} className="df-dest-mini-tag">
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="df-dest-card-actions">
                        <button
                          type="button"
                          className="df-btn-card-explore"
                          onClick={() => setSelectedDestination(dest)}
                        >
                          <span>Read guide</span>
                          <IconArrowRight size={13} />
                        </button>

                        <div className="df-dest-card-plan-cluster">
                          <button
                            type="button"
                            className={`df-btn-card-shortlist ${inShortlist ? 'is-active' : ''}`}
                            onClick={() => handleToggleShortlist(dest)}
                            title={
                              inShortlist
                                ? 'Remove from prospective day shortlist'
                                : 'Add to prospective day shortlist'
                            }
                          >
                            {inShortlist ? <IconCheck size={13} /> : <IconPlus size={13} />}
                            <span>{inShortlist ? 'Shortlisted' : 'Add to day'}</span>
                          </button>

                          <button
                            type="button"
                            className="df-btn-card-plan"
                            onClick={() =>
                              onStartPlanWithBrief({
                                prompt: dest.suggestedPlanPrompt,
                                destinationArea: dest.plannerAreaToken,
                                advanceToLocations: true,
                              })
                            }
                          >
                            <span>Plan</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          PHASE 5 — AMBIENT PENINSULA HORIZON INTERLUDE & LOCAL PLANNING WISDOM
          ===================================================================== */}
      <section className="df-disc-interlude-section" aria-labelledby="df-interlude-heading">
        <div className="df-section-shell df-disc-interlude-grid">
          <div className="df-disc-interlude-media">
            <AmbientMediaFrame media={AMBIENT_CAPE_TOWN_LOOPS.summitOverlook} />
          </div>

          <div className="df-disc-interlude-copy">
            <span className="df-section-eyebrow">
              <IconCompass size={13} />
              <span>Local Peninsula Rhythm</span>
            </span>
            <h2 id="df-interlude-heading" className="df-section-heading">
              Plan with the mountain, <em>not against it.</em>
            </h2>
            <div className="df-disc-wisdom-list">
              <div className="df-disc-wisdom-item">
                <h3>Read the wind by coastline</h3>
                <p>
                  When the summer southeaster gusts across Camps Bay and Table Bay, tuck into
                  Clifton’s four granite coves, Saunders’ Rocks in Bantry Bay, or Newlands Forest’s
                  deep eastern canopy.
                </p>
              </div>
              <div className="df-disc-wisdom-item">
                <h3>Cluster stops within one basin</h3>
                <p>
                  Cape Town wraps around a 1,000-metre mountain spine. Pairing two or three places
                  inside Gardens, Woodstock, Kalk Bay, or Constantia turns highway time into unhurried
                  pavement strolling.
                </p>
              </div>
              <div className="df-disc-wisdom-item">
                <h3>Morning east, sunset west</h3>
                <p>
                  False Bay and Kirstenbosch catch golden early light off the water; save Signal Hill,
                  Sea Point, Llandudno, and Camps Bay for the long Atlantic dusk.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          PHASE 6 — PERSISTENT PROSPECTIVE DAY SHORTLIST DOCK
          ===================================================================== */}
      {shortlist.length > 0 && (
        <aside className="df-shortlist-dock" aria-label="Prospective day shortlist">
          <div className="df-shortlist-dock-inner">
            <div className="df-shortlist-summary">
              <span className="df-shortlist-kicker">
                <IconSparkles size={13} />
                <span>Your Day Shortlist ({shortlist.length}/4)</span>
              </span>
              <div className="df-shortlist-chips">
                {shortlist.map((item) => (
                  <span key={item.id} className="df-shortlist-chip">
                    <span>{item.name}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleShortlist(item)}
                      aria-label={`Remove ${item.name} from shortlist`}
                    >
                      <IconX size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="df-shortlist-actions">
              <button
                type="button"
                className="df-btn-ghost"
                onClick={() => setShortlist([])}
              >
                Clear
              </button>
              <button
                type="button"
                className="df-btn-primary-forest"
                onClick={handlePlanFromShortlist}
              >
                <span>
                  Shape itinerary with {shortlist.length === 1 ? 'this place' : 'these places'}
                </span>
                <IconArrowRight size={15} />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Native <dialog> Destination Detail Experience */}
      <DestinationDetailModal
        destination={selectedDestination}
        onClose={() => setSelectedDestination(null)}
        onSelectDestination={(dest) => setSelectedDestination(dest)}
        onPlanAroundDestination={(dest) =>
          onStartPlanWithBrief({
            prompt: dest.suggestedPlanPrompt,
            destinationArea: dest.plannerAreaToken,
            advanceToLocations: true,
          })
        }
        onExploreCategory={(cat) => {
          setFilters({ ...DEFAULT_DISCOVERY_FILTERS, category: cat });
          setTimeout(() => {
            catalogueSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 80);
        }}
        shortlistIds={shortlistIds}
        onToggleShortlist={handleToggleShortlist}
        hasActivePlan={hasActivePlan}
        onWeaveIntoActivePlan={onWeaveIntoActivePlan}
      />
    </div>
  );
};
