# Layoff Ledger

A multi-page Flask dashboard for exploring tech-sector layoffs, built on top of
a cleaned export of the [layoffs.fyi](https://layoffs.fyi) dataset (2020–2026,
~4,600 raw filings → ~2,990 with a confirmed headcount).

Four pages:

| Page | What it shows |
|---|---|
| **Dashboard** (`/`) | Live ticker of recent filings, headline KPIs, monthly trend, top companies, industry/country/stage breakdowns |
| **Companies** (`/companies`) | The full filing-level table — search by company, filter by industry / country / stage / year, sort any column, paginated |
| **Trends** (`/trends`) | Month-by-month year-over-year comparison, cumulative running total, leading industries by year |
| **Insights** (`/insights`) | An original **Severity Index** (see below), a funding-stage × cut-size heatmap, and funds-raised vs. % of staff cut |

## Why a "Severity Index"?

Ranking layoffs by raw headcount always surfaces megacap cuts (Amazon,
Meta, Intel...); ranking by percentage always surfaces tiny startups that
shut down. Neither view alone is very informative on its own page, so
`Insights` blends the **percentile rank** of headcount (55%) and percentage
of staff cut (45%) into a single 0–100 score. That lets a 40-person startup
that laid off everyone and a 20,000-person cut at a public company both
show up near the top when each is extreme *relative to every other filing*
— rather than the small shutdown getting buried under big-company noise.
This metric isn't part of the source data; it's computed in
`utils/data_processing.py::load_data()`.

## Project structure

```
layoff-ledger/
├── app.py                     # Flask routes + JSON API
├── requirements.txt
├── data/
│   └── layoffs_data.csv       # source export (from Scapper.ipynb)
├── utils/
│   └── data_processing.py     # cleaning + all aggregation logic (cached)
├── templates/                 # Jinja templates (base + 4 pages)
├── static/
│   ├── css/                   # design tokens, layout, components
│   ├── js/                    # per-page chart/table logic
│   ├── js/vendor/chart.umd.js # Chart.js, vendored — no external CDN
│   └── fonts/                 # Fraunces / IBM Plex, self-hosted woff2
└── notebooks/                 # original scraper + cleaning notebooks, for reference
```

Everything (charts library + fonts) is **self-hosted** under `static/` —
the app has no runtime dependency on any external CDN, so it works
offline or behind restrictive networks.

## Running it

```bash
cd layoff-ledger
pip install -r requirements.txt
python app.py
```

Then open **http://localhost:5000**. Debug mode is on by default in
`app.py` (fine for local use — turn it off before deploying anywhere
public, e.g. `app.run(debug=False)`, and serve via `gunicorn`/`waitress`
instead of the dev server).

## Refreshing the data

1. Run `notebooks/Scapper.ipynb` to pull a fresh export → `layoffs_data.csv`.
2. Drop the new CSV into `data/layoffs_data.csv` (same filename).
3. Either restart the app, or `POST /api/refresh` to clear the in-memory
   cache without a restart — the next request re-reads the CSV.

The cleaning logic in `utils/data_processing.py` mirrors
`notebooks/Data_cleaning_and_processing.ipynb`: drops `source` /
`date_added`, parses `date`, drops rows with no confirmed headcount, and
derives `stage_group` and `layoff_size` exactly as in the notebook.

## Stack

Flask + pandas on the backend; vanilla JS + Chart.js on the frontend (no
build step, no frontend framework — kept intentionally simple for a
data-science-project deliverable). No database — the CSV is read once per
process and cached in memory.
