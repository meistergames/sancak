// Çıkarma ölçümü: botlar başka kara parçasındaki şehirleri alabiliyor ve tutabiliyor mu?
const fs = require('fs'); const E = require('../src/engine.js');
const M = JSON.parse(fs.readFileSync(__dirname + '/../src/maps.json', 'utf8')); E.setMaps(M);
const N = +(process.argv[2] || 3), S0 = +(process.argv[3] || 1), T = 60;
function lands(G) { const L = {}; let id = 0; G.cells.forEach(c => { if (!c.t || L[c.i] !== undefined) return; const q = [c.i]; L[c.i] = ++id; while (q.length) { const x = G.cells[q.pop()]; x.nb.forEach(j => { if (G.cells[j].t && L[j] === undefined) { L[j] = id; q.push(j); } }); } }); return L; }
const only = process.env.ONLY ? process.env.ONLY.split(',') : ['1', '6', '11', '9'];
let tot = [0, 0, 0, 0, 0];
for (let era = 0; era < 3; era++) E.levelsOf(era).forEach((L, level) => {
  if (!only.includes(String(L.map))) return;
  let cap = 0, held = 0, emb = 0, sunk = 0, all = 0, ms = 0, turns = 0;
  for (let s = S0; s < S0 + N; s++) {
    const G = E.newGame({ era, level, player: M[L.map].factions[0], generals: [], seed: s }); const pl = G.player; G.player = -1;
    const R = E.rng(s * 31 + 5), land = lands(G), home = {}; G.cells.forEach(c => { if (c.cap && c.f >= 0) home[c.f] = land[c.i]; });
    let own = G.cells.map(c => c.f), pend = []; let guard = 0; G.player = pl;
    while (G.turn < T && guard++ < 3000 && !G.over) {
      const f = G.cur, seaB = G.units.filter(u => u.emb && u.f !== f).length, t0 = Date.now();
      E.runAI(G, f, R); ms = Math.max(ms, Date.now() - t0); turns++;
      sunk += seaB - G.units.filter(u => u.emb && u.f !== f).length;
      G.log.forEach(e => { if (e.t === 'move' && e.emb && G.cells[e.path[0]].t) emb++; });
      G.cells.forEach(c => { if (c.t === 3 && c.f !== own[c.i]) { if (c.f === f) { all++; if (home[f] && land[c.i] !== home[f]) { cap++; pend.push([c.i, f, G.turn]); } } own[c.i] = c.f; } });
      pend = pend.filter(p => { if (G.cells[p[0]].f !== p[1]) return false; if (G.turn - p[2] >= 8) { held++; return false; } return true; });
      G.log.length = 0; E.endTurn(G);
    }
  }
  console.log(M[L.map].name.padEnd(30), 'binen', emb, '| batan', sunk, '| deniz aşırı alınan şehir', cap, '| 8 tur tutulan', held, '| toplam fetih', all, '| en uzun tur', ms + 'ms');
  [emb, sunk, cap, held, all].forEach((v, i) => tot[i] += v);
});
console.log('TOPLAM binen/batan/alınan/tutulan/toplam fetih:', tot.join(' / '));
