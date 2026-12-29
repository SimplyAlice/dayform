"""Tests for OpenStreetMapInformationProvider."""
import urllib.error
from decimal import Decimal
from unittest.mock import patch

import pytest

from app.application.planning.information import OptionSearchCriteria
from app.domain.entities.planning.information import (
    FreshnessKind,
    InformationCategory,
)
from app.infrastructure.planning.openstreetmap_provider import (
    OSM_ATTRIBUTION,
    PLACES_CATALOG,
    OpenStreetMapInformationProvider,
)


@pytest.fixture
def provider() -> OpenStreetMapInformationProvider:
    # Disable network for fast, deterministic unit test execution
    return OpenStreetMapInformationProvider(enable_network=False)


def test_provider_source_metadata(provider: OpenStreetMapInformationProvider) -> None:
    source = provider.source
    assert source.data_source == "openstreetmap"
    assert source.is_live is False
    assert source.attribution == OSM_ATTRIBUTION
    assert source.freshness == FreshnessKind.RECENTLY_VERIFIED


@pytest.mark.asyncio
async def test_find_places_all(provider: OpenStreetMapInformationProvider) -> None:
    criteria = OptionSearchCriteria(location="Cape Town")
    places = await provider.find_places(criteria)
    assert len(places) > 10
    for place in places:
        assert place.location == "Cape Town"
        assert place.source == "openstreetmap"
        assert place.address is not None
        assert place.freshness == FreshnessKind.RECENTLY_VERIFIED
        assert place.verified_at is not None


@pytest.mark.asyncio
async def test_find_places_by_category(provider: OpenStreetMapInformationProvider) -> None:
    criteria = OptionSearchCriteria(location="Cape Town", category=InformationCategory.NATURE)
    places = await provider.find_places(criteria)
    assert len(places) >= 4
    names = {p.name for p in places}
    assert "Kirstenbosch National Botanical Garden" in names
    assert "Table Mountain Aerial Cableway" in names
    assert "Sea Point Promenade" in names


@pytest.mark.asyncio
async def test_find_places_by_neighborhood(provider: OpenStreetMapInformationProvider) -> None:
    criteria = OptionSearchCriteria(location="Waterfront")
    places = await provider.find_places(criteria)
    assert len(places) >= 3
    names = {p.name for p in places}
    assert "Zeitz MOCAA" in names or "V&A Waterfront Food Market" in names


@pytest.mark.asyncio
async def test_find_places_by_budget(provider: OpenStreetMapInformationProvider) -> None:
    criteria = OptionSearchCriteria(location="Cape Town", maximum_cost=Decimal("70"))
    places = await provider.find_places(criteria)
    assert len(places) >= 4
    for p in places:
        assert p.price_from is None or p.price_from <= Decimal("70")


@pytest.mark.asyncio
async def test_find_places_by_group_size(provider: OpenStreetMapInformationProvider) -> None:
    criteria = OptionSearchCriteria(location="Cape Town", group_size=10)
    places = await provider.find_places(criteria)
    for p in places:
        assert p.minimum_group_size <= 10
        assert p.maximum_group_size is None or p.maximum_group_size >= 10


@pytest.mark.asyncio
async def test_find_activities(provider: OpenStreetMapInformationProvider) -> None:
    criteria = OptionSearchCriteria(location="Cape Town", category=InformationCategory.FOOD)
    activities = await provider.find_activities(criteria)
    assert len(activities) >= 4
    for a in activities:
        assert a.category is InformationCategory.FOOD
        assert a.source == "openstreetmap"
        assert a.address is not None


@pytest.mark.asyncio
async def test_get_place_and_activity_by_id(provider: OpenStreetMapInformationProvider) -> None:
    first_place = PLACES_CATALOG[0]
    p = await provider.get_place(first_place.id)
    assert p is not None
    assert p.name == first_place.name

    a = await provider.get_activity(first_place.id)
    # The place id is not an activity id
    assert a is None


@pytest.mark.asyncio
async def test_live_network_fallback_on_error() -> None:
    # Test network failure gracefully falling back to catalog
    online_provider = OpenStreetMapInformationProvider(enable_network=True, timeout_seconds=0.5)
    with patch("urllib.request.urlopen", side_effect=urllib.error.URLError("Connection refused")):
        places = await online_provider.find_places(OptionSearchCriteria(location="Camps Bay"))
        # Should gracefully return Camps Bay places from verified catalog without raising
        assert len(places) >= 1
        assert any("Camps Bay" in (p.address or "") for p in places)


@pytest.mark.asyncio
async def test_live_network_populates_shared_cache_and_resolves_get_place() -> None:
    import json
    from unittest.mock import MagicMock

    from app.infrastructure.planning.openstreetmap_provider import _SHARED_LIVE_OSM_CACHE

    cache_key = "observatory:None"
    had_prev = cache_key in _SHARED_LIVE_OSM_CACHE
    prev_val = _SHARED_LIVE_OSM_CACHE.get(cache_key)
    payload = {
        "elements": [
            {
                "type": "way",
                "id": 1001,
                "center": {"lat": -33.9380, "lon": 18.4700},
                "tags": {
                    "highway": "residential",
                    "name": "Lower Main Road",
                    "addr:suburb": "Observatory",
                },
            },
            {
                "type": "node",
                "id": 1002,
                "lat": -33.9389,
                "lon": 18.4694,
                "tags": {
                    "amenity": "cafe",
                    "name": "Obz Corner Cafe",
                    "addr:suburb": "Observatory",
                },
            },
        ]
    }

    mock_response = MagicMock()
    mock_response.__enter__.return_value = mock_response
    mock_response.__exit__.return_value = False
    mock_response.read.return_value = json.dumps(payload).encode("utf-8")

    try:
        _SHARED_LIVE_OSM_CACHE.pop(cache_key, None)
        online_provider = OpenStreetMapInformationProvider(enable_network=True, timeout_seconds=0.5)

        def _route_obs(req: object, timeout: float | None = None) -> MagicMock:
            del timeout
            url = req.full_url if hasattr(req, "full_url") else str(req)
            if "overpass-api.de" in url:
                return mock_response
            empty = MagicMock()
            empty.__enter__.return_value = empty
            empty.__exit__.return_value = False
            empty.read.return_value = json.dumps({"features": []}).encode("utf-8")
            return empty

        with patch("urllib.request.urlopen", side_effect=_route_obs):
            places = await online_provider.find_places(OptionSearchCriteria(location="Observatory"))

        assert online_provider.source.is_live is True
        assert online_provider.source.freshness == FreshnessKind.LIVE
        live_cafe = next((p for p in places if p.name == "Obz Corner Cafe"), None)
        assert live_cafe is not None
        assert live_cafe.price_from is None
        assert live_cafe.opening_hours is None
        assert all(p.name != "Lower Main Road" for p in places)

        # Second provider instance (default cache shared across requests) resolves the live UUID.
        second_provider = OpenStreetMapInformationProvider(enable_network=False)
        resolved = await second_provider.get_place(live_cafe.id)
        assert resolved is not None
        assert resolved.id == live_cafe.id
        assert resolved.name == "Obz Corner Cafe"
    finally:
        if had_prev and prev_val is not None:
            _SHARED_LIVE_OSM_CACHE[cache_key] = prev_val
        else:
            _SHARED_LIVE_OSM_CACHE.pop(cache_key, None)

