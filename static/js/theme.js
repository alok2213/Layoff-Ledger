// Shared chart defaults + small formatting helpers used across pages.
const LEDGER = {
  colors: {
    ink: "#0b0f12",
    inkRaised: "#12181c",
    rule: "#29343b",
    ruleSoft: "#1c262b",
    paper: "#f1ece0",
    paperDim: "#a2abac",
    paperFaint: "#6f797c",
    rust: "#c96448",
    rustBright: "#e07a5b",
    rustDim: "#8a4331",
    teal: "#63b3a6",
    tealBright: "#7ccabd",
    tealDim: "#3d746c",
    amber: "#dcb15c",
  },
};

// Fixed color per region, shared by any chart that breaks data down by region
// (keeps the same region always mapping to the same color across the app).
const REGION_COLORS = {
  "North America": "#c96448",
  "Europe": "#63b3a6",
  "Asia": "#dcb15c",
  "Oceania": "#9884c9",
  "Middle East": "#6c93c7",
  "South America": "#c47fb0",
  "Africa": "#7fae5b",
  "Other": "#6f797c",
};

if (window.Chart) {
  Chart.defaults.font.family = "'IBM Plex Mono', monospace";
  Chart.defaults.font.size = 11;
  Chart.defaults.color = LEDGER.colors.paperDim;
  Chart.defaults.borderColor = LEDGER.colors.ruleSoft;
}

function fmtNum(n) {
  if (n === null || n === undefined) return "—";
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

function fmtCompact(n) {
  if (n === null || n === undefined) return "—";
  if (Math.abs(n) >= 1000) return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
  return fmtNum(n);
}

function debounce(fn, wait) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}
