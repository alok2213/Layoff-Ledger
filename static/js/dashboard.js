async function loadTicker() {
  const res = await fetch("/api/ticker?n=25");
  const items = await res.json();
  const el = document.getElementById("ticker-inner");
  const build = () => items.map(i => `
    <span class="ticker-item">
      <span class="co">${i.company}</span>
      <span class="num">-${fmtNum(i.num)}</span>
      ${i.pct ? `<span>(${i.pct})</span>` : ""}
      <span class="date">${i.country} · ${i.date}</span>
    </span>`).join("");
  // duplicate content so the CSS scroll loop is seamless
  el.innerHTML = build() + build();
}

async function loadKpis() {
  const res = await fetch("/api/kpis");
  const k = await res.json();
  document.getElementById("hero-date").textContent = k.date_max;
  document.getElementById("hero-total").textContent = fmtCompact(k.total_laid_off);

  const delta = k.current_year_total - k.prior_year_total;
  const deltaPct = k.prior_year_total ? ((delta / k.prior_year_total) * 100).toFixed(0) : "—";
  const deltaClass = delta >= 0 ? "up" : "down";
  const deltaSign = delta >= 0 ? "+" : "";

  const row = document.getElementById("kpi-row");
  row.innerHTML = `
    <div class="kpi rust">
      <div class="kpi-label">TOTAL PEOPLE CUT</div>
      <div class="kpi-value">${fmtNum(k.total_laid_off)}</div>
      <div class="kpi-delta">${k.date_min} — ${k.date_max}</div>
    </div>
    <div class="kpi teal">
      <div class="kpi-label">COMPANIES INVOLVED</div>
      <div class="kpi-value">${fmtNum(k.total_companies)}</div>
      <div class="kpi-delta">${k.total_events} filings logged</div>
    </div>
    <div class="kpi amber">
      <div class="kpi-label">COUNTRIES AFFECTED</div>
      <div class="kpi-value">${fmtNum(k.total_countries)}</div>
      <div class="kpi-delta">across every continent but Antarctica</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${k.current_year} VS ${k.prior_year}</div>
      <div class="kpi-value">${fmtCompact(k.current_year_total)}</div>
      <div class="kpi-delta ${deltaClass}">${deltaSign}${deltaPct}% vs ${fmtCompact(k.prior_year_total)} in ${k.prior_year}</div>
    </div>
  `;
}

async function loadTrend() {
  const res = await fetch("/api/monthly-yoy-2y");
  const data = await res.json();
  const ctx = document.getElementById("chart-trend");
  const yearColors = [LEDGER.colors.paperFaint, LEDGER.colors.rust];
  const yearHover = [LEDGER.colors.paperDim, LEDGER.colors.rustBright];

  document.getElementById("trend-note").textContent = data.series.map(s => s.year).join(" VS ");

  new Chart(ctx, {
    type: "bar",
    data: {
      labels: data.months,
      datasets: data.series.map((s, i) => ({
        label: String(s.year),
        data: s.values,
        backgroundColor: yearColors[i % yearColors.length],
        hoverBackgroundColor: yearHover[i % yearHover.length],
        borderRadius: 3,
        barPercentage: 0.75,
        categoryPercentage: 0.7,
      })),
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: true, position: "top", align: "end", labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true, padding: 14 } },
        tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtNum(c.parsed.y)} people` } },
      },
      scales: {
        x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 12 } },
        y: { grid: { color: LEDGER.colors.ruleSoft }, ticks: { callback: (v) => fmtCompact(v) } },
      },
    },
  });
}

async function loadTopCompanies() {
  const res = await fetch("/api/top-companies?n=8");
  const data = await res.json();
  const max = Math.max(...data.map(d => d.total));
  const el = document.getElementById("rank-companies");
  el.innerHTML = data.map((d, i) => `
    <li class="rank-row">
      <span class="rank-idx">${String(i + 1).padStart(2, "0")}</span>
      <span class="rank-name">${d.company}<span class="sub">${d.events} filing${d.events > 1 ? "s" : ""}</span></span>
      <span class="rank-value">${fmtNum(d.total)}</span>
      <div class="rank-bar-wrap"><div class="rank-bar" style="width:${(d.total / max) * 100}%"></div></div>
    </li>
  `).join("");
}

let companyRegionChart = null;

async function loadCompanyRegionChart(n = 10) {
  const res = await fetch(`/api/top-companies-region?n=${n}`);
  const data = await res.json();

  const ctx = document.getElementById("chart-company-region");
  const barColors = data.map(d => REGION_COLORS[d.region] || REGION_COLORS.Other);

  if (companyRegionChart) companyRegionChart.destroy();
  companyRegionChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: data.map(d => d.company),
      datasets: [{
        data: data.map(d => d.total),
        backgroundColor: barColors,
        hoverBackgroundColor: barColors,
        borderRadius: 4,
        barPercentage: 0.68,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) => ` ${fmtNum(c.parsed.x)} people cut`,
            afterLabel: (c) => `Region: ${data[c.dataIndex].region} · ${data[c.dataIndex].events} filing${data[c.dataIndex].events > 1 ? "s" : ""}`,
          },
        },
      },
      scales: {
        x: { grid: { color: LEDGER.colors.ruleSoft }, ticks: { callback: (v) => fmtCompact(v) } },
        y: { grid: { display: false }, ticks: { font: { size: 12 } } },
      },
    },
  });

  const legendEl = document.getElementById("region-legend");
  const regionsPresent = [...new Set(data.map(d => d.region))];
  legendEl.innerHTML = regionsPresent.map(r => `
    <span><span class="sw" style="background:${REGION_COLORS[r] || REGION_COLORS.Other}"></span>${r}</span>
  `).join("");
}

function initCompanyRegionToggle() {
  const wrap = document.getElementById("cr-toggle");
  wrap.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    wrap.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    loadCompanyRegionChart(parseInt(btn.dataset.n, 10));
  });
}

async function loadDoughnut(url, canvasId, palette) {
  const res = await fetch(url);
  const data = await res.json();
  const key = Object.keys(data[0]).find(k => k !== "total");
  new Chart(document.getElementById(canvasId), {
    type: "doughnut",
    data: {
      labels: data.map(d => d[key]),
      datasets: [{
        data: data.map(d => d.total),
        backgroundColor: palette,
        borderColor: LEDGER.colors.inkRaised,
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: { position: "right", labels: { boxWidth: 8, boxHeight: 8, padding: 8, font: { size: 10.5 } } },
        tooltip: { callbacks: { label: (c) => ` ${c.label}: ${fmtNum(c.parsed)}` } },
      },
    },
  });
}

async function loadStageBar() {
  const res = await fetch("/api/stage-heatmap");
  const data = await res.json();
  const totals = {};
  data.cells.forEach(c => { totals[c.stage] = (totals[c.stage] || 0) + c.count; });
  const labels = Object.keys(totals);
  new Chart(document.getElementById("chart-stage"), {
    type: "bar",
    data: {
      labels,
      datasets: [{
        data: labels.map(l => totals[l]),
        backgroundColor: LEDGER.colors.teal,
        borderRadius: 2,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${fmtNum(c.parsed.x)} filings` } } },
      scales: {
        x: { grid: { color: LEDGER.colors.ruleSoft } },
        y: { grid: { display: false }, ticks: { font: { size: 10.5 } } },
      },
    },
  });
}

const palette = [LEDGER.colors.rust, LEDGER.colors.teal, LEDGER.colors.amber, "#8a6fae", "#5b8ac4", "#c47fb0", "#7fae5b", "#ae945b", LEDGER.colors.rustDim, LEDGER.colors.tealDim];

loadTicker();
loadKpis();
loadTrend();
loadTopCompanies();
loadCompanyRegionChart(10);
initCompanyRegionToggle();
loadDoughnut("/api/top-industries?n=8", "chart-industry", palette);
loadDoughnut("/api/top-countries?n=8", "chart-country", palette);
loadStageBar();
