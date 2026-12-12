export function runMachine([control, a, b]) {
  return control ? [control, b, a] : [control, a, b];
}
