// "Quasi finito" solo con soglia minima impostata (v2026.12.05b)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
test('badge Magazzino: senza soglia niente "Quasi finito"', () => {
  assert.match(html, /const sottoSoglia=\(m\.sogliaMin!==undefined&&m\.sogliaMin!==null\)\?qtaDisp<=m\.sogliaMin:false;/);
  assert.doesNotMatch(html, /pct<=0\.3/);
});
test('dashboard: critici = esauriti o sotto la soglia impostata', () => {
  assert.match(html, /disp<=0\|\|\(m\.sogliaMin!==undefined&&m\.sogliaMin!==null&&disp<=m\.sogliaMin\)/);
});
