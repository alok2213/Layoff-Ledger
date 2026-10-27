"""
data_processing.py
===================
Cleans the raw layoffs.fyi export and exposes aggregation helpers used by the
Flask API layer. Cleaning logic mirrors Data_cleaning_and_processing.ipynb:
  - drop 'source' / 'date_added' (not useful for the dashboard)
  - parse 'date', drop rows with no confirmed headcount
  - derive 'stage_group' (funding stage buckets) and 'layoff_size' (bucketed
    headcount bands) exactly as in the notebook
  - additionally derives a 'severity_score' metric (our own addition) that
    blends absolute headcount with the % of the company let go, so a small
    company that shut down entirely ranks alongside a mega-corp trimming a
    slice of its workforce.
"""

from pathlib import Path
from functools import lru_cache

import numpy as np
import pandas as pd

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "layoffs_data.csv"

STAGE_GROUP_MAP = {
    "Series A": "Series A-C",
    "Series B": "Series A-C",
    "Series C": "Series A-C",
    "Series D": "Series D+",
    "Series E": "Series D+",
    "Series F": "Series D+",
    "Series G": "Series D+",
    "Series H": "Series D+",
    "Series I": "Series D+",
    "Series J": "Series D+",
    "Unknown": "Others",
    "Subsidiary": "Others",
    "Seed": "Seed / Early",
    "Acquired": "Acquired / PE",
    "Private Equity": "Acquired / PE",
    "Post-IPO": "Post-IPO",
}

SIZE_BINS = [0, 99, 499, 999, 4999, float("inf")]
SIZE_LABELS = ["<100", "100-499", "500-999", "1k-4.9k", "5k+"]

# Country -> broad region, used for the "top companies by region" view and
# any other regional rollups. Anything not listed here falls back to "Other".
REGION_MAP = {
    "United States": "North America", "Canada": "North America", "Mexico": "North America",
    "Cayman Islands": "North America",
    "Argentina": "South America", "Brazil": "South America", "Chile": "South America",
    "Colombia": "South America", "Peru": "South America", "Uruguay": "South America",
    "Austria": "Europe", "Belgium": "Europe", "Bulgaria": "Europe", "Cyprus": "Europe",
    "Czech Republic": "Europe", "Denmark": "Europe", "Estonia": "Europe", "Finland": "Europe",
    "France": "Europe", "Germany": "Europe", "Greece": "Europe", "Hungary": "Europe",
    "Ireland": "Europe", "Italy": "Europe", "Lithuania": "Europe", "Luxembourg": "Europe",
    "Malta": "Europe", "Netherlands": "Europe", "Norway": "Europe", "Poland": "Europe",
    "Portugal": "Europe", "Romania": "Europe", "Russia": "Europe", "Spain": "Europe",
    "Sweden": "Europe", "Switzerland": "Europe", "Turkey": "Europe", "Ukraine": "Europe",
    "United Kingdom": "Europe",
    "Bahrain": "Middle East", "Israel": "Middle East", "Saudi Arabia": "Middle East",
    "UAE": "Middle East", "United Arab Emirates": "Middle East",
    "Egypt": "Africa", "Ghana": "Africa", "Kenya": "Africa", "Nigeria": "Africa",
    "Senegal": "Africa", "Seychelles": "Africa", "South Africa": "Africa",
    "China": "Asia", "Hong Kong": "Asia", "India": "Asia", "Indonesia": "Asia",
    "Japan": "Asia", "Malaysia": "Asia", "Myanmar": "Asia", "Pakistan": "Asia",
    "Philippines": "Asia", "Singapore": "Asia", "South Korea": "Asia", "Thailand": "Asia",
    "Vietnam": "Asia",
    "Australia": "Oceania", "New Zealand": "Oceania",
}
REGION_ORDER = ["North America", "Europe", "Asia", "Oceania", "Middle East", "South America", "Africa", "Other"]


@lru_cache(maxsize=1)
def load_data() -> pd.DataFrame:
    df = pd.read_csv(DATA_PATH, encoding="utf-8-sig")
    df = df.drop(columns=["source", "date_added"], errors="ignore")

    df["date"] = pd.to_datetime(df["date"], errors="coerce", utc=True).dt.tz_localize(None)
    df = df.dropna(subset=["num_laid_off", "date"]).copy()

    df["num_laid_off"] = df["num_laid_off"].astype(int)
    df["percentage_laid_off"] = pd.to_numeric(df["percentage_laid_off"], errors="coerce")
    df["funds_raised_millions"] = pd.to_numeric(df["funds_raised_millions"], errors="coerce")

    df["industry"] = df["industry"].fillna("Unknown")
    df["country"] = df["country"].fillna("Unknown")
    df["location_hq"] = df["location_hq"].fillna("Unknown")
    df["stage"] = df["stage"].fillna("Unknown")

    df["stage_group"] = df["stage"].replace(STAGE_GROUP_MAP)
    df["region"] = df["country"].map(REGION_MAP).fillna("Other")
    df["layoff_size"] = pd.cut(
        df["num_laid_off"], bins=SIZE_BINS, labels=SIZE_LABELS
    ).astype(str)

    df["year"] = df["date"].dt.year
    df["month_start"] = df["date"].dt.to_period("M").dt.to_timestamp()
    df["month_label"] = df["date"].dt.strftime("%b %Y")

    # Our own metric: Severity Index (0-100). Raw headcount alone always
    # crowns megacap layoffs; raw % alone always crowns tiny startups. We
    # instead blend the PERCENTILE RANK of each (55% headcount, 45% % of
    # staff) so a 40-person shutdown and a 20,000-person cut can both land
    # near the top if each is extreme *relative to every other filing*.
    # Filings with no reported % fall back to the median % rank (neutral),
    # so they're judged on headcount alone rather than penalized.
    num_rank = df["num_laid_off"].rank(pct=True)
    pct_rank = df["percentage_laid_off"].rank(pct=True)
    pct_rank_filled = pct_rank.fillna(pct_rank.median())
    df["severity_score"] = ((0.55 * num_rank + 0.45 * pct_rank_filled) * 100).round(1)

    df = df.sort_values("date", ascending=False).reset_index(drop=True)
    df["id"] = df.index
    return df


def kpis() -> dict:
    df = load_data()
    total_laid_off = int(df["num_laid_off"].sum())
    total_companies = int(df["company"].nunique())
    total_countries = int(df["country"].nunique())
    total_events = int(len(df))
    date_min = df["date"].min().strftime("%b %d, %Y")
    date_max = df["date"].max().strftime("%b %d, %Y")

    this_year = int(df.loc[df["year"] == df["year"].max(), "num_laid_off"].sum())
    last_year_val = df["year"].max() - 1
    last_year = int(df.loc[df["year"] == last_year_val, "num_laid_off"].sum())

    return {
        "total_laid_off": total_laid_off,
        "total_companies": total_companies,
        "total_countries": total_countries,
        "total_events": total_events,
        "date_min": date_min,
        "date_max": date_max,
        "current_year": int(df["year"].max()),
        "current_year_total": this_year,
        "prior_year": int(last_year_val),
        "prior_year_total": last_year,
    }


def monthly_trend() -> list:
    df = load_data()
    g = df.groupby("month_start")["num_laid_off"].sum().sort_index()
    return [
        {"month": ts.strftime("%Y-%m"), "label": ts.strftime("%b %y"), "value": int(v)}
        for ts, v in g.items()
    ]


def monthly_yoy_two_years() -> dict:
    """Side-by-side monthly comparison for the two most recent calendar years
    in the data (e.g. 2025 vs 2026) — mirrors the notebook's
    'Monthly Layoffs: 2025 vs 2026' grouped bar exactly (layoff_2025 /
    layoff_2026 split, grouped by calendar month, zero-filled)."""
    df = load_data()
    years = sorted(df["year"].unique().tolist())[-2:]
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    series = []
    for y in years:
        sub = df[df["year"] == y]
        by_month = sub.groupby(sub["date"].dt.month)["num_laid_off"].sum()
        values = [int(by_month.get(m, 0)) for m in range(1, 13)]
        series.append({"year": int(y), "values": values})
    return {"months": months, "series": series}


def yoy_comparison() -> dict:
    df = load_data()
    years = sorted(df["year"].unique().tolist())[-3:]
    out = {"months": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], "series": []}
    for y in years:
        sub = df[df["year"] == y]
        by_month = sub.groupby(sub["date"].dt.month)["num_laid_off"].sum()
        values = [int(by_month.get(m, 0)) for m in range(1, 13)]
        out["series"].append({"year": int(y), "values": values})
    return out


def top_companies(n: int = 12) -> list:
    df = load_data()
    g = (
        df.groupby("company")
        .agg(total=("num_laid_off", "sum"), events=("company", "count"))
        .sort_values("total", ascending=False)
        .head(n)
    )
    return [{"company": c, "total": int(r.total), "events": int(r.events)} for c, r in g.iterrows()]


def top_industries(n: int = 10) -> list:
    df = load_data()
    g = df.groupby("industry")["num_laid_off"].sum().sort_values(ascending=False).head(n)
    return [{"industry": i, "total": int(v)} for i, v in g.items()]


def top_countries(n: int = 10) -> list:
    df = load_data()
    g = df.groupby("country")["num_laid_off"].sum().sort_values(ascending=False).head(n)
    return [{"country": c, "total": int(v)} for c, v in g.items()]


def top_regions(n: int = 8) -> list:
    df = load_data()
    g = df.groupby("region")["num_laid_off"].sum().sort_values(ascending=False).head(n)
    return [{"region": r, "total": int(v)} for r, v in g.items()]


def top_companies_by_region(n: int = 12) -> list:
    """Top N companies by total headcount cut, each tagged with the region
    that accounts for most of that company's cuts (a company can have
    filings from more than one country/region)."""
    df = load_data()
    totals = (
        df.groupby("company")
        .agg(total=("num_laid_off", "sum"), events=("company", "count"))
        .sort_values("total", ascending=False)
        .head(n)
    )
    top_companies_list = totals.index.tolist()
    sub = df[df["company"].isin(top_companies_list)]
    by_region = sub.groupby(["company", "region"])["num_laid_off"].sum()
    dominant_region = by_region.groupby("company").idxmax().apply(lambda t: t[1])

    out = []
    for company, row in totals.iterrows():
        out.append({
            "company": company,
            "total": int(row.total),
            "events": int(row.events),
            "region": dominant_region.get(company, "Other"),
        })
    return out


def stage_heatmap() -> dict:
    df = load_data()
    stage_order = ["Seed / Early", "Series A-C", "Series D+", "Post-IPO", "Acquired / PE", "Others"]
    size_order = SIZE_LABELS
    ct = pd.crosstab(df["stage_group"], df["layoff_size"])
    ct = ct.reindex(index=[s for s in stage_order if s in ct.index], columns=[s for s in size_order if s in ct.columns])
    ct = ct.fillna(0).astype(int)
    cells = []
    max_val = int(ct.values.max()) if ct.size else 1
    for stage in ct.index:
        for size in ct.columns:
            cells.append({"stage": stage, "size": size, "count": int(ct.loc[stage, size])})
    return {"stages": ct.index.tolist(), "sizes": ct.columns.tolist(), "cells": cells, "max": max_val}


def severity_leaderboard(n: int = 12) -> list:
    df = load_data()
    sub = df.sort_values("severity_score", ascending=False).head(n)
    out = []
    for _, r in sub.iterrows():
        out.append({
            "company": r["company"],
            "num_laid_off": int(r["num_laid_off"]),
            "percentage_laid_off": None if pd.isna(r["percentage_laid_off"]) else round(float(r["percentage_laid_off"]) * 100, 1),
            "severity_score": float(r["severity_score"]),
            "industry": r["industry"],
            "date": r["date"].strftime("%b %d, %Y"),
        })
    return out


def funds_vs_layoff(sample: int = 500) -> list:
    df = load_data()
    sub = df.dropna(subset=["funds_raised_millions", "percentage_laid_off"])
    sub = sub[(sub["funds_raised_millions"] > 0)]
    if len(sub) > sample:
        sub = sub.sample(sample, random_state=42)
    out = []
    for _, r in sub.iterrows():
        out.append({
            "company": r["company"],
            "funds": float(r["funds_raised_millions"]),
            "pct": round(float(r["percentage_laid_off"]) * 100, 1),
            "num": int(r["num_laid_off"]),
            "industry": r["industry"],
        })
    return out


def ticker_feed(n: int = 30) -> list:
    df = load_data()
    sub = df.head(n)
    out = []
    for _, r in sub.iterrows():
        pct = r["percentage_laid_off"]
        pct_str = f"{pct*100:.0f}%" if pd.notna(pct) else None
        out.append({
            "company": r["company"],
            "num": int(r["num_laid_off"]),
            "pct": pct_str,
            "country": r["country"],
            "date": r["date"].strftime("%b %d"),
        })
    return out


def industry_by_year(top_n: int = 6) -> dict:
    df = load_data()
    leaders = df.groupby("industry")["num_laid_off"].sum().sort_values(ascending=False).head(top_n).index.tolist()
    years = sorted(df["year"].unique().tolist())
    pivot = (
        df[df["industry"].isin(leaders)]
        .groupby(["year", "industry"])["num_laid_off"]
        .sum()
        .unstack(fill_value=0)
        .reindex(index=years, columns=leaders, fill_value=0)
    )
    return {
        "years": [int(y) for y in years],
        "industries": leaders,
        "series": {ind: [int(v) for v in pivot[ind].tolist()] for ind in leaders},
    }


def filter_options() -> dict:
    df = load_data()
    return {
        "industries": sorted(df["industry"].unique().tolist()),
        "countries": sorted(df["country"].unique().tolist()),
        "stage_groups": sorted(df["stage_group"].unique().tolist()),
        "years": sorted(df["year"].unique().tolist(), reverse=True),
    }


def companies_table(
    search: str = "",
    industry: str = "",
    country: str = "",
    stage_group: str = "",
    year: str = "",
    sort_by: str = "date",
    sort_dir: str = "desc",
    page: int = 1,
    per_page: int = 25,
) -> dict:
    df = load_data()

    if search:
        s = search.lower()
        df = df[df["company"].str.lower().str.contains(s, na=False)]
    if industry:
        df = df[df["industry"] == industry]
    if country:
        df = df[df["country"] == country]
    if stage_group:
        df = df[df["stage_group"] == stage_group]
    if year:
        df = df[df["year"] == int(year)]

    sort_map = {
        "company": "company",
        "num_laid_off": "num_laid_off",
        "percentage_laid_off": "percentage_laid_off",
        "date": "date",
        "industry": "industry",
        "country": "country",
        "severity_score": "severity_score",
    }
    sort_col = sort_map.get(sort_by, "date")
    ascending = sort_dir == "asc"
    df = df.sort_values(sort_col, ascending=ascending, na_position="last")

    total = len(df)
    start = (page - 1) * per_page
    end = start + per_page
    page_df = df.iloc[start:end]

    rows = []
    for _, r in page_df.iterrows():
        pct = r["percentage_laid_off"]
        rows.append({
            "id": int(r["id"]),
            "company": r["company"],
            "location_hq": r["location_hq"],
            "num_laid_off": int(r["num_laid_off"]),
            "percentage_laid_off": None if pd.isna(pct) else round(float(pct) * 100, 1),
            "date": r["date"].strftime("%Y-%m-%d"),
            "date_label": r["date"].strftime("%b %d, %Y"),
            "industry": r["industry"],
            "stage": r["stage"],
            "stage_group": r["stage_group"],
            "funds_raised_millions": None if pd.isna(r["funds_raised_millions"]) else float(r["funds_raised_millions"]),
            "country": r["country"],
        })

    return {
        "rows": rows,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": max(1, int(np.ceil(total / per_page))),
    }
