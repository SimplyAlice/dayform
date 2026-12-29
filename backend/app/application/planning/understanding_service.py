from __future__ import annotations

import re
from decimal import Decimal
from uuid import UUID

from app.application.planning.ports import PlanningUnderstandingPort
from app.domain.entities.planning.areas import NAMED_AREAS
from app.domain.entities.planning.constraints import BudgetConstraint, BudgetStyle, TemporalConstraint
from app.domain.entities.planning.information import InformationCategory
from app.domain.entities.planning.requirements import (
    REQUIREMENT_TAXONOMY,
    REQUIREMENT_TRIGGERS,
    IntentRequirement,
    RequirementKind,
    requirement_by_slug,
)
from app.domain.entities.planning.understanding import BudgetKind, PlanningUnderstanding, ProvenanceKind


class DeterministicUnderstandingEngine(PlanningUnderstandingPort):
    """Deterministic, provider-agnostic implementation of PlanningUnderstandingPort.

    Implements a multi-stage conversational understanding pipeline that normalizes the request,
    extracts intent, occasion, people/relationship context, date and time windows, location semantics,
    budget semantics, preferences, exclusions, and activity categories without guessing or inventing facts.
    """

    async def understand(self, user_id: UUID, raw_request: str) -> PlanningUnderstanding:
        return self.parse(raw_request)

    def parse(self, raw_request: str) -> PlanningUnderstanding:
        request = raw_request.strip()
        if not request:
            raise ValueError("Planning request cannot be empty.")

        normalized = self._normalize(request)
        provenance: dict[str, str] = {}
        ambiguities: list[str] = []

        # 1. Occasion & relationship context
        occasion, occasion_prov = self._extract_occasion(normalized)
        if occasion:
            provenance["occasion"] = occasion_prov.value
        else:
            provenance["occasion"] = ProvenanceKind.UNKNOWN.value

        # 2. People & group context
        people_count, rel_context, people_prov, people_ambiguities = self._extract_people(normalized, occasion)
        ambiguities.extend(people_ambiguities)
        if people_count is not None:
            provenance["people_count"] = people_prov.value
        else:
            provenance["people_count"] = ProvenanceKind.UNKNOWN.value
        if rel_context:
            provenance["relationship_context"] = people_prov.value

        # 3. Date & time windows
        (
            date_spec,
            time_window,
            start_time,
            end_time,
            deadline,
            time_confidence,
            duration_limit,
            date_prov,
            time_prov,
            time_ambiguities,
        ) = self._extract_date_and_time(normalized)
        ambiguities.extend(time_ambiguities)
        if date_spec:
            provenance["date"] = date_prov.value
        else:
            provenance["date"] = ProvenanceKind.UNKNOWN.value
        if time_window:
            provenance["time_window"] = time_prov.value
        else:
            provenance["time_window"] = ProvenanceKind.UNKNOWN.value
        if start_time:
            provenance["start_time"] = time_prov.value
        if end_time:
            provenance["end_time"] = time_prov.value
        if duration_limit:
            provenance["duration_limit"] = ProvenanceKind.EXPLICIT.value

        # An explicit deadline outranks an inferred start time. Without this, a
        # request like "...a long dinner, finished by 14:00" infers an evening
        # start that lands after the stated limit, and the two contradict.
        if deadline and start_time and deadline <= start_time:
            provenance["start_time"] = ProvenanceKind.DEFAULTED.value
            ambiguities.append(
                "A start time was not stated, so the day is planned to begin early enough "
                "to finish before the time you gave."
            )
            start_time = None
            time_window = f"until_{deadline}"

        # 4. Location semantics
        location, is_inferred, loc_prov, location_descriptors = self._extract_location(normalized)
        provenance["location"] = loc_prov.value

        # 4b. Mobility preference (how the user intends to move between stops)
        transport_mode = self._extract_transport_mode(normalized)
        provenance["transport_mode"] = (
            ProvenanceKind.EXPLICIT.value if transport_mode else ProvenanceKind.UNKNOWN.value
        )

        # 5. Budget semantics
        budget_amount, budget_kind, budget_prov, budget_model = self._extract_budget(normalized)
        provenance["budget"] = budget_prov.value

        # 6. Exclusions (hard negative constraints)
        exclusions = self._extract_exclusions(normalized)
        if exclusions:
            provenance["exclusions"] = ProvenanceKind.EXPLICIT.value

        # 7. Setting & weather context
        setting_pref, weather_ctx = self._extract_setting_and_weather(normalized)

        # 8. Soft preferences
        preferences = self._extract_preferences(normalized, exclusions)
        if preferences:
            provenance["preferences"] = ProvenanceKind.EXPLICIT.value

        # 9. Semantic descriptors (open-ended vibes, aesthetics, activities)
        semantic_descriptors = self._extract_semantic_descriptors(normalized, location_descriptors)

        # 10. Explicit intent requirements, kept distinct from the broad
        # categories below so "historic streets" is not lost inside "culture".
        # Extracted before activity categories: a specific thing the user asked
        # for must not be papered over by broad keyword categories, so the
        # category step consults what was actually requested.
        requirements = self._extract_requirements(normalized, preferences)
        if requirements:
            provenance["experience_requirements"] = ProvenanceKind.EXPLICIT.value

        requested_places = self._extract_requested_places(normalized)
        if requested_places:
            provenance["requested_places"] = ProvenanceKind.EXPLICIT.value

        # 10b. Activity categories
        activity_types = self._extract_activity_types(normalized, occasion, preferences, requirements)
        if activity_types:
            provenance["activity_types"] = ProvenanceKind.INFERRED.value

        # 11. Goal synthesis
        goal = self._extract_goal(normalized, occasion, rel_context)

        day_of_week = (
            date_spec if date_spec in {"Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"} else None
        )
        temporal_model = TemporalConstraint(
            date_spec=date_spec,
            day_of_week=day_of_week,
            start_time=start_time,
            end_time=end_time,
            deadline=deadline,
            time_window=time_window,
            duration_limit_minutes=duration_limit,
            confidence=time_confidence,
        )

        return PlanningUnderstanding(
            raw_request=request,
            goal=goal,
            occasion=occasion,
            people_count=people_count,
            relationship_context=rel_context,
            date_spec=date_spec,
            time_window=time_window,
            start_time=start_time,
            end_time=end_time,
            deadline=deadline,
            time_confidence=time_confidence,
            duration_limit_minutes=duration_limit,
            location=location,
            location_is_inferred=is_inferred,
            origin=DeterministicUnderstandingEngine._extract_origin(request),
            transport_mode=transport_mode,
            budget_amount=budget_amount,
            budget_kind=budget_kind,
            budget_model=budget_model,
            temporal_model=temporal_model,
            preferences=tuple(preferences),
            exclusions=tuple(exclusions),
            activity_types=tuple(activity_types),
            semantic_descriptors=tuple(semantic_descriptors),
            experience_requirements=tuple(req.slug for req in requirements),
            requested_places=requested_places,
            setting_preference=setting_pref,
            weather_context=weather_ctx,
            ambiguities=tuple(ambiguities),
            provenance=provenance,
        )

    @staticmethod
    def _normalize(text: str) -> str:
        # Standardize quotes, hyphens, and whitespace
        normalized = text.replace("“", '"').replace("”", '"').replace("’", "'").replace("‘", "'")
        return " ".join(normalized.split())

    @staticmethod
    def _extract_occasion(text: str) -> tuple[str | None, ProvenanceKind]:
        lower = text.lower()
        if re.search(r"\b(?:date night|romantic|anniversary|on a date|for a date|cheap date|cute date|dinner date|a date|good date)\b", lower):
            return "date", ProvenanceKind.EXPLICIT
        if re.search(r"\b(?:take|taking|with|for)\s+my\s+(?:boyfriend|girlfriend|partner|husband|wife)\b", lower):
            return "date", ProvenanceKind.INFERRED
        if re.search(r"\b(?:birthday|bday|b-day)\b", lower):
            return "birthday", ProvenanceKind.EXPLICIT
        if re.search(r"\b(?:celebration|celebrate|promotion|milestone|party)\b", lower):
            return "celebration", ProvenanceKind.EXPLICIT
        if re.search(r"\b(?:girls'? day|girls'? night|boys'? night|(?:with|and)\s+(?:my |\d+\s+)?(?:friends|mates)|\b\d+\s+friends\b|\bfriends\b|my friend)\b", lower):
            return "friends", ProvenanceKind.EXPLICIT
        if re.search(r"\b(?:family|with the kids|with parents|for my mom|with my mom|for my dad|with my dad)\b", lower):
            return "family", ProvenanceKind.EXPLICIT
        if re.search(r"\b(?:just me|solo|by myself|alone|self[ -]?care)\b", lower):
            return "solo", ProvenanceKind.EXPLICIT
        if re.search(r"\b(?:hangout|hang out|casual catchup|catch up)\b", lower):
            return "casual_hangout", ProvenanceKind.EXPLICIT
        return None, ProvenanceKind.UNKNOWN

    @staticmethod
    def _extract_people(
        text: str, occasion: str | None
    ) -> tuple[int | None, str | None, ProvenanceKind, list[str]]:
        lower = text.lower()
        ambiguities: list[str] = []

        # Check for relationship mention
        rel: str | None = None
        match_partner = re.search(r"\b(?:take|taking|with|for)\s+my\s+(boyfriend|girlfriend|partner|husband|wife)\b", lower)
        if match_partner:
            rel = match_partner.group(1)

        match_family_rel = re.search(r"\b(?:(?:for|with)\s+my|my)\s+(mom|mother|dad|father|sister|brother)(?:'s|\b)", lower)
        if match_family_rel:
            rel = match_family_rel.group(1)

        word_to_num = {
            "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
            "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
        }

        # 1. "me and N friends" / "with N friends" -> N + 1
        match_friends_count = re.search(r"\b(?:me and|with)\s+(\d+)\s+friends?\b", lower)
        if match_friends_count:
            return int(match_friends_count.group(1)) + 1, "friends", ProvenanceKind.EXPLICIT, ambiguities

        # 2. Conversational "N of us" / "the N of us" (e.g. "three of us", "four of us")
        match_of_us = re.search(
            r"\b(?:(?:the\s+)?(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+of\s+us)\b",
            lower,
        )
        if match_of_us:
            raw_cnt = match_of_us.group(1)
            parsed_count = word_to_num.get(raw_cnt, int(raw_cnt) if raw_cnt.isdigit() else None)
            if parsed_count is not None:
                return parsed_count, rel or "group", ProvenanceKind.EXPLICIT, ambiguities

        # 3. Explicit people counts: "maybe 3 people", "about 4 people", "for 5 people", "for four people"
        match_people_count = re.search(
            r"\b(?:(?:maybe|around|about|for)\s+)?(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:people|persons?|guests?)\b",
            lower,
        )
        if match_people_count:
            raw_cnt = match_people_count.group(1)
            parsed_count = word_to_num.get(raw_cnt, int(raw_cnt) if raw_cnt.isdigit() else None)
            if parsed_count is not None:
                return parsed_count, rel or "group", ProvenanceKind.EXPLICIT, ambiguities

        # 4. group of N
        group_of = re.search(r"\bgroup\s+of\s+(\d+)\b", lower)
        if group_of:
            return int(group_of.group(1)), rel or "group", ProvenanceKind.EXPLICIT, ambiguities

        # 5. Conversational "for N" (e.g. "dinner for 4", "lunch for two", "for 6")
        match_for_num = re.search(
            r"\bfor\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)(?!\s*(?:hours?|hrs?|r|rand|bucks|am|pm|days?))\b",
            lower,
        )
        if match_for_num:
            raw_cnt = match_for_num.group(1)
            parsed_count = word_to_num.get(raw_cnt, int(raw_cnt) if raw_cnt.isdigit() else None)
            if parsed_count is not None:
                return parsed_count, rel or ("couple" if parsed_count == 2 and occasion == "date" else "group"), ProvenanceKind.EXPLICIT, ambiguities

        # 6. Family with kids: "family with 2 kids" -> 2 adults + 2 kids = 4
        match_fam_kids = re.search(r"\bfamily\s+with\s+(\d+|one|two|three|four)\s+kids?\b", lower)
        if match_fam_kids:
            k_raw = match_fam_kids.group(1)
            k_cnt = word_to_num.get(k_raw, int(k_raw) if k_raw.isdigit() else 2) or 2
            return 2 + k_cnt, "family", ProvenanceKind.EXPLICIT, ambiguities

        # 7. Explicit pair / couple / friend visiting references
        if re.search(r"\b(?:neither of us|both of us|the two of us|the 2 of us)\b", lower):
            return 2, "couple" if occasion == "date" else ("friends" if "friend" in lower else "pair"), ProvenanceKind.EXPLICIT, ambiguities

        if re.search(r"\b(?:my friend is visiting|friend is visiting|visiting cape town.*we)\b", lower):
            return 2, "friends", ProvenanceKind.EXPLICIT, ambiguities

        if re.search(r"\bmy friend\b.*\bwe\b", lower) or re.search(r"\b(?:with a friend|and a friend)\b", lower):
            return 2, "friends", ProvenanceKind.EXPLICIT, ambiguities

        if re.search(r"\b(?:me and my (?:boyfriend|girlfriend|partner|husband|wife|friend))\b", lower):
            pair_rel = "boyfriend" if "boyfriend" in lower else "partner"
            if "girlfriend" in lower:
                pair_rel = "girlfriend"
            elif "friend" in lower:
                pair_rel = "friends"
            return 2, pair_rel, ProvenanceKind.EXPLICIT, ambiguities

        if re.search(r"\b(?:for two|for 2)\b", lower):
            return 2, "couple" if occasion == "date" else "pair", ProvenanceKind.EXPLICIT, ambiguities

        # 8. Partner or family inferred pair (default to 2 if no explicit count given)
        if match_partner:
            return 2, rel, ProvenanceKind.INFERRED, ambiguities

        if match_family_rel:
            return 2, rel, ProvenanceKind.INFERRED, ambiguities

        # 9. Solo
        if re.search(r"\b(?:just me|solo|by myself|alone)\b", lower):
            return 1, "solo", ProvenanceKind.EXPLICIT, ambiguities

        # 10. "with my friends" / "with friends" without a count
        if re.search(r"\b(?:with my friends|with friends|with mates)\b", lower):
            ambiguities.append("Exact group size not specified ('with friends'); planning with flexible group options.")
            return None, "friends", ProvenanceKind.EXPLICIT, ambiguities

        # Default fallback if occasion is date
        if occasion == "date":
            return 2, "couple", ProvenanceKind.INFERRED, ambiguities

        ambiguities.append("Group size not specified; defaulting to single or flexible group options.")
        return None, None, ProvenanceKind.UNKNOWN, ambiguities

    @staticmethod
    def _normalize_clock_time(time_val: str, meridiem: str | None = None, is_deadline: bool = False, is_evening: bool = False) -> str:
        if ":" in time_val:
            parts = time_val.split(":")
            h, m = int(parts[0]), int(parts[1])
        else:
            h, m = int(time_val), 0

        if meridiem == "pm" and h < 12:
            h += 12
        elif meridiem == "am" and h == 12:
            h = 0
        elif meridiem is None and (
            ((is_deadline or is_evening) and 1 <= h <= 11)
            or (not is_deadline and not is_evening and 1 <= h <= 6)
        ):
            h += 12

        return f"{h:02d}:{m:02d}"

    @staticmethod
    def _extract_date_and_time(
        text: str,
    ) -> tuple[
        str | None,
        str | None,
        str | None,
        str | None,
        str | None,
        str,
        int | None,
        ProvenanceKind,
        ProvenanceKind,
        list[str],
    ]:
        lower = text.lower()
        ambiguities: list[str] = []

        date_spec: str | None = None
        time_window: str | None = None
        start_time: str | None = None
        end_time: str | None = None
        deadline: str | None = None
        time_confidence = "unknown"
        duration_limit_minutes: int | None = None
        date_prov = ProvenanceKind.UNKNOWN
        time_prov = ProvenanceKind.UNKNOWN
        is_evening_ctx = bool(re.search(r"\b(?:dinner|evening|night|tonight|after work)\b", lower))

        # 1. Days of week / relative dates
        for day in ("saturday", "sunday", "friday", "thursday", "wednesday", "tuesday", "monday"):
            if re.search(rf"\b{day}\b", lower):
                date_spec = day.capitalize()
                date_prov = ProvenanceKind.EXPLICIT
                break

        if not date_spec:
            if re.search(r"\bthis weekend|the weekend\b", lower):
                date_spec = "This weekend"
                date_prov = ProvenanceKind.EXPLICIT
            elif re.search(r"\bnext weekend\b", lower):
                date_spec = "Next weekend"
                date_prov = ProvenanceKind.EXPLICIT
            elif re.search(r"\btomorrow\b", lower):
                date_spec = "Tomorrow"
                date_prov = ProvenanceKind.EXPLICIT
            elif re.search(r"\btoday|tonight\b", lower):
                date_spec = "Today"
                date_prov = ProvenanceKind.EXPLICIT

        # 2. Duration limit
        num_map = {
            "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
            "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6,
        }
        m_dur = re.search(r"\b(?:only have|have|for|in)\s+(\d+|one|two|three|four|five|six)\s+hours?\b", lower)
        if not m_dur:
            m_dur = re.search(r"\b(\d+|one|two|three|four|five|six)\s+hours?\b", lower)
        if m_dur:
            dur_val = m_dur.group(1).lower()
            hours_count = num_map.get(dur_val) or (int(dur_val) if dur_val.isdigit() else None)
            if hours_count:
                duration_limit_minutes = hours_count * 60
                ambiguities.append(f"Itinerary time constraint: limited to approximately {hours_count} hours.")
        elif re.search(r"\b(?:whole afternoon|all afternoon)\b", lower):
            duration_limit_minutes = 240

        # 3. Time spans and start/end clock times
        m_span = re.search(
            r"\bfrom\s+(\d{1,2}(?::\d{2})?)\s*(am|pm)?\s+to\s+(\d{1,2}(?::\d{2})?)\s*(am|pm)?\b",
            lower,
        )
        if m_span:
            start_time = DeterministicUnderstandingEngine._normalize_clock_time(m_span.group(1), m_span.group(2), is_evening=is_evening_ctx)
            end_time = DeterministicUnderstandingEngine._normalize_clock_time(m_span.group(3), m_span.group(4), is_deadline=True, is_evening=is_evening_ctx)
            deadline = end_time
            time_confidence = "exact"
            time_prov = ProvenanceKind.EXPLICIT
            time_window = f"{start_time}-{end_time}"
        else:
            m_start_approx = re.search(
                r"\b(?:start\s+around|start\s+about|around|about|approx(?:imately)?)\s+(\d{1,2}(?::\d{2})?)\s*(am|pm)?\b",
                lower,
            )
            m_start_exact = re.search(r"\b(?:start\s+at|at)\s+(\d{1,2}(?::\d{2})?)\s*(am|pm)?\b", lower)
            m_start_after = re.search(r"\b(?:after|from)\s+(\d{1,2}(?::\d{2})?)\s*(am|pm)?\b", lower)

            if m_start_approx:
                start_time = DeterministicUnderstandingEngine._normalize_clock_time(m_start_approx.group(1), m_start_approx.group(2), is_evening=is_evening_ctx)
                time_confidence = "approximate"
                time_prov = ProvenanceKind.EXPLICIT
                ambiguities.append(f"Start time is approximate (~{start_time}); scheduled with flexibility.")
            elif m_start_exact:
                start_time = DeterministicUnderstandingEngine._normalize_clock_time(m_start_exact.group(1), m_start_exact.group(2), is_evening=is_evening_ctx)
                time_confidence = "exact"
                time_prov = ProvenanceKind.EXPLICIT
            elif m_start_after:
                start_time = DeterministicUnderstandingEngine._normalize_clock_time(m_start_after.group(1), m_start_after.group(2), is_evening=is_evening_ctx)
                time_confidence = "exact"
                time_prov = ProvenanceKind.EXPLICIT

            m_end = re.search(
                r"\b(?:until|to|home by|be home by|finish by|leave by|need to leave by|back by|done by|by|before)\s+(\d{1,2}(?::\d{2})?)\s*(am|pm)?\b",
                lower,
            )
            if m_end:
                end_time = DeterministicUnderstandingEngine._normalize_clock_time(m_end.group(1), m_end.group(2), is_deadline=True, is_evening=is_evening_ctx)
                deadline = end_time
                time_prov = ProvenanceKind.EXPLICIT
                ambiguities.append(f"Requested end time: home/done by {end_time}.")

        # 4. Period keywords (joined multi-periods checked before single periods)
        period: str | None = None
        if re.search(r"\bmorning\s+(?:and|into|through|to)\s+evening\b|\ball\s+day\b|\bwhole\s+day\b", lower):
            period = "all_day"
        elif re.search(r"\bmorning\s+(?:and|into|through|to)\s+afternoon\b", lower):
            period = "morning_and_afternoon"
        elif re.search(r"\bafternoon\s+(?:and|into|through|to)\s+evening\b", lower):
            period = "afternoon_and_evening"
        elif re.search(r"\bevening\s+(?:and|into|through|to)\s+night\b", lower):
            period = "evening_and_night"
        elif re.search(r"\b(?:morning|breakfast)\b", lower):
            period = "morning"
        elif re.search(r"\b(?:afternoon|lunchtime|lunch)\b", lower):
            period = "afternoon"
        elif re.search(r"\b(?:evening|dinner time|dinner)\b", lower):
            period = "evening"
        elif re.search(r"\b(?:night|tonight|late night)\b", lower):
            period = "night"
        elif re.search(r"\bafter work\b", lower):
            period = "after_work"

        if start_time and end_time:
            time_window = f"{start_time}-{end_time}"
        elif period and not start_time and not end_time:
            time_window = period
            time_confidence = "inferred"
            time_prov = ProvenanceKind.INFERRED
            if period == "morning":
                start_time = "09:00"
                end_time = "12:30"
            elif period == "morning_and_afternoon":
                start_time = "09:00"
                end_time = "17:30"
            elif period == "afternoon":
                start_time = "12:30"
                end_time = "17:30"
            elif period == "afternoon_and_evening":
                start_time = "12:30"
                end_time = "22:00"
            elif period == "evening":
                start_time = "18:00"
                end_time = "22:00"
            elif period == "evening_and_night":
                start_time = "18:00"
                end_time = "23:30"
            elif period == "night":
                start_time = "20:00"
                end_time = "23:30"
            elif period == "after_work":
                start_time = "17:30"
                end_time = "21:30"
            elif period == "all_day":
                start_time = "09:00"
                end_time = "21:00" if "evening" in lower else "20:00"
        elif period and start_time and not end_time:
            time_window = period
            if period == "morning":
                end_time = "12:30"
            elif period in {"morning_and_afternoon", "afternoon"}:
                end_time = "17:30"
            elif period in {"afternoon_and_evening", "evening", "evening_and_night", "night"}:
                end_time = "22:00"
            elif period == "all_day":
                end_time = "20:00"
        elif period and not start_time and end_time:
            time_window = period
            if period in {"evening", "evening_and_night"}:
                start_time = "18:00"
            elif period in {"afternoon", "afternoon_and_evening"}:
                start_time = "13:00"
            elif period in {"morning", "morning_and_afternoon", "all_day"}:
                start_time = "09:00"
        elif start_time and not time_window:
            time_window = f"from_{start_time}"

        if date_spec and not time_window and not start_time:
            ambiguities.append(f"Specific time window on {date_spec} not stated; planning for a flexible schedule.")

        return (
            date_spec,
            time_window,
            start_time,
            end_time,
            deadline,
            time_confidence,
            duration_limit_minutes,
            date_prov,
            time_prov,
            ambiguities,
        )

    NEIGHBORHOODS = {
        "sea point": "Sea Point",
        "camps bay": "Camps Bay",
        "clifton": "Clifton",
        "bantry bay": "Bantry Bay",
        "mouille point": "Mouille Point",
        "llandudno": "Llandudno",
        "hout bay": "Hout Bay",
        "v&a": "Waterfront",
        "waterfront": "Waterfront",
        "bo-kaap": "Bo-Kaap",
        "bo kaap": "Bo-Kaap",
        "de waterkant": "De Waterkant",
        "gardens": "Gardens",
        "oranjezicht": "Oranjezicht",
        "tamboerskloof": "Tamboerskloof",
        "vredehoek": "Vredehoek",
        "kloof street": "Kloof Street",
        "bree street": "Bree Street",
        "long street": "Long Street",
        "constantia": "Constantia",
        "green point": "Green Point",
        "newlands": "Newlands",
        "woodstock": "Woodstock",
        "kalk bay": "Kalk Bay",
        "st james": "St James",
        "fish hoek": "Fish Hoek",
        "glencairn": "Glencairn",
        "simon's town": "Simon's Town",
        "simons town": "Simon's Town",
        "boulders beach": "Boulders",
        "boulders": "Boulders",
        "noordhoek": "Noordhoek",
        "kommetjie": "Kommetjie",
        "scarborough": "Scarborough",
        "cape point": "Cape Point",
        "observatory": "Observatory",
        "city bowl": "City Bowl",
        "claremont": "Claremont",
        "kenilworth": "Kenilworth",
        "wynberg": "Wynberg",
        "tokai": "Tokai",
        "steenberg": "Steenberg",
        "rondebosch": "Rondebosch",
        "muizenberg": "Muizenberg",
        "kirstenbosch": "Kirstenbosch",
        "salt river": "Salt River",
        "bloubergstrand": "Bloubergstrand",
        "blouberg": "Bloubergstrand",
        "table view": "Table View",
        "langa": "Langa",
        "gugulethu": "Gugulethu",
        "khayelitsha": "Khayelitsha",
        "ilitha park": "Ilitha Park",
        "harare": "Harare",
        "makhaza": "Makhaza",
        "nyanga": "Nyanga",
        "crossroads": "Crossroads",
        "mitchells plain": "Mitchells Plain",
        "westridge": "Westridge",
        "strandfontein": "Strandfontein",
        "athlone": "Athlone",
        "gatesville": "Gatesville",
        "rylands": "Rylands",
        "crawford": "Crawford",
        "philippi east": "Philippi East",
        "philippi village": "Philippi",
        "philippi": "Philippi",
        "delft south": "Delft South",
        "delft": "Delft",
        "bonteheuwel": "Bonteheuwel",
        "manenberg": "Manenberg",
        "hanover park": "Hanover Park",
        "heideveld": "Heideveld",
        "elsies river": "Elsies River",
        "belhar": "Belhar",
        "mfuleni": "Mfuleni",
        "blue downs": "Blue Downs",
        "kuils river": "Kuils River",
        "pinelands": "Pinelands",
        "maitland": "Maitland",
        "kensington": "Kensington",
        "goodwood": "Goodwood",
        "parow": "Parow",
        "grassy park": "Grassy Park",
        "lotus river": "Lotus River",
        "ottery": "Ottery",
        "retreat": "Retreat",
        "ocean view": "Ocean View",
        "masiphumelele": "Masiphumelele",
        "imizamo yethu": "Imizamo Yethu",
        "hangberg": "Hangberg",
        "stellenbosch": "Stellenbosch",
        "franschhoek": "Franschhoek",
    }

    @staticmethod
    def _extract_location(text: str) -> tuple[str, bool, ProvenanceKind, list[str]]:
        # The origin is where the day starts; the area is where it is going.
        # A phrase like "I'm starting from Observatory" must not be read as the
        # destination, so the origin clause is removed before area extraction.
        text = DeterministicUnderstandingEngine._strip_origin_clause(text)
        # Mask catalog venue proper names whose words overlap a street/suburb
        # (e.g. "Kloof Street House" in Gardens, "The Bungalow Camps Bay" in
        # Clifton, or "Rands Cape Town" in Khayelitsha) so naming the venue does
        # not trigger an area mismatch.
        text_for_loc = re.sub(
            r"\bkloof\s+street\s+house\b|\b(?:the\s+)?bungalow\s+camps\s+bay\b|\brands\s+cape\s+town\b",
            " ",
            text,
            flags=re.IGNORECASE,
        )
        lower = text_for_loc.lower()
        extracted_descriptors: list[str] = []

        # A named region is checked before individual suburbs so that "in the
        # Southern Suburbs" is kept whole instead of being reduced to whatever
        # suburb name happens to be mentioned inside it.
        for token, scope in NAMED_AREAS.items():
            if re.search(rf"\b{token}\b", lower):
                return scope.label, False, ProvenanceKind.EXPLICIT, extracted_descriptors

        # Explicit known neighborhoods
        neighborhood_map = DeterministicUnderstandingEngine.NEIGHBORHOODS
        for token, loc_name in neighborhood_map.items():
            if re.search(rf"\b{token}\b", lower):
                return loc_name, False, ProvenanceKind.EXPLICIT, extracted_descriptors

        # Explicit mention of Cape Town
        if re.search(r"\b(?:in|near|around)\s+cape town\b", lower):
            return "Cape Town", False, ProvenanceKind.EXPLICIT, extracted_descriptors

        # Conversational / inferred city references
        if re.search(r"\b(?:around town|in town|central|somewhere central|city bowl|near town|close by)\b", lower):
            return "Cape Town", True, ProvenanceKind.INFERRED, extracted_descriptors

        # General pattern "in/near/around [Candidate]"
        match = re.search(
            r"\b(?:in|near|around)\s+([A-Za-z][A-Za-z\s'-]*?)(?=\s+(?:for|with|on|this|next|around|maybe|under|budget|saturday|sunday|monday|tuesday|wednesday|thursday|friday|today|tomorrow|tonight|morning|afternoon|evening|weekend|and)\b|[,.!?]|$)",
            text_for_loc,
            re.IGNORECASE,
        )
        if match:
            candidate = match.group(1).strip()
            cand_lower = candidate.lower()
            is_non_geo = (
                bool(re.match(r"^(?:a|an|the)\b", cand_lower))
                or any(noun in cand_lower for noun in ("restaurant", "restaurent", "cafe", "bistro", "pub", "bar", "spot", "place", "venue", "room", "setting"))
                or any(adj in cand_lower for adj in ("quiet", "dark", "dim", "cozy", "romantic", "indoor", "outdoor", "themed"))
                or cand_lower in {"town", "a date", "the mood", "mind"}
            )
            if not is_non_geo and len(candidate) > 2:
                return candidate, False, ProvenanceKind.EXPLICIT, extracted_descriptors
            elif is_non_geo:
                # Capture the non-geographic candidate as semantic descriptors
                cleaned_desc = re.sub(r"^(?:a|an|the)\s+", "", cand_lower)
                cleaned_desc = re.sub(r"\b(?:restaurant|restaurent|cafe|bistro|pub|bar|spot|place|venue)\b", "", cleaned_desc).strip()
                if cleaned_desc:
                    extracted_descriptors.append(cleaned_desc)

        # Default context
        return "Cape Town", True, ProvenanceKind.DEFAULTED, extracted_descriptors

    ORIGIN_PATTERNS = (
        r"\b(?:starting|start|starts|leaving|leave|setting off|setting out|based)\s+"
        r"(?:from|in|at|out\s+of)\s+(?P<place>[^.,;!?]+)",
        r"\bfrom\s+my\s+(?:hotel|home|house|flat|apartment|office|place|airbnb|accommodation|guesthouse)\s+"
        r"(?:in|near|at)\s+(?P<place>[^.,;!?]+)",
        r"\bi(?:'m|\s+am)\s+(?:currently\s+)?(?:in|at|based in)\s+(?P<place>[^.,;!?]+)",
        r"\bi\s+live\s+in\s+(?P<place>[^.,;!?]+)",
    )

    @staticmethod
    def _strip_origin_clause(text: str) -> str:
        """Remove any origin phrase so it cannot be mistaken for a destination."""
        stripped = text
        for pattern in DeterministicUnderstandingEngine.ORIGIN_PATTERNS:
            stripped = re.sub(pattern, " ", stripped, flags=re.IGNORECASE)
        return stripped

    @staticmethod
    def _extract_origin(text: str) -> str | None:
        """Extract an explicitly stated starting point for the day.

        Origin is never inferred. A request that does not say where the day starts
        leaves this `None`, which is a truthful signal that the first transport leg
        is unresolved rather than a licence to assume the user's location.
        """
        lower = text.lower()

        for pattern in DeterministicUnderstandingEngine.ORIGIN_PATTERNS:
            match = re.search(pattern, lower)
            if not match:
                continue
            raw = match.group("place").strip()
            resolved = DeterministicUnderstandingEngine._resolve_place_phrase(raw)
            if resolved:
                return resolved

        return None

    @staticmethod
    def _resolve_place_phrase(phrase: str) -> str | None:
        """Reduce a captured origin phrase to a usable place name, or reject it.

        A phrase is only accepted when it names somewhere real: a known Cape Town
        neighbourhood, or a non-empty fragment that is not obviously describing a
        mood, a duration or a budget.
        """
        cleaned = phrase.strip().strip(".")
        if not cleaned:
            return None

        for token, canonical in DeterministicUnderstandingEngine.NEIGHBORHOODS.items():
            if re.search(rf"\b{token}\b", cleaned):
                return canonical

        if re.search(r"\bcape town\b|\bcbd\b", cleaned):
            return "Cape Town"

        # Reject fragments that clearly are not places.
        if len(cleaned) < 3:
            return None
        if re.match(r"^(?:a|an|the|home|here|there)\b", cleaned):
            return None
        if re.search(r"\br\d|\b(?:rand|bucks)\b|\bunder\b|\bbudget\b", cleaned):
            return None

        # Cap at a few words: anything longer is a clause, not a place name.
        words = cleaned.split()
        if len(words) > 4:
            return None
        return " ".join(words).strip()

    @staticmethod
    def _extract_budget(text: str) -> tuple[Decimal | None, BudgetKind, ProvenanceKind, BudgetConstraint]:
        lower = text.lower()

        # Check per-person vs total markers
        is_per_person = bool(re.search(r"\b(?:each|per person|a person|per head|a head)\b", lower))
        priority_note: str | None = None
        if re.search(r"\b(?:spend most (?:of it )?on dinner|most on dinner|most of the budget on dinner)\b", lower):
            priority_note = "spend_most_on_dinner"

        # Check for flexible stretch budget: "can stretch to R700", "stretch to R700", "up to R700 if needed"
        stretch_amount: Decimal | None = None
        m_stretch = re.search(r"\b(?:stretch to|can stretch to|stretch up to)\s*(?:r|rand|bucks)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\b", lower)
        if m_stretch:
            stretch_amount = Decimal(m_stretch.group(1).replace(",", ""))

        # 1. Explicit numeric budget extraction (R800, R2,000, R 800, 800 rand, 800 bucks) takes precedence
        base_match = None
        for m in re.finditer(r"\bR\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\b|\b(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\s*(?:rand|bucks)\b", text, re.IGNORECASE):
            raw_val = m.group(1) or m.group(2)
            val = Decimal(raw_val.replace(",", ""))
            if stretch_amount is not None and val == stretch_amount:
                continue
            base_match = val
            break

        if base_match is None and stretch_amount is not None:
            base_match = stretch_amount

        if base_match is not None:
            amount = base_match
            if stretch_amount is not None:
                b_model = BudgetConstraint(
                    amount=amount,
                    style=BudgetStyle.FLEXIBLE_STRETCH,
                    stretch_amount=stretch_amount,
                    per_person=is_per_person,
                    priority_note=priority_note,
                )
                return amount, BudgetKind.HARD_MAX, ProvenanceKind.EXPLICIT, b_model

            if re.search(r"\b(?:under|max|maximum|at most|up to|cap at|limit|less than)\s*(?:r|rand|bucks)?\s*[\d,]+", lower):
                b_model = BudgetConstraint(
                    amount=amount,
                    style=BudgetStyle.HARD_CEILING,
                    per_person=is_per_person,
                    priority_note=priority_note,
                )
                return amount, BudgetKind.HARD_MAX, ProvenanceKind.EXPLICIT, b_model

            if re.search(r"\b(?:maybe|around|about|roughly|approx|approx\.|~)\s*(?:r|rand|bucks)?\s*[\d,]+", lower):
                b_model = BudgetConstraint(
                    amount=amount,
                    style=BudgetStyle.APPROXIMATE,
                    per_person=is_per_person,
                    priority_note=priority_note,
                )
                return amount, BudgetKind.APPROXIMATE, ProvenanceKind.EXPLICIT, b_model

            style = BudgetStyle.PER_PERSON if is_per_person else BudgetStyle.TOTAL
            b_model = BudgetConstraint(
                amount=amount,
                style=style,
                per_person=is_per_person,
                priority_note=priority_note,
            )
            return amount, BudgetKind.APPROXIMATE, ProvenanceKind.EXPLICIT, b_model

        # 2. Free / zero cost financial check (ensuring 'free' is not referring to time: 'hours free', 'free time', 'free tomorrow')
        is_temporal_free = bool(re.search(r"\b(?:hours?\s+free|free\s+time|time\s+free|free\s+(?:tomorrow|tonight|today|this|saturday|sunday|friday|morning|afternoon|evening)|(?:are|we're|i'm|i\s+am)\s+free)\b", lower))
        if not is_temporal_free:
            if re.search(r"\b(?:free of charge|zero cost|no cost|no money|no budget|zero budget|for free|cost nothing)\b", lower):
                b_model = BudgetConstraint(amount=Decimal("0"), style=BudgetStyle.HARD_CEILING)
                return Decimal("0"), BudgetKind.HARD_MAX, ProvenanceKind.EXPLICIT, b_model
            if re.search(r"\bfree\b", lower) and not re.search(r"\b(?:smoke|sugar|gluten|care|duty|hands)[ -]free\b", lower):
                b_model = BudgetConstraint(amount=Decimal("0"), style=BudgetStyle.HARD_CEILING)
                return Decimal("0"), BudgetKind.HARD_MAX, ProvenanceKind.EXPLICIT, b_model

        # 3. Qualitative budget preference without exact number
        if re.search(r"\b(?:cheap|affordable|budget[ -]friendly|on a budget|not expensive|not too expensive|nothing too expensive|nothing expensive|keep it cheap)\b", lower):
            b_model = BudgetConstraint(amount=None, style=BudgetStyle.PRIORITY_CHEAP, priority_note=priority_note)
            return None, BudgetKind.PREFERENCE, ProvenanceKind.EXPLICIT, b_model

        b_model = BudgetConstraint(amount=None, style=BudgetStyle.NONE)
        return None, BudgetKind.NONE, ProvenanceKind.UNKNOWN, b_model

    @staticmethod
    def _extract_exclusions(text: str) -> list[str]:
        lower = text.lower()
        exclusions: list[str] = []

        if re.search(r"\b(?:nothing too fancy|not too fancy|nothing fancy|not fancy|don't want anything fancy|no fancy)\b", lower):
            exclusions.append("not_too_fancy")

        # Alcohol exclusions
        if re.search(r"\b(?:doesn't drink|don't drink|does not drink|do not drink|neither of us drinks|none of us drinks|no alcohol|non[ -]alcoholic|sober|no booze|no wine|no beer)\b", lower):
            exclusions.append("no_alcohol")

        # Outdoor exclusions (explicit or weather-driven)
        if re.search(r"\b(?:no outdoor|no outdoors|nothing outdoors|not outdoors|avoid outdoors|no nature|indoors?|inside|rain|raining|rainy|sheltered|bad weather|don't want to get wet|don't want to be outside|not outside)\b", lower):
            exclusions.append("no_outdoors")

        # Nightlife & loud venue exclusions
        if re.search(r"\b(?:no clubs|no clubbing|no nightlife|no party|no parties|except clubs)\b", lower):
            exclusions.append("no_clubs")

        if re.search(r"\b(?:except loud bars|no loud bars|no loud music|no noisy places|avoid loud)\b", lower):
            exclusions.append("no_loud_bars")
            exclusions.append("no_clubs")

        if re.search(r"\b(?:not too expensive|nothing expensive|no expensive places|not ridiculously expensive)\b", lower):
            exclusions.append("nothing_expensive")

        if re.search(r"\b(?:no walking|minimal walking|avoid walking)\b", lower):
            exclusions.append("minimal_walking")

        return exclusions

    @staticmethod
    def _extract_setting_and_weather(text: str) -> tuple[str | None, str | None]:
        lower = text.lower()
        setting: str | None = None
        weather: str | None = None

        if re.search(r"\b(?:indoors?|inside|sheltered|bad weather|rain|raining|rainy|stay dry|don't want to get wet|don't want to be outside|not outside)\b", lower):
            setting = "indoor"
        elif re.search(r"\b(?:outdoors?|outside|in the sun|open air|sunny)\b", lower):
            setting = "outdoor"

        if re.search(r"\b(?:raining|rainy|rain|bad weather|storm|stormy|wet)\b", lower):
            weather = "raining"
        elif re.search(r"\b(?:sunny|sunshine|clear skies|good weather)\b", lower):
            weather = "sunny"

        return setting, weather

    @staticmethod
    def _extract_semantic_descriptors(text: str, extra_descriptors: list[str]) -> list[str]:
        lower = text.lower()
        descriptors: list[str] = list(extra_descriptors)

        patterns = [
            (r"\b(?:quiet|peaceful|calm)\b", "quiet"),
            (r"\b(?:dark themed|dark-themed|dimly lit|moody)\b", "dark themed"),
            (r"\b(?:dress up|dressing up)\b", "dress up"),
            (r"\b(?:take photos|take pictures|photoshoot|photogenic|instagrammable)\b", "take photos"),
            (r"\b(?:coffee|specialty coffee|roastery|cafe)\b", "coffee"),
            (r"\b(?:reading|read|study|bookstore|books)\b", "reading"),
            (r"\b(?:cozy|cosy)\b", "cozy"),
            (r"\b(?:romantic|candlelit|intimate)\b", "romantic"),
            (r"\b(?:scenic|panoramic|views)\b", "scenic"),
            (r"\b(?:kids|family friendly|children)\b", "family friendly"),
            (r"\b(?:games|board games|arcade|entertainment)\b", "games"),
            (r"\b(?:culture|museum|art gallery|heritage)\b", "culture"),
            (r"\b(?:tasting|wine tasting|food tasting)\b", "tasting"),
            (r"\b(?:fancy|fine dining|upscale|luxury)\b", "fancy"),
            (r"\b(?:pretty|aesthetic|cute)\b", "pretty"),
            (r"\b(?:doesn't feel cheap|quality)\b", "quality"),
            (r"\b(?:something fun|somewhere fun)\b", "fun"),
        ]
        for pattern, label in patterns:
            if re.search(pattern, lower) and label not in descriptors:
                descriptors.append(label)

        return descriptors

    @staticmethod
    def _extract_transport_mode(text: str) -> str | None:
        """Extract an explicitly stated mobility preference.

        Only explicit statements produce a value — a missing preference must stay
        unknown so mobility-aware planning can fall back to sensible defaults rather
        than inventing a transport constraint the user never gave.
        """
        lower = text.lower()
        if re.search(
            r"\b(?:public\s+transport|public\s+transit|public\s+transporation|by\s+bus|by\s+train|"
            r"take\s+the\s+(?:bus|train|taxi)|the\s+(?:bus|train|taxi|uber|bolt|metrorail)|"
            r"using\s+(?:the\s+)?(?:bus|train|taxi|uber|bolt|metrorail)|"
            r"no\s+car|without\s+a\s+car|don'?t\s+have\s+a\s+car|no\s+uber|without\s+uber|"
            r"walk(?:ing)?\s+(?:there|to\s+get\s+there|instead)|on\s+foot|shuttle)\b",
            lower,
        ):
            if re.search(
                r"\b(?:no\s+car|without\s+a\s+car|don'?t\s+have\s+a\s+car|walk(?:ing)?\s+"
                r"(?:there|to\s+get\s+there|instead)|on\s+foot)\b",
                lower,
            ):
                return "walk"
            if re.search(r"\bno\s+uber\b|\bwithout\s+uber\b", lower):
                return "public_transport"
            return "public_transport"
        return None

    @staticmethod
    def _extract_preferences(text: str, exclusions: list[str]) -> list[str]:
        lower = text.lower()
        preferences: list[str] = []

        if "not_too_fancy" not in exclusions and re.search(
            r"\b(?:fancy|upscale|fine dining|high end)\b", lower
        ):
            preferences.append("fancy")

        if re.search(r"\b(?:somewhere nice|nice place|something nice|nice)\b", lower):
            preferences.append("nice")

        if re.search(r"\b(?:casual|chill|relaxed|laid back|unhurried|easygoing)\b", lower):
            preferences.append("casual")

        if re.search(r"\b(?:fun|something fun|exciting|entertaining|adventurous)\b", lower):
            preferences.append("fun")

        if re.search(r"\b(?:romantic|candlelit|date night)\b", lower):
            preferences.append("romantic")

        if re.search(r"\b(?:cozy|cosy)\b", lower):
            preferences.append("cozy")

        if re.search(r"\b(?:food[ -]focused|foodie|good food|great food|delicious|tasting|dinner|lunch|breakfast)\b", lower):
            preferences.append("food_focused")

        if re.search(r"\b(?:spend most (?:of it )?on dinner|most on dinner)\b", lower):
            preferences.append("prioritize_dinner")

        if re.search(r"\b(?:aesthetic|scenic|pretty|view)\b", lower):
            preferences.append("aesthetic")

        if "no_outdoors" not in exclusions and re.search(
            r"\b(?:outdoors|nature|in the sun|open air)\b", lower
        ):
            preferences.append("outdoors")

        if re.search(r"\b(?:cultural|culture|historic|history|museum|artsy)\b", lower):
            preferences.append("cultural")

        return preferences

    @staticmethod
    def _extract_requirements(text: str, preferences: list[str]) -> list[IntentRequirement]:
        """The distinct experiences, vibes and preferences the user asked for.

        Each is kept as a separate requirement rather than collapsed into one
        broad activity list, so "local culture, historic streets, and craft food
        markets" survives planning as three things to look for. A concept is
        only recorded when the user actually used the words for it.
        """
        lower = text.lower()
        found: list[IntentRequirement] = []
        # "A craft food market" is a market request, not a lunch request. Bare
        # "food" and "eat" only count as wanting to eat when the user did not
        # pair them with a market, so browsing a market is not reported as a meal.
        market_requested = bool(re.search(r"\bmarkets?\b|\bfood market\b", lower))
        craft_food_requested = any(
            re.search(pattern, lower)
            for pattern in REQUIREMENT_TRIGGERS["craft_food_market"]
            if pattern not in (r"\bmarkets?\b", r"\bhandmade\b", r"\bfood\s+hall\b")
        )

        for requirement in REQUIREMENT_TAXONOMY:
            # "Craft food market" already covers a plain market, so a generic
            # market is not reported as a second thing the user asked for.
            if requirement.slug == "local_market" and craft_food_requested:
                continue
            if requirement.slug == "meal" and market_requested and not re.search(
                r"\blunch\b|\bdinner\b|\bbreakfast\b|\bbrunch\b|\bmeals?\b|\brestaurants?\b",
                lower,
            ):
                continue
            for pattern in REQUIREMENT_TRIGGERS.get(requirement.slug, ()):
                if re.search(pattern, lower):
                    if requirement not in found:
                        found.append(requirement)
                    break

        # A loose food request still means eating, unless a market already covers it.
        if not market_requested and re.search(r"\bfood\b|\beat\b|\bhungry\b", lower):
            meal = requirement_by_slug("meal")
            if meal is not None and meal not in found:
                found.append(meal)

        # Preferences stated in the soft-preference vocabulary are requirements
        # too, so "outdoor" and "family-friendly" are tracked as such.
        joined_prefs = " ".join(preferences).lower().replace("_", " ")
        for slug in ("outdoor", "family_friendly", "vegetarian"):
            requirement = requirement_by_slug(slug)
            if (
                requirement is not None
                and requirement not in found
                and (slug in joined_prefs or slug.replace("_", " ") in joined_prefs)
            ):
                found.append(requirement)

        return found

    @staticmethod
    def _extract_activity_types(
        text: str,
        occasion: str | None,
        preferences: list[str],
        requirements: list[IntentRequirement],
    ) -> list[InformationCategory]:
        lower = text.lower()
        categories: list[InformationCategory] = []

        # A specific experience the user asked for carries the categories that
        # honestly cover it (e.g. historic streets -> culture, a market ->
        # shopping). Seeding from that keeps a stated intent from being swapped
        # for whatever happens to be easy to find.
        for requirement in requirements:
            for cat in requirement.related_categories:
                if cat not in categories:
                    categories.append(cat)

        if (
            re.search(
                r"\b(?:food|eat|dinner|lunch|breakfast|brunch|tasting|drinks|cocktail|restaurant|cafe|coffee)\b",
                lower,
            )
            or "food_focused" in preferences
        ) and InformationCategory.FOOD not in categories:
            categories.append(InformationCategory.FOOD)

        if (
            re.search(r"\b(?:walk|hike|park|garden|nature|beach|scenic)\b", lower)
            or "outdoors" in preferences
        ) and InformationCategory.NATURE not in categories:
            categories.append(InformationCategory.NATURE)

        if (
            re.search(r"\b(?:culture|cultural|history|museum|art|heritage|guided)\b", lower)
            or "cultural" in preferences
        ) and InformationCategory.CULTURE not in categories:
            categories.append(InformationCategory.CULTURE)

        if (
            re.search(
                r"\b(?:movie|theatre|theater|show|music|live|comedy|entertainment)\b",
                lower,
            )
            and InformationCategory.ENTERTAINMENT not in categories
        ):
            categories.append(InformationCategory.ENTERTAINMENT)

        if (
            re.search(r"\b(?:spa|massage|wellness|relax)\b", lower)
            and InformationCategory.WELLNESS not in categories
        ):
            categories.append(InformationCategory.WELLNESS)

        if (
            re.search(r"\b(?:market|shopping|mall|boutique)\b", lower)
            and InformationCategory.SHOPPING not in categories
        ):
            categories.append(InformationCategory.SHOPPING)

        # Only when the user did NOT name a specific experience may "fun" /
        # "activity" wording broaden to generic food/culture/nature. Once a real
        # intent is on the table, those words must not substitute for it.
        has_primary_experience = any(
            req.kind is RequirementKind.EXPERIENCE for req in requirements
        )

        if (re.search(r"\b(?:fun|entertainment|activity|activities)\b", lower) or "fun" in preferences) and not has_primary_experience:
            for cat in (InformationCategory.FOOD, InformationCategory.NATURE, InformationCategory.CULTURE):
                if cat not in categories:
                    categories.append(cat)

        # If date, social outing, or celebration and no explicit activity stated, food is natural default
        if not categories and not has_primary_experience and occasion in {"date", "friends", "casual_hangout", "birthday", "celebration", "family"}:
            categories.append(InformationCategory.FOOD)

        return categories

    NAMED_CATALOG_VENUES: tuple[tuple[str, str], ...] = (
        (r"\bla\s+colombe(?:\s+fine\s+dining)?\b", "La Colombe Fine Dining"),
        (r"\b(?:the\s+)?pot\s+luck\s+club\b", "The Pot Luck Club"),
        (r"\btruth\s+coffee(?:\s+roasting)?\b", "Truth Coffee Roasting"),
        (r"\bkloof\s+street\s+house\b", "Kloof Street House"),
        (r"\bzeitz\s+mocaa\b", "Zeitz MOCAA"),
        (r"\bbo[- ]?kaap\s+museum\b", "Bo-Kaap Museum & Heritage Quarter"),
        (r"\bdistrict\s+six\s+museum\b", "District Six Museum"),
        (r"\biziko(?:\s+south\s+african)?\s+(?:national\s+)?gallery\b", "Iziko South African National Gallery"),
        (r"\bmaria(?:'s)?\s+greek\s+caf[eé]\b", "Maria's Greek Cafe"),
        (r"\bv&a\s+waterfront\s+food\s+market\b", "V&A Waterfront Food Market"),
        (r"\bgrand\s+pavilion(?:\s+camps\s+bay)?\b", "Grand Pavilion Camps Bay"),
        (r"\b(?:the\s+)?labia\s+theatre\b", "The Labia Theatre"),
        (r"\btwo\s+oceans\s+aquarium\b", "Two Oceans Aquarium"),
        (r"\boranjezicht(?:\s+city\s+farm)?\s+market\b", "Oranjezicht City Farm Market"),
        (r"\bground\s+art\s+caff[eé]\b", "Ground Art Caffe"),
        (r"\bobz\s+books\b", "Obz Books"),
        (r"\ba\s+touch\s+of\s+madness\b", "A Touch of Madness"),
        (r"\bstarlings\s+local\s+caf[eé]\b|\bstarlings\b", "Starlings Local Cafe"),
        (r"\bgoodman\s+gallery\b", "Goodman Gallery Cape Town"),
        (r"\bstevenson\s+gallery\b", "Stevenson Gallery"),
        (r"\bwoodstock\s+exchange\b", "Woodstock Exchange"),
        (r"\brosetta\s+roastery\b", "Rosetta Roastery"),
        (r"\bclarke(?:'s)?\s+bar(?:\s*&\s*dining\s+room)?\b", "Clarke's Bar & Dining Room"),
        (r"\b(?:the\s+)?book\s+lounge\b", "The Book Lounge"),
        (r"\bhonest\s+chocolate(?:\s+caf[eé])?\b", "Honest Chocolate Cafe"),
        (r"\b(?:the\s+)?gin\s+bar\b", "The Gin Bar"),
        (r"\bblack\s+sheep(?:\s+restaurant)?\b", "Black Sheep Restaurant"),
        (r"\barderne\s+gardens\b", "Arderne Gardens"),
        (r"\bnewlands\s+forest\b", "Newlands Forest"),
        (r"\bmontebello(?:\s+design\s+centre)?\b", "Montebello Design Centre"),
        (r"\bchart\s+farm\b", "Chart Farm"),
        (r"\b(?:the\s+)?bungalow(?:\s+camps\s+bay)?\b", "The Bungalow Camps Bay"),
        (r"\bcamps\s+bay\s+tidal\s+pool\b", "Camps Bay Tidal Pool"),
        (r"\btiger(?:'s)?\s+milk\b", "Tiger's Milk Camps Bay"),
        (r"\bgreen\s+point\s+urban\s+park\b", "Green Point Urban Park"),
        (r"\bkirstenbosch\s+national\s+botanical\s+garden\b", "Kirstenbosch National Botanical Garden"),
        (r"\btable\s+mountain\s+(?:aerial\s+)?cableway\b", "Table Mountain Aerial Cableway"),
        (r"\bsea\s+point\s+promenade\b", "Sea Point Promenade"),
        (r"\bcompany(?:'s)?\s+garden\b", "Company's Garden"),
        (r"\blion(?:'s)?\s+head\s+trail\b", "Lion's Head Trail"),
    )

    _DYNAMIC_VENUE_PATTERN = re.compile(
        r"\b((?:The\s+)?[A-Z][A-Za-z0-9'&.-]*(?:\s+[A-Z][A-Za-z0-9'&.-]*){0,4}\s+"
        r"(?i:Art\s+Gallery|Gallery|Bookshop|Bookstore|Books|Botanical\s+Garden|Heritage\s+Museum|Museum|"
        r"Cultural\s+Cent(?:re|er)|Arts\s+Cent(?:re|er)|Community\s+Cent(?:re|er)|Community\s+Hall|"
        r"Memorial|Monument|Shisanyama|Braai(?:\s+Place)?|Nyama(?:\s+Shop)?|Roadhouse|Fisheries|"
        r"Roastery|Bakery|Caf[eé]|Caff[eé]|Kafe|Coffee(?:\s+Co|\s+Shop|\s+Roasters)?|"
        r"Bistro|Kitchen|Market|Theatre|Cinema|Ceramics|Studio|Winery|Wine\s+Estate|"
        r"Village|Cent(?:re|er)|Cape\s+Town|Aquarium|Sanctuary|Foodbarn))\b"
    )
    _NON_VENUE_PHRASE_PREFIXES = frozenset(
        {
            "visit",
            "explore",
            "find",
            "plan",
            "morning",
            "afternoon",
            "evening",
            "saturday",
            "sunday",
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "weekend",
            "cape town",
            "southern suburbs",
            "atlantic seaboard",
            "city bowl",
            "false bay",
            "south peninsula",
        }
    )

    @staticmethod
    def _extract_requested_places(text: str) -> tuple[str, ...]:
        lower = text.lower()
        found: list[str] = []
        seen_lower: set[str] = set()
        for pattern, canonical in DeterministicUnderstandingEngine.NAMED_CATALOG_VENUES:
            if re.search(pattern, lower) and canonical.casefold() not in seen_lower:
                found.append(canonical)
                seen_lower.add(canonical.casefold())

        # Dynamically recognize explicit Title-Case venue requests outside the static catalog
        # (e.g., "Ink Box Art Gallery", "Clarke's Bookshop", "The Foodbarn Bakery").
        known_areas = {
            k.casefold() for k in DeterministicUnderstandingEngine.NEIGHBORHOODS
        } | {v.casefold() for v in DeterministicUnderstandingEngine.NEIGHBORHOODS.values()}
        for match in DeterministicUnderstandingEngine._DYNAMIC_VENUE_PATTERN.finditer(text):
            raw_candidate = re.sub(r"\s+", " ", match.group(1)).strip(" .,;!?")
            # Strip leading action verbs if accidentally capitalized at sentence start
            tokens = raw_candidate.split()
            while (
                len(tokens) > 2
                and tokens[0].casefold()
                in DeterministicUnderstandingEngine._NON_VENUE_PHRASE_PREFIXES
            ):
                tokens = tokens[1:]
            cleaned = " ".join(tokens)
            clean_low = cleaned.casefold()
            if (
                not cleaned
                or len(tokens) < 2
                or clean_low in seen_lower
                or clean_low in known_areas
                or clean_low in DeterministicUnderstandingEngine._NON_VENUE_PHRASE_PREFIXES
            ):
                continue
            found.append(cleaned)
            seen_lower.add(clean_low)

        return tuple(found)

    @staticmethod
    def _extract_goal(text: str, occasion: str | None, rel: str | None) -> str:
        # Formulate a crisp, human-facing goal description
        if occasion == "date":
            partner = rel if rel in {"boyfriend", "girlfriend", "partner", "husband", "wife"} else "partner"
            return f"Plan a date with {partner}"
        if occasion == "birthday":
            if rel in {"mom", "mother", "dad", "father", "friend", "partner"}:
                return f"Plan a birthday celebration for {rel}"
            return "Plan a birthday celebration"
        if occasion == "celebration":
            return "Plan a celebration outing"
        if occasion == "friends":
            return "Plan an outing with friends"
        if occasion == "solo":
            return "Plan a solo outing"
        return text
