import React from 'react';
import type { PlanRead } from '../types/planning';
import { CAPE_TOWN_FIELD_NOTES, resolveEditorialMood } from '../utils/editorialMedia';
import {
  IconArrowRight,
  IconCalendar,
  IconClock,
  IconMapPin,
  IconPlus,
  IconWallet,
} from './Icons';

interface HomeJournalSectionProps {
  savedPlans: PlanRead[];
  isLoadingPlans: boolean;
  hasActivePlan: boolean;
  activeIntent?: string;
  onResumeActivePlan: () => void;
  onOpenSavedPlan: (planId: string) => void;
  onOpenLibrary: () => void;
  onUseSuggestion: (prompt: string) => void;
}

const BUDGET_CONSCIOUS_IDEAS = [
  {
    ceiling: 'Under R150',
    title: 'Promenade morning & espresso',
    prompt: 'A morning walk along the Sea Point promenade with a great flat white and pastry under R150',
  },
  {
    ceiling: 'Under R350',
    title: 'City Bowl gallery & light lunch',
    prompt: 'An afternoon visiting a Cape Town gallery followed by a relaxed neighbourhood lunch under R350',
  },
  {
    ceiling: 'Under R600',
    title: 'Southern Suburbs garden afternoon for two',
    prompt: 'A leafy afternoon in Newlands or Constantia for two people with lunch under R600',
  },
];

function summarizeSavedCost(plan: PlanRead): string {
  if (plan.items && plan.items.length > 0) {
    let total = 0;
    let hasKnown = false;
    for (const item of plan.items) {
      if (item.estimated_cost !== null && item.estimated_cost !== undefined) {
        total += Number(item.estimated_cost);
        hasKnown = true;
      }
    }
    if (hasKnown) {
      return total === 0 ? 'Free entry' : `R${Math.round(total).toLocaleString('en-ZA')}`;
    }
  }
  const budgetConstraint = plan.constraints?.find((c) => c.type === 'budget_max');
  if (budgetConstraint?.numeric_value) {
    return `Up to R${Math.round(Number(budgetConstraint.numeric_value)).toLocaleString('en-ZA')}`;
  }
  return 'Flexible spend';
}

function formatJournalDate(dateStr?: string | null): string {
  if (!dateStr) return 'Flexible timing';
  try {
    const dt = new Date(dateStr);
    if (isNaN(dt.getTime())) return 'Flexible timing';
    return dt.toLocaleDateString('en-ZA', {
      timeZone: 'Africa/Johannesburg',
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return 'Flexible timing';
  }
}

export const HomeJournalSection: React.FC<HomeJournalSectionProps> = ({
  savedPlans,
  isLoadingPlans,
  hasActivePlan,
  activeIntent,
  onResumeActivePlan,
  onOpenSavedPlan,
  onOpenLibrary,
  onUseSuggestion,
}) => {
  const recentSaved = savedPlans.slice(0, 3);

  return (
    <section className="df-journal-section" aria-labelledby="journal-section-heading">
      <div className="df-section-shell">
        <div className="df-journal-grid">
          {/* Left Column: Real User Outing Journal (Active Draft + Saved Plans or Honest Empty State) */}
          <div className="df-journal-archive-col">
            <div className="df-journal-col-header">
              <div>
                <span className="df-section-eyebrow">Your Outing Journal</span>
                <h2 id="journal-section-heading" className="df-journal-heading">
                  Recent &amp; saved itineraries
                </h2>
              </div>
              {savedPlans.length > 0 && (
                <button type="button" className="df-link-button" onClick={onOpenLibrary}>
                  <span>View all ({savedPlans.length})</span>
                  <IconArrowRight size={14} />
                </button>
              )}
            </div>

            {hasActivePlan && activeIntent && (
              <div className="df-active-draft-card">
                <div className="df-active-draft-meta">
                  <span className="df-live-badge">
                    <span className="df-live-dot" />
                    In progress in this session
                  </span>
                </div>
                <p className="df-active-draft-title">“{activeIntent}”</p>
                <button type="button" className="df-btn-primary-forest" onClick={onResumeActivePlan}>
                  <span>Return to active itinerary</span>
                  <IconArrowRight size={15} />
                </button>
              </div>
            )}

            {isLoadingPlans ? (
              <div className="df-journal-loading">
                <span className="cta-spinner" />
                <span>Checking your saved itineraries…</span>
              </div>
            ) : recentSaved.length > 0 ? (
              <div className="df-journal-cards-list">
                {recentSaved.map((plan) => {
                  const title = plan.title || plan.intention || 'Saved Cape Town plan';
                  const location = plan.context?.location || 'Cape Town';
                  const stopCount = plan.items ? plan.items.length : 0;
                  const mood = resolveEditorialMood({
                    text: `${title} ${plan.intention || ''} ${location}`,
                    categories: plan.items?.map((i) => i.item_type) || [],
                    timeWindow: plan.understanding?.time_window,
                  });

                  return (
                    <article key={plan.id} className="df-journal-plan-row">
                      <img
                        src={mood.imageSrc}
                        alt={mood.imageAlt}
                        width={160}
                        height={120}
                        loading="lazy"
                        decoding="async"
                        className="df-journal-thumb"
                      />
                      <div className="df-journal-plan-info">
                        <div className="df-journal-plan-kicker">
                          <span>
                            <IconMapPin size={12} /> {location}
                          </span>
                          <span>·</span>
                          <span>
                            <IconClock size={12} /> {formatJournalDate(plan.context?.start_time || plan.created_at)}
                          </span>
                        </div>
                        <h3 className="df-journal-plan-title">{title}</h3>
                        <p className="df-journal-plan-meta">
                          {stopCount} {stopCount === 1 ? 'stop' : 'stops'} · {summarizeSavedCost(plan)}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="df-btn-journal-open"
                        onClick={() => onOpenSavedPlan(plan.id)}
                      >
                        <span>Open</span>
                        <IconArrowRight size={14} />
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="df-journal-empty-card">
                <div className="df-journal-empty-media">
                  <img
                    src="/images/editorial/cape-town-evening-courtyard.webp"
                    alt="Warm candlelit Cape Town courtyard table at twilight"
                    width={640}
                    height={360}
                    loading="lazy"
                    decoding="async"
                    className="df-journal-empty-img"
                  />
                </div>
                <div className="df-journal-empty-body">
                  <span className="df-empty-eyebrow">
                    <IconCalendar size={13} /> Nothing saved in this browser yet
                  </span>
                  <h3 className="df-journal-empty-title">Keep a personal shelf of days worth repeating.</h3>
                  <p className="df-journal-empty-copy">
                    When you shape an itinerary and save it, it stays here privately for your session—complete with
                    venue hours, directions, and one-tap rework if plans shift.
                  </p>
                  <div className="df-journal-empty-actions">
                    <button
                      type="button"
                      className="df-btn-outline-forest"
                      onClick={() =>
                        onUseSuggestion(
                          'A relaxed Saturday lunch and neighbourhood walk in Gardens under R450'
                        )
                      }
                    >
                      <IconPlus size={14} />
                      <span>Try a Saturday Gardens lunch</span>
                    </button>
                    <button type="button" className="df-link-button" onClick={onOpenLibrary}>
                      <span>Open Saved Plans</span>
                      <IconArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Budget-Conscious Ideas & Practical Cape Town Field Notes */}
          <aside className="df-journal-notes-col" aria-label="Planning guidance and budget starters">
            <div className="df-budget-starters-box">
              <div className="df-notes-header">
                <span className="df-section-eyebrow">Budget-Conscious Starters</span>
                <h3 className="df-notes-title">Thoughtful outings at clear ceilings</h3>
              </div>

              <div className="df-budget-starters-list">
                {BUDGET_CONSCIOUS_IDEAS.map((idea) => (
                  <button
                    key={idea.title}
                    type="button"
                    className="df-budget-starter-btn"
                    onClick={() => onUseSuggestion(idea.prompt)}
                  >
                    <div className="df-starter-top">
                      <span className="df-starter-ceiling">
                        <IconWallet size={12} />
                        {idea.ceiling}
                      </span>
                      <span className="df-starter-action">Load prompt →</span>
                    </div>
                    <span className="df-starter-title">{idea.title}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="df-field-notes-box">
              <span className="df-section-eyebrow">Field Notes · Cape Town</span>
              <div className="df-field-notes-list">
                {CAPE_TOWN_FIELD_NOTES.map((note) => (
                  <div key={note.kicker} className="df-field-note-item">
                    <span className="df-field-note-kicker">{note.kicker}</span>
                    <h4 className="df-field-note-title">{note.title}</h4>
                    <p className="df-field-note-body">{note.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
