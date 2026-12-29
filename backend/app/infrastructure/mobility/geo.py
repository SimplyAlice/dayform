from __future__ import annotations

import math
import re

# Reference Cape Town geographic locations (latitude, longitude)
CAPE_TOWN_LOCATIONS: dict[str, tuple[float, float]] = {
    "civic centre": (-33.9189, 18.4233),
    "cape town cbd": (-33.9249, 18.4241),
    "city bowl": (-33.9249, 18.4241),
    "cape town station": (-33.9219, 18.4247),
    "v&a waterfront": (-33.9036, 18.4205),
    "waterfront": (-33.9036, 18.4205),
    "gardens": (-33.9350, 18.4100),
    "kloof street": (-33.9300, 18.4110),
    "bree street": (-33.9224, 18.4178),
    "long street": (-33.9248, 18.4172),
    "tamboerskloof": (-33.9280, 18.4050),
    "bo-kaap": (-33.9209, 18.4143),
    "bo kaap": (-33.9209, 18.4143),
    "de waterkant": (-33.9175, 18.4158),
    "foreshore": (-33.9165, 18.4285),
    "oranjezicht": (-33.9388, 18.4167),
    "vredehoek": (-33.9372, 18.4258),
    "higgovale": (-33.9378, 18.4042),
    "sea point": (-33.9180, 18.3880),
    "green point": (-33.9070, 18.4060),
    "mouille point": (-33.9006, 18.4044),
    "bantry bay": (-33.9265, 18.3795),
    "fresnaye": (-33.9255, 18.3855),
    "camps bay": (-33.9510, 18.3780),
    "clifton": (-33.9380, 18.3750),
    "bakoven": (-33.9605, 18.3735),
    "llandudno": (-34.0081, 18.3408),
    "hout bay": (-34.0450, 18.3580),
    "woodstock": (-33.9300, 18.4480),
    "salt river": (-33.9330, 18.4610),
    "observatory": (-33.9370, 18.4720),
    "mowbray": (-33.9480, 18.4730),
    "rosebank": (-33.9570, 18.4780),
    "rondebosch": (-33.9630, 18.4830),
    "newlands": (-33.9740, 18.4590),
    "bishopscourt": (-33.9890, 18.4455),
    "constantia": (-34.0268, 18.4242),
    "constantia nek": (-34.0118, 18.4058),
    "kirstenbosch": (-33.9853, 18.4437),
    "kirstenbosch national botanical garden": (-33.9882, 18.4330),
    "claremont": (-33.9810, 18.4660),
    "kenilworth": (-33.9920, 18.4770),
    "wynberg": (-34.0040, 18.4660),
    "tokai": (-34.0620, 18.4410),
    "steenberg": (-34.0754, 18.4368),
    "noordhoek": (-34.1066, 18.3750),
    "kommetjie": (-34.1408, 18.3283),
    "scarborough": (-34.1997, 18.3739),
    "kalk bay": (-34.1270, 18.4480),
    "st james": (-34.1192, 18.4594),
    "muizenberg": (-34.1080, 18.4710),
    "fish hoek": (-34.1350, 18.4320),
    "glencairn": (-34.1583, 18.4306),
    "simon's town": (-34.1930, 18.4320),
    "simons town": (-34.1930, 18.4320),
    "boulders": (-34.1972, 18.4513),
    "boulders beach": (-34.1972, 18.4513),
    "cape point": (-34.3568, 18.4974),
    "bloubergstrand": (-33.7972, 18.4616),
    "blouberg": (-33.7972, 18.4616),
    "milnerton": (-33.8675, 18.4980),
    "century city": (-33.8925, 18.5115),
    "table view": (-33.8240, 18.4910),
    "langa": (-33.9442, 18.5269),
    "gugulethu": (-33.9775, 18.5715),
    "khayelitsha": (-34.0406, 18.6674),
    "ilitha park": (-34.0445, 18.6605),
    "harare": (-34.0535, 18.6725),
    "makhaza": (-34.0490, 18.6980),
    "site b": (-34.0225, 18.6635),
    "site c": (-34.0110, 18.6470),
    "kuyasa": (-34.0560, 18.6860),
    "nyanga": (-33.9912, 18.5831),
    "crossroads": (-33.9960, 18.5975),
    "philippi": (-34.0050, 18.5875),
    "philippi east": (-34.0019, 18.5958),
    "philippi village": (-34.0019, 18.5958),
    "browns farm": (-34.0057, 18.5856),
    "mitchells plain": (-34.0486, 18.6065),
    "westridge": (-34.0460, 18.5995),
    "rocklands": (-34.0640, 18.6050),
    "portlands": (-34.0525, 18.6150),
    "lentegeur": (-34.0355, 18.6145),
    "strandfontein": (-34.0725, 18.5670),
    "mnandi beach": (-34.0745, 18.6175),
    "athlone": (-33.9635, 18.5065),
    "gatesville": (-33.9640, 18.5235),
    "rylands": (-33.9675, 18.5285),
    "crawford": (-33.9755, 18.5045),
    "bridgetown": (-33.9565, 18.5265),
    "bonteheuwel": (-33.9495, 18.5520),
    "heideveld": (-33.9630, 18.5510),
    "manenberg": (-33.9895, 18.5540),
    "hanover park": (-33.9920, 18.5345),
    "delft": (-33.9745, 18.6415),
    "delft south": (-33.9860, 18.6395),
    "voorbrug": (-33.9755, 18.6450),
    "belhar": (-33.9420, 18.6165),
    "elsies river": (-33.9275, 18.5735),
    "elsiesriver": (-33.9275, 18.5735),
    "bishop lavis": (-33.9450, 18.5840),
    "mfuleni": (-34.0065, 18.6780),
    "blue downs": (-33.9880, 18.6950),
    "kuils river": (-33.9300, 18.6800),
    "pinelands": (-33.9370, 18.5040),
    "maitland": (-33.9230, 18.4850),
    "kensington": (-33.9145, 18.5045),
    "goodwood": (-33.9055, 18.5525),
    "parow": (-33.9035, 18.5855),
    "grassy park": (-34.0435, 18.5045),
    "lotus river": (-34.0365, 18.5175),
    "ottery": (-34.0185, 18.5110),
    "retreat": (-34.0585, 18.4760),
    "ocean view": (-34.1485, 18.3545),
    "masiphumelele": (-34.1300, 18.3715),
    "imizamo yethu": (-34.0285, 18.3655),
    "hangberg": (-34.0560, 18.3445),
    "dunoon": (-33.8050, 18.5370),
    "bellville": (-33.8940, 18.6290),
    "cape town international airport": (-33.9715, 18.6021),
    "airport": (-33.9715, 18.6021),
}


CITY_TOKENS = frozenset(
    {
        "cape town",
        "south africa",
        "western cape",
        "wc",
        "ct metro",
        "cape town metro",
        "city of cape town",
    }
)

# Rough operating envelope for the Cape Town metropolitan area, used to stop
# providers claiming service at addresses they do not reach. Centred on the
# city bowl at 30km, which keeps Bellville (13km) and Simon's Town (28.8km)
# inside the metro and puts Atlantis (37.3km), Somerset West (36km) and
# Stellenbosch (33.2km) outside it. That is roughly where metered ride-hail
# coverage actually stops.
METRO_CENTROID: tuple[float, float] = (-33.9400, 18.5000)
METRO_SERVICE_RADIUS_KM = 30.0

# Towns near the metro that ride-hail and transit do not usefully reach. Without
# these the service-area test cannot tell "Somerset West" from a Cape Town suburb,
# because neither resolves in CAPE_TOWN_LOCATIONS, and it has to default to
# "in area" — which is precisely the case the gate exists to catch. Real
# coordinates let it answer with evidence instead of a guess.
OUTER_TOWNS: dict[str, tuple[float, float]] = {
    "somerset west": (-34.0833, 18.8500),
    "belgravia": (-34.0364, 18.9478),
    "paarl": (-33.7333, 18.9667),
    "stellenbosch": (-33.9361, 18.8600),
    "franschhoek": (-33.7100, 19.0400),
    "stellenbosch university": (-33.9361, 18.8600),
    "atlantis": (-33.6667, 18.7333),
    "pocahontas": (-33.7167, 18.7000),
    "phoebedale": (-33.7500, 18.7400),
    "koeberg": (-33.6900, 18.6300),
    "west coast": (-33.2500, 18.3000),
    "durbanville": (-33.8333, 18.6333),
    "hout bay": (-34.0333, 18.3500),
    "lanzerac": (-34.0500, 18.3000),
    "wilderness": (-33.9833, 22.8833),
    "george": (-33.9600, 22.4600),
    "mossel bay": (-34.1833, 22.1333),
    "oudtshoorn": (-33.6000, 22.2700),
    "hermanus": (-34.4167, 19.2500),
    "calvinia": (-31.6333, 18.6333),
    "saldanha": (-32.9833, 17.9667),
    "ceres": (-33.3667, 19.3000),
    "cape argullas": (-32.3000, 18.3000),
}


def address_components(address: str) -> list[str]:
    """Comma components of an address with city/country/postcode/ward components removed."""
    parts = [p.strip(" .").lower() for p in address.split(",")]
    parts = [p for p in parts if p]
    specific = [
        p
        for p in parts
        if p not in CITY_TOKENS
        and not p.isdigit()
        and not re.match(r"^cape town ward \d+$", p)
    ]
    return specific or parts


def resolve_locality(address: str) -> str:
    """The specific locality of a Cape Town address, e.g. 'camps bay' or 'observatory'.

    City components are dropped so that '270 Victoria Rd, Camps Bay, Cape Town' resolves to
    'camps bay' rather than matching the 'Cape Town' rail station on every address. A leading
    venue/building component is also dropped when a street and suburb follow it, so
    'Cape Town Jazz Club, 1 Loop Street, Foreshore' resolves to 'foreshore'.
    """
    parts = address_components(address)
    if not parts:
        return ""
    if len(parts) >= 3:
        parts = parts[1:]
    return parts[-1]


def _place_matches_text(text: str, place: str) -> bool:
    if place in text:
        return True
    words = text.replace("-", " ").replace(",", " ").split()
    return any(word.strip(".") == place for word in words)


def address_serves_place(address: str, place: str) -> bool:
    """Whether a network place (station, bus stop or hub) genuinely serves this address.

    A provider must not claim a route merely because the city name appears in the address, so
    city-level place names never match and only the address's specific locality is considered.
    """
    place = place.strip(" .").lower()
    if not place or place in CITY_TOKENS:
        return False
    locality = resolve_locality(address)
    if not locality:
        return False
    return _place_matches_text(locality, place)


def is_in_cape_town_service_area(address: str) -> bool:
    """Whether an address lies inside the Cape Town metropolitan operating area.

    Ride-hail providers do not publish a geographic boundary we can verify, but
    that is not a reason to claim they operate everywhere. Without a gate they
    answer *every* origin/destination pair, so a journey to a town they do not
    serve still comes back "available" — and because ride-hail never declines,
    it becomes the only surviving option whenever a structured provider declines.
    That is how the planner came to show Uber alone.

    Resolvable addresses are judged by position. Addresses we cannot place at all
    are treated as in-area on purpose: an unrecognised place name is missing
    information, not proof of absence, and guessing "unavailable" would hide a
    working provider from users in suburbs the tables have not caught up with.
    """
    coords = find_coordinates(address) or _find_outer_town_coordinates(address)
    if coords is None:
        return True
    return haversine_distance_km(coords, METRO_CENTROID) <= METRO_SERVICE_RADIUS_KM


def _find_outer_town_coordinates(address: str) -> tuple[float, float] | None:
    """Coordinates for a known town outside the metro, matched on its locality."""
    locality = resolve_locality(address)
    candidates = [locality] if locality else []
    candidates.extend(p.strip(" .").lower() for p in address.split(",") if p.strip(" ."))
    for candidate in candidates:
        if candidate in OUTER_TOWNS:
            return OUTER_TOWNS[candidate]
    words = address.replace("-", " ").replace(",", " ").lower().split()
    for candidate in candidates:
        if any(candidate in word for word in words) and candidate in OUTER_TOWNS:
            return OUTER_TOWNS[candidate]
    for name, coords in sorted(OUTER_TOWNS.items(), key=lambda kv: -len(kv[0])):
        if _place_matches_text(address.lower(), name):
            return coords
    return None


def find_coordinates(location_name: str) -> tuple[float, float] | None:
    """Resolve known coordinates for a Cape Town location name."""
    clean = location_name.strip().lower()
    # Direct match
    if clean in CAPE_TOWN_LOCATIONS:
        return CAPE_TOWN_LOCATIONS[clean]
    # Locality match, most specific name first so 'sea point' beats shorter prefixes.
    candidates = sorted(CAPE_TOWN_LOCATIONS.items(), key=lambda kv: -len(kv[0]))
    for name, coords in candidates:
        if _place_matches_text(clean, name) or address_serves_place(clean, name):
            return coords
    return None


def place_within_radius_km(
    address: str, place_coordinates: tuple[float, float], radius_km: float
) -> bool:
    """Whether an address is within `radius_km` of a known point.

    Locality matching is the right test for a suburb, but it cannot express
    "this address is two streets from the station". Some of the most important
    transport nodes in the city are named after the city itself, so their
    locality test can never pass by construction; position is the honest way to
    ask whether a station is actually reachable on foot from an address.
    """
    coords = find_coordinates(address)
    if coords is None:
        return False
    return haversine_distance_km(coords, place_coordinates) <= radius_km


def haversine_distance_km(coord1: tuple[float, float], coord2: tuple[float, float]) -> float:
    """Calculate the great-circle distance between two points in kilometers."""
    lat1, lon1 = coord1
    lat2, lon2 = coord2
    radius_earth_km = 6371.0

    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return radius_earth_km * c


def estimate_network_distance_km(
    origin: str,
    destination: str,
    origin_coords: tuple[float, float] | None = None,
    destination_coords: tuple[float, float] | None = None,
) -> float:
    """Estimate ground street distance between origin and destination in km."""
    coords1 = origin_coords or find_coordinates(origin)
    coords2 = destination_coords or find_coordinates(destination)

    if coords1 and coords2:
        direct_km = haversine_distance_km(coords1, coords2)
        # Urban circuity factor: real road networks are ~1.25 to 1.35x crow-flies distance
        return max(0.5, round(direct_km * 1.3, 1))

    # Fallback heuristic if unknown: conservative default 5.0 km
    return 5.0
