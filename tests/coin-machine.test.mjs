import assert from "node:assert/strict";
import { test } from "node:test";
import { runMachine, controlledExchange } from "../docs/assets/js/coin-machine-rule.js";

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
    const after = controlledExchange(before);
    assert.equal(after.join(""), expected, input);
    assert.equal(after[0], before[0], input);
    assert.equal(after.reduce((sum, face) => sum + face), before.reduce((sum, face) => sum + face), input);
    assert.deepEqual(controlledExchange(after), before, input);
    outputs.add(after.join(""));
  }
  assert.equal(outputs.size, cases.length);
});

test("the booklet machine follows three disjoint cycles covering every input", () => {
  const cycles = [["000", "111", "011", "100"], ["001", "110"], ["010", "101"]];
  assert.equal(new Set(cycles.flat()).size, 8);
  for (const cycle of cycles) {
    cycle.forEach((input, index) => {
      const before = Object.freeze(Array.from(input, Number));
      const after = runMachine(before);
      assert.equal(after.join(""), cycle[(index + 1) % cycle.length], input);
      assert.notEqual(after[0], before[0]);
    });
  }
});
