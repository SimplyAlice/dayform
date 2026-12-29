export interface DiscoveryLiveCopyInput {
  isSearching: boolean;
  query: string;
  locality: string;
  liveCount: number;
  curatedCount: number;
  matchedCuratedCount: number;
  status: string | null;
  notice: string | null;
}

export interface DiscoveryLiveCopy {
  liveHeading: string;
  emptyStateHeading: string;
  emptyStateBody: string;
  isProviderUnavailable: boolean;
}

const PROVIDER_UNAVAILABLE_STATUSES = new Set([
  'throttled',
  'timeout',
  'provider_error',
]);

/**
 * Produces honest, locality-aware copy for Dayform's live discovery band
 * and empty-state panel without ever interpolating empty quotation marks
 * or conflating provider outages with genuinely empty localities.
 */
export function buildDiscoveryLiveCopy(
  input: DiscoveryLiveCopyInput
): DiscoveryLiveCopy {
  const query = input.query.trim();
  const locality = input.locality.trim();
  const hasQuery = query.length > 0;
  const hasLocality = locality.length > 0;
  const hasCuratedMatch =
    input.curatedCount > 0 || input.matchedCuratedCount > 0;
  const isProviderUnavailable = Boolean(
    input.liveCount === 0 &&
      ((input.status && PROVIDER_UNAVAILABLE_STATUSES.has(input.status)) ||
        (input.notice && input.notice.trim().length > 0))
  );

  const areaScope = hasLocality ? ` in ${locality}` : ' across Cape Town';

  let liveHeading: string;
  if (input.isSearching) {
    if (hasQuery && hasLocality) {
      liveHeading = `Searching live map records for “${query}” in ${locality}…`;
    } else if (hasQuery) {
      liveHeading = `Searching live map records for “${query}”…`;
    } else if (hasLocality) {
      liveHeading = `Searching live map records in ${locality}…`;
    } else {
      liveHeading = 'Searching live map records across Cape Town…';
    }
  } else if (input.liveCount > 0) {
    liveHeading = `Discovered live${areaScope} (${input.liveCount})`;
  } else if (isProviderUnavailable) {
    if (input.status === 'throttled') {
      liveHeading = hasLocality
        ? `Live map discovery in ${locality} is briefly paused`
        : 'Live map discovery is briefly paused';
    } else if (input.status === 'timeout') {
      liveHeading = hasLocality
        ? `Live map discovery in ${locality} timed out`
        : 'Live map discovery timed out';
    } else {
      liveHeading = hasLocality
        ? `Live map discovery in ${locality} is temporarily unavailable`
        : 'Live map discovery is temporarily unavailable';
    }
  } else if (hasCuratedMatch) {
    if (hasQuery) {
      liveHeading = `“${query}” matched our curated Cape Town guide below`;
    } else if (hasLocality) {
      liveHeading = `No additional live map venues found in ${locality} — curated guide places shown below`;
    } else {
      liveHeading = 'No additional live map venues found — curated guide places shown below';
    }
  } else if (hasQuery) {
    liveHeading = hasLocality
      ? `No verified Cape Town map venues matched “${query}” in ${locality}`
      : `No verified Cape Town map venues matched “${query}”`;
  } else if (hasLocality) {
    liveHeading = `No verified live map venues found in ${locality}`;
  } else {
    liveHeading = 'No verified live map venues matched your current filters';
  }

  let emptyStateHeading: string;
  let emptyStateBody: string;
  if (isProviderUnavailable) {
    emptyStateHeading = hasLocality
      ? `Live map discovery for ${locality} is temporarily unavailable.`
      : 'Live map discovery is temporarily unavailable right now.';
    emptyStateBody =
      'Dayform could not reach live open-map data just now, so this does not mean no places exist here. Wait a moment and retry, or explore the curated guide across Cape Town.';
  } else if (hasQuery) {
    emptyStateHeading = hasLocality
      ? `No curated or verified live venues matched “${query}” in ${locality}.`
      : `No curated or verified live Cape Town venues matched “${query}”.`;
    emptyStateBody =
      'Try searching by a specific venue name, neighbourhood (such as Kalk Bay, Khayelitsha, Langa, or Gardens), or clearing active filters.';
  } else if (hasLocality) {
    emptyStateHeading = `No curated or verified live map venues were found in ${locality}.`;
    emptyStateBody =
      'This area may have fewer mapped listings in open data right now. Try searching a specific venue name, widening filters, or exploring nearby neighbourhoods.';
  } else {
    emptyStateHeading = 'No curated places matched that exact filter combination.';
    emptyStateBody =
      'Try searching by a specific venue name, neighbourhood (such as Kalk Bay, Noordhoek, Woodstock, or Gardens), or clearing active filters.';
  }

  return {
    liveHeading,
    emptyStateHeading,
    emptyStateBody,
    isProviderUnavailable,
  };
}
