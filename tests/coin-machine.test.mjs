import assert from "node:assert/strict";
import { test } from "node:test";
import { runMachine } from "../docs/assets/js/coin-machine-rule.js";

const cases = [
  ["000", "000"],
  ["001", "001"],
  ["010", "010"],
  ["011", "011"],
  ["100", "100"],
  ["101", "110"],
  ["110", "101"],
  ["111", "111"]
];

test("all eight inputs preserve control and white count, and a second run restores the input", () => {
  const outputs = new Set();
  for (const [input, expected] of cases) {
    const before = Object.freeze(Array.from(input, Number));
    const after = runMachine(before);
    assert.equal(after.join(""), expected, input);
    assert.equal(after[0], before[0], input);
    assert.equal(after.reduce((sum, face) => sum + face), before.reduce((sum, face) => sum + face), input);
    assert.deepEqual(runMachine(after), before, input);
    outputs.add(after.join(""));
  }
  assert.equal(outputs.size, cases.length);
});
