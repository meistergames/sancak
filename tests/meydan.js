// Meydan savaşı hızlı denemesi: node tests/meydan.js  (süre, kayıp ve tür üstünlükleri)
const fs = require('fs'), vm = require('vm'), p = __dirname + '/../src/';
const ctx = { module: { exports: {} }, console, Math }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(p + 'engine.js', 'utf8') + '\n' + fs.readFileSync(p + 'meydan.js', 'utf8'), ctx);
const E = ctx.module.exports, MD = E.MD, M = JSON.parse(fs.readFileSync(p + 'maps.json', 'utf8')); E.setMaps(M);
const assert = require('assert');
function setup(mine, theirs, att, hpT) {
  const G = E.newGame({ era: 0, level: 0, player: M[E.levelsOf(0)[0].map].factions[0], generals: [], seed: 3 }), P = G.player, f = G.factions.findIndex((x, i) => i !== P); G.units = [];
  const ok = c => c.t === 1 && !c.mt, c = G.cells.find(x => ok(x) && x.nb.length === 6 && x.nb.every(j => G.cells[j].t > 0 && G.cells[j].t < 3) && ok(G.cells[x.nb[0]])), d = G.cells[c.nb[0]];
  const free = [...new Set(c.nb.concat(d.nb))].filter(j => j !== c.i && j !== d.i && G.cells[j].t > 0 && G.cells[j].t < 3); let id = 800;
  const mk = (fi, t, cell, hp) => { const u = { id: id++, f: fi, type: t, c: cell, hp: hp || 100, lvl: 1, kills: 0, mp: 1, acted: false, emb: 0, gen: 0 }; G.units.push(u); return u; };
  const a = mk(P, mine[0], c.i), b = mk(f, theirs[0], d.i, hpT); mine.slice(1).forEach(t => mk(P, t, free.shift())); theirs.slice(1).forEach(t => mk(f, t, free.shift()));
  return att === 1 ? { G, a: b, d: a } : { G, a, d: b };
}
function run(mine, theirs, n, att, hpT) {
  let w = 0, t = 0, lost = [0, 0];
  for (let s = 1; s <= n; s++) { const X = setup(mine, theirs, att ?? s % 2, hpT), S = MD.create(X.G, X.a, X.d, E.rng(s * 7)); S.auto = true; while (!S.over) MD.step(S, 1 / 30); const r = MD.result(S); if (r.win === 0) w++; t += S.t; [0, 1].forEach(k => { const u = r.units.filter(x => x.side === k); lost[k] += u.reduce((q, x) => q + 1 - x.hp / x.hp0, 0) / u.length; }); }
  console.log((mine + ' ↔ ' + theirs).padEnd(58), 'kazanma', Math.round(w / n * 100) + '%', 'süre', Math.round(t / n) + ' sn', 'kayıp', lost.map(x => Math.round(x / n * 100) + '%').join(' / ')); return { w: w / n, lost: lost.map(x => x / n) };
}
const N = +process.argv[2] || 40;
assert(run(['kilic'], ['atli'], N).w > 0.7, 'mızrak atlıyı durdurmalı'); assert(run(['atli'], ['okcu'], N).w > 0.7, 'atlı okçuyu ezmeli'); assert(run(['okcu'], ['kilic'], N).lost[1] > 0.35, 'okçu yayayı yıpratmalı');
{ const q = run(['okcu'], ['atli'], N); assert(q.w < 0.35 && q.lost[1] > 0.15, 'atlı okçuyu yener ama yolda kayıp verir'); assert(run(['okcu'], ['atli'], N, undefined, 50).w > 0.6, 'yarı güçteki atlı tam okçuyu ezememeli'); }
{ const q = run(['kilic'], ['kilic'], N, 0).w; assert(q < 0.6 && q > 0.05, 'eşit güçte savunan hafif üstün, ama sonuç baştan belli değil'); } run(['kilic', 'okcu', 'atli'], ['kilic', 'okcu', 'atli'], N); run(['kilic', 'kilic', 'okcu', 'atli'], ['kilic', 'kilic', 'okcu', 'atli'], N); run(['kilic', 'okcu'], ['kilic', 'atli', 'atli'], N);
{ const X = setup(['atli', 'kilic'], ['okcu'], 0), S = MD.create(X.G, X.a, X.d, E.rng(5)); S.auto = true; while (!S.over) MD.step(S, 1 / 30); const r = MD.result(S); E.applyField(X.G, X.a, X.d, r); r.units.forEach(q => { const u = X.G.units.find(z => z.id === q.id); assert(q.hp ? u && u.hp === q.hp : !u, 'can haritaya dönmeli'); }); JSON.stringify(X.G); }
console.log('MEYDAN TAMAM');
