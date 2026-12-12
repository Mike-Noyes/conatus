import assert from "node:assert/strict";
import { test } from "node:test";
import { applyMove, puzzles } from "../docs/assets/js/puzzle-rules.js";

const boards = Array.from({ length: 256 }, (_, state) => state.toString(2).padStart(8, "0"));
const positions = Array.from({ length: 8 }, (_, index) => index);
const triples = positions.flatMap(first => positions.slice(first + 1).flatMap(second =>
  positions.slice(second + 1).map(third => [first, second, third])
));
const pairs = positions.slice(0, -1).map(first => [first, first + 1]);

for (const [name, puzzle] of Object.entries(puzzles)) {
  const moves = puzzle.picks === 3 ? triples : pairs;
  test(`${name} transitions and illegal picks`, () => {
    for (const board of boards) {
      for (const move of moves) {
        const expected = [...board].map((face, index) => {
          if (!move.includes(index)) return face;
          if (name === "alternating-world") return board[move.find(position => position !== index)];
          return face === "0" ? "1" : "0";
        }).join("");
        assert.equal(applyMove(puzzle, board, move), expected);
        assert.equal(applyMove(puzzle, board, [...move].reverse()), expected);
        assert.equal(applyMove(puzzle, expected, move), board);
      }
      if (puzzle.picks === 2) {
        for (const first of positions) {
          for (const second of positions) {
            if (Math.abs(first - second) !== 1) assert.equal(applyMove(puzzle, board, [first, second]), null);
          }
        }
      }
    }
    const invalid = puzzle.picks === 3
      ? [[], [0], [0, 1], [0, 1, 2, 3], [0, 1, 0], [-1, 0, 1], [0, 1, 8], [0, 1, 2.5]]
      : [[], [0], [0, 1, 2], [-1, 0], [7, 8], [0.5, 1.5]];
    for (const move of invalid) assert.equal(applyMove(puzzle, puzzle.start, move), null);
  });

  test(`${name} shortest path and reachable states`, () => {
    const frontier = [puzzle.start];
    const distances = new Map([[puzzle.start, 0]]);
    for (const board of frontier) {
      for (const move of moves) {
        const next = applyMove(puzzle, board, move);
        if (!distances.has(next)) {
          distances.set(next, distances.get(board) + 1);
          frontier.push(next);
        }
      }
    }
    const expected = {
      "three-flip": { distance: 4, reachable: 256 },
      "alternating-world": { distance: 6, reachable: 70 },
      "lonely-one": { distance: undefined, reachable: 128 }
    }[name];
    assert.equal(distances.get(puzzle.target), expected.distance);
    assert.equal(puzzle.shortest, expected.distance);
    assert.equal(distances.size, expected.reachable);
    assert.ok(name !== "lonely-one" || frontier.every(board => (board.split("1").length - 1) % 2 === 1));
  });
}
