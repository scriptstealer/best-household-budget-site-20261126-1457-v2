// Budget Blueprint — one state object, every number derived from it.
// State: income per earner, allocation per category, scenario switches,
// cash on hand, and each goal's saved amount. Saved to localStorage.
import { SEED } from "./data.js";

const KEY = "budget-blueprint-v1";

function cloneSeed() {
  return {
    earners: SEED.household.earners.map(e => ({ ...e })),
    allocations: Object.fromEntries(SEED.categories.map(c => [c.id, c.amount])),
    scenarios: Object.fromEntries(SEED.scenarios.map(s => [s.id, false])),
    cashOnHand: SEED.cashOnHand,
    goals: Object.fromEntries(SEED.goals.map(g => [g.id, g.saved]))
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return cloneSeed();
    const parsed = JSON.parse(raw);
    const fresh = cloneSeed();
    if (Array.isArray(parsed.earners) && parsed.earners.length === fresh.earners.length) {
      parsed.earners.forEach((e, i) => { if (e && Number.isFinite(+e.pay)) fresh.earners[i].pay = Math.max(0, Math.round(+e.pay)); });
    }
    if (parsed.allocations) for (const id of Object.keys(fresh.allocations)) {
      if (Number.isFinite(+parsed.allocations[id])) fresh.allocations[id] = Math.max(0, Math.round(+parsed.allocations[id]));
    }
    if (parsed.scenarios) for (const id of Object.keys(fresh.scenarios)) {
      fresh.scenarios[id] = parsed.scenarios[id] === true;
    }
    if (Number.isFinite(+parsed.cashOnHand)) fresh.cashOnHand = Math.max(0, Math.round(+parsed.cashOnHand));
    if (parsed.goals) for (const id of Object.keys(fresh.goals)) {
      if (Number.isFinite(+parsed.goals[id])) fresh.goals[id] = Math.max(0, Math.round(+parsed.goals[id]));
    }
    return fresh;
  } catch {
    return cloneSeed(); // a damaged save never breaks the page
  }
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep going */ }
}

export function resetState() {
  const fresh = cloneSeed();
  saveState(fresh);
  return fresh;
}

// ---- derived figures (all from the one state object) ----
export function income(state) {
  return state.earners.reduce((sum, e) => sum + e.pay, 0);
}
export function categoryAmount(state, id) { return state.allocations[id] || 0; }
export function allocatedTotal(state) {
  return SEED.categories.reduce((sum, c) => sum + categoryAmount(state, c.id), 0);
}
export function leftToAllocate(state) { return income(state) - allocatedTotal(state); }
export function bucketTotals(state) {
  const out = { needs: 0, wants: 0, savings: 0 };
  for (const [bucket, ids] of Object.entries(SEED.buckets)) {
    out[bucket] = ids.reduce((sum, id) => sum + categoryAmount(state, id), 0);
  }
  return out;
}
export function bucketPercents(state) {
  const inc = income(state) || 1;
  const t = bucketTotals(state);
  return { needs: t.needs / inc * 100, wants: t.wants / inc * 100, savings: t.savings / inc * 100 };
}
export function monthlySpending(state) {
  // Everything except the Savings slice is money going out.
  return SEED.categories
    .filter(c => c.id !== "savings")
    .reduce((sum, c) => sum + categoryAmount(state, c.id), 0);
}
export function monthlySaved(state) { return income(state) - monthlySpending(state); }

export function activeScenarios(state) {
  return SEED.scenarios.filter(s => state.scenarios[s.id]);
}
export function scenarioById(id) { return SEED.scenarios.find(s => s.id === id); }

// One month of the projection: income, spending, saved, with scenario effects.
function monthFigures(state, monthIndex, scenarioSet) {
  let inc = income(state);
  let spend = monthlySpending(state);
  let once = 0;
  for (const s of SEED.scenarios) {
    if (!scenarioSet.has(s.id)) continue;
    if (s.kind === "monthly") spend += s.amount;
    else if (s.kind === "once" && s.month === monthIndex) once += s.id === "bonus" ? -s.amount : s.amount;
    else if (s.kind === "income" && monthIndex < s.months) inc = 0;
  }
  return { income: inc, spending: spend, saved: inc - spend - once, once };
}

// 12-month projection. startBalance = money already saved across the goals.
export function projectYear(state, scenarioSet = new Set(activeScenarios(state).map(s => s.id))) {
  let balance = SEED.goals.reduce((sum, g) => sum + (state.goals[g.id] || 0), 0);
  const rows = SEED.months.map((label, i) => {
    const f = monthFigures(state, i, scenarioSet);
    balance += f.saved;
    return { month: label, ...f, balance };
  });
  return rows;
}
export function projectYearPlain(state) { return projectYear(state, new Set()); }

// Dollar effect of one scenario on the year-end balance, given the current switches.
export function scenarioYearEffect(state, id) {
  const active = new Set(activeScenarios(state).map(s => s.id));
  const withAll = projectYear(state, active);
  const endWith = withAll[withAll.length - 1].balance;
  let endWithout;
  if (active.has(id)) {
    active.delete(id);
    endWithout = projectYear(state, active)[11].balance;
    return endWith - endWithout; // effect of having it on
  }
  active.add(id);
  endWithout = projectYear(state, active)[11].balance;
  return endWithout - endWith; // effect it would have if switched on
}

export function runwayMonths(state) {
  const rows = projectYear(state);
  const end = rows[rows.length - 1].balance;
  const essentials = monthlySpending(state)
    - categoryAmount(state, "fun")
    + (state.scenarios.baby ? 420 : 0)
    + (state.scenarios.moving ? 300 : 0);
  if (essentials <= 0) return 0;
  return end / essentials;
}
