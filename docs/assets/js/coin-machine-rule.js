export function runMachine([control, a, b]) {
  return control ? [0, b, a] : [1, 1 - a, 1 - b];
}

export function controlledExchange([control, a, b]) {
  return control ? [control, b, a] : [control, a, b];
}
