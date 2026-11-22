"""End-to-end API coverage for prompt time overrides, per-person budgets, and draft adaptation."""

from __future__ import annotations

import uuid
from collections.abc import AsyncGenerator
from decimal import Decimal
from uuid import UUID

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from app.api.deps import (
    get_planning_information_provider,
    get_planning_service,
)
from app.api.v1.auth import get_current_user
from app.application.planning.planning_service import PlanningService
from app.core.config import get_settings
from app.domain.entities.planning.plan import Plan
from app.domain.entities.planning.plan_item import PlanItem
from app.infrastructure.db.models import User
from app.infrastructure.planning.openstreetmap_provider import OpenStreetMapInformationProvider


class InMemoryPlanRepository:
    def __init__(self) -> None:
        self._plans: dict[UUID, Plan] = {}
        self._items: dict[UUID, list[PlanItem]] = {}

    async def create(self, plan: Plan) -> Plan:
        self._plans[plan.id] = plan
        self._items[plan.id] = list(plan.items)
        return plan

    async def get(self, plan_id: UUID, user_id: UUID) -> Plan | None:
        plan = self._plans.get(plan_id)
        if plan is None or plan.user_id != user_id:
            return None
        plan.items = list(self._items.get(plan_id, []))
        return plan

    async def list_for_user(self, user_id: UUID) -> list[Plan]:
        return [p for p in self._plans.values() if p.user_id == user_id]

    async def update(self, plan: Plan) -> Plan:
        self._plans[plan.id] = plan
        self._items[plan.id] = list(plan.items)
        return plan

    async def delete(self, plan_id: UUID, user_id: UUID) -> bool:
        plan = self._plans.get(plan_id)
        if plan is None or plan.user_id != user_id:
            return False
        del self._plans[plan_id]
        self._items.pop(plan_id, None)
        return True

    async def create_item(self, user_id: UUID, plan_id: UUID, item: PlanItem) -> PlanItem | None:
        if await self.get(plan_id, user_id) is None:
            return None
        self._items.setdefault(plan_id, []).append(item)
        return item

    async def get_item(self, user_id: UUID, plan_id: UUID, item_id: UUID) -> PlanItem | None:
        return next((i for i in self._items.get(plan_id, []) if i.id == item_id), None)

    async def list_items(self, user_id: UUID, plan_id: UUID) -> list[PlanItem] | None:
        if await self.get(plan_id, user_id) is None:
            return None
        return list(self._items.get(plan_id, []))

    async def update_item(self, user_id: UUID, plan_id: UUID, item: PlanItem) -> PlanItem | None:
        items = self._items.get(plan_id, [])
        for idx, existing in enumerate(items):
            if existing.id == item.id:
                items[idx] = item
                return item
        return None

    async def delete_item(self, user_id: UUID, plan_id: UUID, item_id: UUID) -> bool:
        items = self._items.get(plan_id, [])
        remaining = [i for i in items if i.id != item_id]
        if len(remaining) == len(items):
            return False
        self._items[plan_id] = remaining
        return True


@pytest.fixture
async def planning_client(app: FastAPI) -> AsyncGenerator[AsyncClient]:
    user = User(id=uuid.uuid4(), email="planning-flow@example.com")
    repository = InMemoryPlanRepository()
    offline_provider = OpenStreetMapInformationProvider(enable_network=False)

    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_planning_service] = lambda: PlanningService(repository)
    app.dependency_overrides[get_planning_information_provider] = lambda: offline_provider

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        yield client
    app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_request_date_time_override_flags_and_per_person_budget_persistence(
    planning_client: AsyncClient,
) -> None:
    prefix = get_settings().api_v1_prefix

    # 1. Default flags (override_date=False, override_time=False) must NOT let default morning
    # picker time overwrite a prompt's inferred evening/dinner window, and R300 pp scales for 2.
    res = await planning_client.post(
        f"{prefix}/planning/requests",
        json={
            "request": "Dinner tonight with a friend, R300 each, near Bo-Kaap and Kloof Street",
            "start_time": "2026-11-14T09:00:00+02:00",
            "override_date": False,
            "override_time": False,
        },
    )
    assert res.status_code == 201
    plan = res.json()
    plan_id = plan["id"]
    u = plan["understanding"]

    assert u["start_time"] == "18:00"
    assert u["time_window"] == "evening"
    # "tonight" sets an explicit date_spec ("Today"), which override_date=False must preserve.
    assert u["date_spec"] == "Today"
    assert u["people_count"] == 2
    assert Decimal(str(u["budget_amount"])) == Decimal("600")
    assert Decimal(str(plan["budget"]["budget_maximum"])) == Decimal("600")
    assert any(
        c["type"] == "budget_max" and Decimal(str(c["numeric_value"])) == Decimal("600")
        for c in plan["constraints"]
    )
    assert "budget_per_person" not in u["preferences"]

    # Reload via GET /plans/{id} and ensure reconstructed understanding matches persisted intent.
    reloaded = await planning_client.get(f"{prefix}/planning/plans/{plan_id}")
    assert reloaded.status_code == 200
    reloaded_u = reloaded.json()["understanding"]
    assert Decimal(str(reloaded_u["budget_amount"])) == Decimal("600")
    assert "budget_per_person" not in reloaded_u["preferences"]

    # 1b. When no date is in the prompt, override_date=False still fills the picker date
    # while keeping override_time=False from clobbering an inferred evening window.
    undated_res = await planning_client.post(
        f"{prefix}/planning/requests",
        json={
            "request": "Dinner with a friend in Gardens",
            "start_time": "2026-11-14T09:00:00+02:00",
            "override_date": False,
            "override_time": False,
        },
    )
    assert undated_res.status_code == 201
    uu = undated_res.json()["understanding"]
    assert uu["date_spec"] == "2026-11-14"
    assert uu["start_time"] == "18:00"
    assert uu["time_window"] == "evening"

    # 2. Explicit picker overrides (override_date=True, override_time=True) replace prompt time
    # and mark time_confidence as exact.
    res_override = await planning_client.post(
        f"{prefix}/planning/requests",
        json={
            "request": "Dinner tonight with a friend",
            "start_time": "2026-11-20T17:30:00Z",  # 19:30 SAST in Cape Town
            "override_date": True,
            "override_time": True,
        },
    )
    assert res_override.status_code == 201
    ou = res_override.json()["understanding"]
    assert ou["date_spec"] == "2026-11-20"
    assert ou["start_time"] == "19:30"
    assert ou["time_confidence"] == "exact"
    assert ou["time_window"] == "from_19:30"
    assert ou["end_time"] is None


@pytest.mark.asyncio
async def test_draft_proposal_adapt_and_apply_flow(planning_client: AsyncClient) -> None:
    prefix = get_settings().api_v1_prefix

    create_res = await planning_client.post(
        f"{prefix}/planning/requests",
        json={"request": "Morning coffee and a museum in Cape Town under R600"},
    )
    assert create_res.status_code == 201
    plan_id = create_res.json()["id"]

    rec_res = await planning_client.get(f"{prefix}/planning/plans/{plan_id}/recommendations")
    assert rec_res.status_code == 200
    eligible = [c for c in rec_res.json()["candidates"] if c["is_eligible"]]
    food_cand = next(c for c in eligible if c["category"] == "food")
    culture_cand = next(c for c in eligible if c["category"] == "culture")

    proposed_items = [
        {
            "option_id": food_cand["option_id"],
            "option_type": food_cand["option_type"],
            "position": 0,
            "start_time": "2026-09-26T09:30:00+02:00",
        },
        {
            "option_id": culture_cand["option_id"],
            "option_type": culture_cand["option_type"],
            "position": 1,
            "start_time": "2026-09-26T11:15:00+02:00",
        },
    ]

    adapt_res = await planning_client.post(
        f"{prefix}/planning/plans/{plan_id}/adapt",
        json={
            "request": f"Remove {culture_cand['name']} and keep it under R250",
            "proposed_items": proposed_items,
        },
    )
    assert adapt_res.status_code == 200
    adapt_data = adapt_res.json()
    assert Decimal(str(adapt_data["updated_budget_max"])) == Decimal("250")
    assert any(
        d["original_name"] == culture_cand["name"] and d["action"] in ("removed", "replaced")
        for d in adapt_data["diffs"]
    )

    apply_res = await planning_client.post(
        f"{prefix}/planning/plans/{plan_id}/adapt/apply",
        json={
            "request": f"Remove {culture_cand['name']} and keep it under R250",
            "proposed_items": proposed_items,
        },
    )
    assert apply_res.status_code == 200

    final_res = await planning_client.get(f"{prefix}/planning/plans/{plan_id}")
    assert final_res.status_code == 200
    final_plan = final_res.json()
    assert len(final_plan["items"]) >= 1
    assert Decimal(str(final_plan["understanding"]["budget_amount"])) == Decimal("250")
