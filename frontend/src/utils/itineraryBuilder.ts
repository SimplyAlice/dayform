import type {
  DecisionCandidateRead,
  InformationCategory,
  RequirementCoverageRead,
  PlanTransitionRead,
  UnderstandingRead,
} from '../types/planning';

export interface ProposedItineraryItem {
  candidate: DecisionCandidateRead;
  icon: string;
  subtitle: string;
  costNumber: number | null;
  rationale: string[];
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  isApproximate?: boolean;
  action?: 'kept' | 'replaced' | 'removed' | 'rescheduled' | 'added';
  changeReason?: string;
  originalName?: string;
}

export interface ProposedItinerary {
  items: ProposedItineraryItem[];
  alternatives: DecisionCandidateRead[];
  estimatedTotal: number;
  remainingBudget: number | null;
  isOverBudget: boolean;
  narrativeSubheading: string;
  attribution?: string | null;
  freshness?: string | null;
  totalDurationMinutes?: number;
  timeSpanDisplay?: string;
  adaptationSummary?: string;
  isAdaptationProposal?: boolean;
  tradeOffSummary?: string | null;
  removedItems?: Array<{ name: string; reason: string }>;
}

/**
 * Category icons for consumer editorial feel.
 */
export const CATEGORY_ICONS: Record<InformationCategory | string, string> = {
  nature: 'Nature',
  culture: 'Culture',
  food: 'Dining',
  entertainment: 'Entertainment',
  wellness: 'Wellness',
  shopping: 'Shopping',
};

export function getCategoryIcon(category: string): string {
  return CATEGORY_ICONS[category.toLowerCase()] || 'Place';
}

/**
 * Parses numeric cost from string/number safely.
 */
export function parseCandidateCost(cost: string | number | null | undefined): number | null {
  return knownCandidateCost(cost);
}

export function knownCandidateCost(cost: string | number | null | undefined): number | null {
  if (cost === null || cost === undefined || (typeof cost === 'string' && !cost.trim())) return null;
  const parsed = typeof cost === 'number' ? cost : parseFloat(cost);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatExactCurrency(amount: number): string {
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  return Number.isInteger(rounded) ? formatCurrency(rounded) : `R${rounded.toFixed(2)}`;
}

export interface ItineraryCostSummary {
  knownTotal: number;
  hasUnknownCosts: boolean;
  totalLabel: string;
  remainingBudget: number | null;
  isOverBudget: boolean;
}

export function summarizeItineraryCosts(
  stopCosts: Array<string | number | null | undefined>,
  knownTransportCost: string | number | null | undefined,
  hasUnknownTransportCost: boolean,
  budgetMax: number | null
): ItineraryCostSummary {
  const knownStopCosts = stopCosts.map(knownCandidateCost);
  const knownTransport = knownCandidateCost(knownTransportCost) ?? 0;
  const knownTotal = Math.round(
    knownStopCosts.reduce<number>((sum, cost) => sum + (cost ?? 0), knownTransport) * 100
  ) / 100;
  const hasUnknownCosts = knownStopCosts.some((cost) => cost === null) || hasUnknownTransportCost;
  const amount = knownTotal === 0 ? 'R0' : formatExactCurrency(knownTotal);

  return {
    knownTotal,
    hasUnknownCosts,
    totalLabel: hasUnknownCosts
      ? knownTotal === 0 ? 'Price unavailable' : `At least ${amount}`
      : amount,
    remainingBudget: budgetMax !== null && !hasUnknownCosts
      ? Math.round((budgetMax - knownTotal) * 100) / 100
      : null,
    isOverBudget: budgetMax !== null && knownTotal > budgetMax,
  };
}

/**
 * Formats a clean subtitle for an itinerary card.
 */
export function buildItemSubtitle(candidate: DecisionCandidateRead): string {
  const parts: string[] = [];

  const categoryName = candidate.category.charAt(0).toUpperCase() + candidate.category.slice(1);
  parts.push(categoryName);

  if (candidate.duration_minutes) {
    parts.push(`${candidate.duration_minutes}m`);
  } else if (candidate.option_type === 'place') {
    parts.push('Flexible time');
  }

  // Location / address
  if (candidate.address) {
    const segments = candidate.address.split(',').map((s) => s.trim());
    if (segments.length >= 2) {
      parts.push(`${segments[0]}, ${segments[1]}`);
    } else {
      parts.push(segments[0]);
    }
  } else if (candidate.location) {
    parts.push(candidate.location);
  }

  return parts.join(' · ');
}

/**
 * Formats currency in South African Rands or Free or Price not listed.
 */
export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined) return 'Price not listed';
  const num = typeof amount === 'number' ? amount : parseFloat(amount);
  if (isNaN(num)) return 'Price not listed';
  if (num === 0) return 'Free';
  return `R${num.toFixed(0)}`;
}

export const CAPE_TOWN_TIME_ZONE = 'Africa/Johannesburg';

/**
 * Returns the YYYY-MM-DD calendar date in Cape Town (Africa/Johannesburg).
 */
export function getCapeTownCalendarDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: CAPE_TOWN_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Formats an ISO instant (or HH:MM string) into a 24h HH:MM Cape Town clock string.
 */
export function formatCapeTownClock(iso?: string | null): string | null {
  if (!iso) return null;
  const trimmed = iso.trim();
  if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
    const [h, m] = trimmed.split(':');
    return `${h.padStart(2, '0')}:${m}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: CAPE_TOWN_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(parsed);
  const hour = parts.find((p) => p.type === 'hour')?.value;
  const minute = parts.find((p) => p.type === 'minute')?.value;
  if (!hour || !minute) return null;
  const normalizedHour = hour === '24' ? '00' : hour;
  return `${normalizedHour}:${minute}`;
}

/**
 * Combines a Cape Town calendar date (from Date or ISO string) and HH:MM wall-clock
 * into an explicit SAST (+02:00) ISO-8601 timestamp safe across any browser timezone.
 */
export function toCapeTownIsoTimestamp(
  baseDateOrIso: Date | string | null | undefined,
  hhmm?: string
): string | null {
  if (!hhmm) return null;
  const [hStr, mStr] = hhmm.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;

  let calendarDate: string;
  if (typeof baseDateOrIso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(baseDateOrIso.trim())) {
    const trimmed = baseDateOrIso.trim();
    const hasExplicitTz = /(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(trimmed);
    if (hasExplicitTz) {
      const parsed = new Date(trimmed);
      calendarDate = Number.isNaN(parsed.getTime())
        ? trimmed.slice(0, 10)
        : getCapeTownCalendarDate(parsed);
    } else {
      calendarDate = trimmed.slice(0, 10);
    }
  } else if (baseDateOrIso instanceof Date && !Number.isNaN(baseDateOrIso.getTime())) {
    calendarDate = getCapeTownCalendarDate(baseDateOrIso);
  } else {
    calendarDate = getCapeTownCalendarDate(new Date());
  }

  return `${calendarDate}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+02:00`;
}

/**
 * Time calculation and slotting helpers.
 */
export function parseTimeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':').map((s) => parseInt(s, 10));
  return (parts[0] || 0) * 60 + (parts[1] || 0);
}

export function formatMinutesToTime(totalMins: number): string {
  const norm = ((totalMins % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getBaseStartTimeMinutes(understanding?: UnderstandingRead | null): { minutes: number; isApproximate: boolean } {
  if (understanding?.start_time) {
    const clock = formatCapeTownClock(understanding.start_time) ?? understanding.start_time;
    return {
      minutes: parseTimeToMinutes(clock),
      isApproximate: understanding.time_confidence === 'approximate',
    };
  }
  if (understanding?.time_window) {
    const win = understanding.time_window.toLowerCase();
    if (win === 'morning' || win === 'morning_and_afternoon' || win === 'all_day' || win === 'full_day') {
      return { minutes: 9 * 60 + 30, isApproximate: true };
    }
    if (win === 'lunch' || win === 'noon') return { minutes: 12 * 60, isApproximate: true };
    if (win === 'afternoon') return { minutes: 13 * 60 + 30, isApproximate: true };
    if (win === 'afternoon_and_evening') return { minutes: 14 * 60, isApproximate: true };
    if (win === 'after_work') return { minutes: 17 * 60 + 30, isApproximate: true };
    if (win === 'evening' || win === 'evening_and_night') return { minutes: 18 * 60, isApproximate: true };
    if (win === 'night') return { minutes: 20 * 60, isApproximate: true };
    if (win.startsWith('until_')) {
      const deadlineMins = parseTimeToMinutes(win.slice(6));
      return { minutes: deadlineMins > 0 && deadlineMins <= 12 * 60 ? 9 * 60 : 10 * 60, isApproximate: true };
    }
  }
  return { minutes: 11 * 60, isApproximate: true };
}

/**
 * Resolve the address a mobility provider can geocode for a proposed stop.
 */
export function resolveStopLocation(item: ProposedItineraryItem): string | null {
  const raw = item.candidate.address || item.candidate.location;
  if (!raw) return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Locate the mobility transition joining two consecutive proposed stops, if one exists.
 */
export function findTransitionBetween(
  from: ProposedItineraryItem,
  to: ProposedItineraryItem | undefined,
  transitions: PlanTransitionRead[]
): PlanTransitionRead | null {
  if (!to) return null;
  const fromLoc = resolveStopLocation(from);
  const toLoc = resolveStopLocation(to);
  if (!fromLoc || !toLoc) return null;
  return (
    transitions.find(
      (t) =>
        t.from_location?.trim().toLowerCase() === fromLoc.toLowerCase() &&
        t.to_location?.trim().toLowerCase() === toLoc.toLowerCase()
    ) || null
  );
}

/**
 * Per-leg travel minutes taken from the actual M15 transitions.
 *
 * A leg whose duration is unknown contributes 0 minutes rather than a guessed
 * buffer, so the schedule never invents transport time. Those legs also stay
 * flagged by M15 feasibility, which reports the missing window truthfully.
 */
export function travelMinutesForItems(
  items: ProposedItineraryItem[],
  transitions: PlanTransitionRead[]
): number[] {
  return items.slice(0, -1).map((item, idx) => {
    const transition = findTransitionBetween(item, items[idx + 1], transitions);
    return transition?.duration_minutes ?? 0;
  });
}

const WEEKDAY_SHORT: readonly string[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function resolveWeekdayIndex(daySpec?: string | null): number | null {
  if (!daySpec) return null;
  const clean = daySpec.trim().toLowerCase();
  if (!clean) return null;

  const dayAliases: Array<[RegExp, number]> = [
    [/^(?:sun|sunday)\b/, 0],
    [/^(?:mon|monday)\b/, 1],
    [/^(?:tue|tues|tuesday)\b/, 2],
    [/^(?:wed|wednesday)\b/, 3],
    [/^(?:thu|thur|thurs|thursday)\b/, 4],
    [/^(?:fri|friday)\b/, 5],
    [/^(?:sat|saturday)\b/, 6],
  ];
  for (const [pattern, idx] of dayAliases) {
    if (pattern.test(clean)) return idx;
  }

  let targetInstant: Date | null = null;
  if (clean === 'today') {
    targetInstant = new Date();
  } else if (clean === 'tomorrow') {
    targetInstant = new Date(Date.now() + 24 * 60 * 60 * 1000);
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    targetInstant = new Date(`${clean}T12:00:00+02:00`);
  } else if (/^\d{4}-\d{2}-\d{2}t/i.test(clean)) {
    const parsed = new Date(daySpec.trim());
    if (!Number.isNaN(parsed.getTime())) targetInstant = parsed;
  }

  if (targetInstant && !Number.isNaN(targetInstant.getTime())) {
    const short = new Intl.DateTimeFormat('en-US', {
      timeZone: CAPE_TOWN_TIME_ZONE,
      weekday: 'short',
    })
      .format(targetInstant)
      .toLowerCase()
      .slice(0, 3);
    const idx = WEEKDAY_SHORT.indexOf(short);
    return idx >= 0 ? idx : null;
  }
  return null;
}

export function resolveUnderstandingDaySpec(understanding?: UnderstandingRead | null): string | null {
  if (understanding?.date_spec) return understanding.date_spec;
  if (understanding?.start_time && understanding.start_time.includes('T')) {
    return understanding.start_time;
  }
  return null;
}

function segmentCoversWeekday(segment: string, dayIndex: number): { hasDaySpec: boolean; matches: boolean } {
  const lower = segment.toLowerCase();
  if (/\b(?:daily|every\s*day|24\s*\/\s*7)\b/.test(lower)) {
    return { hasDaySpec: true, matches: true };
  }

  const tokenToIdx = (tok: string): number => WEEKDAY_SHORT.indexOf(tok.slice(0, 3).toLowerCase());

  let hasDaySpec = false;
  let matches = false;

  const rangeRe =
    /\b(mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\s*[-–]\s*(mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/gi;
  const withoutRanges = lower.replace(rangeRe, (_, s: string, e: string) => {
    hasDaySpec = true;
    const startIdx = tokenToIdx(s);
    const endIdx = tokenToIdx(e);
    if (startIdx >= 0 && endIdx >= 0) {
      if (startIdx <= endIdx) {
        if (dayIndex >= startIdx && dayIndex <= endIdx) matches = true;
      } else if (dayIndex >= startIdx || dayIndex <= endIdx) {
        matches = true;
      }
    }
    return ' ';
  });

  const singleRe =
    /\b(mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/gi;
  let sm: RegExpExecArray | null;
  while ((sm = singleRe.exec(withoutRanges)) !== null) {
    hasDaySpec = true;
    if (tokenToIdx(sm[1]) === dayIndex) {
      matches = true;
    }
  }

  return { hasDaySpec, matches };
}

export function parseOpeningRanges(hoursStr?: string | null): Array<{ open: number; close: number }> {
  if (!hoursStr) return [];
  const ranges: Array<{ open: number; close: number }> = [];
  const re = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(hoursStr)) !== null) {
    const open = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    const closeRaw = parseInt(m[3], 10) * 60 + parseInt(m[4], 10);
    const close = closeRaw <= open && closeRaw <= 6 * 60 ? closeRaw + 24 * 60 : closeRaw;
    ranges.push({ open, close });
  }
  return ranges;
}

export function parseOpeningRangesForDay(
  hoursStr?: string | null,
  daySpec?: string | null
): Array<{ open: number; close: number }> | null {
  if (!hoursStr || !hoursStr.trim()) return [];
  const dayIndex = resolveWeekdayIndex(daySpec);
  if (dayIndex === null) {
    if (/\b24\s*(?:hours?|\/\s*7)\b/i.test(hoursStr)) {
      return [{ open: 0, close: 24 * 60 }];
    }
    return parseOpeningRanges(hoursStr);
  }

  const segments = hoursStr.split(
    /,(?=\s*(?:closed\b|daily\b|every\s*day\b|24\s*\/\s*7|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b)/i
  );

  let anyDaySpec = false;
  let matchedClosed = false;
  const collected: Array<{ open: number; close: number }> = [];

  for (const seg of segments) {
    const info = segmentCoversWeekday(seg, dayIndex);
    if (info.hasDaySpec) anyDaySpec = true;
    if (!info.hasDaySpec || info.matches) {
      if (/\b24\s*(?:hours?|\/\s*7)\b/i.test(seg)) {
        collected.push({ open: 0, close: 24 * 60 });
      } else {
        const segRanges = parseOpeningRanges(seg);
        if (segRanges.length > 0) {
          collected.push(...segRanges);
        } else if (info.hasDaySpec && info.matches && /\bclosed\b/i.test(seg)) {
          matchedClosed = true;
        }
      }
    }
  }

  if (!anyDaySpec) {
    if (/\b24\s*(?:hours?|\/\s*7)\b/i.test(hoursStr)) {
      return [{ open: 0, close: 24 * 60 }];
    }
    return parseOpeningRanges(hoursStr);
  }
  if (matchedClosed || collected.length === 0) {
    return null;
  }
  return collected;
}

export function openingFitSlack(
  hoursStr: string | null | undefined,
  arrivalMinutes: number,
  durationMinutes: number,
  maxWaitMinutes: number = 45,
  daySpec?: string | null
): number | null {
  if (!hoursStr || !hoursStr.trim()) return null;
  const ranges = parseOpeningRangesForDay(hoursStr, daySpec);
  if (ranges === null) return -1;
  if (ranges.length === 0) {
    return /\bclosed\b/i.test(hoursStr) ? -1 : null;
  }

  for (const r of ranges) {
    const effectiveStart = Math.max(arrivalMinutes, r.open);
    if (effectiveStart - arrivalMinutes <= maxWaitMinutes && effectiveStart + durationMinutes <= r.close) {
      return r.close - (effectiveStart + durationMinutes);
    }
  }
  return -1;
}

export function canFitOpeningRange(
  hoursStr: string | null | undefined,
  arrivalMinutes: number,
  durationMinutes: number,
  maxWaitMinutes: number = 45,
  daySpec?: string | null
): boolean {
  const slack = openingFitSlack(hoursStr, arrivalMinutes, durationMinutes, maxWaitMinutes, daySpec);
  return slack === null || slack >= 0;
}

export function parseOpeningMinutes(
  hoursStr?: string | null,
  aroundMinutes?: number,
  daySpec?: string | null
): number | null {
  const ranges = parseOpeningRangesForDay(hoursStr, daySpec);
  if (!ranges || ranges.length === 0) return null;
  if (aroundMinutes !== undefined) {
    const matching = ranges.find((r) => aroundMinutes < r.close);
    if (matching) return matching.open;
  }
  return ranges[0].open;
}

export function parseClosingMinutes(
  hoursStr?: string | null,
  aroundMinutes?: number,
  daySpec?: string | null
): number | null {
  const ranges = parseOpeningRangesForDay(hoursStr, daySpec);
  if (!ranges || ranges.length === 0) return null;
  if (aroundMinutes !== undefined) {
    const matching = ranges.find((r) => aroundMinutes < r.close);
    if (matching) return matching.close;
  }
  return ranges[ranges.length - 1].close;
}

export function assignTimeSlots(
  items: ProposedItineraryItem[],
  understanding?: UnderstandingRead | null,
  travelMinutes: number[] = []
): ProposedItineraryItem[] {
  if (items.length === 0) return [];
  const base = getBaseStartTimeMinutes(understanding);
  const daySpec = resolveUnderstandingDaySpec(understanding);
  let currentCursor = base.minutes;

  // If Stop 1 opens after the base start time, adjust start to when it actually opens
  if (items[0]?.candidate.opening_hours) {
    const openMins = parseOpeningMinutes(items[0].candidate.opening_hours, currentCursor, daySpec);
    if (openMins !== null && currentCursor < openMins) {
      currentCursor = openMins;
    }
  }

  return items.map((item, idx) => {
    // If subsequent stop opens later than arrival, push cursor to its opening time
    if (idx > 0 && item.candidate.opening_hours) {
      const openMins = parseOpeningMinutes(item.candidate.opening_hours, currentCursor, daySpec);
      if (openMins !== null && currentCursor < openMins) {
        currentCursor = openMins;
      }
    }

    const dur = item.candidate.duration_minutes || (item.candidate.option_type === 'place' ? 90 : 60);
    const startStr = formatMinutesToTime(currentCursor);
    const endCursor = currentCursor + dur;
    const endStr = formatMinutesToTime(endCursor);
    // The next stop begins only after the activity AND the travel leg complete.
    currentCursor = endCursor + (travelMinutes[idx] ?? 0);

    return {
      ...item,
      startTime: startStr,
      endTime: endStr,
      durationMinutes: dur,
      isApproximate: base.isApproximate,
    };
  });
}

/**
 * Humanizes backend machine decision reasons into warm, conversational explanations.
 * Eliminates machine scores, internal IDs, and technical provenance.
 */
export function humanizeCandidateReasons(
  candidate: DecisionCandidateRead,
  budgetMax: number | null,
  groupSize: number = 1,
  understanding?: UnderstandingRead | null
): string[] {
  const humanReasons: string[] = [];
  const cost = parseCandidateCost(candidate.cost);

  // 1. Budget rationale (warm, consumer wording)
  if (candidate.cost === null || candidate.cost === undefined) {
    humanReasons.push('Menu or admission prices vary by choice.');
  } else if (cost === 0) {
    humanReasons.push('Free to enjoy — zero impact on your budget.');
  } else if (cost !== null && budgetMax !== null && cost <= budgetMax) {
    humanReasons.push(`Fits comfortably within your ${formatCurrency(budgetMax)} budget.`);
  }

  // 2. Real opening hours & temporal rationale from decision engine (filter out robotic weather/rules text)
  if (candidate.reasons) {
    for (const r of candidate.reasons) {
      if (r.type === 'opening_hours' && r.outcome === 'supported' && r.message) {
        // Only include if not robotic
        if (!r.message.toLowerCase().includes('weather forecast') && !r.message.toLowerCase().includes('indoor venue')) {
          humanReasons.push(r.message);
        }
      } else if (r.type === 'time_window' && r.outcome === 'supported' && r.message) {
        if (!r.message.toLowerCase().includes('weather forecast')) {
          humanReasons.push(r.message);
        }
      }
    }
  }

  // 3. Occasion rationale
  if (understanding?.occasion === 'date') {
    const guests = understanding.people_count ?? 2;
    humanReasons.push(
      guests === 2
        ? 'Romantic and relaxed atmosphere for two.'
        : `Romantic and relaxed atmosphere for your group of ${guests}.`
    );
  } else if (understanding?.occasion === 'birthday') {
    humanReasons.push('A celebratory setting well suited for a special occasion.');
  } else if (understanding?.occasion === 'friends') {
    humanReasons.push('Lively, easygoing setting for a group of friends.');
  }

  // 4. Group suitability
  if (groupSize > 1 && !humanReasons.some((h) => h.includes('group'))) {
    humanReasons.push(`Comfortable table space and flow for ${groupSize} guests.`);
  }

  // 5. Category context
  if (candidate.category === 'nature' && !humanReasons.some((h) => h.includes('scenic') || h.includes('outdoor'))) {
    humanReasons.push('Scenic, open-air setting to take in the surroundings.');
  } else if (candidate.category === 'culture' && !humanReasons.some((h) => h.includes('cultural'))) {
    humanReasons.push('Adds a rich cultural highlight to your day.');
  } else if (candidate.category === 'food' && !humanReasons.some((h) => h.includes('food') || h.includes('cuisine') || h.includes('dinner'))) {
    humanReasons.push('Standout local kitchen known for memorable food and hospitality.');
  }

  // Fallback to any positive message from backend reasons if filtered list is small
  if (candidate.reasons) {
    for (const r of candidate.reasons) {
      if (r.outcome === 'supported' && r.message) {
        const cleanMsg = r.message.replace(/R0\.00/g, 'R0');
        const lower = cleanMsg.toLowerCase();
        // Strict filter against robotic internal text
        if (
          !lower.includes('weather forecast') &&
          !lower.includes('indoor venue') &&
          !lower.includes('budget constraint met') &&
          !lower.includes('score') &&
          !humanReasons.includes(cleanMsg)
        ) {
          humanReasons.push(cleanMsg);
        }
      }
    }
  }

  return humanReasons.slice(0, 2);
}

/**
 * Calculates trade-off note when comparing an alternative candidate to a current slot.
 */
export function getTradeOffNote(
  altCandidate: DecisionCandidateRead,
  currentCandidate?: DecisionCandidateRead
): string {
  const altCost = parseCandidateCost(altCandidate.cost);
  if (!currentCandidate) {
    return formatCurrency(altCost);
  }

  const currentCost = parseCandidateCost(currentCandidate.cost);
  if (altCost === null || currentCost === null) {
    return 'Price not listed';
  }
  const diff = altCost - currentCost;

  if (diff < 0) {
    return `Saves ${formatCurrency(Math.abs(diff))}`;
  } else if (diff > 0) {
    return `+${formatCurrency(diff)} more`;
  }
  return `Same cost (${formatCurrency(altCost)})`;
}

/**
 * Builds a natural, conversational narrative subheading for the proposed plan.
 */
export function buildProposalNarrative(
  items: ProposedItineraryItem[],
  _budgetMax: number | null,
  remainingBudget: number | null,
  understanding?: UnderstandingRead | null
): string {
  const categories = new Set(items.map((i) => i.candidate.category));
  const guests = understanding?.people_count ?? 2;
  // Copy must follow the extracted group size, not a fixed couple.
  const couplePhrase = guests === 2 ? 'the two of you' : `all ${guests} of you`;

  if (understanding?.duration_limit_minutes) {
    const hours = Math.round(understanding.duration_limit_minutes / 60);
    const hrsStr = hours === 1 ? '1-hour' : `${hours}-hour`;
    if (understanding.occasion === 'date') {
      return `A focused ${hrsStr} date outing tailored for ${couplePhrase}.`;
    }
    if (understanding.occasion === 'birthday') {
      return `A celebratory ${hrsStr} birthday plan tailored to your time limit.`;
    }
    if (understanding.occasion === 'friends') {
      return `A fun ${hrsStr} plan for your group, perfectly sized for your time.`;
    }
    return `A concise ${hrsStr} sequence designed to fit your exact time window.`;
  }

  if (understanding?.occasion === 'date') {
    if (remainingBudget !== null && remainingBudget > 0) {
      return `A romantic outing designed for ${couplePhrase}, with ${formatCurrency(remainingBudget)} left to spare.`;
    }
    return `A relaxed, memorable date outing tailored for ${couplePhrase}.`;
  }

  if (understanding?.occasion === 'birthday') {
    const forWho = understanding.relationship_context ? ` for your ${understanding.relationship_context}` : '';
    if (remainingBudget !== null && remainingBudget > 0) {
      return `A celebratory birthday plan${forWho}, with ${formatCurrency(remainingBudget)} left to spare.`;
    }
    return `A thoughtful birthday celebration${forWho} tailored to what you asked for.`;
  }

  if (understanding?.occasion === 'friends') {
    const countStr = understanding.people_count ? `the ${understanding.people_count} of you` : 'your group';
    if (remainingBudget !== null && remainingBudget > 0) {
      return `A fun outing for ${countStr}, with ${formatCurrency(remainingBudget)} left in your budget.`;
    }
    return `A fun group plan tailored for ${countStr}.`;
  }

  if (understanding?.experience_requirements?.includes('quiet_focus')) {
    const budgetNote = remainingBudget !== null && remainingBudget > 0 ? `, with ${formatCurrency(remainingBudget)} left in your budget.` : '.';
    const isCozy = understanding.preferences?.includes('cozy') || understanding.semantic_descriptors?.includes('cozy');
    const vibeWord = isCozy ? 'cozy' : 'quiet';
    return `A ${vibeWord} afternoon spot to relax and read${budgetNote}`;
  }

  if (understanding?.experience_requirements?.includes('painting')) {
    const budgetNote = remainingBudget !== null && remainingBudget > 0 ? `, with ${formatCurrency(remainingBudget)} left to spare.` : '.';
    return `A scenic outdoor spot tailored for painting and creative time${budgetNote}`;
  }

  if (understanding?.experience_requirements?.includes('shopping')) {
    const budgetNote = remainingBudget !== null && remainingBudget > 0 ? `, with ${formatCurrency(remainingBudget)} left in your budget.` : '.';
    return `A curated shopping outing tailored to your afternoon${budgetNote}`;
  }

  if (understanding?.experience_requirements?.includes('historic_streets')) {
    const budgetNote = remainingBudget !== null && remainingBudget > 0 ? `, with ${formatCurrency(remainingBudget)} left in your budget.` : '.';
    return `A walk through historic streets and architecture${budgetNote}`;
  }

  if (categories.has('food') && (categories.has('nature') || categories.has('culture'))) {
    if (remainingBudget !== null && remainingBudget > 0) {
      return `A balanced plan with something fun to do, good food, and ${formatCurrency(remainingBudget)} left in your budget.`;
    }
    return 'A balanced plan with something fun to do and great food.';
  }

  if (items.length === 1 && categories.has('food')) {
    const budgetNote = remainingBudget !== null && remainingBudget > 0 ? `, with ${formatCurrency(remainingBudget)} left in your budget.` : '.';
    return `A standout dining experience tailored to your request${budgetNote}`;
  }

  if (categories.has('food')) {
    return 'A delicious, food-forward experience tailored to your group.';
  }

  if (categories.has('culture') || categories.has('nature')) {
    return 'A scenic, engaging day out designed to match your pace.';
  }

  return 'A thoughtful sequence designed to make the most of your time and budget.';
}


/**
 * Haversine distance in kilometers between two geo coordinates.
 */
export function calculateHaversineDistance(
  lat1?: number | null,
  lon1?: number | null,
  lat2?: number | null,
  lon2?: number | null
): number | null {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const REQUIREMENT_KEYWORDS: Record<string, string[]> = {
  meal: ['restaurant', 'cafe', 'café', 'bistro', 'coffee', 'roastery', 'lunch', 'dinner', 'breakfast', 'brunch', 'food', 'bakery', 'tasting'],
  quiet_focus: ['book', 'books', 'bookshop', 'bookstore', 'library', 'reading', 'read', 'study', 'quiet', 'workspace'],
  local_culture: ['culture', 'cultural', 'heritage', 'museum', 'art gallery', 'history', 'community'],
  museum: ['museum', 'museums'],
  historic_streets: ['historic', 'historical', 'heritage', 'bo-kaap', 'architecture', 'monument', 'old town', 'cobbled'],
  craft_food_market: ['market', 'craft market', 'food market', 'farmers market', 'food hall', 'bazaar'],
  local_market: ['market', 'bazaar', 'produce', 'stalls'],
  live_music: ['music', 'live jazz', 'jazz', 'concert', 'band'],
  scenic_views: ['view', 'views', 'panoramic', 'lookout', 'scenic', 'summit', 'cableway'],
  beach: ['beach', 'ocean', 'seaside', 'coastline', 'shore', 'promenade'],
  art: ['art', 'gallery', 'exhibition', 'sculpture'],
  shopping: ['shop', 'shopping', 'boutique', 'vintage', 'thrift', 'curio'],
  painting: ['paint', 'painting', 'sketch', 'plein air', 'scenic', 'garden', 'landscape'],
};

export function candidateMatchesRequirement(
  candidate: DecisionCandidateRead,
  reqSlug: string
): boolean {
  const hasExplicitReason = Boolean(
    candidate.reasons?.some(
      (r) =>
        r.type === 'requirement' &&
        r.outcome === 'supported' &&
        r.message?.toLowerCase().includes(reqSlug.replace(/_/g, ' '))
    )
  );
  if (hasExplicitReason) return true;

  // Category hygiene matching backend requirements.py: avoid false keyword hits across unrelated categories.
  const nameLower = candidate.name.toLowerCase();
  if (reqSlug === 'meal' && candidate.category && candidate.category !== 'food') {
    const isNonFoodPlaceName = /\b(museum|gallery|garden|park|trail|mountain|tour|theatre|theater|library|cinema|market)\b/.test(nameLower);
    const hasExplicitDiningName = /\b(restaurant|bistro|eatery|pizzeria|kitchen|steakhouse|brasserie|trattoria|taverna|roastery)\b/.test(nameLower);
    if (isNonFoodPlaceName || !hasExplicitDiningName) {
      return false;
    }
  }
  if (
    (reqSlug === 'local_culture' ||
      reqSlug === 'historic_streets' ||
      reqSlug === 'museum' ||
      reqSlug === 'art') &&
    candidate.category === 'food'
  ) {
    return false;
  }

  const keywords = REQUIREMENT_KEYWORDS[reqSlug];
  if (!keywords) return false;

  const text = `${candidate.name} ${candidate.description || ''} ${candidate.category}`.toLowerCase();
  return keywords.some((kw) => text.includes(kw));
}

export function isExplicitSingleExperience(
  intentText: string,
  experienceRequirements: string[]
): boolean {
  const lowerIntent = intentText.toLowerCase();
  const hasNamedDestination = experienceRequirements.length === 0 &&
    /\b(?:take me to|go to|visit|head to)\s+(?:the\s+)?[a-z]/.test(lowerIntent);
  return (experienceRequirements.length === 1 || hasNamedDestination) &&
    !/\b(?:and|then|afterwards|followed by|plus)\b/.test(lowerIntent) &&
    !/\b(?:day out|something to do|an activity)\b/.test(lowerIntent);
}

function explicitDestinationFromIntent(intentText: string): string | null {
  const match = /\b(?:take me to|go to|visit|head to)\s+(?:the\s+)?(.+?)(?=\s+\b(?:by|in|under|after|before|at|with)\b|[.,!?]|$)/i.exec(intentText);
  return match?.[1]?.trim() || null;
}

export function explainUnmetRequirement(
  requirement: Pick<RequirementCoverageRead, 'slug' | 'label'>,
  candidates: DecisionCandidateRead[],
  removedStops: Array<{ name: string; reason: string }> = [],
  budgetMax: number | null = null,
  area: string | null = null
): string {
  const matches = candidates.filter((candidate) => candidateMatchesRequirement(candidate, requirement.slug));
  const removed = removedStops.find((stop) => matches.some((candidate) => candidate.name === stop.name));
  if (removed) {
    return `${requirement.label} was left out because ${removed.reason}.`;
  }

  const allHaveViolation = (type: DecisionCandidateRead['reasons'][number]['type']) =>
    matches.length > 0 && matches.every((candidate) =>
      candidate.reasons.some((reason) => reason.type === type && reason.outcome === 'violated')
    );

  if (allHaveViolation('budget') && budgetMax !== null) {
    return `The ${requirement.label.toLowerCase()} options found exceed your ${formatCurrency(budgetMax)} budget.`;
  }
  if (allHaveViolation('opening_hours') || allHaveViolation('time_window')) {
    return `The ${requirement.label.toLowerCase()} options found are not open during the requested time.`;
  }
  if (allHaveViolation('location')) {
    return `No ${requirement.label.toLowerCase()} option could be verified in ${area || 'the requested area'}.`;
  }
  if (allHaveViolation('group_size')) {
    return `The ${requirement.label.toLowerCase()} options found cannot accommodate your group.`;
  }
  if (matches.length === 0) {
    return `No verified option for ${requirement.label.toLowerCase()} was found${area ? ` in ${area}` : ''}.`;
  }

  return `An option for ${requirement.label.toLowerCase()} was found, but it is not included in this itinerary.`;
}

export function isDiningCandidate(candidate: DecisionCandidateRead): boolean {
  if (candidate.category === 'food') return true;
  const text = `${candidate.name} ${candidate.description || ''}`.toLowerCase();
  return (
    text.includes('restaurant') ||
    text.includes('cafe') ||
    text.includes('café') ||
    text.includes('bistro') ||
    text.includes('coffee') ||
    text.includes('roastery') ||
    text.includes('bakery') ||
    text.includes('brunch')
  );
}

export function isMorningCoffeeOrBreakfast(candidate: DecisionCandidateRead): boolean {
  const text = `${candidate.name} ${candidate.description || ''}`.toLowerCase();
  return (
    text.includes('coffee') ||
    text.includes('roastery') ||
    text.includes('espresso') ||
    text.includes('breakfast') ||
    text.includes('bakery') ||
    text.includes('cafe') ||
    text.includes('café')
  );
}

export function isDinnerOrEvening(candidate: DecisionCandidateRead): boolean {
  const text = `${candidate.name} ${candidate.description || ''}`.toLowerCase();
  return (
    text.includes('dinner') ||
    text.includes('wine bar') ||
    text.includes('tasting menu') ||
    text.includes('evening') ||
    text.includes('cocktails')
  );
}

function stopPhaseRank(
  candidate: DecisionCandidateRead,
  isEveningPlan: boolean,
  isLunchIntent: boolean = false
): number {
  if (isMorningCoffeeOrBreakfast(candidate) && !isDinnerOrEvening(candidate)) {
    return isEveningPlan ? 2 : 0;
  }
  if (isLunchIntent && !isEveningPlan && isDiningCandidate(candidate)) {
    return 0.5;
  }
  if (!isDiningCandidate(candidate)) {
    return 1;
  }
  if (!isDinnerOrEvening(candidate)) {
    return 2;
  }
  return 3;
}

function estimateCandidateDuration(c: DecisionCandidateRead): number {
  return c.duration_minutes || (c.option_type === 'place' ? 90 : 60);
}

export function orderStopsSensibly(
  stops: DecisionCandidateRead[],
  understanding?: UnderstandingRead | null,
  intentText: string = ''
): DecisionCandidateRead[] {
  if (stops.length < 2) return stops;
  const baseMinutes = getBaseStartTimeMinutes(understanding).minutes;
  const daySpec = resolveUnderstandingDaySpec(understanding);
  const isEveningPlan = baseMinutes >= 17 * 60;
  const isLunchIntent =
    /\blunch\b/i.test(intentText || understanding?.goal || '') ||
    understanding?.time_window?.toLowerCase() === 'lunch';

  if (stops.length === 2) {
    const [a, b] = stops;

    // Rule 1: Closing hours pressure (only when the earlier-closing venue is open
    // near arrival and its closing time would actually be threatened if placed second).
    const aClose = parseClosingMinutes(a.opening_hours, baseMinutes, daySpec);
    const bClose = parseClosingMinutes(b.opening_hours, baseMinutes, daySpec);
    if (aClose !== null && bClose !== null && Math.abs(aClose - bClose) >= 120) {
      const earlier = aClose < bClose ? a : b;
      const later = aClose < bClose ? b : a;
      const earlierClose = Math.min(aClose, bClose);
      const earlierOpen = parseOpeningMinutes(earlier.opening_hours, baseMinutes, daySpec);
      const openNearStart = earlierOpen === null || earlierOpen <= baseMinutes + 15;
      const threatenedIfSecond =
        earlierClose <=
        baseMinutes + estimateCandidateDuration(later) + 15 + estimateCandidateDuration(earlier) + 30;
      if (openNearStart && threatenedIfSecond) {
        return [earlier, later];
      }
    }

    const aRank = stopPhaseRank(a, isEveningPlan, isLunchIntent);
    const bRank = stopPhaseRank(b, isEveningPlan, isLunchIntent);
    if (aRank < bRank) return [a, b];
    if (bRank < aRank) return [b, a];
    return [a, b];
  }

  // For 3+ stops, prioritize early-closing venues (<= 18:00) open near arrival, then logical day flow.
  return stops
    .map((stop, idx) => {
      const close = parseClosingMinutes(stop.opening_hours, baseMinutes, daySpec);
      const open = parseOpeningMinutes(stop.opening_hours, baseMinutes, daySpec);
      const openNearStart = open === null || open <= baseMinutes + 30;
      const urgentClose = close !== null && close <= 18 * 60 && openNearStart ? close : 9999;
      return {
        stop,
        idx,
        urgentClose,
        phase: stopPhaseRank(stop, isEveningPlan, isLunchIntent),
        close: close ?? 9999,
      };
    })
    .sort((x, y) => {
      if (x.urgentClose !== y.urgentClose) return x.urgentClose - y.urgentClose;
      if (x.phase !== y.phase) return x.phase - y.phase;
      if (x.close !== y.close) return x.close - y.close;
      return x.idx - y.idx;
    })
    .map((entry) => entry.stop);
}

/**
 * Assembles an intentionally composed proposed itinerary from ranked recommendation candidates.
 *
 * Evaluates:
 * 1. Requirement coverage: ensures multiple explicit user requirements are each satisfied.
 * 2. Semantic relevance: tests genuine evidence text, not broad categories.
 * 3. Variety: avoids redundant dining stops; pairs complementary experiences.
 * 4. Geographic coherence: minimizes transit distance and favors walkable/clustered pairs.
 * 5. Temporal coherence: fits verified opening hours and time windows.
 * 6. Budget coherence: strictly respects budget ceiling.
 * 7. Sensible sequencing: orders stops naturally across the day (morning coffee -> activity -> dining).
 */
export function buildProposedItinerary(
  candidates: DecisionCandidateRead[],
  budgetMax: number | null,
  intentText: string = '',
  groupSize: number = 1,
  understanding?: UnderstandingRead | null,
  tradeOffSummary?: string | null
): ProposedItinerary {
  let eligible = candidates.filter((c) => c.is_eligible);

  // Client-side safety filter against exclusions
  if (understanding?.exclusions && understanding.exclusions.length > 0) {
    if (understanding.exclusions.includes('no_outdoors')) {
      eligible = eligible.filter((c) => c.category !== 'nature');
    }
    if (understanding.exclusions.includes('no_alcohol') || understanding.exclusions.includes('no_loud_bars')) {
      eligible = eligible.filter((c) => {
        const nameLower = c.name.toLowerCase();
        return !nameLower.includes('bar') && !nameLower.includes('cocktail') && !nameLower.includes('pub') && !nameLower.includes('brewery');
      });
    }
    if (understanding.exclusions.includes('not_too_fancy')) {
      eligible = eligible.filter((c) => {
        const cost = parseCandidateCost(c.cost);
        const nameLower = c.name.toLowerCase();
        return (cost === null || cost < 400) && !nameLower.includes('fine dining') && !nameLower.includes('luxury');
      });
    }
  }

  if (eligible.length === 0) {
    return {
      items: [],
      alternatives: [],
      estimatedTotal: 0,
      remainingBudget: budgetMax,
      isOverBudget: false,
      narrativeSubheading: tradeOffSummary || 'Explore options to build your plan.',
      tradeOffSummary: tradeOffSummary || null,
    };
  }

  // A single named experience is not a request for a generic second stop.
  // Keep variety pairing for prompts that explicitly connect multiple activities.
  const isExplicitSingleStop = isExplicitSingleExperience(
    intentText,
    understanding?.experience_requirements || []
  );

  const selectedCandidates: DecisionCandidateRead[] = [];
  const selectedOptionIds = new Set<string>();

  const canAfford = (c: DecisionCandidateRead, extraCost: number = 0): boolean => {
    if (budgetMax === null) return true;
    const cost = parseCandidateCost(c.cost);
    if (cost === null) return true;
    return extraCost + cost <= budgetMax;
  };

  const lowerIntent = intentText.toLowerCase();
  const timeWinLower = (understanding?.time_window || '').toLowerCase();
  const wantsMorningCoffee = /\b(coffee|espresso|caf[eé]|breakfast|brunch)\b/.test(lowerIntent);
  const isEveningMealContext =
    !wantsMorningCoffee &&
    (timeWinLower.startsWith('evening') ||
      timeWinLower.startsWith('night') ||
      timeWinLower === 'after_work' ||
      /\b(dinner|date night|evening|supper)\b/.test(lowerIntent));

  const mealContextAdjustment = (c: DecisionCandidateRead): number => {
    if (!isEveningMealContext) return 0;
    if (isMorningCoffeeOrBreakfast(c) && !isDinnerOrEvening(c)) return -45;
    if (
      isDinnerOrEvening(c) ||
      (c.category === 'food' &&
        /\b(dinner|restaurant|bistro|tasting|wine|grille|seafood|taverna|brasserie|eatery|tapas)\b/i.test(
          `${c.name} ${c.description || ''}`
        ))
    ) {
      return 15;
    }
    return 0;
  };

  const priceConfidencePenalty = (c: DecisionCandidateRead): number => {
    if (budgetMax === null) return 0;
    return parseCandidateCost(c.cost) === null ? -15 : 0;
  };

  const baseStartMinutes = getBaseStartTimeMinutes(understanding).minutes;
  const daySpec = resolveUnderstandingDaySpec(understanding);
  const DEFAULT_TRAVEL_ESTIMATE = 15;

  const singleStopHoursAdjustment = (c: DecisionCandidateRead, arrival: number): number => {
    const dur = estimateCandidateDuration(c);
    const slack = openingFitSlack(c.opening_hours, arrival, dur, 45, daySpec);
    if (slack === null) return 0;
    if (slack < 0) return -55;
    return slack >= 15 ? 5 : 0;
  };

  const sequenceHoursAdjustment = (seq: DecisionCandidateRead[]): number => {
    const ordered = orderStopsSensibly(seq, understanding, intentText);
    let cursor = baseStartMinutes;
    let delta = 0;
    for (let i = 0; i < ordered.length; i += 1) {
      const stop = ordered[i];
      const dur = estimateCandidateDuration(stop);
      const slack = openingFitSlack(stop.opening_hours, cursor, dur, 45, daySpec);
      if (slack !== null) {
        if (slack < 0) {
          delta -= 55;
        } else if (slack >= 15) {
          delta += 5;
        }
      }
      const openMins = parseOpeningMinutes(stop.opening_hours, cursor, daySpec);
      if (openMins !== null && cursor < openMins && openMins - cursor <= 45) {
        cursor = openMins;
      }
      cursor += dur + DEFAULT_TRAVEL_ESTIMATE;
    }
    return delta;
  };

  const pickBestScoring = (list: DecisionCandidateRead[]): DecisionCandidateRead | null => {
    let best: DecisionCandidateRead | null = null;
    let bestScore = -Infinity;
    for (const c of list) {
      const s =
        c.score +
        mealContextAdjustment(c) +
        priceConfidencePenalty(c) +
        singleStopHoursAdjustment(c, baseStartMinutes);
      if (s > bestScore) {
        bestScore = s;
        best = c;
      }
    }
    return best;
  };

  const pairGeoBonus = (a: DecisionCandidateRead, b: DecisionCandidateRead): number => {
    const dist = calculateHaversineDistance(a.latitude, a.longitude, b.latitude, b.longitude);
    if (dist !== null) {
      if (dist <= 1.5) return 60;
      if (dist <= 4.0) return 30;
      if (dist > 10.0) return -40;
      return 0;
    }
    if (a.location && b.location && a.location.toLowerCase() === b.location.toLowerCase()) {
      return 25;
    }
    return 0;
  };

  const allowsFoodForRequirement = (req: string): boolean =>
    req === 'meal' || req === 'craft_food_market' || req === 'local_market';

  const experienceReqs = understanding?.experience_requirements || [];

  // COMPOSITION STRATEGY 1: Multiple explicit experience requirements (e.g. coffee + bookshop, or 3+ multi-stop requests)
  if (experienceReqs.length >= 2 && !isExplicitSingleStop) {
    const findBestPairForReqs = (
      reqA: string,
      reqB: string
    ): [DecisionCandidateRead, DecisionCandidateRead] | null => {
      const candsA = eligible.filter((c) => candidateMatchesRequirement(c, reqA));
      const candsB = eligible.filter((c) => candidateMatchesRequirement(c, reqB));
      if (candsA.length === 0 || candsB.length === 0) return null;

      let bestPair: [DecisionCandidateRead, DecisionCandidateRead] | null = null;
      let bestScore = -Infinity;

      for (const a of candsA) {
        if (!canAfford(a)) continue;
        const knownCostA = parseCandidateCost(a.cost) ?? 0;

        for (const b of candsB) {
          if (a.option_id === b.option_id) continue;
          if (!canAfford(b, knownCostA)) continue;

          // Variety check: do not pair 2 dining spots unless requirements explicitly allow food
          const bothDining = isDiningCandidate(a) && isDiningCandidate(b);
          if (bothDining && (!allowsFoodForRequirement(reqA) || !allowsFoodForRequirement(reqB))) {
            continue;
          }

          const geoBonus = pairGeoBonus(a, b);
          const pairScore =
            a.score +
            b.score +
            geoBonus +
            mealContextAdjustment(a) +
            mealContextAdjustment(b) +
            priceConfidencePenalty(a) +
            priceConfidencePenalty(b) +
            sequenceHoursAdjustment([a, b]);

          if (pairScore > bestScore) {
            bestScore = pairScore;
            bestPair = [a, b];
          }
        }
      }

      return bestPair;
    };

    const reqPairs: Array<[string, string]> = [];
    for (let i = 0; i < experienceReqs.length; i += 1) {
      for (let j = i + 1; j < experienceReqs.length; j += 1) {
        reqPairs.push([experienceReqs[i], experienceReqs[j]]);
      }
    }

    let matchedPair: [DecisionCandidateRead, DecisionCandidateRead] | null = null;
    for (const [reqA, reqB] of reqPairs) {
      matchedPair = findBestPairForReqs(reqA, reqB);
      if (matchedPair !== null) {
        break;
      }
    }

    if (matchedPair !== null) {
      selectedCandidates.push(...matchedPair);
      matchedPair.forEach((c) => selectedOptionIds.add(c.option_id));

      // Add up to a 3rd stop when 3+ distinct requirements were asked for
      if (experienceReqs.length >= 3) {
        for (const req of experienceReqs) {
          if (selectedCandidates.length >= 3) break;
          if (selectedCandidates.some((c) => candidateMatchesRequirement(c, req))) continue;

          const currentKnownCost = selectedCandidates.reduce(
            (sum, c) => sum + (parseCandidateCost(c.cost) ?? 0),
            0
          );
          let bestExtra: DecisionCandidateRead | null = null;
          let bestExtraScore = -Infinity;

          for (const cand of eligible) {
            if (selectedOptionIds.has(cand.option_id)) continue;
            if (!candidateMatchesRequirement(cand, req)) continue;
            if (!canAfford(cand, currentKnownCost)) continue;
            if (
              !allowsFoodForRequirement(req) &&
              selectedCandidates.some(isDiningCandidate) &&
              isDiningCandidate(cand)
            ) {
              continue;
            }
            const bestGeo = Math.max(...selectedCandidates.map((s) => pairGeoBonus(s, cand)));
            const extraScore =
              cand.score +
              bestGeo +
              mealContextAdjustment(cand) +
              priceConfidencePenalty(cand) +
              sequenceHoursAdjustment([...selectedCandidates, cand]);
            if (extraScore > bestExtraScore) {
              bestExtraScore = extraScore;
              bestExtra = cand;
            }
          }

          if (bestExtra) {
            selectedCandidates.push(bestExtra);
            selectedOptionIds.add(bestExtra.option_id);
          }
        }
      }

      const ordered = orderStopsSensibly(selectedCandidates, understanding, intentText);
      selectedCandidates.length = 0;
      selectedCandidates.push(...ordered);
    }
  }

  // COMPOSITION STRATEGY 2: Single-focus or standard 2-stop composition if strategy 1 did not produce a pair
  if (selectedCandidates.length === 0) {
    if (experienceReqs.length >= 2) {
      const topCand = pickBestScoring(
        eligible.filter(
          (candidate) =>
            experienceReqs.some((requirement) => candidateMatchesRequirement(candidate, requirement)) &&
            canAfford(candidate)
        )
      );
      if (topCand) {
        selectedCandidates.push(topCand);
        selectedOptionIds.add(topCand.option_id);
      }
    } else if (isExplicitSingleStop) {
      const explicitRequirement = experienceReqs[0];
      const explicitDestination =
        experienceReqs.length === 0
          ? explicitDestinationFromIntent(intentText)?.toLowerCase()
          : null;
      const topCand = explicitRequirement
        ? pickBestScoring(
            eligible.filter(
              (candidate) =>
                candidateMatchesRequirement(candidate, explicitRequirement) && canAfford(candidate)
            )
          )
        : eligible.find(
            (candidate) =>
              Boolean(
                explicitDestination &&
                  `${candidate.name} ${candidate.location || ''} ${candidate.address || ''}`
                    .toLowerCase()
                    .includes(explicitDestination)
              ) && canAfford(candidate)
          ) || null;
      if (topCand) {
        selectedCandidates.push(topCand);
        selectedOptionIds.add(topCand.option_id);
      }
    } else {
      // Pick Stop 1: top scoring candidate matching preferred categories or highest overall
      const preferredCats = understanding?.activity_types || [];
      let topCand =
        preferredCats.length > 0
          ? pickBestScoring(eligible.filter((c) => preferredCats.includes(c.category) && canAfford(c)))
          : null;
      if (!topCand) {
        topCand = pickBestScoring(eligible.filter((c) => canAfford(c)));
      }

      if (topCand) {
        selectedCandidates.push(topCand);
        selectedOptionIds.add(topCand.option_id);
        const cost1 = parseCandidateCost(topCand.cost) ?? 0;

        // Pick Stop 2: prioritize variety and geographic coherence
        const isStop1Dining = isDiningCandidate(topCand);
        let bestStop2: DecisionCandidateRead | null = null;
        let bestStop2Score = -Infinity;

        for (const cand of eligible) {
          if (selectedOptionIds.has(cand.option_id)) continue;
          if (!canAfford(cand, cost1)) continue;

          // Variety score: prefer complementary experience over duplicate category
          let varietyScore = 0;
          const isCandDining = isDiningCandidate(cand);
          if (isStop1Dining && isCandDining) {
            varietyScore = -50; // Strongly avoid 2 restaurants in a standard day out
          } else if (topCand.category !== cand.category) {
            varietyScore = 30; // Complementary variety
          }

          // Geographic affinity
          let geoScore = 0;
          const dist = calculateHaversineDistance(topCand.latitude, topCand.longitude, cand.latitude, cand.longitude);
          if (dist !== null) {
            if (dist <= 1.5) geoScore = 50;
            else if (dist <= 4.0) geoScore = 25;
            else if (dist > 10.0) geoScore = -35;
          } else if (topCand.location && cand.location && topCand.location.toLowerCase() === cand.location.toLowerCase()) {
            geoScore = 20;
          }

          const combined =
            cand.score +
            varietyScore +
            geoScore +
            mealContextAdjustment(cand) +
            priceConfidencePenalty(cand) +
            sequenceHoursAdjustment([topCand, cand]);
          if (combined > bestStop2Score) {
            bestStop2Score = combined;
            bestStop2 = cand;
          }
        }

        if (bestStop2) {
          selectedCandidates.push(bestStop2);
          selectedOptionIds.add(bestStop2.option_id);
          // Order the 2 stops logically
          const ordered = orderStopsSensibly(selectedCandidates, understanding, intentText);
          selectedCandidates.length = 0;
          selectedCandidates.push(...ordered);
        }
      }
    }
  }

  // Map selected candidates to itinerary items with humanized rationale
  const rawItems: ProposedItineraryItem[] = selectedCandidates.map((candidate) => ({
    candidate,
    icon: getCategoryIcon(candidate.category),
    subtitle: buildItemSubtitle(candidate),
    costNumber: parseCandidateCost(candidate.cost),
    rationale: humanizeCandidateReasons(candidate, budgetMax, groupSize, understanding),
  }));

  const items = assignTimeSlots(rawItems, understanding);
  const currentCost = items.reduce((sum, it) => sum + (it.costNumber ?? 0), 0);
  const alternatives = eligible.filter((c) => !selectedOptionIds.has(c.option_id));
  const hasUnknownCosts = items.some((item) => item.costNumber === null);
  const remainingBudget = budgetMax !== null && !hasUnknownCosts ? budgetMax - currentCost : null;
  const isOverBudget = remainingBudget !== null && remainingBudget < 0;
  const narrativeSubheading = buildProposalNarrative(items, budgetMax, remainingBudget, understanding);
  const attribution = candidates.find((c) => c.attribution)?.attribution || null;
  const freshness = candidates.find((c) => c.freshness)?.freshness || null;
  const totalDurationMinutes = items.reduce((sum, i) => sum + (i.durationMinutes || 0), 0);
  const timeSpanDisplay = items.length > 0 && items[0].startTime && items[items.length - 1].endTime
    ? `${items[0].startTime} – ${items[items.length - 1].endTime}`
    : undefined;

  return {
    items,
    alternatives,
    estimatedTotal: currentCost,
    remainingBudget,
    isOverBudget,
    narrativeSubheading,
    attribution,
    freshness,
    totalDurationMinutes,
    timeSpanDisplay,
    tradeOffSummary: tradeOffSummary || null,
  };
}

/**
 * Recalculates totals, time slots, and narrative when items are swapped or removed.
 */
export function recalculateItinerary(
  items: ProposedItineraryItem[],
  allEligibleCandidates: DecisionCandidateRead[],
  budgetMax: number | null,
  understanding?: UnderstandingRead | null,
  tradeOffSummary?: string | null,
  travelMinutes: number[] = []
): ProposedItinerary {
  const slottedItems = assignTimeSlots(items, understanding, travelMinutes);
  const currentCost = slottedItems.reduce((sum, item) => sum + (item.costNumber ?? 0), 0);
  const selectedIds = new Set(slottedItems.map((i) => i.candidate.option_id));
  const alternatives = allEligibleCandidates.filter((c) => !selectedIds.has(c.option_id));
  const hasUnknownCosts = slottedItems.some((item) => item.costNumber === null);
  const remainingBudget = budgetMax !== null && !hasUnknownCosts ? budgetMax - currentCost : null;
  const isOverBudget = remainingBudget !== null && remainingBudget < 0;
  const narrativeSubheading = buildProposalNarrative(slottedItems, budgetMax, remainingBudget, understanding);
  const attribution = allEligibleCandidates.find((c) => c.attribution)?.attribution || null;
  const freshness = allEligibleCandidates.find((c) => c.freshness)?.freshness || null;
  const totalDurationMinutes = slottedItems.reduce((sum, i) => sum + (i.durationMinutes || 0), 0);
  const timeSpanDisplay = slottedItems.length > 0 && slottedItems[0].startTime && slottedItems[slottedItems.length - 1].endTime
    ? `${slottedItems[0].startTime} – ${slottedItems[slottedItems.length - 1].endTime}`
    : undefined;

  return {
    items: slottedItems,
    alternatives,
    estimatedTotal: currentCost,
    remainingBudget,
    isOverBudget,
    narrativeSubheading,
    attribution,
    freshness,
    totalDurationMinutes,
    timeSpanDisplay,
    tradeOffSummary: tradeOffSummary || null,
  };
}
