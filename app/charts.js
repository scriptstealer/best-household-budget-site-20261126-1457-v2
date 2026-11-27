// Budget Blueprint — inline SVG charts, no library.
import { SEED } from "./data.js";

export function money(n) {
  const sign = n < 0 ? "−$" : "$";
  return sign + Math.abs(Math.round(n)).toLocaleString("en-US");
}

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

// 12-month balance chart: two lines (with scenarios vs without), grid + labels.
export function yearChart(rowsWith, rowsWithout) {
  const W = 920, H = 300, L = 64, R = 14, T = 18, B = 30;
  const all = [...rowsWith, ...rowsWithout].map(r => r.balance);
  let lo = Math.min(0, ...all), hi = Math.max(...all);
  if (hi - lo < 1000) hi = lo + 1000;
  const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
  const x = i => L + (i / 11) * (W - L - R);
  const y = v => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const line = rows => rows.map((r, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(r.balance).toFixed(1)}`).join(" ");
  const grid = [0, 0.25, 0.5, 0.75, 1].map(f => {
    const v = lo + f * (hi - lo), yy = y(v);
    return `<line x1="${L}" y1="${yy.toFixed(1)}" x2="${W - R}" y2="${yy.toFixed(1)}" stroke="#1d3454" stroke-width="1"/>` +
      `<text x="${L - 8}" y="${(yy + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#9db4cf" font-family="ui-monospace,monospace">${money(v)}</text>`;
  }).join("");
  const labels = SEED.months.map((m, i) =>
    `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#9db4cf" font-family="ui-monospace,monospace">${esc(m.split(" ")[0])}</text>`).join("");
  const dots = rowsWith.map((r, i) =>
    `<circle cx="${x(i).toFixed(1)}" cy="${y(r.balance).toFixed(1)}" r="3" fill="#22d3ee"/>`).join("");
  return `<svg class="chart-box" viewBox="0 0 ${W} ${H}" role="img"
    aria-label="Line chart of the household balance over the next 12 months, with and without the active what-if scenarios">
    ${grid}
    <path d="${line(rowsWithout)}" fill="none" stroke="#9db4cf" stroke-width="2" stroke-dasharray="6 5"/>
    <path d="${line(rowsWith)}" fill="none" stroke="#22d3ee" stroke-width="3"/>
    ${dots}${labels}
  </svg>`;
}

// 50/30/20 gauge: stacked bar of needs / wants / savings against income.
export function gauge(pcts, left) {
  const needs = Math.max(0, pcts.needs);
  const wants = Math.max(0, pcts.wants);
  const save = Math.max(0, pcts.savings);
  const total = needs + wants + save;
  const overPct = Math.max(0, total - 100);
  return `<div class="gauge-track" role="img" aria-label="Needs ${pcts.needs.toFixed(0)} percent, wants ${pcts.wants.toFixed(0)} percent, savings ${pcts.savings.toFixed(0)} percent of take-home pay">
    <div class="gauge-seg needs" style="width:${needs.toFixed(1)}%"></div>
    <div class="gauge-seg wants" style="width:${wants.toFixed(1)}%"></div>
    <div class="gauge-seg save" style="width:${save.toFixed(1)}%"></div>
  </div>
  <div class="gauge-legend">
    <span><span class="dot needs"></span>Needs <b>${pcts.needs.toFixed(1)}%</b> <span class="hint">(target 50%)</span></span>
    <span><span class="dot wants"></span>Wants <b>${pcts.wants.toFixed(1)}%</b> <span class="hint">(target 30%)</span></span>
    <span><span class="dot save"></span>Savings <b>${pcts.savings.toFixed(1)}%</b> <span class="hint">(target 20%)</span></span>
    ${overPct > 0 ? `<span><span class="dot over"></span>Over budget <b>${overPct.toFixed(1)}%</b></span>` : ""}
    ${left !== 0 ? `<span>Left to allocate: <b>${money(left)}</b></span>` : ""}
  </div>`;
}
