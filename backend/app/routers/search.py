"""Ticker search router — searches Yahoo Finance autosuggest for symbols/names."""

from __future__ import annotations

import logging
from typing import List

import httpx
from fastapi import APIRouter, Query

from app.models.dto import AssetInfo

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["search"])

# Yahoo Finance autosuggest endpoint (same one used by Yahoo's search bar)
YAHOO_SUGGEST_URL = "https://query2.finance.yahoo.com/v1/finance/search"


@router.get("/search")
async def search_tickers(
    q: str = Query(..., min_length=1, description="Search query (ticker or name)"),
    limit: int = Query(15, ge=1, le=50, description="Max results"),
) -> List[AssetInfo]:
    """Search Yahoo Finance for tickers matching the query."""
    query = q.strip()
    if not query:
        return []

    logger.info(f"Searching tickers: q={query}")

    try:
        assets = await _yahoo_autosuggest(query, limit)
        if assets:
            return assets
    except Exception as e:
        logger.warning(f"Yahoo autosuggest failed: {e}")

    # Fallback: try yfinance search
    try:
        assets = _yfinance_search(query, limit)
        if assets:
            return assets
    except Exception as e:
        logger.warning(f"yfinance search failed: {e}")

    # Final fallback: return query as direct ticker
    return [AssetInfo(
        symbol=query.upper(),
        name=query.upper(),
        asset_type="stock",
        source="yahoo",
    )]


async def _yahoo_autosuggest(query: str, limit: int) -> List[AssetInfo]:
    """Use Yahoo Finance's autosuggest API for search (same as their search bar)."""
    params = {
        "q": query,
        "quotesCount": limit,
        "newsCount": 0,
        "listsCount": 0,
        "enableFuzzyQuery": "true",
        "quotesQueryId": "tss_match_phrase_query",
    }
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    }

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(YAHOO_SUGGEST_URL, params=params, headers=headers)
        resp.raise_for_status()
        data = resp.json()

    quotes = data.get("quotes", [])
    assets: List[AssetInfo] = []

    for item in quotes:
        symbol = item.get("symbol", "")
        if not symbol:
            continue

        name = item.get("longname") or item.get("shortname") or symbol
        exchange = item.get("exchDisp") or item.get("exchange") or ""
        quote_type = (item.get("quoteType") or "").upper()
        asset_type = _map_quote_type(quote_type)

        display_name = f"{name} ({exchange})" if exchange else name

        assets.append(AssetInfo(
            symbol=symbol,
            name=display_name,
            asset_type=asset_type,
            source="yahoo",
        ))

    logger.info(f"Yahoo autosuggest: {len(assets)} results for '{query}'")
    return assets


def _yfinance_search(query: str, limit: int) -> List[AssetInfo]:
    """Fallback search using yfinance library."""
    import yfinance as yf

    results = yf.search(query, max_results=limit)
    quotes = []
    if isinstance(results, dict):
        quotes = results.get("quotes", [])
    elif isinstance(results, list):
        quotes = results

    assets: List[AssetInfo] = []
    for item in quotes:
        symbol = item.get("symbol", "")
        if not symbol:
            continue

        name = (
            item.get("longname")
            or item.get("longName")
            or item.get("shortname")
            or item.get("shortName")
            or symbol
        )
        quote_type = (item.get("quoteType") or item.get("typeDisp") or "").upper()
        asset_type = _map_quote_type(quote_type)
        exchange = item.get("exchange") or item.get("exchDisp") or ""
        display_name = f"{name} ({exchange})" if exchange else name

        assets.append(AssetInfo(
            symbol=symbol,
            name=display_name,
            asset_type=asset_type,
            source="yahoo",
        ))

    return assets


def _map_quote_type(quote_type: str) -> str:
    """Map Yahoo Finance quoteType to our asset type."""
    mapping = {
        "EQUITY": "stock",
        "INDEX": "index",
        "ETF": "stock",
        "MUTUALFUND": "stock",
        "FUTURE": "commodity",
        "CRYPTOCURRENCY": "commodity",
        "CURRENCY": "forex",
        "BOND": "rate",
    }
    return mapping.get(quote_type, "stock")
