import React from 'react';
import type { OrchestratedPlanRead, UnderstandingRead } from '../types/planning';
import { dayBounds, explicitArea, planSummaryLine, planTitle } from '../utils/planVoice';
import type { StopInput, StopLike } from '../utils/planVoice';
import { formatCurrency } from '../utils/itineraryBuilder';
import { resolveEditorialMood } from '../utils/editorialMedia';
import { CAPE_TOWN_DESTINATIONS } from '../data/capeTownCatalogue';
import { matchStopToDestination } from '../data/destinationMatcher';
import { SafeDestinationImage } from './DestinationDetailModal';
import {
  IconArrowRight,
  IconCalendar,
  IconClock,
  IconMapPin,
  IconNavigation,
  IconUsers,
  IconWallet,
} from './Icons';

interface PlanIdentityProps {
  understanding: UnderstandingRead | null | undefined;
  items: StopInput[];
  orchestrated: OrchestratedPlanRead | null | undefined;
  fallbackSpan?: string;
  totalCost?: number;
  totalCostLabel?: string;
  budgetMax?: number | null;
  isOverBudget?: boolean;
  hasUnknownCosts?: boolean;
  intention?: string;
  locationLabel?: string | null;
  originLabel?: string | null;
  groupSize?: number;
}

export const PlanIdentity: React.FC<PlanIdentityProps> = ({
  understanding,
  items,
  orchestrated,
  fallbackSpan,
  totalCost,
  totalCostLabel,
  budgetMax,
  isOverBudget,
  hasUnknownCosts = false,
  intention,
  locationLabel,
  originLabel,
  groupSize,
}) => {
  const title = planTitle(understanding, items);
  const summary = planSummaryLine(items);
  const bounds = dayBounds(orchestrated, fallbackSpan);
  const budgetBudgeted = budgetMax !== null && budgetMax !== undefined;
  const area = explicitArea(understanding) || locationLabel || 'Cape Town';
  const rawOrigin = originLabel || understanding?.origin || null;
  const displayOrigin =
    rawOrigin && /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(rawOrigin.trim())
      ? 'Current GPS location'
      : rawOrigin;
  const peopleCount = groupSize ?? understanding?.people_count ?? 1;

  const categories = items
    .map((item) => {
      if ('candidate' in item && item.candidate?.category) return String(item.candidate.category);
      if ('item_type' in item && item.item_type) return String(item.item_type);
      return '';
    })
    .filter(Boolean);

  const mood = resolveEditorialMood({
    text: `${title} ${summary} ${area} ${intention || ''}`,
    categories,
    timeWindow: understanding?.time_window,
  });

  // Prefer an authentic landmark or area photograph from a matched itinerary stop
  // when available; otherwise fall back honestly to the editorial mood plate.
  const matchedCoverMedia = (() => {
    for (const item of items) {
      const inner: StopLike | null | undefined =
        'candidate' in item ? item.candidate : (item as StopLike);
      if (!inner || !inner.name) continue;
      const rec = inner as unknown as Record<string, unknown>;
      const optionId =
        typeof rec.option_id === 'string'
          ? rec.option_id
          : typeof rec.id === 'string'
            ? rec.id
            : undefined;
      const matched = matchStopToDestination(
        { optionId, name: inner.name, location: inner.location },
        CAPE_TOWN_DESTINATIONS
      );
      const lead = matched?.destination.media.find(
        (m) => m.mediaKind === 'verified_place_photo' || m.mediaKind === 'neighbourhood_context'
      );
      if (lead && matched) {
        return {
          src: lead.src,
          alt: lead.alt,
          width: lead.width,
          height: lead.height,
          caption: `${matched.destination.name} · ${matched.destination.neighbourhood}`,
          suburb: matched.destination.neighbourhood,
        };
      }
    }
    return null;
  })();

  const budgetProgress =
    budgetBudgeted && budgetMax > 0 && totalCost !== undefined && !hasUnknownCosts
      ? Math.min(100, Math.round((totalCost / budgetMax) * 100))
      : null;

  const weatherNote =
    understanding?.weather_context === 'raining'
      ? 'Sheltered / rainy-day preference noted'
      : understanding?.setting_preference === 'indoor'
        ? 'Indoor setting preferred'
        : understanding?.setting_preference === 'outdoor'
          ? 'Open-air setting preferred'
          : null;

  return (
    <div className={`df-identity df-itinerary-cover tone-${mood.accentTone}`}>
      <div className="df-itinerary-cover-copy">
        <div className="df-itinerary-eyebrow-row">
          <span className="df-identity-eyebrow">Visual Travel Guide</span>
          <span className="df-eyebrow-sep">·</span>
          {displayOrigin && (
            <>
              <span className="df-itinerary-origin-tag" title="Starting point">
                <IconNavigation size={11} />
                <span>From {displayOrigin}</span>
              </span>
              <IconArrowRight size={12} className="df-route-arrow" />
            </>
          )}
          <span className="df-itinerary-area-tag" title="Destination area">
            <IconMapPin size={12} />
            <span>Exploring {area}</span>
          </span>
        </div>

        <h2 className="df-identity-title">{title}</h2>
        <p className="df-identity-summary">{summary}</p>

        <div className="df-identity-meta-row">
          {bounds.start && bounds.end && (
            <span className={`df-identity-bounds ${bounds.fromItinerary ? 'is-verified' : 'is-estimate'}`}>
              <IconClock size={13} />
              <span>
                {bounds.start} – {bounds.end}
              </span>
              <span className="df-identity-bounds-note">
                {bounds.fromItinerary ? '· Timed to hours' : '· Estimated window'}
              </span>
            </span>
          )}

          {understanding?.date_spec && (
            <span className="df-identity-bounds">
              <IconCalendar size={13} />
              <span>{understanding.date_spec}</span>
            </span>
          )}

          {peopleCount > 1 && (
            <span className="df-identity-bounds">
              <IconUsers size={13} />
              <span>{peopleCount} people</span>
            </span>
          )}

          {weatherNote && <span className="df-identity-bounds is-weather-note">{weatherNote}</span>}
        </div>

        {totalCost !== undefined && (
          <div className="df-cover-budget-strip">
            <div className="df-cover-budget-top">
              <span className="df-cover-budget-label">
                <IconWallet size={13} />
                <span>
                  {totalCostLabel ??
                    (budgetBudgeted
                      ? `${formatCurrency(totalCost)} of ${formatCurrency(budgetMax)}`
                      : `${formatCurrency(totalCost)} planned`)}
                </span>
              </span>

              {budgetBudgeted && (
                <span
                  className={`df-cover-budget-status ${
                    isOverBudget ? 'is-over' : hasUnknownCosts ? 'is-unverified' : 'is-under'
                  }`}
                >
                  {isOverBudget
                    ? 'Over ceiling'
                    : hasUnknownCosts
                      ? 'Some prices unlisted'
                      : `${budgetProgress ?? 0}% of R${Math.round(budgetMax).toLocaleString('en-ZA')} ceiling`}
                </span>
              )}
            </div>

            {budgetProgress !== null && (
              <div
                className="df-cover-budget-bar"
                role="progressbar"
                aria-valuenow={budgetProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Budget usage"
              >
                <span
                  className={`df-cover-budget-fill ${isOverBudget ? 'is-over' : ''}`}
                  style={{ width: `${budgetProgress}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      <figure className="df-itinerary-cover-media">
        <SafeDestinationImage
          src={matchedCoverMedia?.src ?? mood.imageSrc}
          alt={matchedCoverMedia?.alt ?? mood.imageAlt}
          width={matchedCoverMedia?.width ?? 640}
          height={matchedCoverMedia?.height ?? 440}
          className="df-itinerary-cover-img"
          fallbackLabel={title}
          fallbackSuburb={area}
        />
        <figcaption className="df-itinerary-cover-caption">
          {matchedCoverMedia?.caption ?? mood.caption}
        </figcaption>
      </figure>
    </div>
  );
};
