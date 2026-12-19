import { createCoin, showCoin } from "./coin.js";
import { runMachine, controlledExchange } from "./coin-machine-rule.js";

const exchangeOnly = document.querySelector("#machine").dataset.rule === "exchange";
const step = exchangeOnly ? controlledExchange : runMachine;
const names = ["Control", "A", "B"];
const initial = [1, 1, 0];
const history = [initial];
let moving = false;

const tray = document.querySelector("#machine-coins");
const run = document.querySelector("#run-machine");
const undo = document.querySelector("#undo-machine");
const restart = document.querySelector("#restart-machine");
const status = document.querySelector("#machine-status");
const operations = document.querySelector("#operation-count");
const whites = document.querySelector("#white-count");
const route = document.querySelector("#machine-route");
const straight = document.querySelector("#straight-path");
const exchange = document.querySelector("#exchange-path");
const trail = document.querySelector("#machine-history");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const coins = names.map((name, index) => {
  const slot = document.createElement("div");
  slot.className = "machine-slot";
  const label = document.createElement("span");
  label.textContent = name;
  label.setAttribute("aria-hidden", "true");
  const coin = createCoin(name);
  coin.setAttribute("aria-describedby", "coin-face-help");
  slot.append(label, coin);
  tray.append(slot);
  coin.addEventListener("click", () => {
    if (moving) return;
    const next = [...history.at(-1)];
    next[index] = 1 - next[index];
    startExperiment(next);
    render(`${name} flipped. New experiment started.`);
  });
  return coin;
});

function showControls() {
  for (const control of [...coins, run, restart]) {
    control.setAttribute("aria-disabled", moving);
  }
  undo.setAttribute("aria-disabled", moving || history.length === 1);
}

function render(message) {
  const arrangement = history.at(-1);
  coins.forEach((coin, index) => showCoin(coin, arrangement[index] === 1));
  operations.textContent = history.length - 1;
  whites.textContent = arrangement.reduce((sum, face) => sum + face, 0);

  const crossing = arrangement[0] === 1;
  straight.classList.toggle("is-active", !crossing);
  exchange.classList.toggle("is-active", crossing);
  const activePath = crossing ? exchange : straight;
  activePath.parentNode.append(activePath);
  route.textContent = exchangeOnly
    ? (crossing ? "Control stays put. A and B cross." : "All coins stay put.")
    : (crossing ? "Swap A and B, then flip Control." : "Flip A and B, then flip Control.");

  updateHistory();
  showControls();
  if (message) {
    status.textContent = `${message} Operations: ${operations.textContent}. White coins: ${whites.textContent}.`;
  }
}

function startExperiment(arrangement) {
  history.length = 0;
  history.push(arrangement);
  trail.replaceChildren();
}

function updateHistory() {
  // Keep earlier entries in place as runs append and undo removes a single entry.
  while (trail.children.length > history.length) trail.lastElementChild.remove();
  trail.lastElementChild?.removeAttribute("aria-current");

  for (let index = trail.children.length; index < history.length; index += 1) {
    const entry = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = index === 0 ? "Start" : `Run ${index}`;
    const faces = document.createElement("div");
    faces.className = "machine-mini-coins";
    faces.setAttribute("role", "img");
    faces.setAttribute("aria-label", history[index].map((face, position) =>
      `${names[position]} ${face ? "white (1)" : "black (0)"}`
    ).join(", "));
    for (const face of history[index]) {
      const coin = createCoin();
      showCoin(coin, face === 1);
      faces.append(coin);
    }
    entry.append(label, faces);
    trail.append(entry);
  }
  trail.lastElementChild.setAttribute("aria-current", "step");
}

async function animateExchange() {
  if (reducedMotion.matches) return;
  const a = coins[1].querySelector("svg");
  const b = coins[2].querySelector("svg");
  if (!a.animate) return;
  const aFace = a.getBoundingClientRect();
  const distance = b.getBoundingClientRect().left - aFace.left;
  const arc = aFace.height / 3;
  const animations = [a, b].map((coin, index) => {
    const direction = index === 0 ? 1 : -1;
    // Leave space between the faces where their paths cross.
    return coin.animate([
      { transform: "translate(0, 0)" },
      { transform: `translate(${distance * direction / 2}px, ${arc * direction}px) scale(.64)` },
      { transform: `translate(${distance * direction}px, 0)` }
    ], { duration: 360, easing: "ease-in-out" });
  });
  const stopForReducedMotion = event => {
    if (event.matches) animations.forEach(animation => animation.cancel());
  };
  reducedMotion.addEventListener("change", stopForReducedMotion);
  await Promise.allSettled(animations.map(animation => animation.finished));
  reducedMotion.removeEventListener("change", stopForReducedMotion);
}

run.addEventListener("click", async () => {
  if (moving) return;
  const before = history.at(-1);
  const after = step(before);
  let message = "A and B stayed in place.";
  if (before[0] && before[1] === before[2]) {
    message = "A and B traded places. Both coins look the same.";
  }
  if (before[0] && before[1] !== after[1]) {
    moving = true;
    showControls();
    await animateExchange();
    moving = false;
    message = "A and B traded places.";
  }
  if (!exchangeOnly) {
    if (!before[0]) message = "A and B flipped.";
    message += " Control flipped.";
  }
  history.push(after);
  render(message);
});

undo.addEventListener("click", () => {
  if (moving || history.length === 1) return;
  history.pop();
  render("Last operation undone.");
});

restart.addEventListener("click", () => {
  if (moving) return;
  startExperiment(initial);
  render("Original arrangement restored.");
});

render();
document.querySelector("#machine").hidden = false;
