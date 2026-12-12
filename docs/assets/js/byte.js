(() => {
  const byteMask = 0xff;
  const placeValues = [128, 64, 32, 16, 8, 4, 2, 1];
  let byte = 65; // Start with the ASCII letter A.

  const operations = {
    increment: value => (value + 1) & byteMask,
    decrement: value => (value - 1) & byteMask,
    double: value => (value * 2) & byteMask,
    complement: value => value ^ byteMask,
    reverse: value => placeValues.reduce((result, place) => {
      return result | ((value & place) ? 128 / place : 0);
    }, 0),
    "rotate-left": value => ((value << 1) & byteMask) | (value >>> 7),
    "rotate-right": value => (value >>> 1) | ((value & 1) << 7),
    "shift-left": value => (value << 1) & byteMask,
    "shift-right": value => value >>> 1,
    random: () => Math.floor(Math.random() * 256),
    reset: () => 0
  };

  const coins = document.getElementById("coins");
  const buttons = placeValues.map((place, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "coin";
    button.setAttribute("aria-label", `Coin ${index + 1}, place value ${place}`);
    button.innerHTML = `
      <svg viewBox="0 0 88 88" aria-hidden="true" focusable="false">
        <circle class="coin-face" cx="44" cy="44" r="42.5" />
        <circle class="coin-ring" cx="44" cy="44" r="20" />
        <path class="coin-stroke" d="M44 21V67" />
      </svg>`;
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

  const binary = document.getElementById("binary");
  const decimal = document.getElementById("decimal");
  const hex = document.getElementById("hex");
  const ascii = document.getElementById("ascii");
  const status = document.getElementById("byte-status");

  function update(next, announce = true) {
    byte = next;
    const digits = byte.toString(2).padStart(8, "0");
    const hexadecimal = byte.toString(16).toUpperCase().padStart(2, "0");
    const character = byte === 32 ? "Space" : byte >= 33 && byte <= 126 ? String.fromCharCode(byte) : "";

    buttons.forEach((button, index) => {
      button.setAttribute("aria-pressed", digits[index] === "1");
    });
    binary.textContent = digits;
    decimal.textContent = byte;
    hex.textContent = hexadecimal;
    ascii.textContent = character || "—";
    if (announce) {
      status.textContent = `Binary ${digits.split("").join(" ")}. Decimal ${byte}. Hexadecimal ${hexadecimal.split("").join(" ")}. ${character ? `ASCII ${character}.` : "No printable ASCII character."}`;
    }
  }

  for (const [id, operation] of Object.entries(operations)) {
    document.getElementById(id).addEventListener("click", () => update(operation(byte)));
  }

  const showWeights = document.getElementById("show-weights");
  function updateWeights() {
    coins.classList.toggle("hide-weights", !showWeights.checked);
  }
  showWeights.addEventListener("change", updateWeights);
  window.addEventListener("pageshow", updateWeights);
  updateWeights();
  update(byte, false);

  document.getElementById("byte-instrument").hidden = false;
  document.getElementById("byte-help").hidden = false;
  showWeights.parentElement.hidden = false;
})();
