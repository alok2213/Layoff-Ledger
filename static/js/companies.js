const state = {
  search: "", industry: "", country: "", stage_group: "", year: "",
  sort_by: "date", sort_dir: "desc", page: 1, per_page: 25,
};

async function loadFilters() {
  const res = await fetch("/api/filters");
  const f = await res.json();
  const fill = (id, values) => {
    const el = document.getElementById(id);
    values.forEach(v => {
      const opt = document.createElement("option");
      opt.value = v; opt.textContent = v;
      el.appendChild(opt);
    });
  };
  fill("f-industry", f.industries);
  fill("f-country", f.countries);
  fill("f-stage", f.stage_groups);
  fill("f-year", f.years);
}

function renderRows(rows) {
  const body = document.getElementById("table-body");
  if (!rows.length) {
    body.innerHTML = `<tr><td colspan="7" class="empty-state">No filings match these filters.</td></tr>`;
    return;
  }
  body.innerHTML = rows.map(r => `
    <tr>
      <td class="co">${r.company}<br><span style="color:var(--paper-faint);font-size:11px;">${r.location_hq}</span></td>
      <td>${r.date_label}</td>
      <td class="num">${fmtNum(r.num_laid_off)}</td>
      <td class="num">${r.percentage_laid_off !== null ? r.percentage_laid_off + "%" : "—"}</td>
      <td>${r.industry}</td>
      <td><span class="badge">${r.stage}</span></td>
      <td>${r.country}</td>
    </tr>
  `).join("");
}

async function loadTable() {
  const body = document.getElementById("table-body");
  body.innerHTML = `<tr><td colspan="7" class="empty-state">Loading filings…</td></tr>`;

  const params = new URLSearchParams(state);
  const res = await fetch(`/api/companies?${params}`);
  const data = await res.json();

  renderRows(data.rows);
  document.getElementById("table-count").textContent =
    `${fmtNum(data.total)} filing${data.total === 1 ? "" : "s"}`;
  document.getElementById("pg-label").textContent = `page ${data.page} / ${data.total_pages}`;
  document.getElementById("pg-prev").disabled = data.page <= 1;
  document.getElementById("pg-next").disabled = data.page >= data.total_pages;
}

function updateSortHeaders() {
  document.querySelectorAll(".data-table th[data-key]").forEach(th => {
    th.classList.toggle("sorted", th.dataset.key === state.sort_by);
    const arrow = state.sort_by === th.dataset.key ? (state.sort_dir === "asc" ? " ↑" : " ↓") : "";
    th.textContent = th.textContent.replace(/ [↑↓]$/, "") + arrow;
  });
}

document.getElementById("f-search").addEventListener("input", debounce((e) => {
  state.search = e.target.value; state.page = 1; loadTable();
}, 300));

["f-industry", "f-country", "f-stage", "f-year"].forEach(id => {
  document.getElementById(id).addEventListener("change", (e) => {
    const key = { "f-industry": "industry", "f-country": "country", "f-stage": "stage_group", "f-year": "year" }[id];
    state[key] = e.target.value; state.page = 1; loadTable();
  });
});

document.querySelectorAll(".data-table th[data-key]").forEach(th => {
  th.addEventListener("click", () => {
    if (state.sort_by === th.dataset.key) {
      state.sort_dir = state.sort_dir === "asc" ? "desc" : "asc";
    } else {
      state.sort_by = th.dataset.key;
      state.sort_dir = "desc";
    }
    updateSortHeaders();
    loadTable();
  });
});

document.getElementById("pg-prev").addEventListener("click", () => { state.page--; loadTable(); });
document.getElementById("pg-next").addEventListener("click", () => { state.page++; loadTable(); });

updateSortHeaders();
loadFilters();
loadTable();
