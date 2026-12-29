"""Unit tests for dynamic destination discovery beyond the static catalog."""
from __future__ import annotations

import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

import pytest

from app.application.planning.decision_service import PlanningDecisionService
from app.application.planning.information import OptionSearchCriteria, PlanningInformationService
from app.application.planning.understanding_service import DeterministicUnderstandingEngine
from app.domain.entities.planning.areas import AreaStatus, classify_in_area, resolve_area_scope
from app.domain.entities.planning.decision import DecisionCriteria, ReasonOutcome, ReasonType
from app.domain.entities.planning.information import FreshnessKind, InformationCategory
from app.infrastructure.mobility.geo import resolve_locality
from app.infrastructure.planning.openstreetmap_provider import (
    _SHARED_LIVE_OSM_CACHE,
    _SHARED_LIVE_OSM_CACHE_EXPIRY,
    OpenStreetMapInformationProvider,
)


def _mock_urlopen_payload(payload: list[dict[str, object]]) -> MagicMock:
    resp = MagicMock()
    resp.__enter__.return_value = resp
    resp.__exit__.return_value = False
    resp.read.return_value = json.dumps(payload).encode("utf-8")
    return resp


def test_understanding_extracts_out_of_catalog_venues_and_outer_peninsula_suburbs() -> None:
    engine = DeterministicUnderstandingEngine()

    kalk_bay = engine.parse(
        "Visit Ink Box Art Gallery in Kalk Bay Saturday morning under R300"
    )
    assert kalk_bay.location == "Kalk Bay"
    assert kalk_bay.location_is_inferred is False
    assert "Ink Box Art Gallery" in kalk_bay.requested_places
    assert kalk_bay.budget_amount == Decimal("300")

    noordhoek = engine.parse(
        "Relaxed brunch at The Foodbarn Bakery in Noordhoek for two people"
    )
    assert noordhoek.location == "Noordhoek"
    assert "The Foodbarn Bakery" in noordhoek.requested_places

    scarborough = engine.parse("Quiet coastal coffee in Scarborough this Sunday")
    assert scarborough.location == "Scarborough"

    false_bay = engine.parse("Explore galleries and coffee around False Bay")
    assert false_bay.location == "False Bay"


def test_nominatim_postal_codes_and_wards_do_not_corrupt_suburb_resolution() -> None:
    raw_nominatim = (
        "Ink Box Art Gallery, 88 Main Road, Kalk Bay, "
        "Cape Town Ward 64, City of Cape Town, Western Cape, 7990, South Africa"
    )
    assert resolve_locality(raw_nominatim) == "kalk bay"

    kalk_scope = resolve_area_scope("Kalk Bay")
    assert kalk_scope is not None
    verdict = classify_in_area(
        kalk_scope,
        address=raw_nominatim,
        location="Cape Town",
        latitude=-34.1286,
        longitude=18.4481,
    )
    assert verdict.status is AreaStatus.MATCH

    # Coordinate-verified dynamic OSM place whose street address lacks suburb text
    coord_only_verdict = classify_in_area(
        kalk_scope,
        address="88 Main Road, Cape Town",
        location="Cape Town",
        latitude=-34.1286,
        longitude=18.4481,
    )
    assert coord_only_verdict.status is AreaStatus.MATCH

    # Cross-suburb venue in Sea Point remains strictly rejected for Kalk Bay
    sea_point_verdict = classify_in_area(
        kalk_scope,
        address="120 Regent Road, Sea Point, Cape Town",
        location="Cape Town",
        latitude=-33.9180,
        longitude=18.3880,
    )
    assert sea_point_verdict.status is AreaStatus.OUTSIDE


@pytest.mark.asyncio
async def test_dynamic_discovery_resolves_ink_box_art_gallery_with_deterministic_uuid() -> None:
    payload = [
        {
            "osm_type": "node",
            "osm_id": 987654321,
            "class": "shop",
            "type": "art",
            "name": "Ink Box Art Gallery",
            "display_name": (
                "Ink Box Art Gallery, Main Road, Kalk Bay, "
                "Cape Town Ward 64, City of Cape Town, Western Cape, 7990, South Africa"
            ),
            "lat": "-34.1286",
            "lon": "18.4481",
            "address": {
                "house_number": "88",
                "road": "Main Road",
                "suburb": "Kalk Bay",
                "city": "Cape Town",
                "postcode": "7990",
            },
            "extratags": {
                "website": "https://inkboxartgallery.example.za",
                "opening_hours": "Tu-Su 09:30-16:30",
                "wheelchair": "yes",
            },
        },
        # Out-of-region homonym in Johannesburg must be rejected by Western Cape coordinate guard
        {
            "osm_type": "node",
            "osm_id": 111111111,
            "class": "tourism",
            "type": "gallery",
            "name": "Ink Box Art Gallery North",
            "display_name": "Ink Box Art Gallery North, Rosebank, Johannesburg",
            "lat": "-26.1467",
            "lon": "28.0436",
            "address": {"suburb": "Rosebank", "city": "Johannesburg"},
        },
    ]

    _SHARED_LIVE_OSM_CACHE.clear()
    _SHARED_LIVE_OSM_CACHE_EXPIRY.clear()

    provider = OpenStreetMapInformationProvider(enable_network=True, timeout_seconds=1.5)
    info_service = PlanningInformationService(provider)
    decision_service = PlanningDecisionService(info_service)

    criteria = DecisionCriteria(
        location="Kalk Bay",
        maximum_cost=Decimal("300"),
        requested_places=("Ink Box Art Gallery",),
    )

    with patch("urllib.request.urlopen", return_value=_mock_urlopen_payload(payload)) as mocked_http:
        result = await decision_service.recommend(criteria)
        assert mocked_http.call_count == 1

        # Repeat call hits process TTL cache without making a second external request
        second_result = await decision_service.recommend(criteria)
        assert mocked_http.call_count == 1

    ink_box = next((c for c in result.candidates if c.name == "Ink Box Art Gallery"), None)
    assert ink_box is not None
    assert ink_box.is_eligible is True
    assert ink_box.category is InformationCategory.CULTURE
    assert ink_box.freshness == FreshnessKind.LIVE
    assert ink_box.cost is None  # Never fabricated when OSM has no verified tariff
    assert ink_box.opening_hours == "Tu-Su 09:30-16:30"
    assert ink_box.source_url == "https://inkboxartgallery.example.za"
    assert ink_box.address == "88 Main Road, Kalk Bay, Cape Town"
    assert ink_box.metadata.get("osm_id") == "node/987654321"
    assert ink_box.metadata.get("suburb") == "Kalk Bay"
    assert ink_box.metadata.get("wheelchair") == "yes"
    assert any(
        r.type is ReasonType.LOCATION and r.outcome is ReasonOutcome.SUPPORTED
        for r in ink_box.reasons
    )
    assert all(c.name != "Ink Box Art Gallery North" for c in result.candidates)

    # Deterministic UUID5 across calls and get_place resolution
    ink_box_second = next(c for c in second_result.candidates if c.name == "Ink Box Art Gallery")
    assert ink_box.option_id == ink_box_second.option_id
    resolved_place = await provider.get_place(ink_box.option_id)
    assert resolved_place is not None
    assert resolved_place.name == "Ink Box Art Gallery"


@pytest.mark.asyncio
async def test_dynamic_discovery_triggers_even_in_catalog_rich_city_bowl_for_named_non_catalog_venue() -> None:
    """Even though City Bowl has >3 catalog items, an explicit out-of-catalog bookshop still queries OSM."""
    payload = [
        {
            "osm_type": "node",
            "osm_id": 44556677,
            "class": "shop",
            "type": "books",
            "name": "Clarke's Bookshop",
            "display_name": "Clarke's Bookshop, 199 Long Street, Cape Town CBD, Cape Town",
            "lat": "-33.9247",
            "lon": "18.4167",
            "address": {
                "house_number": "199",
                "road": "Long Street",
                "suburb": "Cape Town CBD",
            },
            "extratags": {
                "website": "https://clarkesbooks.co.za/",
                "wikidata": "Q12345678",
            },
        }
    ]

    _SHARED_LIVE_OSM_CACHE.clear()
    _SHARED_LIVE_OSM_CACHE_EXPIRY.clear()

    provider = OpenStreetMapInformationProvider(enable_network=True, timeout_seconds=1.5)
    with patch("urllib.request.urlopen", return_value=_mock_urlopen_payload(payload)):
        places = await provider.find_places(
            OptionSearchCriteria(
                location="City Bowl",
                query_terms=("Clarke's Bookshop",),
            )
        )

    clarkes = next((p for p in places if p.name == "Clarke's Bookshop"), None)
    assert clarkes is not None
    assert clarkes.category is InformationCategory.SHOPPING
    assert clarkes.source_url == "https://clarkesbooks.co.za/"
    assert clarkes.metadata.get("wikidata") == "Q12345678"
