import React, { useEffect, useRef, useState } from 'react';
import type { PlanRead } from '../types/planning';
import { listPlans, updatePlan, deletePlan } from '../api/planning';
import { removePlanFromSavedList } from '../utils/planLibraryState';
import { QUICK_INSPIRATION_CARDS, resolveEditorialMood } from '../utils/editorialMedia';
import {
  IconClock,
  IconArrowRight,
  IconPlus,
  IconMapPin,
  IconCheck,
  IconAlertCircle,
  IconMoreVertical,
  IconEdit,
  IconTrash,
  IconWallet,
} from './Icons';

interface PlanLibraryProps {
  onOpenPlan: (planId: string) => Promise<void>;
  onNewPlan: () => void;
  onStartWithPrompt?: (prompt: string) => void;
  onPlansCountChange?: (count: number) => void;
  onPlanDeleted?: (planId: string, remainingCount: number) => void;
}

export const PlanLibrary: React.FC<PlanLibraryProps> = ({
  onOpenPlan,
  onNewPlan,
  onStartWithPrompt,
  onPlansCountChange,
  onPlanDeleted,
}) => {
  const onPlansCountChangeRef = useRef(onPlansCountChange);
  useEffect(() => {
    onPlansCountChangeRef.current = onPlansCountChange;
  }, [onPlansCountChange]);
  const [plans, setPlans] = useState<PlanRead[]>([]);
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [activeMenuPlanId, setActiveMenuPlanId] = useState<string | null>(null);

  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [isSavingTitle, setIsSavingTitle] = useState(false);

  const [confirmDeletePlanId, setConfirmDeletePlanId] = useState<string | null>(null);
  const [isDeletingPlanId, setIsDeletingPlanId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listPlans()
      .then((data) => {
        if (cancelled) return;
        const safeList = Array.isArray(data)
          ? data.filter((p): p is PlanRead => Boolean(p && typeof p.id === 'string'))
          : [];
        const sorted = [...safeList].sort((a, b) => {
          const tA = new Date(b.created_at || '').getTime() || 0;
          const tB = new Date(a.created_at || '').getTime() || 0;
          return tA - tB;
        });
        setPlans(sorted);
        onPlansCountChangeRef.current?.(sorted.length);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load library plans:', err);
        setError('Could not load saved plans. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.library-card-actions-wrapper')) {
        setActiveMenuPlanId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMenuPlanId(null);
        if (confirmDeletePlanId) setConfirmDeletePlanId(null);
      }
    };
    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleDocumentClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [confirmDeletePlanId]);

  const handleOpen = async (planId: string) => {
    setOpeningId(planId);
    try {
      await onOpenPlan(planId);
    } catch (err) {
      console.error('Error opening plan:', err);
      setError('Could not open this plan.');
    } finally {
      setOpeningId(null);
    }
  };

  const handleStartRename = (plan: PlanRead) => {
    setActiveMenuPlanId(null);
    setConfirmDeletePlanId(null);
    setEditingPlanId(plan.id);
    setEditTitle(plan.title || plan.intention || '');
  };

  const handleCancelRename = () => {
    setEditingPlanId(null);
    setEditTitle('');
  };

  const handleSaveRename = async (planId: string) => {
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    setIsSavingTitle(true);
    setError(null);
    try {
      const updated = await updatePlan(planId, { title: trimmed });
      setPlans((prev) =>
        prev.map((p) => (p.id === planId ? { ...p, title: updated.title || trimmed } : p))
      );
      setEditingPlanId(null);
      setEditTitle('');
    } catch (err) {
      console.error('Failed to rename plan:', err);
      setError('Could not rename plan. Please try again.');
    } finally {
      setIsSavingTitle(false);
    }
  };

  const handleStartDelete = (planId: string) => {
    setActiveMenuPlanId(null);
    setEditingPlanId(null);
    setConfirmDeletePlanId(planId);
  };

  const handleCancelDelete = () => {
    setConfirmDeletePlanId(null);
  };

  const handleConfirmDelete = async (planId: string) => {
    setIsDeletingPlanId(planId);
    setError(null);
    try {
      await deletePlan(planId);
      const nextPlans = removePlanFromSavedList(plans, planId);
      setPlans(nextPlans);
      setConfirmDeletePlanId(null);
      onPlanDeleted?.(planId, nextPlans.length);
      onPlansCountChangeRef.current?.(nextPlans.length);
    } catch (err) {
      console.error('Failed to delete plan:', err);
      setError('Could not delete plan. Please try again.');
    } finally {
      setIsDeletingPlanId(null);
    }
  };

  const formatPlannedDateTime = (startTime?: string | null) => {
    if (!startTime) return 'Flexible timing';
    try {
      const dt = new Date(startTime);
      if (isNaN(dt.getTime())) return 'Flexible timing';
      return dt.toLocaleDateString('en-ZA', {
        timeZone: 'Africa/Johannesburg',
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Flexible timing';
    }
  };

  const calculateTotalCost = (plan: PlanRead) => {
    if (!plan.items || plan.items.length === 0) {
      const budget = plan.constraints?.find((c) => c.type === 'budget_max');
      if (budget?.numeric_value) return `Ceiling: R${Math.round(Number(budget.numeric_value)).toLocaleString('en-ZA')}`;
      return 'Flexible spend';
    }
    let total = 0;
    let hasKnown = false;
    for (const it of plan.items) {
      if (it.estimated_cost !== null && it.estimated_cost !== undefined) {
        total += Number(it.estimated_cost);
        hasKnown = true;
      }
    }
    if (!hasKnown) return 'Cost varies';
    if (total === 0) return 'Free entry';
    return `R${Math.round(total).toLocaleString('en-ZA')}`;
  };

  return (
    <div className="plan-library-stage df-library-page animate-fade-in">
      <div className="library-header-strip df-library-hero">
        <div className="library-title-group">
          <span className="df-section-eyebrow">Personal Outing Archive</span>
          <h1 className="library-headline df-library-title">
            Saved <em>Itineraries</em>
          </h1>
          <p className="library-lead df-library-lead">
            Every Cape Town day you have shaped and kept in this session—ready to reopen, adapt if plans shift, or
            take out onto the street.
          </p>
        </div>
        <button type="button" className="df-btn-primary-forest" onClick={onNewPlan}>
          <IconPlus size={15} />
          <span>Compose new outing</span>
        </button>
      </div>

      {error && (
        <div className="library-error-banner" role="alert">
          <IconAlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="library-loading-state df-library-loading">
          <span className="cta-spinner" />
          <p>Opening your outing archive…</p>
        </div>
      ) : plans.length === 0 ? (
        <div className="df-library-empty-spread">
          <div className="df-library-empty-visual">
            <img
              src="/images/editorial/cape-town-neighborhood-stroll.webp"
              alt="Sunlit historic Cape Town street corner beneath Table Mountain"
              width={720}
              height={460}
              loading="lazy"
              decoding="async"
              className="df-library-empty-img"
            />
            <span className="df-library-empty-caption">Cape Town · Waiting for your first saved chapter</span>
          </div>

          <div className="df-library-empty-content">
            <span className="df-section-eyebrow">Archive Empty</span>
            <h2 className="df-library-empty-heading">No saved itineraries yet.</h2>
            <p className="df-library-empty-copy">
              Describe an outing in plain words, review the chronological stops and travel corridors, and save it here
              for easy access whenever you head out.
            </p>

            <div className="df-library-empty-cta-row">
              <button type="button" className="df-btn-primary-forest" onClick={onNewPlan}>
                <span>Plan your first outing</span>
                <IconArrowRight size={16} />
              </button>
            </div>

            <div className="df-library-starter-prompts">
              <span className="df-starter-heading">Or begin from an editorial starting point:</span>
              <div className="df-library-starters-grid">
                {QUICK_INSPIRATION_CARDS.slice(0, 3).map((starter) => (
                  <button
                    key={starter.id}
                    type="button"
                    className="df-library-starter-chip"
                    onClick={() => {
                      if (onStartWithPrompt) {
                        onStartWithPrompt(starter.prompt);
                      } else {
                        onNewPlan();
                      }
                    }}
                  >
                    <span className="df-starter-chip-title">{starter.title}</span>
                    <span className="df-starter-chip-meta">{starter.meta}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="library-grid df-library-archive-grid">
          {plans.map((plan) => {
            const title = plan.title || plan.intention || 'Untitled outing';
            const dateStr = formatPlannedDateTime(plan.context?.start_time);
            const costStr = calculateTotalCost(plan);
            const stopCount = plan.items ? plan.items.length : 0;
            const location = plan.context?.location || 'Cape Town';
            const isOpening = openingId === plan.id;
            const isEditing = editingPlanId === plan.id;
            const isConfirmingDelete = confirmDeletePlanId === plan.id;
            const isDeleting = isDeletingPlanId === plan.id;

            const mood = resolveEditorialMood({
              text: `${title} ${plan.intention || ''} ${location}`,
              categories: plan.items?.map((i) => i.item_type) || [],
              timeWindow: plan.understanding?.time_window,
            });

            return (
              <article
                key={plan.id}
                className={`library-card df-archive-card tone-${mood.accentTone}${
                  isConfirmingDelete ? ' is-confirming-delete' : ''
                }`}
              >
                {/* Visual Editorial Cover */}
                <div className="df-archive-card-cover">
                  <img
                    src={mood.imageSrc}
                    alt={mood.imageAlt}
                    width={540}
                    height={300}
                    loading="lazy"
                    decoding="async"
                    className="df-archive-cover-img"
                  />
                  <div className="df-archive-cover-badges">
                    <span className="library-status-badge df-archive-status">
                      <IconCheck size={11} />
                      <span>{plan.status === 'ready' ? 'Ready' : 'Saved'}</span>
                    </span>
                    <span className="df-archive-mood-tag">{mood.caption}</span>
                  </div>
                </div>

                <div className="library-card-body df-archive-card-body">
                  <div className="library-card-top">
                    <span className="library-date-badge">
                      <IconClock size={12} />
                      <span>{dateStr}</span>
                    </span>

                    <div className="library-card-actions-wrapper">
                      <button
                        type="button"
                        className="btn-card-overflow"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuPlanId(activeMenuPlanId === plan.id ? null : plan.id);
                        }}
                        aria-label={`Options for ${title}`}
                        aria-haspopup="true"
                        aria-expanded={activeMenuPlanId === plan.id}
                        disabled={isOpening || isDeleting}
                      >
                        <IconMoreVertical size={16} />
                      </button>

                      {activeMenuPlanId === plan.id && (
                        <div className="card-overflow-menu" role="menu">
                          <button
                            type="button"
                            className="card-menu-item"
                            role="menuitem"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartRename(plan);
                            }}
                          >
                            <IconEdit size={13} />
                            <span>Rename</span>
                          </button>
                          <button
                            type="button"
                            className="card-menu-item is-danger"
                            role="menuitem"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartDelete(plan.id);
                            }}
                          >
                            <IconTrash size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <form
                      className="library-card-rename-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSaveRename(plan.id);
                      }}
                    >
                      <input
                        type="text"
                        className="library-rename-input"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        maxLength={255}
                        autoFocus
                        placeholder="Itinerary title"
                        disabled={isSavingTitle}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') handleCancelRename();
                        }}
                        aria-label="Rename itinerary title"
                      />
                      <div className="library-rename-actions">
                        <button
                          type="submit"
                          className="btn-rename-save"
                          disabled={isSavingTitle || !editTitle.trim()}
                        >
                          {isSavingTitle ? 'Saving…' : 'Save'}
                        </button>
                        <button
                          type="button"
                          className="btn-rename-cancel"
                          disabled={isSavingTitle}
                          onClick={handleCancelRename}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <h2 className="library-card-title df-archive-title">{title}</h2>
                  )}

                  {plan.intention && plan.intention !== title && !isEditing && (
                    <p className="df-archive-intention">“{plan.intention}”</p>
                  )}

                  {isConfirmingDelete && (
                    <div className="library-card-delete-prompt" role="alert">
                      <p className="delete-prompt-message">
                        <strong>Delete this saved itinerary?</strong> This cannot be undone.
                      </p>
                      <div className="delete-prompt-actions">
                        <button
                          type="button"
                          className="btn-delete-confirm"
                          onClick={() => handleConfirmDelete(plan.id)}
                          disabled={isDeleting}
                        >
                          {isDeleting ? 'Deleting…' : 'Delete'}
                        </button>
                        <button
                          type="button"
                          className="btn-delete-cancel"
                          disabled={isDeleting}
                          onClick={handleCancelDelete}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="library-card-meta df-archive-meta">
                    <span className="meta-pill">
                      <IconMapPin size={12} />
                      <span>{location}</span>
                    </span>
                    <span className="meta-dot">·</span>
                    <span className="meta-stops">
                      {stopCount} {stopCount === 1 ? 'stop' : 'stops'}
                    </span>
                    <span className="meta-dot">·</span>
                    <span className="meta-cost">
                      <IconWallet size={12} /> {costStr}
                    </span>
                  </div>
                </div>

                <div className="library-card-footer df-archive-footer">
                  <button
                    type="button"
                    className="btn-open-plan df-btn-open-itinerary"
                    onClick={() => handleOpen(plan.id)}
                    disabled={isOpening || isDeleting || isConfirmingDelete}
                  >
                    <span>{isOpening ? 'Opening itinerary…' : 'Open itinerary'}</span>
                    <IconArrowRight size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
