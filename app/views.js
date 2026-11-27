// Budget Blueprint — the four hash-routed sections, all rendered from state.
import { SEED } from "./data.js";
import {
  income, categoryAmount, allocatedTotal, leftToAllocate, bucketPercents,
  monthlySpending, monthlySaved, activeScenarios, scenarioById,
  projectYear, projectYearPlain, scenarioYearEffect, runwayMonths
} from "./state.js";
import { money, gauge, yearChart } from "./charts.js";

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

const PRESETS = {
  tight:  { label: "Tight month",   note: "Trim the fun, push the savings.", alloc: { housing: 1500, food: 650, transport: 400, bills: 600, fun: 150, savings: 2100 } },
  balanced: { label: "Balanced",    note: "The everyday plan: room to live, room to save.", alloc: { housing: 1500, food: 750, transport: 450, bills: 600, fun: 450, savings: 1650 } },
  saver:  { label: "Big saver",     note: "Bare-bones month, maximum into savings.", alloc: { housing: 1500, food: 600, transport: 350, bills: 550, fun: 100, savings: 2300 } }
};

export function presetMatches(state, key) {
  return SEED.categories.every(c => state.allocations[c.id] === PRESETS[key].alloc[c.id]);
}

export function viewPlan(state) {
  const inc = income(state);
  const left = leftToAllocate(state);
  const pcts = bucketPercents(state);
  const tiles = `
    <div class="tiles">
      <div class="tile"><div class="k">Take-home pay</div><div class="v">${money(inc)}</div><div class="s">per month</div></div>
      <div class="tile"><div class="k">Planned spending</div><div class="v">${money(monthlySpending(state))}</div><div class="s">needs + fun, before savings</div></div>
      <div class="tile"><div class="k">Planned savings</div><div class="v good">${money(monthlySaved(state))}</div><div class="s">${inc ? (monthlySaved(state) / inc * 100).toFixed(1) : "0"}% of pay</div></div>
      <div class="tile"><div class="k">Left to allocate</div><div class="v ${left === 0 ? "good" : left < 0 ? "bad" : "warn"}">${money(left)}</div><div class="s">${left === 0 ? "Every dollar has a job." : left < 0 ? "Over budget — trim a slider." : "Unassigned dollars."}</div></div>
    </div>`;
  const sliders = SEED.categories.map(c => {
    const amt = categoryAmount(state, c.id);
    return `<div class="slider-row">
      <label for="sl-${c.id}">${esc(c.label)}</label>
      <div><input type="range" id="sl-${c.id}" data-cat="${c.id}" min="0" max="3000" step="10" value="${amt}" aria-label="${esc(c.label)} dollars per month">
      <span class="hint">${esc(c.note)}</span></div>
      <span class="amt">${money(amt)}<span class="pct">${inc ? (amt / inc * 100).toFixed(1) : "0"}% of pay</span></span>
    </div>`;
  }).join("");
  const presets = Object.entries(PRESETS).map(([key, p]) =>
    `<button type="button" class="btn preset ${presetMatches(state, key) ? "active-preset" : ""}" data-preset="${key}">${p.label}</button>`).join("");
  const presetNote = Object.entries(PRESETS).find(([key]) => presetMatches(state, key));
  const gaugeNote = pcts.needs <= 50
    ? `<div class="callout good"><b>Needs fit the 50% line.</b> At ${pcts.needs.toFixed(1)}% of pay, the essentials leave room for wants and a strong savings rate.</div>`
    : pcts.needs <= 65
    ? `<div class="callout"><b>Needs run ${pcts.needs.toFixed(1)}% of pay</b> — above the 50% guide, which is normal for renters. Savings still clear 20% if fun stays modest.</div>`
    : `<div class="callout warn"><b>Needs eat ${pcts.needs.toFixed(1)}% of pay.</b> The 50/30/20 guide says 50% — try the Tight month preset or trim Food and Transport.</div>`;
  const overNote = left < 0
    ? `<div class="callout bad"><b>Over by ${money(-left)}.</b> The sliders add up to more than the Alvarez family brings home. Pull one down until the left-to-allocate line reads $0.</div>` : "";
  return `
  <h2>1 · Plan — draw the month</h2>
  <p class="lede">Maya &amp; Jordan bring home <strong>${money(inc)} a month</strong>. Drag the sliders to give
  every dollar a job. The 50/30/20 gauge, the savings rate and the year ahead all redraw as you move them.</p>
  ${tiles}
  <div class="grid-2">
    <section class="panel" aria-label="Monthly allocations">
      <h3>Where the money goes</h3>
      ${sliders}
      <div class="preset-row" role="group" aria-label="Preset plans">${presets}</div>
      <p class="hint">${presetNote ? esc(PRESETS[presetNote[0]].note) : "Custom mix — no preset matches these sliders yet."}</p>
    </section>
    <section class="panel" aria-label="Income and 50 30 20 gauge">
      <h3>Income — where it comes from</h3>
      <div class="income-edit">
        ${state.earners.map((e, i) => `<div><label for="pay-${i}">${esc(e.name)}</label>
          <input type="number" id="pay-${i}" data-earner="${i}" min="0" step="50" value="${e.pay}"></div>`).join("")}
      </div>
      <p class="hint">Take-home pay after tax. Change a figure and the whole plan rescales.</p>
      <h3 style="margin-top:18px">The 50/30/20 gauge</h3>
      ${gauge(pcts, left)}
      <p class="rule-note">The old rule of thumb: <b>50%</b> needs, <b>30%</b> wants, <b>20%</b> savings.
      Renters with a child rarely hit it exactly — the gauge shows how close this plan gets.</p>
      ${gaugeNote}${overNote}
      <p style="margin-top:14px"><a class="btn solid" href="#/what-if">Next: stress-test it →</a></p>
    </section>
  </div>`;
}

function scenarioEffectText(state, s) {
  const eff = scenarioYearEffect(state, s.id);
  const on = state.scenarios[s.id];
  const cls = eff < 0 ? "neg" : "pos";
  const verb = on ? "costs the year" : "would cost the year";
  if (s.kind === "monthly") return `<span class="${cls}">${money(eff)} / year</span> · ${money(s.amount)}/mo ${on ? "while on" : "if switched on"}`;
  if (s.kind === "income") return `<span class="${cls}">${money(eff)} / year</span> · ${money(s.amount)}/mo × ${s.months} months ${on ? "with no pay" : "if it happened"}`;
  return `<span class="${cls}">${money(eff)} in ${SEED.months[0]}</span> · one-off ${money(s.amount)} ${on ? "applied" : "if it happened"}`;
}

export function viewWhatIf(state) {
  const rows = projectYear(state);
  const plain = projectYearPlain(state);
  const end = rows[11].balance, endPlain = plain[11].balance;
  const active = activeScenarios(state);
  const cards = SEED.scenarios.map(s => {
    const on = state.scenarios[s.id];
    return `<article class="scen ${on ? "on" : ""}">
      <div class="switch-row"><h3>${esc(s.title)}</h3>
      <button type="button" class="toggle" data-scenario="${s.id}" aria-pressed="${on}" aria-label="Toggle ${esc(s.title)}"></button></div>
      <p>${esc(s.text)}</p>
      <p class="effect">${scenarioEffectText(state, s)}</p>
    </article>`;
  }).join("");
  const verdict = end >= endPlain
    ? `<div class="callout good"><b>With these switches on, the year ends ${money(end - endPlain)} ahead</b> of the plain plan — the bonus outweighs the hits.</div>`
    : `<div class="callout warn"><b>With these switches on, the year ends ${money(endPlain - end)} behind</b> the plain plan. The Year ahead page shows exactly where it bites.</div>`;
  return `
  <h2>2 · What-if — test the surprises</h2>
  <p class="lede">Life does not ask permission. Flip a switch and watch the year-end balance move.
  ${active.length === 0 ? "Nothing switched on yet — try the car repair, then the bonus." : `<strong>${active.length} scenario${active.length > 1 ? "s" : ""} on:</strong> ${active.map(s => esc(s.title)).join(", ")}.`}</p>
  <div class="tiles">
    <div class="tile"><div class="k">Year-end balance · plain plan</div><div class="v">${money(endPlain)}</div><div class="s">no surprises</div></div>
    <div class="tile"><div class="k">Year-end balance · with scenarios</div><div class="v ${end >= endPlain ? "good" : "warn"}">${money(end)}</div><div class="s">${active.length} scenario${active.length === 1 ? "" : "s"} on</div></div>
    <div class="tile"><div class="k">Difference</div><div class="v ${end - endPlain >= 0 ? "good" : "bad"}">${money(end - endPlain)}</div><div class="s">scenarios vs plain plan</div></div>
    <div class="tile"><div class="k">Emergency runway</div><div class="v">${runwayMonths(state).toFixed(1)} mo</div><div class="s">essentials covered by the balance</div></div>
  </div>
  <div class="scen-grid">${cards}</div>
  <div style="margin-top:16px">${verdict}</div>
  <p style="margin-top:14px"><a class="btn solid" href="#/year">Next: see the year ahead →</a></p>`;
}

export function viewYear(state) {
  const rows = projectYear(state);
  const plain = projectYearPlain(state);
  const end = rows[11].balance, endPlain = plain[11].balance;
  const active = activeScenarios(state);
  const tableRows = rows.map((r, i) => `<tr>
    <td>${esc(r.month)}</td><td class="num">${money(r.income)}</td><td class="num">${money(r.spending)}</td>
    <td class="num ${r.saved < 0 ? "neg" : "pos"}">${money(r.saved)}</td><td class="num">${money(r.balance)}</td></tr>`).join("");
  const worst = rows.reduce((w, r) => (r.saved < w.saved ? r : w), rows[0]);
  return `
  <h2>3 · Year ahead — December 2026 to November 2027</h2>
  <p class="lede">Twelve months, drawn from the plan and ${active.length === 0 ? "no scenarios — flip some on in What-if to see the lines split." : "the active scenarios: <strong>" + active.map(s => esc(s.title)).join(", ") + "</strong>."}
  The balance starts at <strong>${money(SEED.goals.reduce((s, g) => s + (state.goals[g.id] || 0), 0))}</strong> — the money already saved across the goals.</p>
  <div class="tiles">
    <div class="tile"><div class="k">Balance in Nov 2027</div><div class="v ${end >= 0 ? "good" : "bad"}">${money(end)}</div><div class="s">${active.length ? "with scenarios on" : "plain plan"}</div></div>
    <div class="tile"><div class="k">Without scenarios</div><div class="v">${money(endPlain)}</div><div class="s">the same plan, no surprises</div></div>
    <div class="tile"><div class="k">Toughest month</div><div class="v ${worst.saved < 0 ? "bad" : ""}">${esc(worst.month)}</div><div class="s">${money(worst.saved)} saved that month</div></div>
    <div class="tile"><div class="k">Emergency runway</div><div class="v">${runwayMonths(state).toFixed(1)} mo</div><div class="s">of essentials covered</div></div>
  </div>
  <section class="panel" aria-label="Balance chart">
    <h3>Balance over the year</h3>
    <p><span class="legend-line"><span class="swatch"></span>With scenarios</span>
    <span class="legend-line"><span class="swatch dashed"></span>Plain plan</span></p>
    ${yearChart(rows, plain)}
  </section>
  <section class="panel" aria-label="Month by month table">
    <h3>Month by month</h3>
    <div class="table-wrap"><table>
      <thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spending</th><th class="num">Saved</th><th class="num">Balance</th></tr></thead>
      <tbody>${tableRows}</tbody>
      <tfoot><tr class="total-row"><td>12 months</td><td class="num">${money(rows.reduce((s, r) => s + r.income, 0))}</td><td class="num">${money(rows.reduce((s, r) => s + r.spending, 0))}</td><td class="num">${money(rows.reduce((s, r) => s + r.saved, 0))}</td><td class="num">${money(end)}</td></tr></tfoot>
    </table></div>
    <p class="hint">Spending here is everything except the Savings slice, plus any monthly scenarios. One-off hits land in December.</p>
  </section>
  <p><a class="btn solid" href="#/goals">Next: fund the goals →</a></p>`;
}

export function viewGoals(state) {
  const rows = projectYear(state);
  const endBalance = rows[11].balance;
  const monthlySave = monthlySaved(state);
  const goalCards = SEED.goals.map(g => {
    const saved = state.goals[g.id] || 0;
    const pct = Math.min(100, saved / g.target * 100);
    const remaining = Math.max(0, g.target - saved);
    const needPerMonth = Math.ceil(remaining / g.monthsAway);
    const onTrack = monthlySave > 0 && needPerMonth <= monthlySave;
    const funded = remaining === 0;
    return `<section class="panel goal" aria-label="${esc(g.title)}">
      <div class="goal-head"><h3>${esc(g.title)}</h3><span class="target">Target ${money(g.target)} by ${esc(g.targetDate)}</span></div>
      <p class="lede" style="margin:0 0 4px">${esc(g.text)}</p>
      <div class="progress" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(g.title)} progress"><div class="${funded ? "done" : ""}" style="width:${pct.toFixed(1)}%"></div></div>
      <p class="goal-meta"><span><b>${money(saved)}</b> saved (${pct.toFixed(0)}%)</span><span><b>${money(remaining)}</b> to go</span>
      <span>${funded ? "Fully funded — nice work." : `Save <b>${money(needPerMonth)}/mo</b> to hit it by ${esc(g.targetDate)}`}</span>
      <span>${funded ? "" : onTrack ? "The plan covers it." : "Above this month's savings — trim spending or stretch the date."}</span></p>
      <div class="add-row" role="group" aria-label="Add money to ${esc(g.title)}">
        <span class="hint">Add from cash on hand:</span>
        ${[50, 100, 250].map(a => `<button type="button" class="btn small" data-goal="${g.id}" data-amount="${a}" ${state.cashOnHand < a || funded ? "disabled" : ""}>+$${a}</button>`).join("")}
        <span class="cash">Cash on hand: <b>${money(state.cashOnHand)}</b></span>
      </div>
    </section>`;
  }).join("");
  return `
  <h2>4 · Goals — give the savings a name</h2>
  <p class="lede">Three things the Alvarez family is saving for. Add money from the
  <strong>${money(state.cashOnHand)} cash on hand</strong> and the progress bars — and the year-end balance of
  <strong>${money(endBalance)}</strong> — move at once. The plan saves <strong>${money(monthlySave)}/month</strong>.</p>
  ${goalCards}
  <div class="callout"><b>How the maths works:</b> “save $X/month” is the gap to the target divided by the months
  left until the target date. Adding money shrinks the gap, so the monthly figure drops on the spot.</div>
  <p style="margin-top:14px"><a class="btn solid" href="#/plan">Back to the plan →</a></p>`;
}
