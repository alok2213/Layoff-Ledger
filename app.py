from flask import Flask, render_template, request, jsonify

from utils import data_processing as dp

app = Flask(__name__)


# --------------------------------------------------------------------- #
# Pages
# --------------------------------------------------------------------- #
@app.route("/")
def index():
    return render_template("index.html", active="dashboard")


@app.route("/companies")
def companies_page():
    return render_template("companies.html", active="companies")


@app.route("/trends")
def trends_page():
    return render_template("trends.html", active="trends")


@app.route("/insights")
def insights_page():
    return render_template("insights.html", active="insights")


# --------------------------------------------------------------------- #
# API
# --------------------------------------------------------------------- #
@app.route("/api/kpis")
def api_kpis():
    return jsonify(dp.kpis())


@app.route("/api/monthly-trend")
def api_monthly_trend():
    return jsonify(dp.monthly_trend())


@app.route("/api/monthly-yoy-2y")
def api_monthly_yoy_2y():
    return jsonify(dp.monthly_yoy_two_years())


@app.route("/api/yoy")
def api_yoy():
    return jsonify(dp.yoy_comparison())


@app.route("/api/top-companies")
def api_top_companies():
    n = request.args.get("n", 12, type=int)
    return jsonify(dp.top_companies(n))


@app.route("/api/top-industries")
def api_top_industries():
    n = request.args.get("n", 10, type=int)
    return jsonify(dp.top_industries(n))


@app.route("/api/top-countries")
def api_top_countries():
    n = request.args.get("n", 10, type=int)
    return jsonify(dp.top_countries(n))


@app.route("/api/top-regions")
def api_top_regions():
    n = request.args.get("n", 8, type=int)
    return jsonify(dp.top_regions(n))


@app.route("/api/top-companies-region")
def api_top_companies_region():
    n = request.args.get("n", 12, type=int)
    return jsonify(dp.top_companies_by_region(n))


@app.route("/api/industry-by-year")
def api_industry_by_year():
    n = request.args.get("n", 6, type=int)
    return jsonify(dp.industry_by_year(n))


@app.route("/api/stage-heatmap")
def api_stage_heatmap():
    return jsonify(dp.stage_heatmap())


@app.route("/api/severity-leaderboard")
def api_severity_leaderboard():
    n = request.args.get("n", 12, type=int)
    return jsonify(dp.severity_leaderboard(n))


@app.route("/api/funds-vs-layoff")
def api_funds_vs_layoff():
    return jsonify(dp.funds_vs_layoff())


@app.route("/api/ticker")
def api_ticker():
    n = request.args.get("n", 30, type=int)
    return jsonify(dp.ticker_feed(n))


@app.route("/api/filters")
def api_filters():
    return jsonify(dp.filter_options())


@app.route("/api/refresh", methods=["POST"])
def api_refresh():
    """Clear the cached dataframe so the next request re-reads data/layoffs_data.csv."""
    dp.load_data.cache_clear()
    return jsonify({"status": "ok", "message": "Cache cleared — next request reloads the CSV."})


@app.route("/api/companies")
def api_companies():
    result = dp.companies_table(
        search=request.args.get("search", ""),
        industry=request.args.get("industry", ""),
        country=request.args.get("country", ""),
        stage_group=request.args.get("stage_group", ""),
        year=request.args.get("year", ""),
        sort_by=request.args.get("sort_by", "date"),
        sort_dir=request.args.get("sort_dir", "desc"),
        page=request.args.get("page", 1, type=int),
        per_page=request.args.get("per_page", 25, type=int),
    )
    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=8000)
