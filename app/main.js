// Budget Blueprint — boot, hash router, and every control's wiring.
// All views re-render from the one state object in state.js.
import { SEED } from "./data.js";
import { loadState, saveState, resetState, income } from "./state.js";
import { viewPlan, viewWhatIf, viewYear, viewGoals, presetMatches } from "./views.js";

const PRESETS = {
  tight: { housing: 1500, food: 650, transport: 400, bills: 600, fun: 150, savings: 2100 },
  balanced: { housing: 1500, food: 750, transport: 450, bills: 600, fun: 450, savings: 1650 },
  saver: { housing: 1500, food: 600, transport: 350, bills: 550, fun: 100, savings: 2300 }
};

let state = loadState();
const view = document.getElementById("view");
const topIncome = document.getElementById("hh-income-top");

const ROUTES = { plan: viewPlan, "what-if": viewWhatIf, year: viewYear, goals: viewGoals };

function route() {
  const hash = (location.hash || "#/plan").replace(/^#\/?/, "");
  return ROUTES[hash] ? hash : "plan";
}

function render() {
  const r = route();
  view.innerHTML = ROUTES[r](state);
  document.querySelectorAll(".mainnav a").forEach(a =>
    a.classList.toggle("active", a.dataset.route === r));
  topIncome.textContent = "$" + income(state).toLocaleString("en-US") + "/mo";
}

// Re-render on input, but keep the slider being dragged under the finger:
// only the amount labels change while dragging; full render on change.
view.addEventListener("input", (e) => {
  const t = e.target;
  if (t.matches('input[type="range"][data-cat]')) {
    state.allocations[t.dataset.cat] = +t.value;
    const row = t.closest(".slider-row");
    if (row) {
      const amt = row.querySelector(".amt");
      const inc = income(state);
      amt.innerHTML = "$" + (+t.value).toLocaleString("en-US") +
        `<span class="pct">${inc ? (+t.value / inc * 100).toFixed(1) : "0"}% of pay</span>`;
    }
    saveState(state);
  }
});

view.addEventListener("change", (e) => {
  const t = e.target;
  if (t.matches('input[type="range"][data-cat]')) { saveState(state); render(); return; }
  if (t.matches('input[type="number"][data-earner]')) {
    const v = Math.max(0, Math.round(+t.value || 0));
    state.earners[+t.dataset.earner].pay = v;
    saveState(state); render();
  }
});

view.addEventListener("click", (e) => {
  const preset = e.target.closest("[data-preset]");
  if (preset) {
    Object.assign(state.allocations, PRESETS[preset.dataset.preset]);
    saveState(state); render(); return;
  }
  const toggle = e.target.closest("[data-scenario]");
  if (toggle) {
    const id = toggle.dataset.scenario;
    state.scenarios[id] = !state.scenarios[id];
    saveState(state); render(); return;
  }
  const add = e.target.closest("[data-goal]");
  if (add) {
    const amount = +add.dataset.amount;
    const goal = add.dataset.goal;
    if (state.cashOnHand >= amount) {
      state.cashOnHand -= amount;
      state.goals[goal] += amount;
      saveState(state); render();
    }
  }
});

document.getElementById("reset-demo").addEventListener("click", () => {
  state = resetState();
  render();
});

window.addEventListener("hashchange", render);
render();
