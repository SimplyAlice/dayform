from __future__ import annotations

from dataclasses import replace
from datetime import datetime, timedelta
from decimal import Decimal
import re
from typing import Any
from uuid import UUID

from app.application.planning.decision_service import PlanningDecisionService
from app.application.planning.errors import OptionNotFoundError, PlanningNotFoundError
from app.application.planning.information import OptionSearchCriteria, PlanningInformationService
from app.application.planning.planning_service import PlanningService
from app.application.planning.selection_service import criteria_from_plan
from app.application.planning.understanding_service import DeterministicUnderstandingEngine
from app.domain.entities.planning.adaptation import (
    ChangeType,
    ItemAction,
    ItemDiff,
    PlanAdaptation,
)
from app.domain.entities.planning.areas import (
    AreaStatus,
    NAMED_AREAS,
    classify_in_area,
    resolve_area_scope,
)
from app.domain.entities.planning.constraint import Constraint, ConstraintType
from app.domain.entities.planning.context import PlanningContext
from app.domain.entities.planning.decision import (
    CandidateType,
    DecisionCandidate,
    DecisionCriteria,
    ReasonOutcome,
    ReasonType,
)
from app.domain.entities.planning.decision_engine import evaluate_activity, evaluate_place
from app.domain.entities.planning.information import Activity, InformationCategory, Place
from app.domain.entities.planning.plan import Plan
from app.domain.entities.planning.plan_item import PlanItem, PlanItemType
from app.domain.entities.planning.plan_item_conversion import candidate_to_plan_item
from app.domain.entities.planning.temporal import CAPE_TOWN_TZ, to_cape_town


class PlanAdaptationService:
    """Intelligently adapts an existing plan when constraints or circumstances change.

    Applies the Minimal Change Principle:
    - Identifies what changed in natural language
    - Re-evaluates existing items against the new constraints
    - Preserves valid, user-approved items in place
    - Replaces or removes only invalidated items
    - Sequentially reschedules items to respect clock times, deadlines, and opening hours
    - Detects impossible schedules and cleanly scales down rather than fabricating impossible plans
    """

    def __init__(
        self,
        planning_service: PlanningService,
        decision_service: PlanningDecisionService,
        information_service: PlanningInformationService,
    ) -> None:
        self._planning_service = planning_service
        self._decision_service = decision_service
        self._information_service = information_service

    async def build_items_from_options(
        self,
        user_id: UUID,
        plan_id: UUID,
        options: list[tuple[UUID, CandidateType, int | None, datetime | None, datetime | None]],
    ) -> list[PlanItem]:
        """Resolve draft proposed options authoritatively from the information service."""
        plan = await self._planning_service.get_plan(user_id, plan_id)
        criteria = criteria_from_plan(plan)
        items: list[PlanItem] = []
        for idx, (option_id, option_type, position, start_time, end_time) in enumerate(options):
            candidate = None
            if option_type is CandidateType.PLACE:
                place = await self._information_service.get_place(option_id)
                if place is not None:
                    candidate = evaluate_place(place, criteria)
            elif option_type is CandidateType.ACTIVITY:
                activity = await self._information_service.get_activity(option_id)
                if activity is not None:
                    candidate = evaluate_activity(activity, criteria)
            if candidate is None:
                continue
            item_end = end_time
            if item_end is None and start_time is not None and candidate.duration_minutes is not None:
                item_end = start_time + timedelta(minutes=candidate.duration_minutes)
            items.append(
                candidate_to_plan_item(
                    candidate,
                    plan_id=plan_id,
                    position=position if position is not None else idx,
                    start_time=start_time,
                    end_time=item_end,
                )
            )
        return items

    async def propose_adaptation(
        self,
        user_id: UUID,
        plan_id: UUID,
        modification_text: str,
        override_items: list[PlanItem] | None = None,
    ) -> PlanAdaptation:
        plan = await self._planning_service.get_plan(user_id, plan_id)
        plan.ensure_mutable()

        # 1. Detect changes from modification text
        (
            updated_context,
            updated_constraints,
            changes_detected,
            change_details,
        ) = self._detect_changes(plan, modification_text)

        # 2. Build DecisionCriteria for the updated constraints
        orig_items = list(plan.items) if plan.items else list(override_items or ())
        probe_plan = Plan(
            id=plan.id,
            user_id=user_id,
            intention=plan.intention,
            context=updated_context,
            constraints=updated_constraints,
            items=orig_items,
        )
        new_criteria = criteria_from_plan(probe_plan)

        # 3. Query candidate recommendations from decision service
        recs_result = await self._decision_service.recommend(new_criteria)
        eligible_candidates = [c for c in recs_result.candidates if c.is_eligible]

        # 4. Re-evaluate existing items against the new criteria
        orig_items.sort(key=lambda i: i.position)
        orig_total_cost = sum(
            (i.estimated_cost for i in orig_items if i.estimated_cost is not None),
            start=Decimal("0"),
        )

        invalidated_item_ids: set[UUID] = set()
        item_invalidation_reasons: dict[UUID, str] = {}

        for item in orig_items:
            is_valid, reason = self._evaluate_item_validity(
                item, new_criteria, change_details
            )
            if not is_valid:
                invalidated_item_ids.add(item.id)
                item_invalidation_reasons[item.id] = reason

        # 5. Determine time window and available slots (in Cape Town SAST)
        upd_start = to_cape_town(updated_context.start_time) if updated_context.start_time else None
        plan_start = to_cape_town(plan.context.start_time) if plan.context and plan.context.start_time else None
        upd_end = to_cape_town(updated_context.end_time) if updated_context.end_time else None

        has_aware_dt = any(
            dt is not None and dt.tzinfo is not None
            for dt in (
                updated_context.start_time,
                updated_context.end_time,
                plan.context.start_time if plan.context else None,
                *(i.start_time for i in orig_items),
            )
        )
        schedule_tz = CAPE_TOWN_TZ if has_aware_dt else None

        base_date = (
            upd_start.date()
            if upd_start
            else (plan_start.date() if plan_start else datetime(2026, 9, 26).date())
        )
        start_time_obj = (
            upd_start.time().replace(tzinfo=None)
            if upd_start
            else (
                plan_start.time().replace(tzinfo=None)
                if plan_start
                else datetime.strptime("11:00", "%H:%M").time()
            )
        )
        current_dt = datetime.combine(base_date, start_time_obj, tzinfo=schedule_tz)

        deadline_dt: datetime | None = None
        if upd_end:
            deadline_dt = datetime.combine(base_date, upd_end.time().replace(tzinfo=None), tzinfo=schedule_tz)

        duration_limit_mins = new_criteria.duration_limit_minutes
        if duration_limit_mins is not None:
            limit_end_dt = current_dt + timedelta(minutes=duration_limit_mins)
            if deadline_dt is None or limit_end_dt < deadline_dt:
                deadline_dt = limit_end_dt

        # Calculate max stops that can physically fit
        max_allowed_stops: int | None = None
        if deadline_dt is not None:
            total_window_mins = int((deadline_dt - current_dt).total_seconds() // 60)
            if total_window_mins <= 0:
                max_allowed_stops = 0
            elif total_window_mins <= 75:
                max_allowed_stops = 1
            elif total_window_mins <= 150:
                max_allowed_stops = 2
            else:
                max_allowed_stops = None

        # 6. Minimal change: preserve valid items and find replacements for invalidated items
        diffs: list[ItemDiff] = []
        adapted_items: list[PlanItem] = []
        used_names: set[str] = set()
        closed_venue_name: str | None = change_details.get("closed_venue_name")

        # First pass: keep valid items
        kept_items: list[PlanItem] = []
        for item in orig_items:
            if item.id not in invalidated_item_ids:
                kept_items.append(item)
                used_names.add(item.name.lower())

        # Check budget constraint
        max_budget = new_criteria.maximum_cost

        # Second pass: assemble final items respecting sequence and time window
        scheduled_count = 0
        running_cost = Decimal("0")

        for item in orig_items:
            is_invalidated = item.id in invalidated_item_ids
            invalidation_reason = item_invalidation_reasons.get(item.id, "Invalidated by updated constraints")

            # Check if this stop exceeds the allowed window
            if max_allowed_stops is not None and scheduled_count >= max_allowed_stops:
                diffs.append(
                    ItemDiff(
                        action=ItemAction.REMOVED,
                        original_item_id=item.id,
                        original_name=item.name,
                        original_start_time=item.start_time,
                        original_end_time=item.end_time,
                        original_cost=item.estimated_cost,
                        location=item.location,
                        item_type=item.item_type,
                        reason=f"Removed: Cannot fit within the {duration_limit_mins or total_window_mins}-minute duration limit without creating an impossible schedule.",
                    )
                )
                continue

            if not is_invalidated:
                # Retain valid item
                item_duration = item.duration_minutes or 60
                item_start = current_dt
                item_end = current_dt + timedelta(minutes=item_duration)

                # Determine if time shifted
                orig_start_local = to_cape_town(item.start_time) if item.start_time else None
                time_shifted = (
                    orig_start_local is None
                    or orig_start_local.strftime("%H:%M") != item_start.strftime("%H:%M")
                )
                action = ItemAction.RESCHEDULED if time_shifted else ItemAction.KEPT
                reason_text = (
                    f"Rescheduled: start time shifted to {item_start.strftime('%H:%M')}"
                    if time_shifted
                    else "Preserved from original plan"
                )

                adapted_item = PlanItem(
                    plan_id=plan.id,
                    name=item.name,
                    item_type=item.item_type,
                    description=item.description,
                    start_time=item_start,
                    end_time=item_end,
                    estimated_cost=item.estimated_cost,
                    location=item.location,
                    position=scheduled_count,
                )
                adapted_items.append(adapted_item)
                scheduled_count += 1
                current_dt = item_end + timedelta(minutes=15)
                if item.estimated_cost:
                    running_cost += item.estimated_cost

                diffs.append(
                    ItemDiff(
                        action=action,
                        original_item_id=item.id,
                        original_name=item.name,
                        new_name=item.name,
                        original_start_time=item.start_time,
                        new_start_time=item_start,
                        original_end_time=item.end_time,
                        new_end_time=item_end,
                        original_cost=item.estimated_cost,
                        new_cost=item.estimated_cost,
                        location=item.location,
                        item_type=item.item_type,
                        reason=reason_text,
                    )
                )
            else:
                # Invalidated item: find replacement candidate
                replacement = self._find_replacement_candidate(
                    item=item,
                    candidates=eligible_candidates,
                    used_names=used_names,
                    max_remaining_budget=(max_budget - running_cost) if max_budget is not None else None,
                    new_criteria=new_criteria,
                    closed_venue_name=closed_venue_name,
                )

                if replacement is not None:
                    used_names.add(replacement.name.lower())
                    rep_duration = replacement.duration_minutes or 60
                    rep_start = current_dt
                    rep_end = current_dt + timedelta(minutes=rep_duration)

                    new_plan_item = candidate_to_plan_item(
                        replacement,
                        plan_id=plan.id,
                        position=scheduled_count,
                        start_time=rep_start,
                        end_time=rep_end,
                    )
                    adapted_items.append(new_plan_item)
                    scheduled_count += 1
                    current_dt = rep_end + timedelta(minutes=15)
                    if new_plan_item.estimated_cost:
                        running_cost += new_plan_item.estimated_cost

                    diffs.append(
                        ItemDiff(
                            action=ItemAction.REPLACED,
                            original_item_id=item.id,
                            original_name=item.name,
                            new_name=replacement.name,
                            original_start_time=item.start_time,
                            new_start_time=rep_start,
                            original_end_time=item.end_time,
                            new_end_time=rep_end,
                            original_cost=item.estimated_cost,
                            new_cost=new_plan_item.estimated_cost,
                            location=new_plan_item.location,
                            item_type=new_plan_item.item_type,
                            reason=f"Replaced: {invalidation_reason}; chosen {replacement.name} as alternative",
                            candidate_option_id=replacement.option_id,
                            candidate_option_type=replacement.option_type,
                        )
                    )
                else:
                    # No compatible replacement available: item is removed
                    diffs.append(
                        ItemDiff(
                            action=ItemAction.REMOVED,
                            original_item_id=item.id,
                            original_name=item.name,
                            original_start_time=item.start_time,
                            original_end_time=item.end_time,
                            original_cost=item.estimated_cost,
                            location=item.location,
                            item_type=item.item_type,
                            reason=f"Removed: {invalidation_reason} (no suitable alternative found)",
                        )
                    )

        # Budget reduction post-check: if total cost still exceeds max_budget, substitute the highest cost item
        if max_budget is not None and running_cost > max_budget:
            running_cost = self._adjust_for_budget_overage(
                adapted_items=adapted_items,
                diffs=diffs,
                candidates=eligible_candidates,
                used_names=used_names,
                max_budget=max_budget,
                new_criteria=new_criteria,
                closed_venue_name=closed_venue_name,
            )

        new_total_cost = sum(
            (i.estimated_cost for i in adapted_items if i.estimated_cost is not None),
            start=Decimal("0"),
        )
        budget_delta = new_total_cost - orig_total_cost if orig_items else None

        # Build narrative summary
        narrative_summary = self._build_narrative_summary(
            changes_detected=changes_detected,
            diffs=diffs,
            new_start_time=updated_context.start_time,
            new_budget_max=max_budget,
            max_allowed_stops=max_allowed_stops,
            change_details=change_details,
        )

        is_feasible = len(adapted_items) > 0 or max_allowed_stops == 0
        feasibility_note: str | None = None
        if max_allowed_stops is not None and max_allowed_stops < len(orig_items):
            feasibility_note = f"Plan scaled down to {len(adapted_items)} stop(s) to fit realistically within your time limit without fabricating an impossible schedule."

        adaptation_start = adapted_items[0].start_time if adapted_items else updated_context.start_time
        adaptation_end = adapted_items[-1].end_time if adapted_items else updated_context.end_time

        return PlanAdaptation(
            plan_id=plan.id,
            changes_detected=changes_detected,
            narrative_summary=narrative_summary,
            diffs=diffs,
            adapted_items=adapted_items,
            new_start_time=adaptation_start,
            new_end_time=adaptation_end,
            new_total_cost=new_total_cost,
            budget_delta=budget_delta,
            is_feasible=is_feasible,
            feasibility_note=feasibility_note,
            updated_context=updated_context,
            updated_constraints=updated_constraints,
            updated_budget_max=max_budget,
        )

    async def apply_adaptation(
        self, user_id: UUID, plan_id: UUID, adaptation: PlanAdaptation
    ) -> Plan:
        plan = await self._planning_service.get_plan(user_id, plan_id)
        plan.ensure_mutable()

        # 1. Remove all old items
        for old_item in list(plan.items):
            await self._planning_service.delete_item(user_id, plan_id, old_item.id)

        # 2. Add adapted items
        for position, item in enumerate(adaptation.adapted_items):
            item.position = position
            item.plan_id = plan_id
            await self._planning_service.add_item(user_id, plan_id, item)

        # 3. Update plan context
        prev_ctx = plan.context
        if adaptation.updated_context is not None:
            upd_ctx = adaptation.updated_context
            new_context = PlanningContext(
                plan_id=plan.id,
                location=upd_ctx.location if upd_ctx.location is not None else (prev_ctx.location if prev_ctx else None),
                start_time=adaptation.new_start_time or upd_ctx.start_time or (prev_ctx.start_time if prev_ctx else None),
                end_time=adaptation.new_end_time or upd_ctx.end_time or (prev_ctx.end_time if prev_ctx else None),
                group_size=upd_ctx.group_size,
                transport_mode=upd_ctx.transport_mode or (prev_ctx.transport_mode if prev_ctx else None),
                origin=upd_ctx.origin or (prev_ctx.origin if prev_ctx else None),
            )
        else:
            new_context = PlanningContext(
                plan_id=plan.id,
                location=prev_ctx.location if prev_ctx else None,
                start_time=adaptation.new_start_time or (prev_ctx.start_time if prev_ctx else None),
                end_time=adaptation.new_end_time or (prev_ctx.end_time if prev_ctx else None),
                group_size=prev_ctx.group_size if prev_ctx else 1,
                transport_mode=prev_ctx.transport_mode if prev_ctx else None,
                origin=prev_ctx.origin if prev_ctx else None,
            )
        plan.replace_context(new_context)

        # 4. Synchronize constraints & title
        if adaptation.updated_constraints is not None:
            updated_constraints = [
                Constraint(
                    plan_id=plan.id,
                    type=c.type,
                    value=c.value,
                    numeric_value=c.numeric_value,
                )
                for c in adaptation.updated_constraints
            ]
        else:
            updated_constraints = list(plan.constraints)

        if adaptation.new_start_time:
            time_str = to_cape_town(adaptation.new_start_time).strftime("%H:%M")
            updated_constraints = [
                c for c in updated_constraints
                if not (c.type is ConstraintType.REQUIREMENT and c.value.startswith("start_time:"))
            ]
            updated_constraints.append(
                Constraint(
                    plan_id=plan.id,
                    type=ConstraintType.REQUIREMENT,
                    value=f"start_time:{time_str}",
                )
            )

        if adaptation.new_total_cost > Decimal("0"):
            base_title = plan.title.split(" · ")[0] if plan.title else "Plan"
            plan.title = f"{base_title} · R{adaptation.new_total_cost:.0f}"
        elif adaptation.updated_budget_max is not None:
            base_title = plan.title.split(" · ")[0] if plan.title else "Plan"
            plan.title = f"{base_title} · Under R{adaptation.updated_budget_max:.0f}"

        plan.replace_constraints(updated_constraints)
        return await self._planning_service._repository.update(plan)

    def _detect_changes(
        self, plan: Plan, text: str
    ) -> tuple[PlanningContext, list[Constraint], list[ChangeType], dict[str, Any]]:
        lower = text.strip().lower()
        changes_detected: list[ChangeType] = []
        change_details: dict[str, Any] = {}

        curr_context = plan.context or PlanningContext(plan_id=plan.id)
        new_location = curr_context.location
        new_start_time = curr_context.start_time
        new_end_time = curr_context.end_time
        new_group_size = curr_context.group_size

        curr_tz = CAPE_TOWN_TZ if (curr_context.start_time and curr_context.start_time.tzinfo is not None) else None
        ct_start = to_cape_town(curr_context.start_time) if curr_context.start_time else None
        ct_end = to_cape_town(curr_context.end_time) if curr_context.end_time else None

        new_constraints: list[Constraint] = [
            Constraint(plan_id=plan.id, type=c.type, value=c.value, numeric_value=c.numeric_value)
            for c in plan.constraints
        ]

        # 1. Start Time Shift
        # Matches: "can only leave at 2", "only leave at 2pm", "leave at 14:00", "start at 2", "start around 2pm", "start later"
        m_start_explicit = re.search(
            r"\b(?:can\s+only\s+leave\s+at|only\s+leave\s+at|leave\s+at|leaving\s+at|start\s+(?:at|around)\s+|at\s+)(\d{1,2}(?::\d{2})?)\s*(am|pm)?\b",
            lower,
        )
        m_start_later = re.search(
            r"\b(?:start\s+later|make\s+it\s+start\s+later|move\s+later)\b", lower
        )

        if m_start_explicit:
            time_val = m_start_explicit.group(1)
            mer = m_start_explicit.group(2)
            parsed_time = DeterministicUnderstandingEngine._normalize_clock_time(time_val, mer)
            h, m = map(int, parsed_time.split(":"))
            base_d = ct_start.date() if ct_start else datetime(2026, 9, 26).date()
            new_start_time = datetime(base_d.year, base_d.month, base_d.day, h, m, tzinfo=curr_tz)

            new_constraints = [
                c for c in new_constraints
                if not (
                    c.type is ConstraintType.REQUIREMENT
                    and (c.value.startswith("start_time:") or c.value.startswith("time_confidence:"))
                )
            ]
            new_constraints.append(
                Constraint(plan_id=plan.id, type=ConstraintType.REQUIREMENT, value=f"start_time:{parsed_time}")
            )
            new_constraints.append(
                Constraint(plan_id=plan.id, type=ConstraintType.REQUIREMENT, value="time_confidence:exact")
            )
            changes_detected.append(ChangeType.TIME_SHIFT)
            change_details["start_time"] = parsed_time
        elif m_start_later:
            curr_h = ct_start.hour if ct_start else 11
            shifted_h = min(22, curr_h + 2)
            parsed_time = f"{shifted_h:02d}:00"
            base_d = ct_start.date() if ct_start else datetime(2026, 9, 26).date()
            new_start_time = datetime(base_d.year, base_d.month, base_d.day, shifted_h, 0, tzinfo=curr_tz)

            new_constraints = [
                c for c in new_constraints
                if not (
                    c.type is ConstraintType.REQUIREMENT
                    and (c.value.startswith("start_time:") or c.value.startswith("time_confidence:"))
                )
            ]
            new_constraints.append(
                Constraint(plan_id=plan.id, type=ConstraintType.REQUIREMENT, value=f"start_time:{parsed_time}")
            )
            new_constraints.append(
                Constraint(plan_id=plan.id, type=ConstraintType.REQUIREMENT, value="time_confidence:exact")
            )
            changes_detected.append(ChangeType.TIME_SHIFT)
            change_details["start_time"] = parsed_time

        # 2. Deadline
        # Matches: "home by 6", "need to be home by 18:00", "be home by 7", "finish by 5pm"
        m_deadline = re.search(
            r"\b(?:home\s+by|be\s+home\s+by|need\s+to\s+be\s+home\s+by|finish\s+by|done\s+by|until)\s+(\d{1,2}(?::\d{2})?)\s*(am|pm)?\b",
            lower,
        )
        if m_deadline:
            end_val = m_deadline.group(1)
            end_mer = m_deadline.group(2)
            parsed_end = DeterministicUnderstandingEngine._normalize_clock_time(end_val, end_mer, is_deadline=True)
            h, m = map(int, parsed_end.split(":"))
            ct_updated_start = to_cape_town(new_start_time) if new_start_time else ct_end
            base_d = ct_updated_start.date() if ct_updated_start else datetime(2026, 9, 26).date()
            new_end_time = datetime(base_d.year, base_d.month, base_d.day, h, m, tzinfo=curr_tz)

            new_constraints = [
                c for c in new_constraints
                if not (
                    c.type is ConstraintType.REQUIREMENT
                    and (c.value.startswith("end_time:") or c.value.startswith("deadline:"))
                )
            ]
            new_constraints.append(
                Constraint(plan_id=plan.id, type=ConstraintType.REQUIREMENT, value=f"end_time:{parsed_end}")
            )
            new_constraints.append(
                Constraint(plan_id=plan.id, type=ConstraintType.REQUIREMENT, value=f"deadline:{parsed_end}")
            )
            changes_detected.append(ChangeType.DEADLINE_CHANGED)
            change_details["deadline"] = parsed_end

        # 3. Duration Limit
        # Matches: "only have 1 hour", "only have one hour", "have 2 hours", "in 1 hour", "limit to 90 minutes"
        num_map = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6}
        m_dur_hrs = re.search(
            r"\b(?:only\s+have|have|limit\s+to|in|within)\s+(\d+|one|two|three|four|five|six)\s+hours?\b",
            lower,
        )
        m_dur_mins = re.search(
            r"\b(?:only\s+have|have|limit\s+to)\s+(\d+)\s+minutes?\b",
            lower,
        )
        if m_dur_hrs:
            dur_raw = m_dur_hrs.group(1).lower()
            dur_hrs = num_map.get(dur_raw) or (int(dur_raw) if dur_raw.isdigit() else 1)
            dur_mins = dur_hrs * 60
            new_constraints = [c for c in new_constraints if c.type is not ConstraintType.TIME_MAX]
            new_constraints.append(
                Constraint(plan_id=plan.id, type=ConstraintType.TIME_MAX, value=f"{dur_mins}m", numeric_value=Decimal(dur_mins))
            )
            changes_detected.append(ChangeType.DURATION_LIMIT_CHANGED)
            change_details["duration_limit_minutes"] = dur_mins
        elif m_dur_mins:
            dur_mins = int(m_dur_mins.group(1))
            new_constraints = [c for c in new_constraints if c.type is not ConstraintType.TIME_MAX]
            new_constraints.append(
                Constraint(plan_id=plan.id, type=ConstraintType.TIME_MAX, value=f"{dur_mins}m", numeric_value=Decimal(dur_mins))
            )
            changes_detected.append(ChangeType.DURATION_LIMIT_CHANGED)
            change_details["duration_limit_minutes"] = dur_mins

        # 4. Budget
        # Matches: "keep it under R600", "under 600", "budget is R500", "cheaper"
        m_budget = re.search(
            r"\b(?:keep\s+it\s+under|keep\s+under|under|max\s+of|budget\s+(?:is|of|to|under)?)\s*r?(\d+)\b",
            lower,
        )
        if m_budget:
            budget_val = Decimal(m_budget.group(1))
            new_constraints = [
                c for c in new_constraints
                if c.type is not ConstraintType.BUDGET_MAX
                and c.value != "budget_per_person"
            ]
            new_constraints.append(
                Constraint(
                    plan_id=plan.id,
                    type=ConstraintType.BUDGET_MAX,
                    value=f"R{budget_val}",
                    numeric_value=budget_val,
                )
            )
            changes_detected.append(ChangeType.BUDGET_REDUCED)
            change_details["budget_max"] = budget_val
        elif any(term in lower for term in ("cheaper", "lower budget", "less expensive", "make it cheap", "free or cheap")):
            budget_c = next((c for c in new_constraints if c.type is ConstraintType.BUDGET_MAX), None)
            if budget_c and budget_c.numeric_value:
                new_val = Decimal(int(budget_c.numeric_value * Decimal("0.70")))
                if new_val < Decimal("100"):
                    new_val = Decimal("100")
            else:
                new_val = Decimal("300")
            new_constraints = [
                c for c in new_constraints
                if c.type is not ConstraintType.BUDGET_MAX
                and c.value != "budget_per_person"
            ]
            new_constraints.append(
                Constraint(
                    plan_id=plan.id,
                    type=ConstraintType.BUDGET_MAX,
                    value=f"R{new_val}",
                    numeric_value=new_val,
                )
            )
            changes_detected.append(ChangeType.BUDGET_REDUCED)
            change_details["budget_max"] = new_val

        # 5. Group Size
        # Matches: "two more friends are coming", "add 2 people", "for 4 people", "now 4 people"
        m_add_friends = re.search(
            r"\b(\d+|one|two|three|four)\s+more\s+(?:friends?|people)\s+(?:are\s+)?coming\b", lower
        )
        m_add_people = re.search(r"\badd\s+(\d+|one|two|three|four)\s+(?:more\s+)?(?:people|friends)\b", lower)
        m_set_people = re.search(r"\b(?:for|now|make it)\s+(\d+|one|two|three|four|five|six)\s+people\b", lower)

        if m_add_friends or m_add_people:
            raw_add = (m_add_friends or m_add_people).group(1).lower()
            add_count = num_map.get(raw_add) or (int(raw_add) if raw_add.isdigit() else 2)
            new_group_size += add_count
            new_constraints = [c for c in new_constraints if c.type is not ConstraintType.GROUP_SIZE]
            new_constraints.append(
                Constraint(
                    plan_id=plan.id,
                    type=ConstraintType.GROUP_SIZE,
                    value=str(new_group_size),
                    numeric_value=Decimal(new_group_size),
                )
            )
            changes_detected.append(ChangeType.GROUP_SIZE_CHANGED)
            change_details["group_size"] = new_group_size
        elif m_set_people:
            raw_set = m_set_people.group(1).lower()
            new_group_size = num_map.get(raw_set) or (int(raw_set) if raw_set.isdigit() else 4)
            new_constraints = [c for c in new_constraints if c.type is not ConstraintType.GROUP_SIZE]
            new_constraints.append(
                Constraint(
                    plan_id=plan.id,
                    type=ConstraintType.GROUP_SIZE,
                    value=str(new_group_size),
                    numeric_value=Decimal(new_group_size),
                )
            )
            changes_detected.append(ChangeType.GROUP_SIZE_CHANGED)
            change_details["group_size"] = new_group_size

        # 6. Exclusions
        if any(term in lower for term in ("no outdoor", "no outdoors", "nothing outdoor", "nothing outdoors", "indoor only", "not outdoor")):
            if not any(c.value == "exclude:no_outdoors" for c in new_constraints):
                new_constraints.append(
                    Constraint(plan_id=plan.id, type=ConstraintType.REQUIREMENT, value="exclude:no_outdoors")
                )
            new_constraints = [c for c in new_constraints if c.value not in {"outdoors", "nature"}]
            changes_detected.append(ChangeType.EXCLUSION_ADDED)
            change_details["exclude_outdoors"] = True

        if any(term in lower for term in ("nothing too fancy", "not too fancy", "no fancy")):
            if not any(c.value == "exclude:not_too_fancy" for c in new_constraints):
                new_constraints.append(
                    Constraint(plan_id=plan.id, type=ConstraintType.REQUIREMENT, value="exclude:not_too_fancy")
                )
            new_constraints = [c for c in new_constraints if c.value != "fancy"]
            changes_detected.append(ChangeType.EXCLUSION_ADDED)
            change_details["exclude_fancy"] = True

        if any(
            term in lower
            for term in (
                "no alcohol",
                "don't drink",
                "doesn't drink",
                "do not drink",
                "does not drink",
                "not drinking",
                "non-alcoholic",
                "non alcoholic",
                "alcohol free",
                "alcohol-free",
                "sober",
                "no bars",
                "no drinking",
            )
        ):
            if not any(c.value == "exclude:no_alcohol" for c in new_constraints):
                new_constraints.append(
                    Constraint(plan_id=plan.id, type=ConstraintType.REQUIREMENT, value="exclude:no_alcohol")
                )
            if ChangeType.EXCLUSION_ADDED not in changes_detected:
                changes_detected.append(ChangeType.EXCLUSION_ADDED)
            change_details["exclude_alcohol"] = True

        # 7. Venue Invalidation (Closed / Removed)
        # Matches: "Truth Coffee is closed", "Kloof Street House is fully booked", "that place is closed", "remove Kirstenbosch"
        m_closed = re.search(
            r"\b(.+?)\s+(?:is\s+(?:closed|booked|fully\s+booked|full)|closed\s+today)\b",
            lower,
        )
        m_remove = re.search(
            r"\b(?:remove|skip|drop|take\s+out|leave\s+out|cut|don't\s+want\s+to\s+go\s+to)\s+(?:the\s+)?(.+?)(?=(?:\s+(?:instead|please|and|then|because)\b|[,.!?;]|$))",
            lower,
        )
        closed_place_name: str | None = None
        if m_closed:
            closed_place_name = m_closed.group(1).strip()
        elif m_remove:
            closed_place_name = m_remove.group(1).strip()

        if closed_place_name:
            changes_detected.append(ChangeType.VENUE_INVALIDATED)
            change_details["closed_venue_name"] = closed_place_name

        # 8. Location Shift
        # Handles widening back to Cape Town or shifting to any known neighborhood/region.
        widen_area = bool(
            re.search(
                r"\b(?:widen\s+(?:the\s+)?area|anywhere\s+in\s+cape\s+town|across\s+cape\s+town|whole\s+(?:of\s+)?cape\s+town|expand\s+(?:the\s+)?area)\b",
                lower,
            )
        )
        if widen_area:
            new_location = "Cape Town"
            new_constraints = [
                c for c in new_constraints
                if not (c.type is ConstraintType.REQUIREMENT and c.value.startswith("area:"))
            ]
            changes_detected.append(ChangeType.LOCATION_CHANGED)
            change_details["location"] = "Cape Town"
        else:
            known_areas = sorted(
                set(NAMED_AREAS.keys())
                | set(DeterministicUnderstandingEngine.NEIGHBORHOODS.keys())
                | {"v&a waterfront"},
                key=len,
                reverse=True,
            )
            area_alternation = "|".join(re.escape(k) for k in known_areas)
            m_loc = re.search(
                rf"\b(?:let's\s+do|let's\s+try|in|somewhere\s+in|change\s+(?:the\s+)?(?:location|area)?\s*to|switch\s+(?:the\s+)?(?:location|area)?\s*to|move\s+(?:it\s+|the\s+(?:location|area)\s+)?to)\s+(?:the\s+)?({area_alternation})\b",
                lower,
            )
            if m_loc:
                matched_raw = m_loc.group(1).lower()
                if not re.search(rf"\bnot\s+in\s+(?:the\s+)?{re.escape(matched_raw)}\b", lower):
                    if matched_raw in NAMED_AREAS:
                        loc_matched = NAMED_AREAS[matched_raw].label
                    elif matched_raw in {"waterfront", "v&a", "v&a waterfront"}:
                        loc_matched = "V&A Waterfront"
                    else:
                        loc_matched = DeterministicUnderstandingEngine.NEIGHBORHOODS.get(
                            matched_raw, matched_raw.title()
                        )
                    new_location = loc_matched
                    new_constraints = [
                        c for c in new_constraints
                        if not (c.type is ConstraintType.REQUIREMENT and c.value.startswith("area:"))
                    ]
                    scope = resolve_area_scope(loc_matched)
                    if scope is not None:
                        new_constraints.append(
                            Constraint(
                                plan_id=plan.id,
                                type=ConstraintType.REQUIREMENT,
                                value=f"area:{scope.label}",
                            )
                        )
                    changes_detected.append(ChangeType.LOCATION_CHANGED)
                    change_details["location"] = loc_matched

        # 9. Mobility Disruption
        # Matches: "uber is too expensive", "train isn't running", "bus is delayed", "metro cancelled"
        if any(term in lower for term in ("uber is too expensive", "uber too expensive", "too expensive to get there", "rides too expensive")):
            changes_detected.append(ChangeType.MOBILITY_DISRUPTION)
            change_details["mobility_disruption"] = "ride_hail_expensive"
        elif any(term in lower for term in ("train isn't running", "train is cancelled", "metrorail cancelled", "bus cancelled", "bus delayed")):
            changes_detected.append(ChangeType.MOBILITY_DISRUPTION)
            change_details["mobility_disruption"] = "transit_cancelled"

        # 10. Mobility Preference
        # Matches: "walk instead", "prefer walking", "don't want to drive", "no car", "prefer transit"
        if any(term in lower for term in ("walk instead", "prefer walking", "don't want to drive", "no car", "prefer public transit")):
            changes_detected.append(ChangeType.MOBILITY_PREFERENCE_CHANGED)
            change_details["mobility_preference"] = "walk_or_transit"

        updated_context = PlanningContext(
            plan_id=plan.id,
            location=new_location,
            start_time=new_start_time,
            end_time=new_end_time,
            group_size=new_group_size,
            transport_mode=curr_context.transport_mode,
            origin=curr_context.origin,
        )

        if not changes_detected:
            changes_detected.append(ChangeType.OTHER)

        return updated_context, new_constraints, changes_detected, change_details

    def _evaluate_item_validity(
        self,
        item: PlanItem,
        criteria: DecisionCriteria,
        change_details: dict[str, Any],
    ) -> tuple[bool, str]:
        item_name_lower = item.name.lower()
        item_desc_lower = (item.description or "").lower()
        item_text = f"{item_name_lower} {item_desc_lower}"

        # 1. Explicit closed / removed venue check
        closed_venue = change_details.get("closed_venue_name")
        if closed_venue and (
            closed_venue == "that place"
            or closed_venue in item_name_lower
            or item_name_lower in closed_venue
        ):
            return False, f"Reported closed or requested for removal ('{item.name}')"

        # 2. Outdoor exclusion check
        if change_details.get("exclude_outdoors") or "no_outdoors" in criteria.exclusions:
            outdoor_indicators = (
                "kirstenbosch",
                "table mountain",
                "lion's head",
                "promenade",
                "botanical",
                "hike",
                "trail",
                "beach",
                "park",
                "garden",
                "nature reserve",
            )
            if any(ind in item_text for ind in outdoor_indicators):
                return False, f"Excluded: outdoor venue/activity ('{item.name}')"

        # 2b. Upscale / fancy exclusion check
        if change_details.get("exclude_fancy") or "not_too_fancy" in criteria.exclusions:
            fancy_indicators = ("fine dining", "upscale", "formal dress", "tasting menu")
            if (
                (item.estimated_cost is not None and item.estimated_cost >= Decimal("400"))
                or any(ind in item_text for ind in fancy_indicators)
            ):
                return False, f"Excluded: upscale/formal venue ('{item.name}')"

        # 2c. Alcohol exclusion check
        if change_details.get("exclude_alcohol") or "no_alcohol" in criteria.exclusions:
            item_words = set(re.findall(r"[a-z]+", item_name_lower))
            alcohol_indicators = (
                "cocktail bar",
                "wine bar",
                "gin bar",
                "brewery",
                "wine tasting",
                "winery",
                "speakeasy",
            )
            if "bar" in item_words or "pub" in item_words or any(ind in item_text for ind in alcohol_indicators):
                return False, f"Excluded: alcohol-focused venue ('{item.name}')"

        # 3. Location check (geographic area enforcement across neighborhoods & regions)
        target_loc = change_details.get("location") or criteria.location
        scope = resolve_area_scope(target_loc)
        if scope is not None:
            verdict = classify_in_area(
                scope,
                address=item.location,
                location=item.location,
                name=item.name,
            )
            if verdict.status is AreaStatus.OUTSIDE:
                return False, f"Outside target location ('{target_loc}')"
            if change_details.get("location") and verdict.status is AreaStatus.UNKNOWN:
                return False, f"Location not confirmed in '{target_loc}'"

        # 4. Group size compatibility check
        group_size = criteria.group_size
        if group_size is not None and group_size > 2:
            intimate_indicators = ("romantic corner", "intimate bistro", "couples table")
            if any(ind in item_desc_lower for ind in intimate_indicators):
                return False, f"Cannot comfortably accommodate group of {group_size}"

        # 5. Opening hours check for afternoon/evening slots
        start_time_str = criteria.start_time
        if start_time_str:
            try:
                hour = int(start_time_str.split(":")[0])
                if hour >= 14:
                    morning_indicators = ("morning only", "breakfast only", "closes at 13:00")
                    if any(ind in item_desc_lower for ind in morning_indicators):
                        return False, "Closed during afternoon hours"
            except Exception:
                pass

        # 6. Budget check: if item cost alone exceeds the maximum budget
        max_budget = change_details.get("budget_max") or criteria.maximum_cost
        if max_budget is not None and item.estimated_cost is not None:
            if item.estimated_cost > max_budget:
                return False, f"Exceeds revised budget limit (R{max_budget:.0f})"

        return True, "Valid"

    @staticmethod
    def _candidate_allowed(
        candidate: DecisionCandidate,
        *,
        used_names: set[str],
        new_criteria: DecisionCriteria,
        closed_venue_name: str | None = None,
        max_remaining_budget: Decimal | None = None,
    ) -> bool:
        if not candidate.is_eligible:
            return False
        c_name_lower = candidate.name.lower()
        if c_name_lower in used_names:
            return False
        if closed_venue_name:
            if (
                closed_venue_name == "that place"
                or closed_venue_name in c_name_lower
                or c_name_lower in closed_venue_name
            ):
                return False

        desc_lower = (candidate.description or "").lower()
        c_text = f"{c_name_lower} {desc_lower}"

        if "no_outdoors" in new_criteria.exclusions:
            outdoor_words = (
                "kirstenbosch",
                "table mountain",
                "lion's head",
                "promenade",
                "botanical",
                "hike",
                "hiking",
                "beach",
                "garden",
                "nature reserve",
            )
            if candidate.category is InformationCategory.NATURE or any(w in c_text for w in outdoor_words):
                return False

        if "not_too_fancy" in new_criteria.exclusions:
            fancy_words = ("fine dining", "upscale", "formal dress", "tasting menu")
            if (
                (candidate.cost is not None and candidate.cost >= Decimal("400"))
                or any(w in c_text for w in fancy_words)
            ):
                return False

        if "no_alcohol" in new_criteria.exclusions:
            c_words = set(re.findall(r"[a-z]+", c_name_lower))
            alcohol_words = ("cocktail bar", "wine bar", "gin bar", "brewery", "wine tasting", "winery", "speakeasy")
            if "bar" in c_words or "pub" in c_words or any(w in c_text for w in alcohol_words):
                return False

        scope = resolve_area_scope(new_criteria.location)
        if scope is not None:
            verdict = classify_in_area(
                scope,
                address=candidate.address,
                location=candidate.location,
                latitude=candidate.latitude,
                longitude=candidate.longitude,
                name=candidate.name,
            )
            if verdict.status is not AreaStatus.MATCH:
                return False

        if max_remaining_budget is not None and candidate.cost is not None:
            if candidate.cost > max_remaining_budget:
                return False

        return True

    def _find_replacement_candidate(
        self,
        item: PlanItem,
        candidates: list[DecisionCandidate],
        used_names: set[str],
        max_remaining_budget: Decimal | None,
        new_criteria: DecisionCriteria,
        closed_venue_name: str | None = None,
    ) -> DecisionCandidate | None:
        target_category: InformationCategory | None = None
        if item.item_type is PlanItemType.FOOD:
            target_category = InformationCategory.FOOD
        elif item.item_type is PlanItemType.ACTIVITY:
            target_category = InformationCategory.CULTURE
        elif item.item_type is PlanItemType.SHOPPING:
            target_category = InformationCategory.SHOPPING

        for candidate in candidates:
            if not self._candidate_allowed(
                candidate,
                used_names=used_names,
                new_criteria=new_criteria,
                closed_venue_name=closed_venue_name,
                max_remaining_budget=max_remaining_budget,
            ):
                continue

            # Prefer same category if available
            if target_category and candidate.category == target_category:
                return candidate

        # Fallback to any eligible candidate that still satisfies exclusions, area, and budget
        for candidate in candidates:
            if self._candidate_allowed(
                candidate,
                used_names=used_names,
                new_criteria=new_criteria,
                closed_venue_name=closed_venue_name,
                max_remaining_budget=max_remaining_budget,
            ):
                return candidate

        return None

    def _adjust_for_budget_overage(
        self,
        adapted_items: list[PlanItem],
        diffs: list[ItemDiff],
        candidates: list[DecisionCandidate],
        used_names: set[str],
        max_budget: Decimal,
        new_criteria: DecisionCriteria | None = None,
        closed_venue_name: str | None = None,
    ) -> Decimal:
        """Substitutes or scales down items if total cost exceeds maximum budget."""
        current_total = sum(
            (i.estimated_cost for i in adapted_items if i.estimated_cost is not None),
            start=Decimal("0"),
        )
        if current_total <= max_budget:
            return current_total

        criteria = new_criteria or DecisionCriteria(maximum_cost=max_budget)

        # Find the most expensive item to replace or adjust
        adapted_items.sort(key=lambda i: (i.estimated_cost or Decimal("0")), reverse=True)
        for expensive_item in adapted_items:
            if current_total <= max_budget:
                break
            excess = current_total - max_budget
            max_allowed_for_item = (
                max(Decimal("0"), expensive_item.estimated_cost - excess)
                if expensive_item.estimated_cost is not None
                else max_budget
            )
            cheaper = None
            fallback_cheaper = None
            for c in candidates:
                if c.cost is None:
                    continue
                if not self._candidate_allowed(
                    c,
                    used_names=used_names,
                    new_criteria=criteria,
                    closed_venue_name=closed_venue_name,
                ):
                    continue
                if expensive_item.estimated_cost is not None and c.cost < expensive_item.estimated_cost:
                    if c.cost <= max_allowed_for_item:
                        cheaper = c
                        break
                    if fallback_cheaper is None:
                        fallback_cheaper = c
            cheaper = cheaper or fallback_cheaper

            if cheaper is not None:
                used_names.add(cheaper.name.lower())
                old_name = expensive_item.name
                old_cost = expensive_item.estimated_cost
                new_cost = cheaper.cost
                diff_amount = (old_cost or Decimal("0")) - (new_cost or Decimal("0"))

                # Replace item in adapted_items
                expensive_item.name = cheaper.name
                expensive_item.estimated_cost = new_cost
                expensive_item.location = cheaper.address or cheaper.location
                current_total -= diff_amount

                # Update or add diff using old_name
                diff_entry = next((d for d in diffs if d.new_name == old_name or d.original_name == old_name), None)
                if diff_entry:
                    diff_entry.action = ItemAction.REPLACED
                    diff_entry.new_name = cheaper.name
                    diff_entry.new_cost = new_cost
                    diff_entry.reason = f"Replaced with {cheaper.name} to fit within R{max_budget:.0f} budget limit"
                    diff_entry.candidate_option_id = cheaper.option_id
                    diff_entry.candidate_option_type = cheaper.option_type
                else:
                    diffs.append(
                        ItemDiff(
                            action=ItemAction.REPLACED,
                            original_name=old_name,
                            new_name=cheaper.name,
                            original_cost=old_cost,
                            new_cost=new_cost,
                            reason=f"Replaced with affordable alternative ({cheaper.name}) to satisfy R{max_budget:.0f} budget",
                            candidate_option_id=cheaper.option_id,
                            candidate_option_type=cheaper.option_type,
                        )
                    )

        # Restore original positional order
        adapted_items.sort(key=lambda i: i.position)
        return current_total

    def _build_narrative_summary(
        self,
        changes_detected: list[ChangeType],
        diffs: list[ItemDiff],
        new_start_time: datetime | None,
        new_budget_max: Decimal | None,
        max_allowed_stops: int | None,
        change_details: dict[str, Any] | None = None,
    ) -> str:
        kept_count = sum(1 for d in diffs if d.action is ItemAction.KEPT)
        rescheduled_count = sum(1 for d in diffs if d.action is ItemAction.RESCHEDULED)
        replaced_count = sum(1 for d in diffs if d.action is ItemAction.REPLACED)
        removed_count = sum(1 for d in diffs if d.action is ItemAction.REMOVED)
        details = change_details or {}

        parts: list[str] = []

        if ChangeType.TIME_SHIFT in changes_detected and new_start_time:
            parts.append(f"start shifted to {to_cape_town(new_start_time).strftime('%H:%M')}")
        if ChangeType.BUDGET_REDUCED in changes_detected and new_budget_max is not None:
            parts.append(f"budget reduced to R{new_budget_max:.0f}")
        if ChangeType.GROUP_SIZE_CHANGED in changes_detected:
            parts.append("group size updated")
        if ChangeType.EXCLUSION_ADDED in changes_detected:
            excl_parts: list[str] = []
            if details.get("exclude_outdoors"):
                excl_parts.append("outdoor activities excluded")
            if details.get("exclude_alcohol"):
                excl_parts.append("alcohol venues excluded")
            if details.get("exclude_fancy"):
                excl_parts.append("upscale venues excluded")
            parts.append(", ".join(excl_parts) if excl_parts else "exclusions updated")
        if ChangeType.VENUE_INVALIDATED in changes_detected:
            parts.append("closed venue replaced")
        if ChangeType.LOCATION_CHANGED in changes_detected:
            loc = details.get("location")
            parts.append(f"location changed to {loc}" if loc else "neighborhood updated")
        if ChangeType.MOBILITY_DISRUPTION in changes_detected:
            parts.append("mobility disruption accounted for")
        if ChangeType.MOBILITY_PREFERENCE_CHANGED in changes_detected:
            parts.append("transport preferences updated")

        detail_parts: list[str] = []
        if kept_count > 0:
            detail_parts.append(f"{kept_count} stop{'s' if kept_count > 1 else ''} kept")
        if rescheduled_count > 0:
            detail_parts.append(f"{rescheduled_count} rescheduled")
        if replaced_count > 0:
            detail_parts.append(f"{replaced_count} replaced")
        if removed_count > 0:
            detail_parts.append(f"{removed_count} removed")

        lead = "Plan adapted"
        if parts:
            lead += f" ({', '.join(parts)})"

        if detail_parts:
            return f"{lead}: {', '.join(detail_parts)}."
        return f"{lead}."
