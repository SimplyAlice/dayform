/**
 * Non-destructive enrichment hydration and session-scoped, versioned local
 * stop snapshot persistence for saved Dayform itineraries.
 *
 * Keeps saved-stop metadata (community-centre visit style, verified schedule
 * notes, official URLs, coordinates, and open-data attributes) intact across
 * save -> reopen cycles within the active session without requiring a database
 * schema migration or storing any credentials/tokens.
 *
 * Security & scoping rules:
 * - Never stores JWTs or access tokens; stores only the minimal non-sensitive
 *   user identifier (`sub`) matching `dayform_workspace_state_v1`.
 * - Envelopes belonging to another session (or legacy unowned envelopes when an
 *   active session identity is known) are evicted immediately.
 * - Authoritative backend fields (`itemActions`, `item`) always override stale
 *   local snapshots.
 */

import { normalizePlaceIdentity } from '../data/destinationMatcher.ts';
import { matchCommunityGazetteer } from '../services/communityDiscoverySupplement.ts';
import {
  SAVED_PLAN_STOPS_STORAGE_KEY,
  extractActiveUserIdFromStorage,
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
} from './persistedState.ts';
import type { StorageLike } from './persistedState.ts';
import type {
  DecisionCandidateRead,
  PlanItemActionsRead,
  PlanItemRead,
} from '../types/planning';

export { SAVED_PLAN_STOPS_STORAGE_KEY };
export const SAVED_PLAN_STOPS_SCHEMA_VERSION = 1;
const MAX_STORED_PLANS = 30;

export interface SavedStopSnapshot {
  name: string;
  description?: string | null;
  address?: string | null;
  openingHours?: string | null;
  officialUrl?: string | null;
  bookingUrl?: string | null;
  phone?: string | null;
  coordinates?: { lat: number; lng: number } | null;
  providerSource?: string | null;
  metadata?: Record<string, string> | null;
}

interface StoredPlanStopsEntry {
  savedAt: number;
  stops: Record<string, SavedStopSnapshot>;
}

interface StoredPlanStopsEnvelope {
  version: typeof SAVED_PLAN_STOPS_SCHEMA_VERSION;
  userId: string | null;
  plans: Record<string, StoredPlanStopsEntry>;
}

export interface HydratedSavedStopEnrichment {
  description: string | null;
  address: string | null;
  openingHours: string | null;
  officialUrl: string | null;
  bookingUrl: string | null;
  phone: string | null;
  coordinates: { lat: number; lng: number } | null;
  providerSource: string | null;
  metadata: Record<string, string> | null;
}

function getStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted privacy modes
  }
  return null;
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function sanitizeUserId(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 && trimmed !== 'undefined' && trimmed !== 'null' ? trimmed : null;
}

function resolveActiveUserId(
  storage: StorageLike | null,
  expectedUserId?: string | null
): string | null {
  if (expectedUserId !== undefined) {
    return sanitizeUserId(expectedUserId);
  }
  return extractActiveUserIdFromStorage(storage);
}

function sanitizeStringRecord(raw: unknown): Record<string, string> | null {
  if (!isPlainRecord(raw)) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' && v.trim()) {
      out[k] = v.trim();
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

function sanitizeCoordinates(
  lat: unknown,
  lng: unknown
): { lat: number; lng: number } | null {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function emptyEnvelope(userId: string | null): StoredPlanStopsEnvelope {
  return {
    version: SAVED_PLAN_STOPS_SCHEMA_VERSION,
    userId,
    plans: {},
  };
}

function readEnvelope(
  storage: StorageLike | null = getStorage(),
  expectedUserId?: string | null
): StoredPlanStopsEnvelope {
  const activeUserId = resolveActiveUserId(storage, expectedUserId);
  if (!storage) {
    return emptyEnvelope(activeUserId);
  }
  try {
    const raw = safeGetItem(SAVED_PLAN_STOPS_STORAGE_KEY, storage);
    if (!raw) return emptyEnvelope(activeUserId);
    const parsed: unknown = JSON.parse(raw);
    if (
      !isPlainRecord(parsed) ||
      parsed.version !== SAVED_PLAN_STOPS_SCHEMA_VERSION ||
      !isPlainRecord(parsed.plans)
    ) {
      safeRemoveItem(SAVED_PLAN_STOPS_STORAGE_KEY, storage);
      return emptyEnvelope(activeUserId);
    }

    const savedUserId = sanitizeUserId(parsed.userId);
    // Reject envelopes owned by a different user or legacy unowned envelopes
    // whenever an active session identity is present.
    if (activeUserId && savedUserId !== activeUserId) {
      safeRemoveItem(SAVED_PLAN_STOPS_STORAGE_KEY, storage);
      return emptyEnvelope(activeUserId);
    }
    // Also reject owned envelopes if no active user identity exists so another
    // unauthenticated context cannot read a previous session's snapshots.
    if (!activeUserId && savedUserId) {
      safeRemoveItem(SAVED_PLAN_STOPS_STORAGE_KEY, storage);
      return emptyEnvelope(null);
    }

    return {
      version: SAVED_PLAN_STOPS_SCHEMA_VERSION,
      userId: savedUserId,
      plans: parsed.plans as Record<string, StoredPlanStopsEntry>,
    };
  } catch {
    safeRemoveItem(SAVED_PLAN_STOPS_STORAGE_KEY, storage);
    return emptyEnvelope(activeUserId);
  }
}

function writeEnvelope(
  envelope: StoredPlanStopsEnvelope,
  storage: StorageLike | null = getStorage()
): void {
  if (!storage) return;
  const entries = Object.entries(envelope.plans);
  if (entries.length > MAX_STORED_PLANS) {
    entries.sort((a, b) => (b[1]?.savedAt || 0) - (a[1]?.savedAt || 0));
    envelope.plans = Object.fromEntries(entries.slice(0, MAX_STORED_PLANS));
  }
  safeSetItem(SAVED_PLAN_STOPS_STORAGE_KEY, JSON.stringify(envelope), storage);
}

/**
 * Clears all stored saved-stop snapshots from local storage.
 */
export function clearSavedPlanStopSnapshots(
  storage: StorageLike | null = getStorage()
): void {
  if (!storage) return;
  safeRemoveItem(SAVED_PLAN_STOPS_STORAGE_KEY, storage);
}

/**
 * Verifies stored snapshots belong to `expectedUserId`, preserving same-session
 * snapshots during ordinary token refreshes and evicting mismatched or legacy
 * envelopes during account switch or anonymous-user rotation.
 */
export function pruneSavedPlanStopSnapshotsForUser(
  expectedUserId: string | null,
  storage: StorageLike | null = getStorage()
): void {
  if (!storage) return;
  readEnvelope(storage, expectedUserId);
}

/**
 * Persists non-sensitive enriched metadata snapshots for confirmed stops of a
 * saved plan scoped to the active user/session identity.
 */
export function saveSavedPlanStopSnapshots(
  planId: string,
  candidates: readonly DecisionCandidateRead[],
  storage: StorageLike | null = getStorage(),
  expectedUserId?: string | null
): void {
  if (!planId || !Array.isArray(candidates) || candidates.length === 0) return;
  const activeUserId = resolveActiveUserId(storage, expectedUserId);
  const envelope = readEnvelope(storage, activeUserId);
  envelope.userId = activeUserId;
  const stops: Record<string, SavedStopSnapshot> = {};

  for (const candidate of candidates) {
    const key = normalizePlaceIdentity(candidate.name || '');
    if (!key) continue;
    stops[key] = {
      name: candidate.name,
      description: candidate.description ?? null,
      address: candidate.address || candidate.location || null,
      openingHours: candidate.opening_hours ?? null,
      officialUrl: candidate.source_url ?? null,
      bookingUrl: candidate.reservation_url ?? null,
      phone: candidate.phone ?? null,
      coordinates: sanitizeCoordinates(candidate.latitude, candidate.longitude),
      providerSource: candidate.source ?? null,
      metadata: sanitizeStringRecord(candidate.metadata),
    };
  }

  envelope.plans[planId] = {
    savedAt: Date.now(),
    stops,
  };
  writeEnvelope(envelope, storage);
}

export function loadSavedPlanStopSnapshots(
  planId: string,
  storage: StorageLike | null = getStorage(),
  expectedUserId?: string | null
): Record<string, SavedStopSnapshot> {
  if (!planId) return {};
  const envelope = readEnvelope(storage, expectedUserId);
  const entry = envelope.plans[planId];
  if (!entry || !isPlainRecord(entry.stops)) return {};
  return entry.stops;
}

export function deleteSavedPlanStopSnapshots(
  planId: string,
  storage: StorageLike | null = getStorage(),
  expectedUserId?: string | null
): void {
  if (!planId) return;
  const envelope = readEnvelope(storage, expectedUserId);
  if (planId in envelope.plans) {
    delete envelope.plans[planId];
    writeEnvelope(envelope, storage);
  }
}

function mergeMetadataMaps(
  ...maps: Array<Record<string, string> | null | undefined>
): Record<string, string> | null {
  const merged: Record<string, string> = {};
  // Apply lowest priority first so earlier authoritative sources win
  for (let i = maps.length - 1; i >= 0; i -= 1) {
    const map = maps[i];
    if (!map) continue;
    for (const [k, v] of Object.entries(map)) {
      if (typeof v === 'string' && v.trim()) {
        merged[k] = v.trim();
      }
    }
  }
  return Object.keys(merged).length > 0 ? merged : null;
}

/**
 * Merges enriched saved-stop metadata in strict priority order:
 * 1. Backend persisted/hydrated fields (`itemActions` and `item`)
 * 2. Session-scoped local saved-plan stop snapshot (fills missing backend fields)
 * 3. Exact-name zero-network `COMMUNITY_VERIFIED_GAZETTEER` match (for instant
 *    guidance parity even on legacy saved plans or while `/actions` loads)
 */
export function hydrateSavedStopEnrichment(
  item: PlanItemRead,
  itemActions?: PlanItemActionsRead | null,
  snapshot?: SavedStopSnapshot | null
): HydratedSavedStopEnrichment {
  const normName = normalizePlaceIdentity(item.name || '');
  const gazMatch = normName
    ? matchCommunityGazetteer({ query: item.name }).find(
        (rec) =>
          normalizePlaceIdentity(rec.name) === normName ||
          rec.aliases.some((alias) => normalizePlaceIdentity(alias) === normName)
      ) ?? null
    : null;

  const gazMetadata: Record<string, string> | null = gazMatch
    ? {
        provider: gazMatch.providerLabel,
        suburb: gazMatch.neighbourhood,
        ...(gazMatch.osmId ? { osm_id: gazMatch.osmId } : {}),
        ...(gazMatch.scheduleNote ? { schedule_note: gazMatch.scheduleNote } : {}),
      }
    : null;

  const metadata = mergeMetadataMaps(
    sanitizeStringRecord(itemActions?.metadata),
    sanitizeStringRecord(item.metadata),
    sanitizeStringRecord(snapshot?.metadata),
    gazMetadata
  );

  const description =
    (item.description && item.description.trim()) ||
    (itemActions?.description && itemActions.description.trim()) ||
    (snapshot?.description && snapshot.description.trim()) ||
    gazMatch?.description ||
    null;

  // Authoritative backend fields (`itemActions.address`, `item.location`) always
  // take precedence over stale local snapshots.
  const address =
    (itemActions?.address && itemActions.address.trim()) ||
    (item.location && item.location.trim()) ||
    (snapshot?.address && snapshot.address.trim()) ||
    gazMatch?.address ||
    null;

  const openingHours =
    (itemActions?.opening_hours && itemActions.opening_hours.trim()) ||
    (snapshot?.openingHours && snapshot.openingHours.trim()) ||
    gazMatch?.openingHours ||
    null;

  const actionWebsiteUrl =
    itemActions?.actions?.find((a) => a.action_type === 'open_website')?.target_url ||
    null;
  const actionBookingUrl =
    itemActions?.actions?.find((a) => a.action_type === 'reserve')?.target_url || null;

  const officialUrl =
    (itemActions?.source_url && itemActions.source_url.trim()) ||
    (item.source_url && item.source_url.trim()) ||
    (actionWebsiteUrl && actionWebsiteUrl.trim()) ||
    (snapshot?.officialUrl && snapshot.officialUrl.trim()) ||
    gazMatch?.officialUrl ||
    null;

  const bookingUrl =
    (actionBookingUrl && actionBookingUrl.trim()) ||
    (snapshot?.bookingUrl && snapshot.bookingUrl.trim()) ||
    null;

  const phone = (snapshot?.phone && snapshot.phone.trim()) || null;

  const coordinates =
    sanitizeCoordinates(itemActions?.latitude, itemActions?.longitude) ||
    sanitizeCoordinates(item.latitude, item.longitude) ||
    sanitizeCoordinates(snapshot?.coordinates?.lat, snapshot?.coordinates?.lng) ||
    (gazMatch ? { lat: gazMatch.coordinates.lat, lng: gazMatch.coordinates.lng } : null);

  const providerSource =
    (itemActions?.provider_source && itemActions.provider_source.trim()) ||
    (item.provider_source && item.provider_source.trim()) ||
    (snapshot?.providerSource && snapshot.providerSource.trim()) ||
    (gazMatch ? gazMatch.providerLabel : null);

  return {
    description,
    address,
    openingHours,
    officialUrl,
    bookingUrl,
    phone,
    coordinates,
    providerSource,
    metadata,
  };
}
