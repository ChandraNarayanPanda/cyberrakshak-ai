import hashlib
import os
import time
from datetime import datetime, timezone

import httpx

from app.schemas.analysis import Reputation

API_URL = "https://safebrowsing.googleapis.com/v4/threatMatches:find"
PROVIDER = "Google Safe Browsing"
THREAT_TYPES = ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"]
MAX_CACHE_SECONDS = 300
NO_MATCH_CACHE_SECONDS = 120
TIMEOUT_SECONDS = 6.0

# Answers are kept only as long as Google says they stay valid (never longer than 5 minutes).
_cache: dict[str, tuple[float, Reputation]] = {}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _rep(status: str, detail: str, threat_types: list[str] | None = None) -> Reputation:
    return Reputation(provider=PROVIDER, status=status, checked_at=_now(), detail=detail, threat_types=threat_types or [])


def _seconds(value) -> float:
    try:
        return float(str(value).rstrip("s"))
    except (TypeError, ValueError):
        return float(MAX_CACHE_SECONDS)


def check_safe_browsing(url: str, client: httpx.Client | None = None) -> Reputation:
    key = os.environ.get("GOOGLE_SAFE_BROWSING_KEY", "").strip()
    if not key:
        return _rep("not_configured", "The reputation check is not set up on this server (no API key), so it was not performed.")

    candidate = url.strip()
    if "://" not in candidate:
        candidate = "http://" + candidate

    cache_key = hashlib.sha256(candidate.lower().encode()).hexdigest()
    hit = _cache.get(cache_key)
    if hit and hit[0] > time.monotonic():
        return hit[1]

    body = {
        "client": {"clientId": "cyberrakshak-ai", "clientVersion": "1.0.0"},
        "threatInfo": {
            "threatTypes": THREAT_TYPES,
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": candidate}],
        },
    }

    owns_client = client is None
    http = client or httpx.Client(timeout=TIMEOUT_SECONDS)
    try:
        response = http.post(API_URL, params={"key": key}, json=body)
    except httpx.TimeoutException:
        return _rep("unavailable", "The reputation service did not answer in time, so it was not checked.")
    except httpx.HTTPError:
        return _rep("unavailable", "The reputation service could not be reached, so it was not checked.")
    finally:
        if owns_client:
            http.close()

    if response.status_code == 429:
        return _rep("rate_limited", "The reputation service is busy (its daily limit may be used up), so it was not checked. Try again later.")
    if response.status_code in (400, 401, 403):
        return _rep("unavailable", "The reputation service rejected our request (the API key may be invalid, or the API is not enabled), so it was not checked.")
    if response.status_code != 200:
        return _rep("unavailable", f"The reputation service returned an unexpected answer (status {response.status_code}), so it was not checked.")

    try:
        data = response.json()
    except ValueError:
        return _rep("unavailable", "The reputation service sent an answer we could not read, so it was not checked.")

    matches = data.get("matches") or []
    if matches:
        types = sorted({m.get("threatType") for m in matches if m.get("threatType")})
        ttl = min(min(_seconds(m.get("cacheDuration")) for m in matches), MAX_CACHE_SECONDS)
        result = _rep("match", "Google Safe Browsing lists this address.", types)
    else:
        ttl = NO_MATCH_CACHE_SECONDS
        result = _rep("no_match", "Google Safe Browsing had no match for this address at the time of the check.")

    _cache[cache_key] = (time.monotonic() + max(ttl, 0), result)
    if len(_cache) > 500:
        for k in sorted(_cache, key=lambda k: _cache[k][0])[:100]:
            _cache.pop(k, None)
    return result
