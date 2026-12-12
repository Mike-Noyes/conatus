export const puzzles = {
  "three-flip": {
    start: "00000000",
    target: "11111111",
    picks: 3,
    shortest: 4,
    action: "flip"
  },
  "alternating-world": {
    start: "11110000",
    target: "10101010",
    picks: 2,
    shortest: 6,
    action: "exchange"
  },
  "lonely-one": {
    start: "00010000",
    target: "00000000",
    picks: 2,
    action: "flip"
  }
};

export function areNeighbors(first, second) {
  return Math.abs(first - second) === 1;
}

// Return null for an illegal move, even when called outside the board UI.
export function applyMove(puzzle, board, positions) {
  if (positions.length !== puzzle.picks || new Set(positions).size !== puzzle.picks ||
      positions.some(position => !Number.isInteger(position) || position < 0 || position >= board.length)) {
    return null;
  }

  const [first, second] = positions;
  if (puzzle.picks === 2 && !areNeighbors(first, second)) {
    return null;
  }

  const next = board.split("");
  if (puzzle.action === "exchange") {
    [next[first], next[second]] = [next[second], next[first]];
  } else {
    for (const position of positions) {
      next[position] = board[position] === "1" ? "0" : "1";
    }
  }
  return next.join("");
}
