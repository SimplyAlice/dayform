/**
 * Pure state helpers for Dayform's Saved Plans library and navigation badge.
 */

import type { PlanRead } from '../types/planning';

/**
 * Returns a new saved-plans list with `deletedPlanId` removed.
 * Only call AFTER the backend confirms `DELETE` succeeded.
 */
export function removePlanFromSavedList(
  plans: readonly PlanRead[],
  deletedPlanId: string
): PlanRead[] {
  return plans.filter((plan) => plan.id !== deletedPlanId);
}

/**
 * Returns true when the deleted plan is the currently active workspace plan.
 */
export function shouldClearActivePlanAfterDeletion(
  activePlanId: string | null | undefined,
  deletedPlanId: string
): boolean {
  return Boolean(activePlanId && activePlanId === deletedPlanId);
}

export interface LatestRequestTracker {
  next(): number;
  invalidate(): number;
  isLatest(seq: number): boolean;
  current(): number;
}

/**
 * Monotonic request-sequence guard preventing older in-flight responses (e.g.
 * a `listPlans()` started before a deletion) from overwriting newer state.
 */
export function createLatestRequestTracker(): LatestRequestTracker {
  let latestSeq = 0;
  return {
    next() {
      latestSeq += 1;
      return latestSeq;
    },
    invalidate() {
      latestSeq += 1;
      return latestSeq;
    },
    isLatest(seq: number) {
      return seq === latestSeq;
    },
    current() {
      return latestSeq;
    },
  };
}
