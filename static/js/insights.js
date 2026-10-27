async function loadSeverity() {
  const res = await fetch("/api/severity-leaderboard?n=10");
  const data = await res.json();
  const max = Math.max(...data.map(d => d.severity_score));
  const el = document.getElementById("severity-list");
  el.innerHTML = data.map((d, i) => `
    <li class="rank-row">
      <span class="rank-idx">${String(i + 1).padStart(2, "0")}</span>
      <span class="rank-name">${d.company}
        <span class="sub">${d.industry} · ${d.date}${d.percentage_laid_off !== null ? " · " + d.percentage_laid_off + "% of staff" : ""}</span>
      </span>
      <span class="rank-value">${fmtNum(d.num_laid_off)}</span>
      <div class="rank-bar-wrap"><div class="rank-bar" style="width:${(d.severity_score / max) * 100}%"></div></div>
    </li>
  `).join("");
}

async function loadHeatmap() {
  const res = await fetch("/api/stage-heatmap");
  const data = await res.json();
  const grid = document.getElementById("heatmap");
  grid.style.gridTemplateColumns = `140px repeat(${data.sizes.length}, minmax(46px, 1fr))`;

  let html = `<div class="hm-corner"></div>`;
  data.sizes.forEach(s => { html += `<div class="hm-col-label">${s}</div>`; });

  data.stages.forEach(stage => {
    html += `<div class="hm-row-label">${stage}</div>`;
    data.sizes.forEach(size => {
      const cell = data.cells.find(c => c.stage === stage && c.size === size);
      const count = cell ? cell.count : 0;
      const intensity = data.max ? count / data.max : 0;
      const bg = intensity === 0
        ? "var(--rule-soft)"
        : `rgba(193, 87, 59, ${0.18 + intensity * 0.72})`;
      html += `<div class="hm-cell" style="background:${bg};" title="${stage} × ${size}: ${count}">${count || ""}</div>`;
    });
  });
  grid.innerHTML = html;
}

async function loadScatter() {
  const res = await fetch("/api/funds-vs-layoff");
  const data = await res.json();
  new Chart(document.getElementById("chart-scatter"), {
    type: "scatter",
    data: {
      datasets: [{
        data: data.map(d => ({ x: d.funds, y: d.pct, company: d.company, num: d.num, industry: d.industry })),
        backgroundColor: "rgba(90, 168, 156, 0.55)",
        borderColor: LEDGER.colors.teal,
        pointRadius: 3.5,
        pointHoverRadius: 6,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) => [
              `${c.raw.company} (${c.raw.industry})`,
              `Raised: $${fmtNum(c.raw.x)}M · Cut: ${c.raw.y}% (${fmtNum(c.raw.num)} people)`,
            ],
          },
        },
      },
      scales: {
        x: { type: "logarithmic", grid: { color: LEDGER.colors.ruleSoft }, title: { display: true, text: "Funds raised, $M (log)", color: LEDGER.colors.paperFaint }, ticks: { callback: (v) => (String(v).match(/^(1|2|5)/) ? fmtCompact(v) : "") } },
        y: { grid: { color: LEDGER.colors.ruleSoft }, title: { display: true, text: "% of staff cut", color: LEDGER.colors.paperFaint } },
      },
    },
  });
}

loadSeverity();
loadHeatmap();
loadScatter();
