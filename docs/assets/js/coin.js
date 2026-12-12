// Both BitCoins activities use the same two coin faces.
const coinFaces = `
  <svg viewBox="0 0 88 88" aria-hidden="true" focusable="false">
    <circle class="coin-face" cx="44" cy="44" r="42.5" />
    <circle class="coin-ring" cx="44" cy="44" r="20" />
    <path class="coin-stroke" d="M44 21V67" />
  </svg>`;

export function createCoin(label) {
  const coin = document.createElement(label ? "button" : "span");
  coin.className = "coin";
  coin.innerHTML = coinFaces;
  if (label) {
    coin.type = "button";
    coin.setAttribute("aria-label", label);
  }
  return coin;
}

export function showCoin(coin, isOne) {
  if (coin.tagName === "BUTTON") {
    coin.setAttribute("aria-pressed", isOne);
  } else {
    coin.classList.toggle("coin-one", isOne);
  }
}
