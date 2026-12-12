import { createCoin, showCoin } from "./coin.js";
import { applyMove, areNeighbors, puzzles } from "./puzzle-rules.js";

const play = document.getElementById("puzzle-play");
const puzzle = puzzles[play.dataset.puzzle];
const { start, target, picks, shortest, action } = puzzle;
const chooseThree = picks === 3;
const history = [start];
const selected = [];

const row = document.getElementById("puzzle-coins");
const targetRow = document.getElementById("puzzle-target");
const status = document.getElementById("puzzle-status");
const announcement = document.getElementById("puzzle-announcement");
const moveCount = document.getElementById("puzzle-moves");
const whiteCount = document.getElementById("puzzle-whites");
const flip = document.getElementById("puzzle-flip");
const undo = document.getElementById("puzzle-undo");
const restart = document.getElementById("puzzle-restart");
const moveUnit = action === "exchange" ? "exchange" : "move";

for (const face of target) {
  const coin = createCoin();
  showCoin(coin, face === "1");
  targetRow.append(coin);
}

const buttons = Array.from(start, (_, index) => {
  const coin = createCoin(`Coin ${index + 1}`);
  coin.addEventListener("click", () => selectCoin(index));
  row.append(coin);
  return coin;
});

function render(message, announce = true) {
  const board = history.at(-1);
  const moves = history.length - 1;
  const whites = board.split("1").length - 1;
  const solved = board === target;

  for (const [index, coin] of buttons.entries()) {
    const isOne = board[index] === "1";
    const picked = selected.includes(index);
    const neighbor = !chooseThree && areNeighbors(selected[0], index);
    const selectionFull = chooseThree && selected.length === picks;
    const outsidePair = !chooseThree && selected.length > 0 && !neighbor;
    const blocked = solved || (!picked && (selectionFull || outsidePair));
    coin.classList.toggle("coin-one", isOne);
    coin.classList.toggle("puzzle-neighbor", neighbor);
    coin.setAttribute("aria-label", `Coin ${index + 1}, ${isOne ? "white one" : "black zero"}`);
    coin.setAttribute("aria-pressed", picked);
    coin.setAttribute("aria-disabled", blocked);
  }

  if (flip) flip.setAttribute("aria-disabled", selected.length !== picks);
  undo.setAttribute("aria-disabled", moves === 0);
  moveCount.textContent = moves;
  if (whiteCount) whiteCount.textContent = whites;
  if (solved) {
    message = moves === shortest
      ? `Solved in ${moves} ${moveUnit}s — the fewest possible!`
      : `Solved in ${moves} ${moveUnit}s!`;
  }

  status.textContent = message;
  status.classList.toggle("puzzle-solved", solved);
  if (announce) {
    const tally = `${moves} ${moveUnit}${moves === 1 ? "" : "s"}`;
    announcement.textContent = whiteCount
      ? `${message} ${tally}. White coins: ${whites}.`
      : `${message} ${tally}.`;
  }
}

function commit() {
  const before = history.at(-1);
  if (before === target) return;
  const after = applyMove(puzzle, before, selected);
  if (after === null) return;

  const positions = selected.map(index => index + 1).join(" and ");
  history.push(after);
  selected.length = 0;
  if (chooseThree) {
    render("Three coins flipped. Choose your next three.");
  } else if (before === after) {
    render(`Coins ${positions} exchanged. Both show the same face.`);
  } else {
    render(`Coins ${positions} ${action === "exchange" ? "exchanged" : "flipped"}. Choose another pair.`);
  }
}

function selectCoin(index) {
  if (buttons[index].getAttribute("aria-disabled") === "true") return;

  const previous = selected.indexOf(index);
  if (previous !== -1) {
    selected.splice(previous, 1);
  } else {
    selected.push(index);
  }

  if (chooseThree) {
    render(selected.length === picks ? "3 of 3 selected. Ready to flip." : `${selected.length} of 3 selected.`);
  } else if (selected.length === picks) {
    commit();
  } else if (selected.length) {
    const neighbors = buttons.flatMap((_, position) => areNeighbors(index, position) ? [position + 1] : []);
    render(`Coin ${index + 1} selected. Choose coin ${neighbors.join(" or ")} to ${action}. Choose ${index + 1} again to cancel.`);
  } else {
    render("Selection cleared. Choose either coin in a neighboring pair.");
  }
}

flip?.addEventListener("click", commit);
undo.addEventListener("click", () => {
  if (history.length === 1) return;
  history.pop();
  selected.length = 0;
  render("Last move undone.");
});
restart.addEventListener("click", () => {
  history.length = 1;
  selected.length = 0;
  render("Back to the starting arrangement.");
});

render(chooseThree ? "0 of 3 selected." : "Choose either coin in a neighboring pair.", false);
play.hidden = false;
