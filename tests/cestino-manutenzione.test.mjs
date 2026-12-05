// Prove sulle correzioni del 5/12/2026: lavori nel Cestino, giorni alla manutenzione, scadenze ricorrenti.
// Estrae le funzioni vere da index.html ed esegue in una sandbox.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const prendi = (nome) => {
  const i = html.indexOf(`function ${nome}(`);
  assert.ok(i >= 0, `manca ${nome}`);
  let p = html.indexOf('{', i), d = 0, j = p;
  for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && --d === 0) break; }
  return html.slice(i, j + 1);
};
function ambiente(cacheDich, extra = {}) {
  const ctx = { cacheDich, cacheMag: [], plEditingId: null, fmtData: (x) => x, ...extra };
  vm.createContext(ctx);
  vm.runInContext([prendi('magInUsoIndex'), prendi('getInUsoGlobale'), prendi('plDisponibilitaEDoveUsato'), prendi('giorniAllaManutenzione')].join('\n'), ctx);
  return ctx;
}
const art = { id: 'a1', nome: 'Aspiratore ledwall', ser: '', qty: 1 };

test('un lavoro nel Cestino non tiene occupato il materiale', () => {
  const c = ambiente([
    { id: 'L1', nome: 'Convention', articoli: [{ id: 'a1', nome: 'Aspiratore ledwall', qty: 1 }], eliminatoAt: '2026-12-01T10:00:00Z' }
  ]);
  assert.equal(c.magInUsoIndex().qty(art), 0);
  assert.equal(c.getInUsoGlobale(art), 0);
  assert.equal(c.plDisponibilitaEDoveUsato(art).qtaDisp, 1);
});

test('un lavoro aperto (non nel Cestino) continua a occupare il materiale', () => {
  const c = ambiente([{ id: 'L2', nome: 'Gala', articoli: [{ id: 'a1', nome: 'Aspiratore ledwall', qty: 1 }] }]);
  assert.equal(c.magInUsoIndex().qty(art), 1);
  assert.equal(c.plDisponibilitaEDoveUsato(art).qtaDisp, 0);
  assert.match(c.plDisponibilitaEDoveUsato(art).luoghi[0], /Gala/);
});

test('giorni alla manutenzione: oggi è la scadenza → 0 (prima risultava 1)', () => {
  const c = ambiente([]);
  const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
  const prima = new Date(oggi); prima.setDate(prima.getDate() - 30);
  const iso = `${prima.getFullYear()}-${String(prima.getMonth() + 1).padStart(2, '0')}-${String(prima.getDate()).padStart(2, '0')}`;
  assert.equal(c.giorniAllaManutenzione({ manutUltima: iso, manutIntervallo: 30 }), 0);
  assert.equal(c.giorniAllaManutenzione({ manutUltima: iso, manutIntervallo: 31 }), 1);
});

test('scadenza ricorrente del 31 gennaio + 1 mese = fine febbraio', () => {
  const f = prendi('scCompletaScadenza');
  const blocco = f.slice(f.indexOf("const prossima=new Date(s.dataScadenza+'T00:00:00');"), f.indexOf('const {id:_old'));
  const calcola = new Function('s', `${blocco}; return prossima;`);
  const d = calcola({ dataScadenza: '2027-01-31', ricorrenzaMesi: 1 });
  assert.equal(`${d.getMonth() + 1}/${d.getDate()}`, '2/28');
  const d2 = calcola({ dataScadenza: '2026-03-15', ricorrenzaMesi: 12 });
  assert.equal(`${d2.getFullYear()}-${d2.getMonth() + 1}/${d2.getDate()}`, '2027-3/15');
});

test('iPhone: i campi sui touch hanno testo da 16px', () => {
  assert.match(html, /@media \(pointer:coarse\)\{input,select,textarea\{font-size:16px!important\}\}/);
});
