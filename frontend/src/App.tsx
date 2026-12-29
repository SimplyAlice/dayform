import React, { useState, useRef, useCallback, useEffect } from 'react';
import { StageFrame } from './components/StageFrame';
import type { StageNumber } from './utils/stages';
import { Navigation } from './components/Navigation';
import type { AppViewMode } from './components/Navigation';
import { IntentInput } from './components/IntentInput';
import type { IntentInputHandle, IntentSubmitRouteMeta } from './components/IntentInput';
import { LandingStory } from './components/LandingStory';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { ProposedPlan } from './components/ProposedPlan';
import type { PlanItemCandidateSelection, PlanConfirmMeta } from './components/ProposedPlan';
import { PlanSummary } from './components/PlanSummary';
import { PlanLibrary } from './components/PlanLibrary';
import { HomeJournalSection } from './components/HomeJournalSection';
import { HomeDiscoveryGateway } from './components/HomeDiscoveryGateway';
import { DiscoveryExperience } from './components/DiscoveryExperience';
import { Footer } from './components/Footer';
import {
  createPlanFromIntent,
  getPlan,
  listPlans,
  getPlanRecommendations,
  addOptionToPlan,
  proposePlanAdaptation,
  applyPlanAdaptation,
  updatePlan,
} from './api/planning';
import type { CreatePlanFromIntentOptions } from './api/planning';
import { toUserFriendlyErrorMessage, warmupBackendSession } from './api/client';
import {
  buildProposedItinerary,
  getCategoryIcon,
  buildItemSubtitle,
  parseCandidateCost,
  formatCapeTownClock,
  toCapeTownIsoTimestamp,
} from './utils/itineraryBuilder';
import type { ProposedItinerary, ProposedItineraryItem } from './utils/itineraryBuilder';
import {
  clearPersistedWorkspaceState,
  loadPersistedWorkspaceState,
  savePersistedWorkspaceState,
} from './utils/persistedState';
import {
  deleteSavedPlanStopSnapshots,
  saveSavedPlanStopSnapshots,
} from './utils/savedStopMetadata';
import {
  createLatestRequestTracker,
  removePlanFromSavedList,
  shouldClearActivePlanAfterDeletion,
} from './utils/planLibraryState';
import type {
  DecisionCandidateRead,
  InformationCategory,
  PlanRead,
  PlanAdaptationRead,
  SelectOptionRequest,
} from './types/planning';
import {
  IconAlertCircle,
  IconX,
  IconArrowLeft,
  IconArrowRight,
  IconMapPin,
  IconNavigation,
  IconPlus,
} from './components/Icons';
// The Dayform visual system layers on top of the original stylesheet: the
// shared language first, then the M18 surfaces that use it.
import './styles.css';
import './styles/dayform.css';
import './styles/surfaces.css';
import './styles/cinematic.css';
import './styles/scenes.css';
import './styles/execution.css';
import './styles/art-of-going-out.css';
import './styles/discovery-experience.css';

export const App: React.FC = () => {
  const [initialWorkspace] = useState(() => loadPersistedWorkspaceState());
  const [currentPlan, setCurrentPlan] = useState<PlanRead | null>(() => initialWorkspace?.currentPlan ?? null);
  const [candidates, setCandidates] = useState<DecisionCandidateRead[]>(() => initialWorkspace?.candidates ?? []);
  const [proposedItinerary, setProposedItinerary] = useState<ProposedItinerary | null>(
    () => initialWorkspace?.proposedItinerary ?? null
  );
  const [isConfirmed, setIsConfirmed] = useState<boolean>(() => initialWorkspace?.isConfirmed ?? false);
  const [submittedIntent, setSubmittedIntent] = useState<string>(() => initialWorkspace?.submittedIntent ?? '');
  const [lastIntentRequest, setLastIntentRequest] = useState<{
    intent: string;
    origin?: string;
    destinationArea?: string | null;
    startTime?: string;
    transportPreference?: string;
    options?: CreatePlanFromIntentOptions;
  } | null>(null);
  const [discoverySeedCollectionId, setDiscoverySeedCollectionId] = useState<string | null>(null);

  const [savedPlans, setSavedPlans] = useState<PlanRead[]>([]);
  const [isLoadingSavedPlans, setIsLoadingSavedPlans] = useState<boolean>(true);
  const savedPlansTrackerRef = useRef(createLatestRequestTracker());
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    const tracker = savedPlansTrackerRef.current;
    return () => {
      isMountedRef.current = false;
      tracker.invalidate();
    };
  }, []);

  const refreshSavedPlans = useCallback(async () => {
    const requestSeq = savedPlansTrackerRef.current.next();
    try {
      const data = await listPlans();
      if (!isMountedRef.current || !savedPlansTrackerRef.current.isLatest(requestSeq)) {
        return;
      }
      const safeList = Array.isArray(data)
        ? data.filter((p): p is PlanRead => Boolean(p && typeof p.id === 'string'))
        : [];
      const sorted = [...safeList].sort((a, b) => {
        const tA = new Date(b.created_at || '').getTime() || 0;
        const tB = new Date(a.created_at || '').getTime() || 0;
        return tA - tB;
      });
      setSavedPlans(sorted);
    } catch {
      // Non-blocking on home screen if backend is warming up
    } finally {
      if (isMountedRef.current && savedPlansTrackerRef.current.isLatest(requestSeq)) {
        setIsLoadingSavedPlans(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    void warmupBackendSession().finally(() => {
      if (active) {
        void refreshSavedPlans();
      }
    });
    return () => {
      active = false;
    };
  }, [refreshSavedPlans]);

  const [viewMode, setViewMode] = useState<AppViewMode>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname === '/discover') return 'discover';
      if (window.location.pathname === '/library') return 'library';
      if (window.location.pathname === '/workspace') {
        if (initialWorkspace?.currentPlan) {
          return 'workspace';
        }
        try {
          window.history.replaceState(null, '', '/');
        } catch {
          // Ignore History API errors in restricted environments
        }
        return 'landing';
      }
    }
    return 'landing';
  });

  const handleSwitchView = useCallback((mode: AppViewMode) => {
    setViewMode(mode);
    const targetPath =
      mode === 'discover'
        ? '/discover'
        : mode === 'library'
          ? '/library'
          : mode === 'workspace'
            ? '/workspace'
            : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/discover') {
        setViewMode('discover');
      } else if (path === '/library') {
        setViewMode('library');
      } else if (path === '/workspace') {
        if (currentPlan) {
          setViewMode('workspace');
        } else {
          try {
            window.history.replaceState(null, '', '/');
          } catch {
            // Ignore History API errors
          }
          setViewMode('landing');
        }
      } else {
        setViewMode('landing');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentPlan]);

  useEffect(() => {
    if (currentPlan && submittedIntent && (isConfirmed || proposedItinerary)) {
      savePersistedWorkspaceState({
        submittedIntent,
        isConfirmed,
        currentPlan,
        candidates,
        proposedItinerary,
      });
    }
  }, [currentPlan, candidates, proposedItinerary, isConfirmed, submittedIntent]);

  const [isAdaptationReview, setIsAdaptationReview] = useState(false);
  const [proposedAdaptation, setProposedAdaptation] = useState<PlanAdaptationRead | null>(null);
  const [lastTweakText, setLastTweakText] = useState('');
  const [lastDraftProposedItems, setLastDraftProposedItems] = useState<SelectOptionRequest[] | undefined>(undefined);
  const [previousItinerary, setPreviousItinerary] = useState<ProposedItinerary | null>(null);

  const [isPlanning, setIsPlanning] = useState(false);
  const [planningStartedAt, setPlanningStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!isPlanning) return;
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlanning]);

  const planningElapsedSeconds =
    isPlanning && planningStartedAt ? Math.floor((now - planningStartedAt) / 1000) : 0;

  const startPlanning = useCallback(() => {
    const current = Date.now();
    setPlanningStartedAt(current);
    setNow(current);
    setIsPlanning(true);
  }, []);

  const stopPlanning = useCallback(() => {
    setIsPlanning(false);
    setPlanningStartedAt(null);
  }, []);

  const [isSaving, setIsSaving] = useState(false);
  const [isTweaking, setIsTweaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const intentInputRef = useRef<IntentInputHandle>(null);
  // The story advances to a named scene rather than to a container, because a
  // container now holds three of them and the reader should be taken to the
  // one that has just been earned.
  const moveToScene = useCallback((stage: StageNumber, delay = 120) => {
    const selector = `.df-scene[data-stage="${String(stage).padStart(2, '0')}"]`;

    const go = () => {
      const scene = document.querySelector(selector);
      if (scene) scene.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // The scene is usually not in the document yet when a plan resolves, so
    // wait for it rather than scrolling to nothing. Bounded, and it gives up
    // rather than polling forever.
    let attempts = 0;
    const waitForScene = () => {
      if (document.querySelector(selector)) {
        go();
        // A scene that has only just mounted is still growing: the traces and
        // ledgers above it stagger in, which moves the target down the page
        // after we have already scrolled to it. Land again once it has settled,
        // so the payoff is what the reader is actually looking at.
        setTimeout(go, 900);
        return;
      }
      if (attempts < 80) {
        attempts += 1;
        setTimeout(waitForScene, 50);
      }
    };

    setTimeout(waitForScene, delay);
  }, []);

  // Flow Step 1: User submits an intention (with optional origin, startTime, transportPreference)
  const handleIntentSubmit = async (
    intent: string,
    origin?: string,
    startTime?: string,
    transportPreference?: string,
    options?: CreatePlanFromIntentOptions,
    routeMeta?: IntentSubmitRouteMeta
  ) => {
    startPlanning();
    setErrorMessage(null);
    setCurrentPlan(null);
    setIsConfirmed(false);
    setProposedItinerary(null);
    setSubmittedIntent(intent);
    setLastIntentRequest({
      intent,
      origin,
      destinationArea: routeMeta?.destinationArea ?? null,
      startTime,
      transportPreference,
      options,
    });
    clearPersistedWorkspaceState();
    handleSwitchView('workspace');

    // Scroll cleanly to the workspace view
    window.scrollTo({ top: 0, behavior: 'smooth' });

    let createdPlan: PlanRead | null = null;
    try {
      // 1. Create plan aggregate from intent (POST /api/v1/planning/requests)
      createdPlan = await createPlanFromIntent(intent, origin, startTime, transportPreference, options);
      setCurrentPlan(createdPlan);

      // 2. Fetch tailored recommendations (GET /api/v1/planning/plans/{id}/recommendations)
      const recsResponse = await getPlanRecommendations(createdPlan.id);
      const allRecs = recsResponse.candidates || [];

      // 3. Extract budget ceiling from constraints if present
      const budgetConstraint = createdPlan.constraints?.find((c) => c.type === 'budget_max');
      const budgetMax = budgetConstraint?.numeric_value
        ? parseFloat(String(budgetConstraint.numeric_value))
        : null;

      const groupSize = createdPlan.context?.group_size || 1;

      // 4. Assemble coherent proposed itinerary ("Here's what I'd do")
      const proposal = buildProposedItinerary(
        allRecs,
        budgetMax,
        intent,
        groupSize,
        createdPlan.understanding,
        recsResponse.trade_off_summary
      );

      setCandidates(allRecs);
      setProposedItinerary(proposal);

      // The itinerary is the payoff, so that is where the reader arrives.
      moveToScene(4, 150);
    } catch (err: unknown) {
      console.error('Planning error:', err);
      if (!createdPlan) {
        setCurrentPlan(null);
      }
      setProposedItinerary(null);
      const rawMsg = err instanceof Error ? err.message : '';
      setErrorMessage(toUserFriendlyErrorMessage(rawMsg));
    } finally {
      stopPlanning();
    }
  };

  // Recoverable retry when Step 1 or Step 2 of plan creation fails
  const handleRetryPlanning = async () => {
    if (currentPlan && !proposedItinerary) {
      startPlanning();
      setErrorMessage(null);
      try {
        const recsResponse = await getPlanRecommendations(currentPlan.id);
        const allRecs = recsResponse.candidates || [];
        const budgetConstraint = currentPlan.constraints?.find((c) => c.type === 'budget_max');
        const budgetMax = budgetConstraint?.numeric_value
          ? parseFloat(String(budgetConstraint.numeric_value))
          : null;
        const groupSize = currentPlan.context?.group_size || 1;
        const proposal = buildProposedItinerary(
          allRecs,
          budgetMax,
          submittedIntent || currentPlan.intention,
          groupSize,
          currentPlan.understanding,
          recsResponse.trade_off_summary
        );
        setCandidates(allRecs);
        setProposedItinerary(proposal);
        moveToScene(4, 150);
      } catch (err: unknown) {
        console.error('Retry recommendations error:', err);
        const rawMsg = err instanceof Error ? err.message : '';
        setErrorMessage(toUserFriendlyErrorMessage(rawMsg));
      } finally {
        stopPlanning();
      }
      return;
    }

    if (lastIntentRequest) {
      await handleIntentSubmit(
        lastIntentRequest.intent,
        lastIntentRequest.origin,
        lastIntentRequest.startTime,
        lastIntentRequest.transportPreference,
        lastIntentRequest.options,
        {
          rawIntent: lastIntentRequest.intent,
          destinationArea: lastIntentRequest.destinationArea,
        }
      );
      return;
    }

    if (submittedIntent) {
      await handleIntentSubmit(submittedIntent);
      return;
    }

    handleStartNew();
  };

  // Conversational Plan Modification & Adaptive Planning ("Tweak this plan")
  const handleTweakPlan = async (tweakText: string) => {
    if (!currentPlan) return;
    setIsTweaking(true);
    setErrorMessage(null);

    try {
      const baseDateOrIso = currentPlan.context?.start_time || new Date();
      const draftItems: SelectOptionRequest[] | undefined =
        (!currentPlan.items || currentPlan.items.length === 0) && proposedItinerary?.items?.length
          ? proposedItinerary.items.map((item, idx) => ({
              option_id: item.candidate.option_id,
              option_type: item.candidate.option_type,
              position: idx,
              start_time: toCapeTownIsoTimestamp(baseDateOrIso, item.startTime),
              end_time: toCapeTownIsoTimestamp(baseDateOrIso, item.endTime),
            }))
          : undefined;

      // 1. Propose adaptation with minimal change and diffs
      const adaptation = await proposePlanAdaptation(currentPlan.id, tweakText, draftItems);
      setProposedAdaptation(adaptation);
      setLastTweakText(tweakText);
      setLastDraftProposedItems(draftItems);
      setPreviousItinerary(proposedItinerary);

      // 2. Fetch fresh candidates in case new category/location options are needed
      const recsResponse = await getPlanRecommendations(currentPlan.id);
      const allRecs = recsResponse.candidates || [];
      setCandidates(allRecs);

      // 3. Assemble adapted proposed itinerary from diffs
      const adaptedItems: ProposedItineraryItem[] = [];
      const removedItems: Array<{ name: string; reason: string }> = [];

      for (const diff of adaptation.diffs) {
        if (diff.action === 'removed') {
          removedItems.push({
            name: diff.original_name || 'Stop',
            reason: diff.reason,
          });
          continue;
        }

        const candidateName = diff.new_name || diff.original_name || 'Stop';
        const candidateCategory: InformationCategory = (diff.item_type === 'food' ? 'food' : 'culture');
        const matchingCand: DecisionCandidateRead = allRecs.find(
          (c) => c.option_id === diff.candidate_option_id || c.name.toLowerCase() === candidateName.toLowerCase()
        ) || {
          option_id: diff.candidate_option_id || diff.original_item_id || 'opt-' + Math.random(),
          option_type: 'place' as const,
          name: candidateName,
          is_eligible: true,
          score: 90,
          reasons: [],
          category: candidateCategory,
          cost: diff.new_cost !== undefined && diff.new_cost !== null ? String(diff.new_cost) : null,
          duration_minutes: 60,
          location: diff.location || null,
          source: 'fixture',
        };

        const itemStart = formatCapeTownClock(diff.new_start_time) ?? undefined;
        const itemEnd = formatCapeTownClock(diff.new_end_time) ?? undefined;

        adaptedItems.push({
          candidate: matchingCand,
          icon: getCategoryIcon(matchingCand.category),
          subtitle: buildItemSubtitle(matchingCand),
          costNumber: parseCandidateCost(diff.new_cost ?? matchingCand.cost),
          rationale: [diff.reason],
          startTime: itemStart,
          endTime: itemEnd,
          action: diff.action,
          changeReason: diff.reason,
          originalName: diff.original_name || undefined,
        });
      }

      const budgetConstraint = currentPlan.constraints?.find((c) => c.type === 'budget_max');
      const existingBudgetMax = budgetConstraint?.numeric_value
        ? parseFloat(String(budgetConstraint.numeric_value))
        : null;
      const effectiveBudgetMax =
        adaptation.updated_budget_max !== undefined && adaptation.updated_budget_max !== null
          ? parseFloat(String(adaptation.updated_budget_max))
          : existingBudgetMax;
      const adaptedTotal = parseFloat(String(adaptation.new_total_cost || 0));

      const adaptedProposal: ProposedItinerary = {
        items: adaptedItems,
        alternatives: allRecs.filter((c) => !adaptedItems.some((ai) => ai.candidate.name.toLowerCase() === c.name.toLowerCase())),
        estimatedTotal: adaptedTotal,
        remainingBudget: effectiveBudgetMax !== null ? effectiveBudgetMax - adaptedTotal : null,
        isOverBudget: effectiveBudgetMax !== null ? adaptedTotal > effectiveBudgetMax : false,
        narrativeSubheading: adaptation.narrative_summary,
        adaptationSummary: adaptation.narrative_summary,
        isAdaptationProposal: true,
        removedItems,
        attribution: proposedItinerary?.attribution,
        freshness: proposedItinerary?.freshness,
      };

      setProposedItinerary(adaptedProposal);
      setIsAdaptationReview(true);
      setIsConfirmed(false);

      moveToScene(4, 100);
    } catch (err: unknown) {
      console.error('Error adapting plan:', err);
      const rawMsg = err instanceof Error ? err.message : '';
      setErrorMessage(toUserFriendlyErrorMessage(rawMsg));
    } finally {
      setIsTweaking(false);
    }
  };

  // Flow: User accepts the proposed adaptation
  const handleAcceptAdaptation = async () => {
    if (!currentPlan || !lastTweakText) return;
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const updatedPlan = await applyPlanAdaptation(
        currentPlan.id,
        lastTweakText,
        lastDraftProposedItems
      );
      setCurrentPlan(updatedPlan);
      setIsAdaptationReview(false);
      setProposedAdaptation(null);
      setLastDraftProposedItems(undefined);
      setIsConfirmed(true);
      moveToScene(6, 100);
    } catch (err: unknown) {
      console.error('Error applying adaptation:', err);
      const rawMsg = err instanceof Error ? err.message : '';
      setErrorMessage(toUserFriendlyErrorMessage(rawMsg));
    } finally {
      setIsSaving(false);
    }
  };

  // Flow: User keeps existing plan (rejects adaptation proposal)
  const handleRejectAdaptation = () => {
    if (previousItinerary) {
      setProposedItinerary(previousItinerary);
    }
    setIsAdaptationReview(false);
    setProposedAdaptation(null);
    setLastDraftProposedItems(undefined);
    if (currentPlan && currentPlan.items.length > 0) {
      setIsConfirmed(true);
    }
  };

  // Flow Step 2: User confirms the proposed itinerary ("Looks good")
  const handleConfirmPlan = async (
    selectedCandidates: DecisionCandidateRead[],
    scheduledItems?: PlanItemCandidateSelection[],
    meta?: PlanConfirmMeta,
    customTitle?: string
  ) => {
    if (!currentPlan) return;

    setIsSaving(true);
    setErrorMessage(null);

    try {
      if (customTitle && customTitle.trim() && customTitle.trim() !== currentPlan.title) {
        try {
          await updatePlan(currentPlan.id, {
            title: customTitle.trim(),
          });
        } catch (titleErr) {
          console.warn('Failed to persist custom title:', titleErr);
        }
      }

      if (meta?.origin || meta?.transportPreference) {
        try {
          await updatePlan(currentPlan.id, {
            context: {
              origin: meta.origin || undefined,
              transport_mode: meta.transportPreference || undefined,
            },
          });
        } catch (ctxErr) {
          console.warn('Failed to persist origin/transport preference to plan context:', ctxErr);
        }
      }
      if (scheduledItems && scheduledItems.length > 0) {
        for (const item of scheduledItems) {
          await addOptionToPlan(
            currentPlan.id,
            item.candidate,
            item.position,
            item.startTime,
            item.endTime
          );
        }
      } else {
        // Persist each selected candidate to the authoritative backend plan
        for (const candidate of selectedCandidates) {
          await addOptionToPlan(currentPlan.id, candidate);
        }
      }

      // Refresh plan from database (GET /api/v1/planning/plans/{plan_id})
      const refreshed = await getPlan(currentPlan.id);
      const confirmedCandidates =
        scheduledItems && scheduledItems.length > 0
          ? scheduledItems.map((si) => si.candidate)
          : selectedCandidates;
      saveSavedPlanStopSnapshots(refreshed.id, confirmedCandidates);
      setCurrentPlan(refreshed);
      setIsConfirmed(true);
      void refreshSavedPlans();

      // The saved day is the last scene; go there rather than to the top.
      moveToScene(6, 100);
    } catch (err: unknown) {
      console.error('Error confirming plan:', err);
      const rawMsg = err instanceof Error ? err.message : '';
      setErrorMessage(toUserFriendlyErrorMessage(rawMsg));
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenSavedPlan = async (planId: string) => {
    startPlanning();
    setErrorMessage(null);
    try {
      const plan = await getPlan(planId);
      setCurrentPlan(plan);
      setSubmittedIntent(plan.intention || plan.title || 'Saved plan');

      const recsResponse = await getPlanRecommendations(plan.id);
      const allRecs = recsResponse.candidates || [];
      setCandidates(allRecs);

      const budgetConstraint = plan.constraints?.find((c) => c.type === 'budget_max');
      const budgetMax = budgetConstraint?.numeric_value
        ? parseFloat(String(budgetConstraint.numeric_value))
        : null;
      const groupSize = plan.context?.group_size || 1;

      const proposal = buildProposedItinerary(
        allRecs,
        budgetMax,
        plan.intention,
        groupSize,
        plan.understanding,
        recsResponse.trade_off_summary
      );
      setProposedItinerary(proposal);

      if (plan.items && plan.items.length > 0) {
        setIsConfirmed(true);
      } else {
        setIsConfirmed(false);
      }

      handleSwitchView('workspace');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Failed to open saved plan:', err);
      setErrorMessage('Could not open the selected plan.');
    } finally {
      stopPlanning();
    }
  };

  const handleStartNew = () => {
    clearPersistedWorkspaceState();
    setCurrentPlan(null);
    setProposedItinerary(null);
    setCandidates([]);
    setIsConfirmed(false);
    setIsAdaptationReview(false);
    setProposedAdaptation(null);
    setLastDraftProposedItems(undefined);
    setErrorMessage(null);
    setSubmittedIntent('');
    setLastIntentRequest(null);
    handleSwitchView('landing');
    intentInputRef.current?.reset?.();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFocusHeroInput = () => {
    if (viewMode !== 'landing') {
      handleSwitchView('landing');
      setTimeout(() => {
        intentInputRef.current?.focus();
      }, 100);
    } else {
      intentInputRef.current?.focus();
    }
  };

  const budgetConstraint = currentPlan?.constraints?.find((c) => c.type === 'budget_max');
  const budgetMax = budgetConstraint?.numeric_value
    ? parseFloat(String(budgetConstraint.numeric_value))
    : null;
  const effectiveReviewBudgetMax =
    isAdaptationReview &&
    proposedAdaptation?.updated_budget_max !== undefined &&
    proposedAdaptation?.updated_budget_max !== null
      ? parseFloat(String(proposedAdaptation.updated_budget_max))
      : budgetMax;
  const effectiveReviewPlan =
    currentPlan && isAdaptationReview && proposedAdaptation?.updated_location && currentPlan.context
      ? {
          ...currentPlan,
          context: {
            ...currentPlan.context,
            location: proposedAdaptation.updated_location,
          },
        }
      : currentPlan;

  const savedPlansCountRef = useRef(savedPlans.length);
  useEffect(() => {
    savedPlansCountRef.current = savedPlans.length;
  }, [savedPlans.length]);

  const handleLibraryCountChange = useCallback(
    (count: number) => {
      if (count !== savedPlansCountRef.current) {
        void refreshSavedPlans();
      }
    },
    [refreshSavedPlans]
  );

  const handleSavedPlanDeleted = useCallback(
    (deletedPlanId: string) => {
      // Invalidate any pre-delete in-flight listPlans() response so it cannot
      // overwrite the decremented badge count with stale data.
      savedPlansTrackerRef.current.invalidate();
      setSavedPlans((prev) => {
        const next = removePlanFromSavedList(prev, deletedPlanId);
        savedPlansCountRef.current = next.length;
        return next;
      });
      deleteSavedPlanStopSnapshots(deletedPlanId);
      if (shouldClearActivePlanAfterDeletion(currentPlan?.id, deletedPlanId)) {
        clearPersistedWorkspaceState();
        setCurrentPlan(null);
        setProposedItinerary(null);
        setCandidates([]);
        setIsConfirmed(false);
        setIsAdaptationReview(false);
        setProposedAdaptation(null);
        setLastDraftProposedItems(undefined);
        setSubmittedIntent('');
      }
      void refreshSavedPlans();
    },
    [currentPlan?.id, refreshSavedPlans]
  );

  const handleLoadSuggestionIntoComposer = useCallback(
    (promptText: string) => {
      if (viewMode !== 'landing') {
        handleSwitchView('landing');
        setTimeout(() => {
          intentInputRef.current?.setIntent(promptText);
        }, 120);
      } else {
        intentInputRef.current?.setIntent(promptText);
      }
    },
    [viewMode, handleSwitchView]
  );

  const handleOpenDiscovery = useCallback(
    (options?: { collectionId?: string }) => {
      setDiscoverySeedCollectionId(options?.collectionId ?? null);
      handleSwitchView('discover');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleSwitchView]
  );

  const handleStartPlanFromDiscovery = useCallback(
    (options: { prompt: string; destinationArea?: string; advanceToLocations?: boolean }) => {
      const applyBrief = () => {
        if (!options.prompt) {
          intentInputRef.current?.focus();
          return;
        }
        if (intentInputRef.current?.setBrief) {
          intentInputRef.current.setBrief({
            intent: options.prompt,
            destinationArea: options.destinationArea,
            openDecisionStep: options.advanceToLocations,
          });
        } else {
          intentInputRef.current?.setIntent(options.prompt);
        }
      };

      if (viewMode !== 'landing') {
        handleSwitchView('landing');
        setTimeout(applyBrief, 120);
      } else {
        applyBrief();
      }
    },
    [viewMode, handleSwitchView]
  );

  const activeOriginLabel =
    currentPlan?.understanding?.origin ||
    currentPlan?.context?.origin ||
    lastIntentRequest?.origin ||
    null;
  const activeDestinationLabel =
    (currentPlan?.understanding && !currentPlan.understanding.location_is_inferred
      ? currentPlan.understanding.location
      : null) ||
    currentPlan?.context?.location ||
    lastIntentRequest?.destinationArea ||
    null;

  const hasActivePlan = Boolean(currentPlan || isPlanning);

  return (
    <div className={`product-canvas ${viewMode === 'workspace' ? 'workspace-canvas' : ''}`}>
      {/* Top Editorial Navigation */}
      <Navigation
        hasActivePlan={hasActivePlan}
        isPlanning={isPlanning}
        onNewPlan={handleStartNew}
        onFocusInput={handleFocusHeroInput}
        viewMode={viewMode}
        onSwitchView={(mode) => {
          handleSwitchView(mode);
          if (mode === 'landing') {
            void refreshSavedPlans();
          }
        }}
        savedPlansCount={savedPlans.length}
      />

      {/* Main Experience Flow */}
      <main className="product-main">
        {/* Error Notification Toast */}
        {errorMessage && (
          <div className="editorial-error-toast" role="alert">
            <div className="error-toast-content">
              <IconAlertCircle size={18} className="error-toast-icon" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              className="error-toast-close"
              onClick={() => setErrorMessage(null)}
              aria-label="Dismiss error"
            >
              <IconX size={15} />
            </button>
          </div>
        )}

        {/* =========================================================================
            VIEW MODE 1: CINEMATIC LANDING EXPERIENCE
            ========================================================================= */}
        {viewMode === 'landing' && (
          <div className="landing-view-container">
            {/* Active Plan Resumption Banner (if user navigated to overview while a plan is active) */}
            {hasActivePlan && (
              <div className="landing-banner-wrap">
                <div className="active-plan-banner" onClick={() => handleSwitchView('workspace')}>
                  <div className="active-plan-banner-text">
                    <span className="live-status-dot" />
                    <span>You have an active plan in progress: <strong>“{submittedIntent}”</strong></span>
                  </div>
                  <button type="button" className="active-plan-banner-btn">
                    <span>Resume plan</span>
                    <span className="banner-arrow">→</span>
                  </button>
                </div>
              </div>
            )}

            {/* Cinematic Hero, Planning Composer & Quick Inspiration Gallery */}
            <IntentInput
              ref={intentInputRef}
              onSubmit={handleIntentSubmit}
              isLoading={isPlanning}
              onOpenDiscovery={() => handleOpenDiscovery()}
            />

            {/* Cape Town Discovery Gateway (85 Curated Places & 14 Collections) */}
            <HomeDiscoveryGateway
              onOpenDiscovery={handleOpenDiscovery}
              onPlanAroundDestination={(dest) =>
                handleStartPlanFromDiscovery({
                  prompt: dest.suggestedPlanPrompt,
                  destinationArea: dest.plannerAreaToken,
                  advanceToLocations: true,
                })
              }
            />

            {/* Real-Data Outing Journal & Cape Town Field Notes */}
            <HomeJournalSection
              savedPlans={savedPlans}
              isLoadingPlans={isLoadingSavedPlans}
              hasActivePlan={hasActivePlan}
              activeIntent={submittedIntent}
              onResumeActivePlan={() => handleSwitchView('workspace')}
              onOpenSavedPlan={handleOpenSavedPlan}
              onOpenLibrary={() => handleSwitchView('library')}
              onUseSuggestion={handleLoadSuggestionIntoComposer}
            />

            {/* Editorial Planning Ritual (6 Movements) */}
            <LandingStory onStartPlanning={handleFocusHeroInput} />

            {/* Editorial Craft & Reliability Showcase */}
            <CapabilitiesSection onStartPlanning={handleFocusHeroInput} />
          </div>
        )}

        {/* =========================================================================
            VIEW MODE 1B: IMMERSIVE CAPE TOWN DISCOVERY FIELD GUIDE
            ========================================================================= */}
        {viewMode === 'discover' && (
          <DiscoveryExperience
            key={discoverySeedCollectionId || 'all-discovery'}
            initialCollectionId={discoverySeedCollectionId}
            onStartPlanWithBrief={handleStartPlanFromDiscovery}
            hasActivePlan={hasActivePlan}
            onResumeActivePlan={() => {
              handleSwitchView('workspace');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onWeaveIntoActivePlan={
              currentPlan
                ? (dest) => {
                    handleSwitchView('workspace');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    void handleTweakPlan(`Include ${dest.name} in ${dest.plannerAreaToken}`);
                  }
                : undefined
            }
          />
        )}

        {/* =========================================================================
            VIEW MODE 2: FOCUSED PLANNING WORKSPACE
            ========================================================================= */}
        {viewMode === 'workspace' && (
          <div className="workspace-view-container animate-fade-in">
            {/* The intention stays on screen for the whole workspace, because
                every scene below is an answer to it. It is held at the meta
                scale so it informs without competing. */}
            <div className="workspace-top-bar df-workspace-margin">
              <button
                type="button"
                className="workspace-back-btn"
                onClick={() => handleSwitchView('landing')}
                title="Back to the beginning"
              >
                <IconArrowLeft size={15} />
                <span>Back</span>
              </button>

              <div className="workspace-intent-cluster">
                <p className="workspace-intent-display">
                  <span className="intent-display-text" title={submittedIntent}>
                    “{submittedIntent}”
                  </span>
                </p>
                {(activeOriginLabel || activeDestinationLabel) && (
                  <div className="workspace-route-badges" aria-label="Planned route">
                    {activeOriginLabel && (
                      <span className="workspace-route-pill is-origin">
                        <IconNavigation size={11} />
                        <span>From {activeOriginLabel}</span>
                      </span>
                    )}
                    {activeOriginLabel && activeDestinationLabel && (
                      <IconArrowRight size={11} className="workspace-route-arrow" />
                    )}
                    {activeDestinationLabel && (
                      <span className="workspace-route-pill is-destination">
                        <IconMapPin size={11} />
                        <span>To {activeDestinationLabel}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="workspace-new-plan-btn"
                onClick={handleStartNew}
                title="Start a new plan from scratch"
              >
                <IconPlus size={14} />
                <span>New plan</span>
              </button>
            </div>

            {/* Assembling / Thinking State (Phase 9) */}
            {/* Scene 03, while it is happening. The steps named here are the
                ones the engine is genuinely running, in the order it runs them,
                so this is a caption on real work rather than a reassuring
                animation. Nothing is claimed that is not about to be shown. */}
            {isPlanning && (() => {
              let planningTitle = 'One moment.';
              let planningLede =
                'Reading what you actually meant, then checking it against what is really open, really there, and really within reach.';

              if (planningElapsedSeconds >= 20) {
                planningTitle = 'Dayform is taking a little longer than usual.';
                planningLede =
                  'The service is assembling verified places and routes from scratch. Hang tight…';
              } else if (planningElapsedSeconds >= 4) {
                planningTitle = 'Waking Dayform up.';
                planningLede =
                  'This can take a little longer the first time after being idle. Checking what is really open, really there, and really within reach.';
              }

              return (
                <StageFrame
                  stage={3}
                  className="df-thinking-scene"
                  title={planningTitle}
                  lede={planningLede}
                >
                  <ol className="df-thinking-steps">
                    {[
                      { n: '01', t: 'Reading the intention', d: 'Pulling out the time, the place, the people, the money and the mood.' },
                      { n: '02', t: 'Finding real places', d: 'Searching what is genuinely nearby and genuinely open.' },
                      { n: '03', t: 'Checking them against you', d: 'Hours, area, budget and what you asked for, one by one.' },
                      { n: '04', t: 'Putting them in order', d: 'Working out the travel between each one, then building the day around it.' },
                    ].map((step) => (
                      <li key={step.n} className="df-thinking-step">
                        <span className="df-thinking-step-n">{step.n}</span>
                        <span className="df-thinking-step-body">
                          <span className="df-thinking-step-t">{step.t}</span>
                          <span className="df-thinking-step-d">{step.d}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </StageFrame>
              );
            })()}

            {/* Error Recovery State in Workspace (Phase 9) */}
            {!isPlanning && errorMessage && (!currentPlan || (!proposedItinerary && !isConfirmed)) && (
              <div className="workspace-error-state animate-fade-in">
                <div className="error-icon-box">
                  <IconAlertCircle size={28} />
                </div>
                <h3 className="error-title">Couldn’t give shape to this plan</h3>
                <p className="error-subtitle">{errorMessage}</p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  {(currentPlan || submittedIntent || lastIntentRequest) && (
                    <button
                      type="button"
                      className="btn-editorial-primary"
                      onClick={handleRetryPlanning}
                    >
                      <span>Try again</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className={
                      currentPlan || submittedIntent || lastIntentRequest
                        ? 'btn-editorial-secondary'
                        : 'btn-editorial-primary'
                    }
                    onClick={handleStartNew}
                  >
                    <span>Try another intention</span>
                  </button>
                </div>
              </div>
            )}

            {/* Proposed Plan Stage */}
            {!isPlanning && effectiveReviewPlan && proposedItinerary && !isConfirmed && (
              <div className="proposal-stage-container animate-fade-in">
                <ProposedPlan
                  key={`${effectiveReviewPlan.id}-${effectiveReviewPlan.updated_at || ''}-${proposedItinerary.estimatedTotal}-${isAdaptationReview ? 'review' : 'normal'}`}
                  plan={effectiveReviewPlan}
                  initialItinerary={proposedItinerary}
                  allCandidates={candidates}
                  budgetMax={effectiveReviewBudgetMax}
                  onConfirm={handleConfirmPlan}
                  isSaving={isSaving}
                  onModifyIntent={handleStartNew}
                  onTweakPlan={handleTweakPlan}
                  isTweaking={isTweaking}
                  isAdaptationReview={isAdaptationReview}
                  adaptationSummary={proposedAdaptation?.narrative_summary}
                  onAcceptAdaptation={handleAcceptAdaptation}
                  onRejectAdaptation={handleRejectAdaptation}
                />
              </div>
            )}

            {/* Confirmed / Saved Plan Stage */}
            {!isPlanning && currentPlan && isConfirmed && (
              <div className="saved-stage-container animate-fade-in">
                <PlanSummary
                  plan={currentPlan}
                  onStartNew={handleStartNew}
                  onTweakPlan={handleTweakPlan}
                  isTweaking={isTweaking}
                />
              </div>
            )}

          </div>
        )}

        {/* =========================================================================
            VIEW MODE 3: PLAN LIBRARY
            ========================================================================= */}
        {viewMode === 'library' && (
          <div className="library-view-container animate-fade-in">
            <PlanLibrary
              onOpenPlan={handleOpenSavedPlan}
              onNewPlan={handleStartNew}
              onStartWithPrompt={handleLoadSuggestionIntoComposer}
              onPlansCountChange={handleLibraryCountChange}
              onPlanDeleted={handleSavedPlanDeleted}
            />
          </div>
        )}
      </main>

      {/* Edge-to-Edge Solid Editorial Footer */}
      <Footer
        onStartPlanning={viewMode === 'landing' ? handleFocusHeroInput : handleStartNew}
        onOpenDiscovery={() => handleOpenDiscovery()}
        onOpenLibrary={() => handleSwitchView('library')}
      />
    </div>
  );
};

export default App;
