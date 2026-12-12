import { createCoin, showCoin } from "./coin.js";

const start = 0;
const coinBits = [4, 2, 1];
const worlds = Array.from({ length: 8 }, (_, index) => index);
const history = [start];
const group = document.getElementById("three");
const worldList = document.getElementById("worlds");
const undo = document.getElementById("undo");
const restart = document.getElementById("restart");
const worldCount = document.getElementById("world-count");
const flipCount = document.getElementById("flip-count");
const result = document.getElementById("result");
const status = document.getElementById("status");
const trail = document.getElementById("trail");
const cubePath = document.getElementById("cube-path");
const cubeEdges = document.getElementById("cube-edges");
const cubeVertices = document.getElementById("cube-vertices");

const digits = world => world.toString(2).padStart(3, "0");
const spokenDigits = world => digits(world).split("").join(" ");
const buttons = coinBits.map((bit, index) => {
  const coin = createCoin(`Coin ${index + 1}`);
  coin.addEventListener("click", () => {
    history.push(history.at(-1) ^ bit);
    render();
  });
  group.append(coin);
  return coin;
});

const cards = worlds.map(world => {
  const card = document.createElement("li");
  const arrangement = document.createElement("div");
  arrangement.className = "challenge-mini-coins";
  arrangement.setAttribute("role", "img");
  arrangement.setAttribute("aria-label", spokenDigits(world));
  for (const bit of coinBits) {
    const coin = createCoin();
    showCoin(coin, Boolean(world & bit));
    arrangement.append(coin);
  }

  const label = document.createElement("span");
  label.className = "challenge-world-label";
  card.append(arrangement, label);
  worldList.append(card);
  return { card, label };
});

// Project the three bit directions onto the page.
const points = worlds.map(world => [
  53 + (world & 1 ? 176 : 0) + (world & 4 ? 78 : 0),
  228 - (world & 2 ? 126 : 0) - (world & 4 ? 74 : 0)
]);

function svgElement(tag, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  return element;
}

for (const world of worlds) {
  const [x1, y1] = points[world];
  for (const bit of coinBits) {
    const next = world ^ bit;
    if (next > world) {
      const [x2, y2] = points[next];
      cubeEdges.append(svgElement("line", { x1, y1, x2, y2 }));
    }
  }
}

const vertices = worlds.map(world => {
  const [x, y] = points[world];
  const vertex = svgElement("g", { transform: `translate(${x} ${y})` });
  const upper = Boolean(world & 2);
  const rear = Boolean(world & 4);
  // Move the labels beside a depth edge away from that edge.
  const labelX = upper ? (rear ? 0 : -21) : (rear ? 14 : 0);
  const label = svgElement("text", {
    x: labelX,
    y: upper ? -28 : 0,
    class: upper ? "cube-label" : "cube-label cube-label-below"
  });
  label.textContent = digits(world);
  vertex.append(
    svgElement("circle", { class: "cube-current-ring", r: 12 }),
    svgElement("circle", { class: "cube-dot", r: 6 }),
    label
  );
  cubeVertices.append(vertex);
  return vertex;
});

function render(announce = true) {
  const current = history.at(-1);
  const visited = new Set(history);
  const flips = history.length - 1;
  const complete = visited.size === worlds.length && current === start;
  const message = complete
    ? flips === worlds.length
      ? "Perfect! You visited every world and returned to the start in eight flips."
      : `Complete! You visited every world and returned to the start in ${flips} flips.`
    : visited.size === worlds.length
      ? "All eight worlds visited. Return to the start to finish."
      : "";

  buttons.forEach((coin, index) => showCoin(coin, Boolean(current & coinBits[index])));
  worldCount.textContent = `${visited.size} of ${worlds.length}`;
  flipCount.textContent = flips;
  result.textContent = message;
  result.hidden = !message;
  undo.disabled = flips === 0;

  for (const world of worlds) {
    const { card, label } = cards[world];
    const state = current === world ? "Current" : visited.has(world) ? "Visited" : "Unvisited";
    card.dataset.state = state.toLowerCase();
    label.textContent = world === start ? `Start · ${state}` : state;
    vertices[world].classList.toggle("is-current", current === world);
    vertices[world].classList.toggle("is-visited", visited.has(world));
  }

  cubePath.setAttribute("points", history.map(world => points[world].join(",")).join(" "));
  while (trail.children.length > history.length) trail.lastElementChild.remove();
  for (const world of history.slice(trail.children.length)) {
    const step = document.createElement("li");
    step.textContent = digits(world);
    step.setAttribute("aria-label", spokenDigits(world));
    trail.append(step);
  }

  if (announce) {
    status.textContent = `World ${spokenDigits(current)}. ${visited.size} of ${worlds.length} worlds visited. ${flips} ${flips === 1 ? "flip" : "flips"}. ${message}`;
  }
}

undo.addEventListener("click", () => {
  const hadFocus = document.activeElement === undo;
  history.pop();
  render();
  if (undo.disabled && hadFocus) buttons[0].focus();
});

restart.addEventListener("click", () => {
  history.length = 1;
  render();
});

render(false);
document.getElementById("eight-worlds").hidden = false;
