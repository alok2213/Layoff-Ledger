<div align="center">

# 📉 Layoff Ledger

**An interactive dashboard that tracks tech-sector layoffs, one filing at a time.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://layoff-ledger.onrender.com)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.0+-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Pandas](https://img.shields.io/badge/Pandas-2.0+-150458?style=for-the-badge&logo=pandas&logoColor=white)](https://pandas.pydata.org/)
[![Chart.js](https://img.shields.io/badge/Chart.js-4-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)](https://www.chartjs.org/)

### 🔗 [**Live Demo → layoff-ledger.onrender.com**](https://layoff-ledger.onrender.com)

> ⏳ Hosted on Render's free tier, so the first load after a period of inactivity can take 30–60 seconds while the server wakes up.

![Dashboard preview](docs/screenshots/dashboard.png)

</div>

---

## 📌 Table of Contents

- [About the Project](#-about-the-project)
- [Key Features](#-key-features)
- [Screenshots](#️-screenshots)
- [The Severity Index](#-the-severity-index-original-metric)
- [Tech Stack](#️-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [REST API](#-rest-api)
- [Data Pipeline](#-data-pipeline)
- [Deployment](#️-deployment)
- [Roadmap](#️-roadmap)
- [Author](#-author)

---

## 📖 About the Project

Layoff headlines arrive one at a time, which makes it hard to see the bigger picture: *Which industries are hit hardest? Is this year better or worse than last year? Do well-funded startups cut less?*

**Layoff Ledger** answers those questions. It is a multi-page Flask web app built on a cleaned export of the [layoffs.fyi](https://layoffs.fyi) dataset, covering **March 2020 → September 2026**:

| Metric | Value |
|---|---|
| Raw filings scraped | ~4,600 |
| Filings with a confirmed headcount (used) | **3,000** |
| Companies | **2,029** |
| Countries | **58** |
| Total employees laid off | **~932,000** |

The project covers the full data-science workflow: **scraping → cleaning → feature engineering → aggregation API → interactive visualisation → deployment.**

---

## ✨ Key Features

- **📊 Dashboard** — live ticker of recent filings, headline KPIs, monthly trend, top companies, and breakdowns by industry, country, region and funding stage.
- **🔎 Companies explorer** — full filing-level table with search, filters (industry / country / stage / year), sortable columns and pagination.
- **📈 Trends** — month-by-month year-over-year comparison, cumulative running total, and leading industries by year.
- **🧠 Insights** — a custom **Severity Index**, a funding-stage × layoff-size heatmap, and a funds-raised vs. % of staff cut scatter plot.
- **🎨 Editorial dark UI** — custom design tokens with a ledger-style look (Fraunces serif + IBM Plex Mono/Sans).
- **⚡ Fast** — the CSV is loaded once and cached in memory; every chart is served from a lightweight JSON endpoint.
- **📴 Fully self-hosted assets** — Chart.js and fonts (Fraunces, IBM Plex) are bundled under `static/`, so there is no runtime dependency on any external CDN.

---

## 🖼️ Screenshots

> 📁 Add your images to `docs/screenshots/` using the filenames below.

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Companies Explorer
![Companies](docs/screenshots/companies.png)

### Trends
![Trends](docs/screenshots/trends.png)

### Insights & Severity Index
![Insights](docs/screenshots/insights.png)

---

## 🧮 The Severity Index (original metric)

Ranking layoffs by **raw headcount** always surfaces megacap cuts (Amazon, Meta, Intel…). Ranking by **percentage** always surfaces tiny startups that shut down. Neither view tells the whole story.

So the Insights page blends both into a single **0–100 score**:

```
severity = ( 0.55 × percentile_rank(headcount) + 0.45 × percentile_rank(% of staff cut) ) × 100
```

- A 40-person startup that let *everyone* go and a 20,000-person cut at a public company can both rank near the top, because each is extreme **relative to every other filing**.
- Filings with no reported percentage fall back to the median rank, so they are judged on headcount alone instead of being penalised.

This metric is not part of the source data — it is computed in [`utils/data_processing.py`](utils/data_processing.py) inside `load_data()`.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python, Flask, Pandas, NumPy |
| **Frontend** | HTML5, CSS3 (custom design tokens), Vanilla JavaScript, Jinja2 |
| **Visualisation** | Chart.js (vendored) |
| **Data collection** | `requests`, `BeautifulSoup` (Jupyter notebook) |
| **Analysis** | Jupyter, Matplotlib, Seaborn, Plotly |
| **Server / Hosting** | Gunicorn, Render |

No database and no frontend build step — intentionally simple and easy to run.

---

## 📂 Project Structure

```
layoff-ledger/
├── app.py                        # Flask routes + JSON API
├── requirements.txt
├── data/
│   └── layoffs_data.csv          # source export (produced by Scapper.ipynb)
├── utils/
│   └── data_processing.py        # cleaning, feature engineering, all aggregations (cached)
├── templates/                    # Jinja templates (base + 4 pages)
│   ├── base.html
│   ├── index.html
│   ├── companies.html
│   ├── trends.html
│   └── insights.html
├── static/
│   ├── css/                      # design tokens, layout, components
│   ├── js/                       # per-page chart / table logic
│   │   └── vendor/chart.umd.js   # Chart.js, self-hosted
│   └── fonts/                    # Fraunces / IBM Plex (woff2)
├── notebooks/
│   ├── Scapper.ipynb             # data collection
│   └── Data_cleaning_and_processing.ipynb   # cleaning + EDA
└── docs/
    └── screenshots/              # README images
```

---

## 🚀 Getting Started

### Prerequisites

- Python **3.11+**
- `pip`

### Run locally

```bash
# 1. Clone the repository
git clone https://github.com/alok2213/Layoff-Ledger.git
cd Layoff-Ledger

# 2. (Optional) create a virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Start the app
python app.py
```

Open **http://localhost:8000** in your browser.

> `app.py` runs with `debug=True` for local development. Use Gunicorn (see [Deployment](#️-deployment)) in production.

---

## 🔌 REST API

Every chart on the frontend is powered by a JSON endpoint, so the data can be reused elsewhere.

| Endpoint | Description |
|---|---|
| `GET /api/kpis` | Headline numbers (total laid off, companies, countries, YoY) |
| `GET /api/ticker?n=30` | Most recent filings |
| `GET /api/monthly-trend` | Laid off per month |
| `GET /api/monthly-yoy-2y` | Month-by-month comparison of the last two years |
| `GET /api/yoy` | Year-over-year comparison |
| `GET /api/top-companies?n=12` | Companies with the most layoffs |
| `GET /api/top-industries?n=10` | Hardest-hit industries |
| `GET /api/top-countries?n=10` | Hardest-hit countries |
| `GET /api/top-regions?n=8` | Layoffs by world region |
| `GET /api/top-companies-region?n=12` | Top companies grouped by region |
| `GET /api/industry-by-year?n=6` | Leading industries per year |
| `GET /api/stage-heatmap` | Funding stage × layoff-size matrix |
| `GET /api/severity-leaderboard?n=12` | Top filings by Severity Index |
| `GET /api/funds-vs-layoff` | Funds raised vs. % of staff cut |
| `GET /api/filters` | Available filter options |
| `GET /api/companies` | Paginated, filterable, sortable filings table |
| `POST /api/refresh` | Clear the in-memory cache and reload the CSV |

**Example**

```bash
curl https://layoff-ledger.onrender.com/api/kpis
```

`/api/companies` accepts: `search`, `industry`, `country`, `stage_group`, `year`, `sort_by`, `sort_dir`, `page`, `per_page`.

---

## 🧹 Data Pipeline

1. **Collect** — `notebooks/Scapper.ipynb` pulls a fresh export from layoffs.fyi into `layoffs_data.csv`.
2. **Clean** — drop unused columns (`source`, `date_added`), parse dates, remove rows without a confirmed headcount.
3. **Engineer features**
   - `stage_group` — funding stages bucketed (Seed / Series A–C / Series D+ / Post-IPO / Acquired-PE / Others)
   - `layoff_size` — headcount bands (`<100`, `100-499`, `500-999`, `1k-4.9k`, `5k+`)
   - `region` — country → continent mapping
   - `severity_score` — the custom 0–100 metric described above
4. **Serve** — `utils/data_processing.py` caches the cleaned DataFrame and exposes aggregation helpers to the Flask API.

### Refreshing the data

1. Run `notebooks/Scapper.ipynb` to generate a new CSV.
2. Replace `data/layoffs_data.csv` (same filename).
3. Restart the app, or call `POST /api/refresh` to reload without restarting.

---

## ☁️ Deployment

The live demo runs on **[Render](https://render.com)** as a Web Service.

| Setting | Value |
|---|---|
| Runtime | Python 3 |
| Build command | `pip install -r requirements.txt` |
| Start command | `gunicorn app:app` |

To deploy your own copy: fork the repo → create a new **Web Service** on Render → connect the fork → use the settings above.

---

## 🗺️ Roadmap

- [ ] Automated scheduled data refresh
- [ ] Export filtered table to CSV
- [ ] Company detail pages
- [ ] World map view of layoffs by country
- [ ] Unit tests for the aggregation helpers

---

## 👤 Author

**Alok**

- GitHub: [@alok2213](https://github.com/alok2213)
- Project: [Layoff-Ledger](https://github.com/alok2213/Layoff-Ledger)
- Live demo: [layoff-ledger.onrender.com](https://layoff-ledger.onrender.com)

---

## 🙏 Acknowledgements

- Data sourced from [layoffs.fyi](https://layoffs.fyi)
- Charts by [Chart.js](https://www.chartjs.org/)
- Typography: [Fraunces](https://fonts.google.com/specimen/Fraunces) & [IBM Plex](https://www.ibm.com/plex/)

---

<div align="center">

⭐ If you found this project useful, consider giving it a star!

</div>
