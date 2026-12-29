import { useEffect, useMemo, useState } from 'react';
import type { CapeTownDestination } from '../data/catalogueTypes.ts';
import type {
  ResolvableDestinationInput,
  ResolvedDestinationProfile,
} from '../services/destinationResolutionService.ts';
import {
  enrichDestinationAsync,
  resolveDestinationImmediate,
} from '../services/destinationResolutionService.ts';

export interface UseDestinationEnrichmentOptions {
  enabled?: boolean;
  allowLocalityContextFallback?: boolean;
}

/**
 * Non-blocking React hook that resolves a planner stop or live-discovered venue
 * immediately on first render (curated match, cached enrichment, or clean
 * provider fallback) and upgrades it asynchronously when open-data facts or
 * Wikimedia Commons photography finish resolving.
 */
export function useDestinationEnrichment(
  input: ResolvableDestinationInput | null,
  catalogue: readonly CapeTownDestination[],
  options?: UseDestinationEnrichmentOptions
): {
  profile: ResolvedDestinationProfile | null;
  isLoading: boolean;
} {
  const enabled = options?.enabled ?? true;
  const allowLocalityContextFallback = options?.allowLocalityContextFallback ?? false;

  const immediate = useMemo(() => {
    if (!input || !input.name || !input.name.trim()) {
      return null;
    }
    return resolveDestinationImmediate(input, catalogue);
  }, [catalogue, input]);

  const [asyncState, setAsyncState] = useState<{
    cacheKey: string;
    profile: ResolvedDestinationProfile;
  } | null>(null);

  const needsAsyncLookup = Boolean(
    enabled &&
      input &&
      immediate &&
      !immediate.isCurated &&
      immediate.enrichmentStatus === 'pending' &&
      (!asyncState || asyncState.cacheKey !== immediate.cacheKey)
  );

  useEffect(() => {
    if (!needsAsyncLookup || !input || !immediate) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const targetCacheKey = immediate.cacheKey;

    const timer = setTimeout(() => {
      if (cancelled) return;
      enrichDestinationAsync(input, catalogue, {
        allowLocalityContextFallback,
        signal: controller.signal,
      }).then((resolved) => {
        if (!cancelled && !controller.signal.aborted) {
          setAsyncState({
            cacheKey: targetCacheKey,
            profile: resolved,
          });
        }
      });
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    allowLocalityContextFallback,
    catalogue,
    immediate,
    input,
    needsAsyncLookup,
  ]);

  if (!immediate) {
    return { profile: null, isLoading: false };
  }

  if (asyncState && asyncState.cacheKey === immediate.cacheKey) {
    return {
      profile: asyncState.profile,
      isLoading: false,
    };
  }

  return {
    profile: immediate,
    isLoading: needsAsyncLookup,
  };
}
