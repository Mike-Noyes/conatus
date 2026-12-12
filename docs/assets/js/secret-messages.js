import { createCoin, showCoin } from "./coin.js";

const placeValues = [128, 64, 32, 16, 8, 4, 2, 1];
const firstPrintable = 32;
const lastPrintable = 126;
const byId = id => document.getElementById(id);
const toBinary = value => value.toString(2).padStart(8, "0");
const isPrintable = value => value >= firstPrintable && value <= lastPrintable;

function characterLabel(value) {
  return value === 32 ? "Space" : String.fromCharCode(value);
}

function describeAscii(value) {
  if (isPrintable(value)) return characterLabel(value);
  if (value <= 127) return "Control code";
  return "Outside ASCII";
}

function reportInput(field, status, error) {
  if (error) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
  status.textContent = error;
}

function makeCoinRow(value) {
  const digits = toBinary(value);
  const row = document.createElement("li");
  const coins = document.createElement("span");
  coins.className = "secret-row-coins";
  coins.setAttribute("role", "img");
  coins.setAttribute("aria-label", `Binary ${[...digits].join(" ")}`);

  [...digits].forEach(digit => {
    const coin = createCoin();
    showCoin(coin, digit === "1");
    coins.append(coin);
  });

  row.append(coins);
  return row;
}

function setupLetterMachine() {
  let byte = 65;
  const coins = byId("letter-coins");
  const picker = byId("letter-picker");
  const binary = byId("letter-binary");
  const decimal = byId("letter-decimal");
  const ascii = byId("letter-ascii");
  const status = byId("letter-status");

  const buttons = placeValues.map(place => {
    const button = createCoin(`Coin with place value ${place}`);
    button.addEventListener("click", () => update(byte ^ place));

    const weight = document.createElement("span");
    weight.className = "coin-weight";
    weight.setAttribute("aria-hidden", "true");
    weight.textContent = place;

    const slot = document.createElement("div");
    slot.append(button, weight);
    coins.append(slot);
    return button;
  });

  for (const [id, start] of [["uppercase-letters", 65], ["lowercase-letters", 97]]) {
    const group = byId(id);
    for (let value = start; value < start + 26; value++) {
      group.append(new Option(characterLabel(value), value));
    }
  }

  function update(next, announce = true) {
    byte = next;
    const digits = toBinary(byte);
    const description = describeAscii(byte);

    buttons.forEach((button, index) => showCoin(button, Boolean(byte & placeValues[index])));
    picker.value = byte;
    if (picker.selectedIndex === -1) picker.value = "";

    binary.textContent = digits;
    decimal.textContent = byte;
    ascii.textContent = description;
    if (announce) {
      status.textContent = `Binary ${[...digits].join(" ")}. Decimal ${byte}. ASCII: ${description}.`;
    }
  }

  picker.addEventListener("change", () => {
    if (picker.value) update(Number(picker.value));
  });
  byId("letter-decrement").addEventListener("click", () => update((byte - 1) & 255));
  byId("letter-increment").addEventListener("click", () => update((byte + 1) & 255));
  update(byte, false);
}

function setupComposer() {
  const input = byId("message-text");
  const rows = byId("message-coins");
  const empty = byId("message-empty");
  const characters = byId("show-characters");
  const decimals = byId("show-decimals");
  const copy = byId("copy-binary");
  const fallback = byId("copy-fallback");
  const copyText = byId("copy-text");
  const copyStatus = byId("copy-status");
  const errorStatus = byId("message-error");
  let encoded = "";
  let rowDetails = [];

  function updateDetails() {
    for (const { details, character, decimal } of rowDetails) {
      details.hidden = !characters.checked && !decimals.checked;
      character.hidden = !characters.checked;
      decimal.hidden = !decimals.checked;
    }
  }

  function render() {
    const values = Array.from(input.value, character => character.codePointAt(0));
    const invalidIndex = values.findIndex(value => !isPrintable(value));
    const error = invalidIndex === -1 ? "" :
      `Character ${invalidIndex + 1} (U+${values[invalidIndex].toString(16).toUpperCase().padStart(4, "0")}) is outside printable ASCII.`;

    reportInput(input, errorStatus, error);
    fallback.hidden = true;
    copyText.value = "";
    copyStatus.textContent = "";
    rows.replaceChildren();
    rowDetails = [];
    encoded = error ? "" : values.map(toBinary).join(" ");
    copy.disabled = !encoded;
    empty.hidden = Boolean(encoded);
    empty.textContent = error ? "Edit your message to make coin rows." :
      "Enter a message to make a row for each character.";

    if (!encoded) return;

    const fragment = document.createDocumentFragment();
    for (const value of values) {
      const row = makeCoinRow(value);
      const details = document.createElement("span");
      details.className = "secret-row-meta";
      const character = document.createElement("span");
      character.textContent = characterLabel(value);
      const decimal = document.createElement("span");
      const decimalLabel = document.createElement("span");
      decimalLabel.className = "secret-visually-hidden";
      decimalLabel.textContent = "Decimal ";
      decimal.append(decimalLabel, String(value));
      details.append(character, decimal);
      row.append(details);
      rowDetails.push({ details, character, decimal });
      fragment.append(row);
    }
    updateDetails();
    rows.append(fragment);
  }

  input.addEventListener("input", render);
  characters.addEventListener("change", updateDetails);
  decimals.addEventListener("change", updateDetails);

  copy.addEventListener("click", async () => {
    const current = encoded;
    try {
      await navigator.clipboard.writeText(current);
      if (encoded !== current) return;
      fallback.hidden = true;
      copyStatus.textContent = "Binary copied.";
    } catch {
      if (encoded !== current) return;
      copyText.value = current;
      fallback.hidden = false;
      copyText.focus();
      copyText.select();
      copyStatus.textContent = "Copy the selected binary using your device’s copy command.";
    }
  });

  render();
}

function setupDecoder() {
  const input = byId("binary-message");
  const result = byId("decoded-message");
  const output = byId("decoded-text");
  const status = byId("decode-status");

  function clearResult() {
    result.hidden = true;
    output.value = "";
    reportInput(input, status, "");
  }

  input.addEventListener("input", clearResult);
  byId("decode-form").addEventListener("submit", event => {
    event.preventDefault();
    clearResult();

    const text = input.value.trim();
    if (!text) {
      reportInput(input, status, "Enter at least one group of eight bits.");
      return;
    }

    const characters = [];
    for (const [index, group] of text.split(/\s+/).entries()) {
      if (!/^[01]{8}$/.test(group)) {
        reportInput(input, status, `Group ${index + 1} must contain exactly eight digits, all 0 or 1.`);
        return;
      }
      const value = Number.parseInt(group, 2);
      if (!isPrintable(value)) {
        reportInput(input, status, `Group ${index + 1} has decimal value ${value} (${describeAscii(value)}). Use printable ASCII values 32 through 126.`);
        return;
      }
      characters.push(String.fromCharCode(value));
    }

    output.value = characters.join("");
    result.hidden = false;
    status.textContent = "Message decoded. Read it below.";
  });
}

function setupChallenge() {
  const challenges = [
    ["MOSS", "A soft green carpet on a rock or tree."],
    ["FERN", "A plant with fronds."],
    ["SEED", "The start of a new plant."],
    ["POND", "A small body of still water."],
    ["WREN", "A small bird with a loud song."],
    ["MOTH", "Look for this winged visitor near a porch light."],
    ["RAIN", "It falls from clouds."],
    ["BARK", "The outer layer of a tree."]
  ];
  const rows = byId("challenge-coins");
  const guess = byId("word-guess");
  const feedback = byId("guess-feedback");
  const hint = byId("hint-feedback");
  let round = -1;

  function nextChallenge(announce = true) {
    const offset = 1 + Math.floor(Math.random() * (challenges.length - 1));
    round = round < 0 ? Math.floor(Math.random() * challenges.length) :
      (round + offset) % challenges.length;
    const [word] = challenges[round];
    rows.replaceChildren(...Array.from(word, character => makeCoinRow(character.charCodeAt(0))));
    guess.value = "";
    hint.textContent = "";
    feedback.textContent = announce ? "A new word is ready." : "";
  }

  byId("guess-form").addEventListener("submit", event => {
    event.preventDefault();
    const answer = guess.value.trim();
    if (!answer) {
      feedback.textContent = "Enter a word to check your guess.";
    } else {
      feedback.textContent = /^[A-Za-z]+$/.test(answer) && answer.toUpperCase() === challenges[round][0] ?
        "You cracked it!" : "Try again. Each row stands for one letter.";
    }
  });
  guess.addEventListener("input", () => { feedback.textContent = ""; });
  byId("word-hint").addEventListener("click", () => { hint.textContent = challenges[round][1]; });
  byId("next-word").addEventListener("click", () => nextChallenge());
  nextChallenge(false);

  const reference = byId("ascii-reference");
  for (let value = firstPrintable; value <= lastPrintable; value++) {
    const row = reference.insertRow();
    for (const cell of [characterLabel(value), value, toBinary(value)]) {
      row.insertCell().textContent = cell;
    }
  }
}

setupLetterMachine();
setupComposer();
setupDecoder();
setupChallenge();
byId("secret-activities").hidden = false;
