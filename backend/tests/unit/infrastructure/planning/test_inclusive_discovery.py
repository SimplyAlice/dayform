"""Tests for geographic inclusivity, community discovery, and transit equity."""
from __future__ import annotations

import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

import pytest

from app.application.planning.decision_service import PlanningDecisionService
from app.application.planning.information import OptionSearchCriteria, PlanningInformationService
from app.application.planning.understanding_service import DeterministicUnderstandingEngine
from app.domain.entities.mobility.models import MobilityRequirement
from app.domain.entities.planning.areas import AreaStatus, classify_in_area, resolve_area_scope
from app.domain.entities.planning.decision import DecisionCriteria
from app.domain.entities.planning.information import InformationCategory
from app.infrastructure.mobility.geo import is_in_cape_town_service_area
from app.infrastructure.mobility.providers.golden_arrow_provider import GoldenArrowProvider
from app.infrastructure.mobility.providers.myciti_provider import MyCiTiProvider
from app.infrastructure.mobility.providers.prasa_provider import PrasaProvider
from app.infrastructure.planning.openstreetmap_provider import (
    _SHARED_LIVE_OSM_CACHE,
    _SHARED_LIVE_OSM_CACHE_EXPIRY,
    OpenStreetMapInformationProvider,
)


def _mock_urlopen_json(payload: object) -> MagicMock:
    resp = MagicMock()
    resp.__enter__.return_value = resp
    resp.__exit__.return_value = False
    resp.read.return_value = json.dumps(payload).encode("utf-8")
    return resp


def test_cape_flats_and_township_localities_have_distinct_scopes_and_metro_coverage() -> None:
    expected_radii = {
        "Khayelitsha": 4.8,
        "Mitchells Plain": 4.5,
        "Athlone": 3.0,
        "Gugulethu": 2.8,
        "Langa": 2.0,
        "Nyanga": 2.6,
        "Philippi": 3.5,
        "Delft": 3.5,
    }
    for area_name, radius in expected_radii.items():
        scope = resolve_area_scope(area_name)
        assert scope is not None, f"Missing AreaScope for {area_name}"
        assert scope.radius_km == radius
        assert is_in_cape_town_service_area(f"Main Road, {area_name}, Cape Town") is True

    # Postal-district misattribution override: Gugulethu Seven Memorial sits inside Gugulethu
    # even when OSM administrative tags include "Elsiesriver" (>4 km away).
    gugulethu_scope = resolve_area_scope("Gugulethu")
    assert gugulethu_scope is not None
    g7_verdict = classify_in_area(
        gugulethu_scope,
        address="Steve Biko Drive, Elsiesriver, Cape Town",
        location="Cape Town",
        latitude=-33.9674,
        longitude=18.5679,
    )
    assert g7_verdict.status is AreaStatus.MATCH

    # Genuine cross-suburb venues remain strictly rejected.
    sea_point_verdict = classify_in_area(
        gugulethu_scope,
        address="Main Road, Sea Point, Cape Town",
        location="Cape Town",
        latitude=-33.9180,
        longitude=18.3880,
    )
    assert sea_point_verdict.status is AreaStatus.OUTSIDE


def test_understanding_parses_community_venues_shisanyama_and_temporal_stops() -> None:
    engine = DeterministicUnderstandingEngine()

    rands = engine.parse("Visit Rands Cape Town in Khayelitsha Saturday")
    assert rands.location == "Khayelitsha"
    assert "Rands Cape Town" in rands.requested_places

    shisanyama = engine.parse("Shisanyama in Gugulethu Saturday for two under R400")
    assert shisanyama.location == "Gugulethu"
    assert shisanyama.budget_amount == Decimal("400")
    assert "meal" in shisanyama.experience_requirements

    guga = engine.parse("Explore Guga S'Thebe Cultural Centre and Langa Heritage Museum in Langa")
    assert guga.location == "Langa"
    assert any("Guga S'Thebe" in p for p in guga.requested_places)
    assert any("Langa Heritage Museum" in p for p in guga.requested_places)

    isivivana = engine.parse("Visit Isivivana Centre in Khayelitsha")
    assert isivivana.location == "Khayelitsha"
    assert "Isivivana Centre" in isivivana.requested_places

    free_text_suburb = engine.parse("Afternoon walk in Bishop Lavis Saturday")
    assert free_text_suburb.location == "Bishop Lavis"


@pytest.mark.asyncio
async def test_public_transit_providers_serve_khayelitsha_langa_gugulethu_mitchells_plain_philippi_and_delft() -> None:
    prasa = PrasaProvider()
    myciti = MyCiTiProvider()
    gabs = GoldenArrowProvider()

    # PRASA Central Line
    for dest in ("Langa", "Philippi", "Mitchells Plain", "Khayelitsha"):
        opts = await prasa.get_options(
            MobilityRequirement(
                origin="Cape Town Station, Cape Town",
                destination=f"Main Road, {dest}, Cape Town",
            )
        )
        assert len(opts) >= 1, f"Expected PRASA Central Line option for {dest}"
        assert any("Central Line" in o.summary for o in opts)

    # MyCiTi N2 Express
    for dest in ("Khayelitsha", "Mitchells Plain"):
        opts = await myciti.get_options(
            MobilityRequirement(
                origin="Civic Centre, Cape Town",
                destination=f"Town Centre, {dest}, Cape Town",
            )
        )
        assert len(opts) >= 1, f"Expected MyCiTi N2 Express option for {dest}"

    # Golden Arrow
    for dest in ("Langa", "Gugulethu", "Nyanga", "Philippi", "Delft"):
        opts = await gabs.get_options(
            MobilityRequirement(
                origin="Cape Town CBD, Cape Town",
                destination=f"Main Road, {dest}, Cape Town",
            )
        )
        assert len(opts) >= 1, f"Expected Golden Arrow option for {dest}"


@pytest.mark.asyncio
async def test_community_gazetteer_resolves_required_five_venues_without_fabricating_prices() -> None:
    _SHARED_LIVE_OSM_CACHE.clear()
    _SHARED_LIVE_OSM_CACHE_EXPIRY.clear()

    provider = OpenStreetMapInformationProvider(enable_network=True, timeout_seconds=1.5)
    service = PlanningDecisionService(PlanningInformationService(provider))

    with patch("urllib.request.urlopen", return_value=_mock_urlopen_json([])):
        khay = await service.recommend(
            DecisionCriteria(location="Khayelitsha", requested_places=("Rands Cape Town", "Isivivana Centre"))
        )
        langa = await service.recommend(
            DecisionCriteria(
                location="Langa",
                requested_places=("Guga S'Thebe Cultural Centre", "Langa Heritage Museum"),
            )
        )
        gugs = await service.recommend(
            DecisionCriteria(location="Gugulethu", requested_places=("Gugulethu Seven Memorial",))
        )

    khay_names = {c.name for c in khay.candidates if c.is_eligible}
    assert "Rands Cape Town" in khay_names
    assert "Isivivana Centre" in khay_names
    rands_cand = next(c for c in khay.candidates if c.name == "Rands Cape Town")
    assert rands_cand.cost is None
    assert rands_cand.opening_hours is None

    langa_names = {c.name for c in langa.candidates if c.is_eligible}
    assert "Guga S'Thebe Cultural Centre" in langa_names
    assert "Langa Heritage Museum" in langa_names

    gugs_names = {c.name for c in gugs.candidates if c.is_eligible}
    assert "Gugulethu Seven Memorial" in gugs_names


@pytest.mark.asyncio
async def test_overpass_area_discovery_surfaces_named_venues_and_filters_generic_placeholders() -> None:
    _SHARED_LIVE_OSM_CACHE.clear()
    _SHARED_LIVE_OSM_CACHE_EXPIRY.clear()

    overpass_payload = {
        "elements": [
            {
                "type": "node",
                "id": 6039236742,
                "lat": -34.0214,
                "lon": 18.6647,
                "tags": {"amenity": "bar", "name": "Shebeen"},
            },
            {
                "type": "node",
                "id": 12258472291,
                "lat": -34.0452,
                "lon": 18.6677,
                "tags": {
                    "amenity": "cafe",
                    "name": "Siki's Kofee Kafe",
                    "addr:street": "Ntaba Street",
                    "website": "https://sikiskoffee.co.za/",
                },
            },
            {
                "type": "node",
                "id": 5621570184,
                "lat": -34.0490,
                "lon": 18.6906,
                "tags": {
                    "tourism": "museum",
                    "name": "18 Gangster Museum",
                    "addr:street": "Dullah Omar Street",
                    "website": "https://www.18gm.co.za/",
                },
            },
        ]
    }

    provider = OpenStreetMapInformationProvider(enable_network=True, timeout_seconds=1.5)
    requested_urls: list[str] = []

    def _route_urlopen(req: object, timeout: float | None = None) -> MagicMock:
        del timeout
        url = req.full_url if hasattr(req, "full_url") else str(req)
        requested_urls.append(url)
        if "overpass-api.de" in url:
            return _mock_urlopen_json(overpass_payload)
        if "photon.komoot.io" in url:
            return _mock_urlopen_json({"features": []})
        return _mock_urlopen_json([])

    with patch("urllib.request.urlopen", side_effect=_route_urlopen):
        places = await provider.find_places(OptionSearchCriteria(location="Khayelitsha"))

    assert not any("nominatim.openstreetmap.org" in u for u in requested_urls)
    names = {p.name for p in places}
    assert "Siki's Kofee Kafe" in names
    assert "18 Gangster Museum" in names
    assert "Shebeen" not in names
    museum = next(p for p in places if p.name == "18 Gangster Museum")
    assert museum.category is InformationCategory.CULTURE


@pytest.mark.asyncio
async def test_prasa_prefers_direct_central_line_for_langa_over_radius_matched_lines() -> None:
    prasa = PrasaProvider()
    opts = await prasa.get_options(
        MobilityRequirement(
            origin="Cape Town CBD",
            destination="Washington St, Langa, Cape Town",
        )
    )
    assert len(opts) >= 1
    assert "Central Line" in opts[0].summary
    assert all("Southern Line" not in o.summary for o in opts)


@pytest.mark.asyncio
async def test_transit_providers_reject_intra_suburb_hops_and_cover_sub_precincts() -> None:
    prasa = PrasaProvider()
    myciti = MyCiTiProvider()
    gabs = GoldenArrowProvider()

    # Intra-suburb hops MUST NOT claim rail, N2 Express, or inter-hub Golden Arrow buses.
    for orig, dest in (
        ("8 Mzala Street, Khayelitsha, Cape Town", "6 Makabeni Road, Khayelitsha, Cape Town"),
        ("Washington St, Langa, Cape Town", "King Langalibalele Dr, Langa, Cape Town"),
        ("Main Road, Mitchells Plain, Cape Town", "Town Centre, Mitchells Plain, Cape Town"),
    ):
        req = MobilityRequirement(origin=orig, destination=dest)
        assert await prasa.get_options(req) == []
        assert await myciti.get_options(req) == []
        assert await gabs.get_options(req) == []

    # Outer sub-precincts route cleanly to/from Cape Town CBD.
    myciti_ilitha = await myciti.get_options(
        MobilityRequirement(origin="Cape Town CBD", destination="7 Ntaba Street, Ilitha Park, Cape Town")
    )
    assert any("D01" in o.summary for o in myciti_ilitha)
    assert all(o.cost_is_estimated for o in myciti_ilitha)

    myciti_westridge = await myciti.get_options(
        MobilityRequirement(origin="Cape Town CBD", destination="Main Road, Westridge, Cape Town")
    )
    assert any("D03" in o.summary for o in myciti_westridge)

    gabs_delft_south = await gabs.get_options(
        MobilityRequirement(origin="Cape Town CBD", destination="508 Delft Main Road, Delft South, Cape Town")
    )
    assert len(gabs_delft_south) >= 1
    assert gabs_delft_south[0].cost_is_unknown is True

    gabs_gugulethu = await gabs.get_options(
        MobilityRequirement(origin="Cape Town CBD", destination="Steve Biko Drive, Gugulethu, Cape Town")
    )
    assert len(gabs_gugulethu) >= 1


def test_nominatim_rate_limiter_enforces_spacing_and_fast_fails_on_backlog() -> None:
    from app.infrastructure.planning.openstreetmap_provider import NominatimRateLimiter

    now_val = [100.0]
    sleeps: list[float] = []

    def fake_clock() -> float:
        return now_val[0]

    def fake_sleep(seconds: float) -> None:
        sleeps.append(round(seconds, 2))
        now_val[0] += seconds

    limiter = NominatimRateLimiter(
        min_interval_seconds=1.1,
        max_queue_wait_seconds=2.2,
        clock=fake_clock,
        sleeper=fake_sleep,
    )

    assert limiter.acquire() is True  # slot 100.0 -> next 101.1
    assert limiter.acquire() is True  # waits 1.1s, advances clock to 101.1 -> next 102.2
    assert limiter.acquire() is True  # waits 1.1s, advances clock to 102.2 -> next 103.3
    assert sleeps == [1.1, 1.1]

    # Reset clock to burst scenario without advancing: queue exceeds max_wait -> shed immediately.
    now_val[0] = 200.0
    limiter.reset_for_tests()
    assert limiter.acquire(skip_sleep=True) is True  # slot 200.0 -> next 201.1
    assert limiter.acquire(skip_sleep=True) is True  # wait 1.1 <= 2.2 -> next 202.2
    assert limiter.acquire(skip_sleep=True) is True  # wait 2.2 <= 2.2 -> next 203.3
    assert limiter.acquire(skip_sleep=True) is False  # wait 3.3 > 2.2 -> shed!


def test_discover_endpoint_returns_public_cache_header_and_no_db_dependency() -> None:
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    from app.api.deps import get_planning_information_service
    from app.api.v1.planning.information import router as info_router

    app = FastAPI()
    app.include_router(info_router, prefix="/api/v1/planning")
    fake_provider = OpenStreetMapInformationProvider(enable_network=False)
    app.dependency_overrides[get_planning_information_service] = lambda: PlanningInformationService(
        fake_provider
    )
    client = TestClient(app)
    res = client.get("/api/v1/planning/options/discover", params={"location": "Langa"})
    assert res.status_code == 200
    assert res.headers.get("Cache-Control") == "public, max-age=300"
    payload = res.json()
    assert payload["data_source"] == "openstreetmap"
    assert isinstance(payload["items"], list)
    assert "provider_status" in payload


def test_provider_request_gate_pacing_backlog_shedding_and_cooldown_recovery() -> None:
    from app.infrastructure.planning.openstreetmap_provider import ProviderRequestGate

    now = [10.0]
    sleeps: list[float] = []

    def fake_clock() -> float:
        return now[0]

    def fake_sleep(seconds: float) -> None:
        sleeps.append(round(seconds, 2))
        now[0] += seconds

    # Nominatim-class spacing (1.1s) + Photon-class spacing (0.45s)
    photon_gate = ProviderRequestGate(
        min_interval_seconds=0.45,
        max_queue_wait_seconds=1.0,
        clock=fake_clock,
        sleeper=fake_sleep,
    )
    assert photon_gate.acquire() is True
    assert photon_gate.acquire() is True
    assert sleeps == [0.45]

    # 429 cooldown blocks immediately and recovers after expiry
    photon_gate.record_throttled(45.0)
    assert photon_gate.is_in_cooldown() is True
    assert photon_gate.acquire() is False
    now[0] += 45.1
    assert photon_gate.is_in_cooldown() is False
    assert photon_gate.acquire() is True
    photon_gate.record_success()

    # Two consecutive transient errors trip circuit breaker; success resets counter
    photon_gate.record_failure(20.0)
    assert photon_gate.is_in_cooldown() is False
    photon_gate.record_failure(20.0)
    assert photon_gate.is_in_cooldown() is True
    now[0] += 20.1
    assert photon_gate.is_in_cooldown() is False
    photon_gate.record_success()


@pytest.mark.asyncio
async def test_concurrent_identical_find_places_coalesces_to_one_upstream_call() -> None:
    import asyncio
    import threading

    _SHARED_LIVE_OSM_CACHE.clear()
    _SHARED_LIVE_OSM_CACHE_EXPIRY.clear()

    call_count = 0
    count_lock = threading.Lock()
    entered = threading.Event()

    def _slow_urlopen(req: object, timeout: float | None = None) -> MagicMock:
        nonlocal call_count
        del timeout
        url = req.full_url if hasattr(req, "full_url") else str(req)
        with count_lock:
            call_count += 1
        if "nominatim.openstreetmap.org" in url:
            entered.set()
            import time

            time.sleep(0.12)
            return _mock_urlopen_json(
                [
                    {
                        "osm_type": "node",
                        "osm_id": 771122,
                        "class": "amenity",
                        "type": "cafe",
                        "name": "Coalesced Brew House",
                        "lat": "-33.928",
                        "lon": "18.423",
                        "address": {"suburb": "Gardens", "road": "Kloof Street"},
                        "extratags": {},
                    }
                ]
            )
        return _mock_urlopen_json({"features": []})

    provider = OpenStreetMapInformationProvider(enable_network=True, timeout_seconds=2.0)
    criteria = OptionSearchCriteria(location="Gardens", query_terms=("Coalesced Brew House",))
    with patch("urllib.request.urlopen", side_effect=_slow_urlopen):
        results = await asyncio.gather(
            provider.find_places(criteria),
            provider.find_places(criteria),
            provider.find_places(criteria),
        )

    assert call_count == 1
    assert all(any(p.name == "Coalesced Brew House" for p in r) for r in results)


@pytest.mark.asyncio
async def test_genuine_empty_is_cached_while_throttled_and_errors_are_not_cached() -> None:
    import urllib.error

    _SHARED_LIVE_OSM_CACHE.clear()
    _SHARED_LIVE_OSM_CACHE_EXPIRY.clear()

    provider = OpenStreetMapInformationProvider(enable_network=True, timeout_seconds=1.5)

    # 1. Genuine empty (HTTP 200 []) IS cached on repeat lookup
    empty_calls = 0

    def _empty_urlopen(req: object, timeout: float | None = None) -> MagicMock:
        nonlocal empty_calls
        del timeout
        url = req.full_url if hasattr(req, "full_url") else str(req)
        empty_calls += 1
        if "photon.komoot.io" in url:
            return _mock_urlopen_json({"features": []})
        return _mock_urlopen_json([])

    empty_criteria = OptionSearchCriteria(
        location="Delft",
        query_terms=("Nonexistent Shisanyama Palace",),
    )
    with patch("urllib.request.urlopen", side_effect=_empty_urlopen):
        first_empty = await provider.find_places(empty_criteria)
        assert first_empty == []
        assert provider.last_outcome == "genuine_empty"
        calls_after_first = empty_calls
        second_empty = await provider.find_places(empty_criteria)
        assert second_empty == []
        assert provider.last_outcome == "cached"
        assert empty_calls == calls_after_first

    # 2. HTTP 429 throttled is NOT cached and recovers cleanly on next 200 OK
    throttle_criteria = OptionSearchCriteria(
        location="Nyanga",
        query_terms=("Unique Recovery Venue",),
    )
    throttle_err = urllib.error.HTTPError(
        "https://nominatim.openstreetmap.org/search",
        429,
        "Too Many Requests",
        hdrs=MagicMock(),
        fp=None,
    )
    with patch("urllib.request.urlopen", side_effect=throttle_err):
        throttled_res = await provider.find_places(throttle_criteria)
        assert throttled_res == []
        assert provider.last_outcome == "throttled"

    def _recover_urlopen(req: object, timeout: float | None = None) -> MagicMock:
        del timeout
        url = req.full_url if hasattr(req, "full_url") else str(req)
        if "nominatim.openstreetmap.org" in url:
            return _mock_urlopen_json(
                [
                    {
                        "osm_type": "node",
                        "osm_id": 883344,
                        "class": "amenity",
                        "type": "cafe",
                        "name": "Unique Recovery Venue",
                        "lat": "-33.989",
                        "lon": "18.584",
                        "address": {"suburb": "Nyanga", "road": "Sithandatu Avenue"},
                        "extratags": {},
                    }
                ]
            )
        return _mock_urlopen_json({"features": []})

    with patch("urllib.request.urlopen", side_effect=_recover_urlopen):
        recovered = await provider.find_places(throttle_criteria)
        assert any(p.name == "Unique Recovery Venue" for p in recovered)
        assert provider.last_outcome == "ok"


@pytest.mark.asyncio
async def test_isivivana_schedule_note_propagates_through_discover_and_candidate_read() -> None:
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    from app.api.deps import get_planning_information_service
    from app.api.v1.planning.information import DecisionCandidateRead
    from app.api.v1.planning.information import router as info_router

    _SHARED_LIVE_OSM_CACHE.clear()
    _SHARED_LIVE_OSM_CACHE_EXPIRY.clear()

    provider = OpenStreetMapInformationProvider(enable_network=True, timeout_seconds=1.5)
    info_service = PlanningInformationService(provider)
    decision_service = PlanningDecisionService(info_service)

    app = FastAPI()
    app.include_router(info_router, prefix="/api/v1/planning")
    app.dependency_overrides[get_planning_information_service] = lambda: info_service
    client = TestClient(app)

    with patch("urllib.request.urlopen", return_value=_mock_urlopen_json([])):
        res = client.get(
            "/api/v1/planning/options/discover",
            params={"query": "Isivivana Centre", "location": "Khayelitsha"},
        )
        assert res.status_code == 200
        payload = res.json()
        assert payload["provider_status"] in ("ok", "cached")
        isi = next(item for item in payload["items"] if item["name"] == "Isivivana Centre")
        assert "Bertha Movie House" in isi["metadata"].get("schedule_note", "")

        decision_res = await decision_service.recommend(
            DecisionCriteria(location="Khayelitsha", requested_places=("Isivivana Centre",))
        )
        cand = next(c for c in decision_res.candidates if c.name == "Isivivana Centre")
        cand_read = DecisionCandidateRead.from_candidate(cand)
        assert "Bertha Movie House" in cand_read.metadata.get("schedule_note", "")
        assert cand_read.latitude is not None and cand_read.longitude is not None


def test_activity_read_metadata_serialization_and_default_empty_dict() -> None:
    from uuid import uuid4

    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    from app.api.deps import get_planning_information_service
    from app.api.v1.auth import get_current_user
    from app.api.v1.planning.information import ActivityRead
    from app.api.v1.planning.information import router as info_router
    from app.domain.entities.planning.information import Activity

    with_meta = Activity(
        id=uuid4(),
        place_id=None,
        name="Guided Township Heritage Walk",
        location="Langa",
        category=InformationCategory.CULTURE,
        description="Local heritage walking tour.",
        duration_minutes=90,
        metadata={"schedule_note": "Confirm start time ahead.", "provider": "community"},
    )
    without_meta = Activity(
        id=uuid4(),
        place_id=None,
        name="Coastal Tidal Pool Dip",
        location="Kalk Bay",
        category=InformationCategory.NATURE,
        description="Morning swim at Dalebrook.",
        duration_minutes=45,
    )

    read_with = ActivityRead.from_entity(with_meta)
    assert read_with.metadata == {
        "schedule_note": "Confirm start time ahead.",
        "provider": "community",
    }
    read_without = ActivityRead.from_entity(without_meta)
    assert read_without.metadata == {}
    assert "metadata" in ActivityRead.model_json_schema()["properties"]
    assert ActivityRead.model_fields["metadata"].default_factory is dict

    class _StubInfoProvider:
        @property
        def source(self):  # type: ignore[no-untyped-def]
            from app.domain.entities.planning.information import InformationSource

            return InformationSource(data_source="stub", is_live=False, freshness="fixture")

        async def find_places(self, criteria):  # type: ignore[no-untyped-def]
            return []

        async def find_activities(self, criteria):  # type: ignore[no-untyped-def]
            return [with_meta, without_meta]

    app = FastAPI()
    app.include_router(info_router, prefix="/api/v1/planning")
    app.dependency_overrides[get_current_user] = lambda: object()
    app.dependency_overrides[get_planning_information_service] = lambda: PlanningInformationService(
        _StubInfoProvider()  # type: ignore[arg-type]
    )
    client = TestClient(app)
    res = client.get("/api/v1/planning/options/activities")
    assert res.status_code == 200
    items = res.json()["items"]
    assert items[0]["metadata"] == {
        "schedule_note": "Confirm start time ahead.",
        "provider": "community",
    }
    assert items[1]["metadata"] == {}


@pytest.mark.asyncio
async def test_isivivana_saved_item_and_actions_preserve_guidance_metadata_and_legacy_compatibility() -> None:
    from uuid import uuid4

    from app.api.v1.planning.router import PlanItemRead
    from app.application.planning.execution_service import PlanExecutionService
    from app.application.planning.selection_service import PlanSelectionService
    from app.domain.entities.planning.context import PlanningContext
    from app.domain.entities.planning.decision import CandidateType
    from app.domain.entities.planning.plan import Plan
    from app.domain.entities.planning.plan_item import PlanItem, PlanItemType
    from app.infrastructure.planning.openstreetmap_provider import COMMUNITY_VERIFIED_GAZETTEER

    isivivana = next(p for p in COMMUNITY_VERIFIED_GAZETTEER if p.name == "Isivivana Centre")
    owner_id = uuid4()
    plan_id = uuid4()
    plan = Plan(
        id=plan_id,
        user_id=owner_id,
        intention="Visit Khayelitsha",
        context=PlanningContext(plan_id=plan_id, location="Khayelitsha", group_size=2),
    )
    saved_items: list[PlanItem] = []

    class _StubPlanService:
        async def get_plan(self, user_id, plan_id):  # type: ignore[no-untyped-def]
            assert user_id == owner_id
            assert plan_id == plan.id
            return Plan(
                id=plan.id,
                user_id=owner_id,
                intention=plan.intention,
                context=plan.context,
                items=list(saved_items),
            )

        async def add_item(self, user_id, plan_id, item):  # type: ignore[no-untyped-def]
            assert user_id == owner_id
            assert plan_id == plan.id
            saved_items.append(item)
            return item

    info_provider = OpenStreetMapInformationProvider(enable_network=False)
    info_service = PlanningInformationService(info_provider)
    selection = PlanSelectionService(_StubPlanService(), info_service)  # type: ignore[arg-type]

    selected_item = await selection.select_option(
        owner_id,
        plan.id,
        isivivana.id,
        CandidateType.PLACE,
    )
    assert selected_item.description is not None
    assert "Bertha Movie House" in selected_item.description

    execution = PlanExecutionService(_StubPlanService(), info_service)  # type: ignore[arg-type]
    actions_result = await execution.get_plan_actions(owner_id, plan.id)
    assert len(actions_result.items) == 1
    item_actions = actions_result.items[0]
    assert item_actions.source_url == "https://isivivanacentre.org.za"
    assert item_actions.latitude == pytest.approx(-34.0491)
    assert item_actions.longitude == pytest.approx(18.6736)
    assert item_actions.provider_source == "community_open_data"
    assert item_actions.metadata is not None
    assert "Bertha Movie House" in item_actions.metadata["schedule_note"]

    # Legacy saved item with description=None still hydrates community metadata cleanly
    legacy_item = PlanItem(
        plan_id=plan.id,
        name="Isivivana Centre",
        item_type=PlanItemType.ACTIVITY,
        description=None,
        location="8 Mzala Street, Khayelitsha, Cape Town",
        position=0,
    )
    legacy_read = PlanItemRead.from_item(legacy_item)
    assert legacy_read.description is not None
    assert "Bertha Movie House" in legacy_read.description
    assert legacy_read.source_url == "https://isivivanacentre.org.za"
    assert "Bertha Movie House" in legacy_read.metadata["schedule_note"]

    # Unknown custom stop without metadata remains clean with empty dict
    custom_item = PlanItem(
        plan_id=plan.id,
        name="Custom Private Gathering Spot",
        item_type=PlanItemType.OTHER,
        description=None,
        location="Cape Town",
        position=1,
    )
    custom_read = PlanItemRead.from_item(custom_item)
    assert custom_read.metadata == {}
    assert custom_read.source_url is None
    assert custom_read.latitude is None
    assert custom_read.longitude is None


def test_lookup_known_place_or_activity_rejects_substrings_and_disambiguates_localities() -> None:
    from uuid import uuid4

    from app.api.v1.planning.router import PlanItemRead
    from app.domain.entities.planning.information import Place
    from app.domain.entities.planning.plan_item import PlanItem, PlanItemType
    from app.infrastructure.planning.openstreetmap_provider import (
        lookup_known_place_or_activity,
    )

    plan_id = uuid4()

    # 1. Generic words, partial substrings, and unrelated venues must NOT inherit metadata
    for unrelated_name in (
        "Centre",
        "Garden",
        "House",
        "Museum",
        "Olympia Cafe Gardens",
        "Private Courtyard Studio",
    ):
        assert lookup_known_place_or_activity(unrelated_name, "Cape Town") is None
        item = PlanItem(
            plan_id=plan_id,
            name=unrelated_name,
            item_type=PlanItemType.ACTIVITY,
            description=None,
            location="Cape Town",
            position=0,
        )
        read = PlanItemRead.from_item(item)
        assert read.metadata == {}, f"Unexpected metadata inherited for {unrelated_name!r}"
        assert read.source_url is None
        assert read.latitude is None
        assert read.longitude is None
        assert read.description is None

    # 2. Exact matches with matching suburb, omitted location, or generic city/country labels
    isivivana = lookup_known_place_or_activity("Isivivana Centre", "Khayelitsha")
    assert isivivana is not None
    assert isivivana.name == "Isivivana Centre"
    assert lookup_known_place_or_activity("Isivivana Centre", None) is isivivana
    assert lookup_known_place_or_activity("Isivivana Centre", "Cape Town") is isivivana
    assert lookup_known_place_or_activity("Isivivana Centre", "South Africa") is isivivana
    assert lookup_known_place_or_activity("Isivivana Centre", "Western Cape") is isivivana

    guga = lookup_known_place_or_activity("Guga S'Thebe Cultural Centre", "Langa")
    assert guga is not None
    assert guga.name == "Guga S'Thebe Cultural Centre"

    kloof = lookup_known_place_or_activity("Kloof Street House", "30 Kloof St, Gardens, Cape Town")
    assert kloof is not None
    assert kloof.name == "Kloof Street House"

    # 3. Single exact match with a clearly conflicting known suburb must be rejected
    assert (
        lookup_known_place_or_activity("Kloof Street House", "12 Main Road, Kalk Bay, Cape Town")
        is None
    )
    assert (
        lookup_known_place_or_activity("Isivivana Centre", "10 Kloof Street, Gardens, Cape Town")
        is None
    )
    olympia_kalk_bay = Place(
        id=uuid4(),
        name="Olympia Cafe",
        location="Kalk Bay",
        category=InformationCategory.FOOD,
        description="Harbour bakery in Kalk Bay.",
        address="134 Main Road, Kalk Bay, Cape Town",
        latitude=-34.1282,
        longitude=18.4480,
        source="openstreetmap",
        source_url="https://example.org/olympia-kalk-bay",
        metadata={"suburb": "Kalk Bay"},
    )
    assert (
        lookup_known_place_or_activity(
            "Olympia Cafe",
            "95 Kloof Street, Gardens, Cape Town",
            extra_places=[olympia_kalk_bay],
        )
        is None
    )
    assert (
        lookup_known_place_or_activity(
            "Olympia Cafe Gardens",
            "95 Kloof Street, Gardens, Cape Town",
            extra_places=[olympia_kalk_bay],
        )
        is None
    )
    assert (
        lookup_known_place_or_activity(
            "Olympia Cafe",
            "134 Main Road, Kalk Bay, Cape Town",
            extra_places=[olympia_kalk_bay],
        )
        is olympia_kalk_bay
    )

    # 4. Explicit structured metadata.alt_name alias succeeds
    langa_alias = lookup_known_place_or_activity("Museum (Old Pass Court)", "Langa")
    assert langa_alias is not None
    assert langa_alias.name == "Langa Heritage Museum"

    # 5. Ambiguous exact names in different localities disambiguate only with locality
    roastery_kalk_bay = Place(
        id=uuid4(),
        name="Harbour Roastery",
        location="Kalk Bay",
        category=InformationCategory.FOOD,
        description="Coffee roastery in Kalk Bay.",
        address="12 Main Road, Kalk Bay, Cape Town",
        latitude=-34.1281,
        longitude=18.4485,
        source="openstreetmap",
        source_url="https://example.org/kalk-bay",
        metadata={"suburb": "Kalk Bay"},
    )
    roastery_gardens = Place(
        id=uuid4(),
        name="Harbour Roastery",
        location="Gardens",
        category=InformationCategory.FOOD,
        description="Coffee roastery in Gardens.",
        address="45 Kloof Street, Gardens, Cape Town",
        latitude=-33.9310,
        longitude=18.4105,
        source="openstreetmap",
        source_url="https://example.org/gardens",
        metadata={"suburb": "Gardens"},
    )
    extra = [roastery_kalk_bay, roastery_gardens]

    matched_kb = lookup_known_place_or_activity("Harbour Roastery", "Kalk Bay, Cape Town", extra_places=extra)
    assert matched_kb is roastery_kalk_bay

    matched_gardens = lookup_known_place_or_activity("Harbour Roastery", "Gardens", extra_places=extra)
    assert matched_gardens is roastery_gardens

    # Ambiguous / missing locality must return None rather than guessing
    assert lookup_known_place_or_activity("Harbour Roastery", None, extra_places=extra) is None
    assert lookup_known_place_or_activity("Harbour Roastery", "Cape Town", extra_places=extra) is None
