const yearColors = [LEDGER.colors.paperFaint, LEDGER.colors.teal, LEDGER.colors.rust];

async function loadYoy() {
  const res = await fetch("/api/yoy");
  const data = await res.json();
  document.getElementById("yoy-legend").textContent = data.series.map(s => s.year).join(" · ");

  new Chart(document.getElementById("chart-yoy"), {
    type: "line",
    data: {
      labels: data.months,
      datasets: data.series.map((s, i) => ({
        label: String(s.year),
        data: s.values,
        borderColor: yearColors[i % yearColors.length],
        backgroundColor: yearColors[i % yearColors.length],
        tension: 0.3,
        pointRadius: 3,
        pointHoverRadius: 5,
        borderWidth: i === data.series.length - 1 ? 2.5 : 1.5,
      })),
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", align: "end", labels: { boxWidth: 8, boxHeight: 8, usePointStyle: true } },
        tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtNum(c.parsed.y)}` } },
      },
      scales: {
        x: { grid: { display: false } },
        y: { grid: { color: LEDGER.colors.ruleSoft }, ticks: { callback: (v) => fmtCompact(v) } },
      },
    },
  });
}

async function loadCumulative() {
  const res = await fetch("/api/monthly-trend");
  const data = await res.json();
  let running = 0;
  const cum = data.map(d => (running += d.value));

  new Chart(document.getElementById("chart-cumulative"), {
    type: "line",
    data: {
      labels: data.map(d => d.label),
      datasets: [{
        data: cum,
        borderColor: LEDGER.colors.rust,
        backgroundColor: "rgba(193, 87, 59, 0.12)",
        fill: true,
        tension: 0.15,
        pointRadius: 0,
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${fmtNum(c.parsed.y)} cumulative` } } },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } },
        y: { grid: { color: LEDGER.colors.ruleSoft }, ticks: { callback: (v) => fmtCompact(v) } },
      },
    },
  });
}

async function loadIndustryByYear() {
  const res = await fetch("/api/industry-by-year?n=6");
  const data = await res.json();
  const palette = [LEDGER.colors.rust, LEDGER.colors.teal, LEDGER.colors.amber, "#8a6fae", "#5b8ac4", "#c47fb0"];

  new Chart(document.getElementById("chart-industry-year"), {
    type: "bar",
    data: {
      labels: data.years,
      datasets: data.industries.map((ind, i) => ({
        label: ind,
        data: data.series[ind],
        backgroundColor: palette[i % palette.length],
        stack: "s",
        borderRadius: 2,
      })),
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom", labels: { boxWidth: 8, boxHeight: 8, font: { size: 10 } } },
        tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtNum(c.parsed.y)}` } },
      },
      scales: {
        x: { grid: { display: false }, stacked: true },
        y: { grid: { color: LEDGER.colors.ruleSoft }, stacked: true, ticks: { callback: (v) => fmtCompact(v) } },
      },
    },
  });
}

loadYoy();
loadCumulative();
loadIndustryByYear();
