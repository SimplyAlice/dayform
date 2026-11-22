from datetime import datetime
from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest

from app.application.planning.adaptation_service import PlanAdaptationService
from app.application.planning.decision_service import PlanningDecisionService
from app.application.planning.information import PlanningInformationService
from app.application.planning.planning_service import PlanningService
from app.domain.entities.planning.adaptation import ChangeType, ItemAction
from app.domain.entities.planning.constraint import Constraint, ConstraintType
from app.domain.entities.planning.context import PlanningContext
from app.domain.entities.planning.decision import (
    CandidateType,
    DecisionCandidate,
    DecisionReason,
    DecisionResult,
    ReasonOutcome,
    ReasonType,
)
from app.domain.entities.planning.information import InformationCategory, InformationSource
from app.domain.entities.planning.plan import Plan, PlanStatus
from app.domain.entities.planning.plan_item import PlanItem, PlanItemType


@pytest.fixture
def mock_planning_service() -> MagicMock:
    service = MagicMock(spec=PlanningService)
    service.get_plan = AsyncMock()
    service.delete_item = AsyncMock()
    service.add_item = AsyncMock()
    service._repository = MagicMock()
    service._repository.update = AsyncMock()
    return service


@pytest.fixture
def mock_decision_service() -> MagicMock:
    service = MagicMock(spec=PlanningDecisionService)
    service.recommend = AsyncMock()
    return service


@pytest.fixture
def mock_info_service() -> MagicMock:
    service = MagicMock(spec=PlanningInformationService)
    service.source = InformationSource(
        data_source="fixture",
        is_live=False,
        attribution=None,
        freshness="fixture",
    )
    return service


def test_detect_changes_time_shift(mock_planning_service, mock_decision_service, mock_info_service) -> None:
    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    plan = Plan(
        id=uuid4(),
        user_id=uuid4(),
        intention="Date in Cape Town",
        context=PlanningContext(plan_id=uuid4(), start_time=datetime(2026, 9, 26, 11, 0)),
        constraints=[],
    )

    ctx, constraints, changes, details = service._detect_changes(plan, "Actually we can only leave at 2")
    assert ChangeType.TIME_SHIFT in changes
    assert ctx.start_time.hour == 14
    assert ctx.start_time.minute == 0


def test_detect_changes_budget_reduction(mock_planning_service, mock_decision_service, mock_info_service) -> None:
    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    plan = Plan(
        id=uuid4(),
        user_id=uuid4(),
        intention="Date in Cape Town",
        constraints=[Constraint(plan_id=uuid4(), type=ConstraintType.BUDGET_MAX, value="R1000", numeric_value=Decimal("1000"))],
    )

    ctx, constraints, changes, details = service._detect_changes(plan, "Actually keep it under R600")
    assert ChangeType.BUDGET_REDUCED in changes
    assert details["budget_max"] == Decimal("600")


def test_detect_changes_group_size(mock_planning_service, mock_decision_service, mock_info_service) -> None:
    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    plan = Plan(
        id=uuid4(),
        user_id=uuid4(),
        intention="Outing in Cape Town",
        context=PlanningContext(plan_id=uuid4(), group_size=2),
        constraints=[Constraint(plan_id=uuid4(), type=ConstraintType.GROUP_SIZE, value="2", numeric_value=Decimal("2"))],
    )

    ctx, constraints, changes, details = service._detect_changes(plan, "Actually two more friends are coming")
    assert ChangeType.GROUP_SIZE_CHANGED in changes
    assert ctx.group_size == 4


def test_detect_changes_exclusion(mock_planning_service, mock_decision_service, mock_info_service) -> None:
    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    plan = Plan(
        id=uuid4(),
        user_id=uuid4(),
        intention="Day out",
        constraints=[],
    )

    ctx, constraints, changes, details = service._detect_changes(plan, "Actually nothing outdoors")
    assert ChangeType.EXCLUSION_ADDED in changes
    assert details["exclude_outdoors"] is True
    assert any(c.value == "exclude:no_outdoors" for c in constraints)


def test_detect_changes_closed_venue(mock_planning_service, mock_decision_service, mock_info_service) -> None:
    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    plan = Plan(
        id=uuid4(),
        user_id=uuid4(),
        intention="Coffee and walk",
        constraints=[],
    )

    ctx, constraints, changes, details = service._detect_changes(plan, "Truth Coffee is closed")
    assert ChangeType.VENUE_INVALIDATED in changes
    assert details["closed_venue_name"] == "truth coffee"


def test_detect_changes_location(mock_planning_service, mock_decision_service, mock_info_service) -> None:
    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    plan = Plan(
        id=uuid4(),
        user_id=uuid4(),
        intention="Saturday day out",
        context=PlanningContext(plan_id=uuid4(), location="City Bowl"),
        constraints=[],
    )

    ctx, constraints, changes, details = service._detect_changes(plan, "Actually let's do Camps Bay")
    assert ChangeType.LOCATION_CHANGED in changes
    assert ctx.location == "Camps Bay"


def test_detect_changes_duration_limit(mock_planning_service, mock_decision_service, mock_info_service) -> None:
    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    plan = Plan(
        id=uuid4(),
        user_id=uuid4(),
        intention="Quick outing",
        constraints=[],
    )

    ctx, constraints, changes, details = service._detect_changes(plan, "I only have one hour")
    assert ChangeType.DURATION_LIMIT_CHANGED in changes
    assert details["duration_limit_minutes"] == 60


@pytest.mark.asyncio
async def test_propose_adaptation_scenario_a_later_start(
    mock_planning_service, mock_decision_service, mock_info_service
) -> None:
    plan_id = uuid4()
    user_id = uuid4()

    item1 = PlanItem(
        plan_id=plan_id,
        name="Truth Coffee",
        item_type=PlanItemType.FOOD,
        start_time=datetime(2026, 9, 26, 11, 0),
        end_time=datetime(2026, 9, 26, 12, 0),
        estimated_cost=Decimal("150"),
        position=0,
    )
    item2 = PlanItem(
        plan_id=plan_id,
        name="Zeitz MOCAA",
        item_type=PlanItemType.ACTIVITY,
        start_time=datetime(2026, 9, 26, 12, 15),
        end_time=datetime(2026, 9, 26, 14, 0),
        estimated_cost=Decimal("250"),
        position=1,
    )

    plan = Plan(
        id=plan_id,
        user_id=user_id,
        intention="Date in Cape Town",
        context=PlanningContext(plan_id=plan_id, start_time=datetime(2026, 9, 26, 11, 0)),
        items=[item1, item2],
    )
    mock_planning_service.get_plan.return_value = plan
    mock_decision_service.recommend.return_value = DecisionResult(candidates=(), source="fixture", is_live=False, attribution=None, freshness="fixture")

    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    adaptation = await service.propose_adaptation(user_id, plan_id, "Actually we can only leave at 2")

    assert ChangeType.TIME_SHIFT in adaptation.changes_detected
    assert len(adaptation.adapted_items) == 2
    assert adaptation.adapted_items[0].start_time.hour == 14
    assert adaptation.diffs[0].action is ItemAction.RESCHEDULED
    assert adaptation.diffs[1].action is ItemAction.RESCHEDULED


@pytest.mark.asyncio
async def test_propose_adaptation_scenario_d_exclusion(
    mock_planning_service, mock_decision_service, mock_info_service
) -> None:
    plan_id = uuid4()
    user_id = uuid4()

    item_food = PlanItem(
        plan_id=plan_id,
        name="Truth Coffee",
        item_type=PlanItemType.FOOD,
        start_time=datetime(2026, 9, 26, 11, 0),
        end_time=datetime(2026, 9, 26, 12, 0),
        estimated_cost=Decimal("150"),
        position=0,
    )
    item_outdoor = PlanItem(
        plan_id=plan_id,
        name="Kirstenbosch National Botanical Garden",
        item_type=PlanItemType.ACTIVITY,
        start_time=datetime(2026, 9, 26, 12, 30),
        end_time=datetime(2026, 9, 26, 14, 30),
        estimated_cost=Decimal("220"),
        position=1,
    )

    plan = Plan(
        id=plan_id,
        user_id=user_id,
        intention="Date in Cape Town",
        context=PlanningContext(plan_id=plan_id, start_time=datetime(2026, 9, 26, 11, 0)),
        items=[item_food, item_outdoor],
    )
    mock_planning_service.get_plan.return_value = plan

    # Indoor replacement candidate
    museum_cand = DecisionCandidate(
        option_id=uuid4(),
        option_type=CandidateType.ACTIVITY,
        name="Iziko South African Museum",
        is_eligible=True,
        score=100,
        reasons=(
            DecisionReason(
                type=ReasonType.PREFERENCE,
                outcome=ReasonOutcome.SUPPORTED,
                message="Indoor cultural attraction",
            ),
        ),
        category=InformationCategory.CULTURE,
        cost=Decimal("100"),
        duration_minutes=90,
        location="Company's Garden, Cape Town",
    )
    mock_decision_service.recommend.return_value = DecisionResult(
        candidates=(museum_cand,), source="fixture", is_live=False, attribution=None, freshness="fixture"
    )

    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    adaptation = await service.propose_adaptation(user_id, plan_id, "Actually nothing outdoors")

    assert ChangeType.EXCLUSION_ADDED in adaptation.changes_detected
    assert len(adaptation.adapted_items) == 2
    # Item 0 (Truth Coffee) is kept
    assert adaptation.diffs[0].action in (ItemAction.KEPT, ItemAction.RESCHEDULED)
    assert adaptation.diffs[0].original_name == "Truth Coffee"
    # Item 1 (Kirstenbosch) is replaced with Iziko Museum
    assert adaptation.diffs[1].action is ItemAction.REPLACED
    assert adaptation.diffs[1].original_name == "Kirstenbosch National Botanical Garden"
    assert adaptation.diffs[1].new_name == "Iziko South African Museum"


@pytest.mark.asyncio
async def test_propose_adaptation_scenario_g_impossible_window_scales_down(
    mock_planning_service, mock_decision_service, mock_info_service
) -> None:
    plan_id = uuid4()
    user_id = uuid4()

    item1 = PlanItem(
        plan_id=plan_id,
        name="Truth Coffee",
        item_type=PlanItemType.FOOD,
        start_time=datetime(2026, 9, 26, 11, 0),
        end_time=datetime(2026, 9, 26, 12, 0),
        estimated_cost=Decimal("150"),
        position=0,
    )
    item2 = PlanItem(
        plan_id=plan_id,
        name="Zeitz MOCAA",
        item_type=PlanItemType.ACTIVITY,
        start_time=datetime(2026, 9, 26, 12, 15),
        end_time=datetime(2026, 9, 26, 14, 0),
        estimated_cost=Decimal("250"),
        position=1,
    )
    item3 = PlanItem(
        plan_id=plan_id,
        name="Kirstenbosch Garden",
        item_type=PlanItemType.ACTIVITY,
        start_time=datetime(2026, 9, 26, 14, 30),
        end_time=datetime(2026, 9, 26, 16, 30),
        estimated_cost=Decimal("220"),
        position=2,
    )

    plan = Plan(
        id=plan_id,
        user_id=user_id,
        intention="Full day out",
        context=PlanningContext(plan_id=plan_id, start_time=datetime(2026, 9, 26, 11, 0)),
        items=[item1, item2, item3],
    )
    mock_planning_service.get_plan.return_value = plan
    mock_decision_service.recommend.return_value = DecisionResult(candidates=(), source="fixture", is_live=False, attribution=None, freshness="fixture")

    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    adaptation = await service.propose_adaptation(user_id, plan_id, "I only have one hour")

    assert ChangeType.DURATION_LIMIT_CHANGED in adaptation.changes_detected
    # Scaled down to 1 stop instead of squeezing 3 stops impossibly
    assert len(adaptation.adapted_items) == 1
    assert adaptation.diffs[0].action in (ItemAction.KEPT, ItemAction.RESCHEDULED)
    # Remaining 2 stops are marked REMOVED with reasons
    assert adaptation.diffs[1].action is ItemAction.REMOVED
    assert adaptation.diffs[2].action is ItemAction.REMOVED
    assert adaptation.is_feasible is True
    assert adaptation.feasibility_note is not None


@pytest.mark.asyncio
async def test_build_items_from_options_and_propose_adaptation_on_draft_plan(
    mock_planning_service, mock_decision_service, mock_info_service
) -> None:
    from datetime import UTC

    from app.infrastructure.planning.openstreetmap_provider import PLACES_CATALOG

    plan_id = uuid4()
    user_id = uuid4()
    place = PLACES_CATALOG[0]
    draft_plan = Plan(
        id=plan_id,
        user_id=user_id,
        intention="Draft day out",
        context=PlanningContext(plan_id=plan_id, location="Cape Town", start_time=datetime(2026, 9, 26, 9, 0, tzinfo=UTC)),
        items=[],
    )
    mock_planning_service.get_plan.return_value = draft_plan
    mock_info_service.get_place = AsyncMock(return_value=place)
    mock_decision_service.recommend.return_value = DecisionResult(
        candidates=(), source="fixture", is_live=False, attribution=None, freshness="fixture"
    )

    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    override_items = await service.build_items_from_options(
        user_id,
        plan_id,
        [(place.id, CandidateType.PLACE, 0, datetime(2026, 9, 26, 9, 0, tzinfo=UTC), None)],
    )
    assert len(override_items) == 1
    assert override_items[0].name == place.name

    adaptation = await service.propose_adaptation(
        user_id,
        plan_id,
        f"Remove {place.name}",
        override_items=override_items,
    )
    assert ChangeType.VENUE_INVALIDATED in adaptation.changes_detected
    assert adaptation.diffs[0].action is ItemAction.REMOVED


@pytest.mark.asyncio
async def test_no_alcohol_and_nothing_too_fancy_invalidate_and_filter_candidates(
    mock_planning_service, mock_decision_service, mock_info_service
) -> None:
    plan_id = uuid4()
    user_id = uuid4()

    gin_bar = PlanItem(
        plan_id=plan_id,
        name="The Gin Bar",
        item_type=PlanItemType.FOOD,
        start_time=datetime(2026, 9, 26, 19, 0),
        end_time=datetime(2026, 9, 26, 20, 30),
        estimated_cost=Decimal("220"),
        location="64A Wale St, City Bowl, Cape Town",
        position=0,
    )
    upscale_spot = PlanItem(
        plan_id=plan_id,
        name="FYRE Tasting Dining",
        description="Upscale tasting menu",
        item_type=PlanItemType.FOOD,
        start_time=datetime(2026, 9, 26, 20, 45),
        end_time=datetime(2026, 9, 26, 22, 15),
        estimated_cost=Decimal("650"),
        location="Gardens, Cape Town",
        position=1,
    )
    plan = Plan(
        id=plan_id,
        user_id=user_id,
        intention="Evening out",
        context=PlanningContext(plan_id=plan_id, location="Cape Town", start_time=datetime(2026, 9, 26, 19, 0)),
        items=[gin_bar, upscale_spot],
    )
    mock_planning_service.get_plan.return_value = plan

    default_reason = (
        DecisionReason(
            type=ReasonType.PREFERENCE,
            outcome=ReasonOutcome.SUPPORTED,
            message="Verified option in Cape Town",
        ),
    )
    another_bar = DecisionCandidate(
        option_id=uuid4(),
        option_type=CandidateType.PLACE,
        name="Outlaw Gin Bar",
        is_eligible=True,
        score=95,
        reasons=default_reason,
        category=InformationCategory.FOOD,
        cost=Decimal("180"),
        duration_minutes=90,
        location="Cape Town",
        address="Bree St, City Bowl, Cape Town",
    )
    cafe_replacement = DecisionCandidate(
        option_id=uuid4(),
        option_type=CandidateType.PLACE,
        name="Kloof Street Bistro",
        is_eligible=True,
        score=85,
        reasons=default_reason,
        category=InformationCategory.FOOD,
        cost=Decimal("190"),
        duration_minutes=90,
        location="Cape Town",
        address="Kloof St, Gardens, Cape Town",
    )
    mock_decision_service.recommend.return_value = DecisionResult(
        candidates=(another_bar, cafe_replacement),
        source="fixture",
        is_live=False,
        attribution=None,
        freshness="fixture",
    )

    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    no_alc = await service.propose_adaptation(user_id, plan_id, "no alcohol")
    assert ChangeType.EXCLUSION_ADDED in no_alc.changes_detected
    assert no_alc.diffs[0].action is ItemAction.REPLACED
    assert no_alc.diffs[0].new_name == "Kloof Street Bistro"  # Outlaw Gin Bar was filtered out

    fancy_candidate = DecisionCandidate(
        option_id=uuid4(),
        option_type=CandidateType.PLACE,
        name="La Colombe Fine Dining",
        is_eligible=True,
        score=100,
        reasons=default_reason,
        category=InformationCategory.FOOD,
        cost=Decimal("900"),
        duration_minutes=120,
        location="Cape Town",
        address="Silvermist Wine Estate, Cape Town",
    )
    mock_decision_service.recommend.return_value = DecisionResult(
        candidates=(fancy_candidate, cafe_replacement),
        source="fixture",
        is_live=False,
        attribution=None,
        freshness="fixture",
    )
    not_fancy = await service.propose_adaptation(user_id, plan_id, "nothing too fancy")
    assert ChangeType.EXCLUSION_ADDED in not_fancy.changes_detected
    assert not_fancy.diffs[0].action is ItemAction.KEPT
    assert not_fancy.diffs[1].action is ItemAction.REPLACED
    assert not_fancy.diffs[1].original_name == "FYRE Tasting Dining"
    assert not_fancy.diffs[1].new_name == "Kloof Street Bistro"  # >= R400 fine dining filtered out


@pytest.mark.asyncio
async def test_multi_word_removal_excludes_removed_venue_from_replacement_pool(
    mock_planning_service, mock_decision_service, mock_info_service
) -> None:
    plan_id = uuid4()
    user_id = uuid4()

    museum = PlanItem(
        plan_id=plan_id,
        name="District Six Museum",
        item_type=PlanItemType.ACTIVITY,
        start_time=datetime(2026, 9, 26, 11, 0),
        end_time=datetime(2026, 9, 26, 12, 30),
        estimated_cost=Decimal("60"),
        location="25A Buitenkant St, Zonnebloem, Cape Town",
        position=0,
    )
    plan = Plan(
        id=plan_id,
        user_id=user_id,
        intention="History morning",
        context=PlanningContext(plan_id=plan_id, location="Cape Town", start_time=datetime(2026, 9, 26, 11, 0)),
        items=[museum],
    )
    mock_planning_service.get_plan.return_value = plan

    # Even if District Six Museum is the only eligible culture candidate returned, it must not replace itself.
    same_candidate = DecisionCandidate(
        option_id=uuid4(),
        option_type=CandidateType.PLACE,
        name="District Six Museum",
        is_eligible=True,
        score=100,
        reasons=(
            DecisionReason(
                type=ReasonType.PREFERENCE,
                outcome=ReasonOutcome.SUPPORTED,
                message="Verified venue in Cape Town",
            ),
        ),
        category=InformationCategory.CULTURE,
        cost=Decimal("60"),
        duration_minutes=90,
        location="Cape Town",
        address="25A Buitenkant St, Zonnebloem, Cape Town",
    )
    mock_decision_service.recommend.return_value = DecisionResult(
        candidates=(same_candidate,),
        source="fixture",
        is_live=False,
        attribution=None,
        freshness="fixture",
    )

    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    adaptation = await service.propose_adaptation(user_id, plan_id, "Remove District Six Museum")

    assert ChangeType.VENUE_INVALIDATED in adaptation.changes_detected
    assert adaptation.diffs[0].action is ItemAction.REMOVED
    assert all(i.name != "District Six Museum" for i in adaptation.adapted_items)


@pytest.mark.asyncio
async def test_widen_area_negative_venue_and_location_shift(
    mock_planning_service, mock_decision_service, mock_info_service
) -> None:
    plan_id = uuid4()
    user_id = uuid4()

    gardens_stop = PlanItem(
        plan_id=plan_id,
        name="Kloof Street House",
        item_type=PlanItemType.FOOD,
        start_time=datetime(2026, 9, 26, 12, 0),
        end_time=datetime(2026, 9, 26, 13, 30),
        estimated_cost=Decimal("320"),
        location="30 Kloof St, Gardens, Cape Town",
        position=0,
    )
    plan = Plan(
        id=plan_id,
        user_id=user_id,
        intention="Lunch in Gardens",
        context=PlanningContext(plan_id=plan_id, location="Gardens", start_time=datetime(2026, 9, 26, 12, 0)),
        constraints=[
            Constraint(plan_id=plan_id, type=ConstraintType.REQUIREMENT, value="area:Gardens"),
        ],
        items=[gardens_stop],
    )
    mock_planning_service.get_plan.return_value = plan
    mock_decision_service.recommend.return_value = DecisionResult(
        candidates=(), source="fixture", is_live=False, attribution=None, freshness="fixture"
    )

    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)

    widened_ctx, widened_constraints, widened_changes, _ = service._detect_changes(plan, "widen the area")
    assert ChangeType.LOCATION_CHANGED in widened_changes
    assert widened_ctx.location == "Cape Town"
    assert not any(c.value.startswith("area:") for c in widened_constraints)

    neg_ctx, _, neg_changes, neg_details = service._detect_changes(plan, "don't want to go to Kirstenbosch")
    assert ChangeType.VENUE_INVALIDATED in neg_changes
    assert neg_details["closed_venue_name"] == "kirstenbosch"
    assert ChangeType.LOCATION_CHANGED not in neg_changes
    assert neg_ctx.location == "Gardens"

    sp_adaptation = await service.propose_adaptation(user_id, plan_id, "Actually let's do Sea Point")
    assert ChangeType.LOCATION_CHANGED in sp_adaptation.changes_detected
    assert sp_adaptation.updated_context is not None
    assert sp_adaptation.updated_context.location == "Sea Point"
    assert sp_adaptation.diffs[0].action is ItemAction.REMOVED
    assert "Outside target location" in sp_adaptation.diffs[0].reason


@pytest.mark.asyncio
async def test_utc_aware_plan_keeps_unaffected_stop_as_kept_and_applies_budget_title(
    mock_planning_service, mock_decision_service, mock_info_service
) -> None:
    from datetime import UTC

    plan_id = uuid4()
    user_id = uuid4()

    # 09:00 UTC == 11:00 SAST in Cape Town.
    item_indoor = PlanItem(
        plan_id=plan_id,
        name="Truth Coffee",
        item_type=PlanItemType.FOOD,
        start_time=datetime(2026, 9, 26, 9, 0, tzinfo=UTC),
        end_time=datetime(2026, 9, 26, 10, 0, tzinfo=UTC),
        estimated_cost=Decimal("150"),
        location="36 Buitenkant St, City Bowl, Cape Town",
        position=0,
    )
    item_outdoor = PlanItem(
        plan_id=plan_id,
        name="Kirstenbosch Botanical Garden",
        item_type=PlanItemType.ACTIVITY,
        start_time=datetime(2026, 9, 26, 10, 15, tzinfo=UTC),
        end_time=datetime(2026, 9, 26, 11, 45, tzinfo=UTC),
        estimated_cost=Decimal("220"),
        location="Rhodes Dr, Newlands, Cape Town",
        position=1,
    )
    plan = Plan(
        id=plan_id,
        user_id=user_id,
        intention="Coffee and walk",
        title="Cape Town Day Out · ~R600",
        context=PlanningContext(plan_id=plan_id, location="Cape Town", start_time=datetime(2026, 9, 26, 9, 0, tzinfo=UTC)),
        constraints=[
            Constraint(plan_id=plan_id, type=ConstraintType.BUDGET_MAX, value="R600", numeric_value=Decimal("600")),
            Constraint(plan_id=plan_id, type=ConstraintType.REQUIREMENT, value="start_time:11:00"),
        ],
        items=[item_indoor, item_outdoor],
    )
    mock_planning_service.get_plan.return_value = plan

    cheaper_indoor = DecisionCandidate(
        option_id=uuid4(),
        option_type=CandidateType.ACTIVITY,
        name="District Six Museum",
        is_eligible=True,
        score=95,
        reasons=(
            DecisionReason(
                type=ReasonType.PREFERENCE,
                outcome=ReasonOutcome.SUPPORTED,
                message="Verified venue in Cape Town",
            ),
        ),
        category=InformationCategory.CULTURE,
        cost=Decimal("60"),
        duration_minutes=90,
        location="Cape Town",
        address="25A Buitenkant St, City Bowl, Cape Town",
    )
    mock_decision_service.recommend.return_value = DecisionResult(
        candidates=(cheaper_indoor,),
        source="fixture",
        is_live=False,
        attribution=None,
        freshness="fixture",
    )

    service = PlanAdaptationService(mock_planning_service, mock_decision_service, mock_info_service)
    adaptation = await service.propose_adaptation(user_id, plan_id, "no outdoors")

    assert adaptation.diffs[0].action is ItemAction.KEPT
    assert adaptation.adapted_items[0].start_time.strftime("%H:%M") == "11:00"
    assert adaptation.diffs[1].action is ItemAction.REPLACED

    budget_adapt = await service.propose_adaptation(user_id, plan_id, "Keep it under R300")
    mock_planning_service._repository.update.return_value = plan
    applied = await service.apply_adaptation(user_id, plan_id, budget_adapt)

    budget_c = next(c for c in applied.constraints if c.type is ConstraintType.BUDGET_MAX)
    assert budget_c.numeric_value == Decimal("300")
    assert "R210" in (applied.title or "") or "R300" in (applied.title or "")
    assert applied.context is not None and applied.context.start_time is not None

