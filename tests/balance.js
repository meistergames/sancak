// Ülke dengesi: her haritada botlar T tur oynar; ortalama son şehir sayısı, yıkılma oranı ve en büyüğün payı.
// kullanım: node tests/balance.js [oyun sayısı] [ilk tohum] ; ONLY=5,12 yalnız o haritalar ; V=1 başlangıç bilgisi
const fs = require('fs'); const E = require('../src/engine.js');
const M = JSON.parse(fs.readFileSync(__dirname + '/../src/maps.json', 'utf8')); E.setMaps(M);
const S = +(process.argv[2] || 6), S0 = +(process.argv[3] || 1), T = +(process.env.T || 40), only = process.env.ONLY ? process.env.ONLY.split(',') : null;
function run(era, level, m, seeds) {
  const n = m.factions.length, sum = Array(n).fill(0), dead = Array(n).fill(0); let top = 0, tot = 0, neu = 0;
  for (const s of seeds) {
    // oyuncu yok: herkes bot; açılışı her oyunda başka ülke yapar
    const G = E.newGame({ era, level, player: null, generals: [], seed: s }), R = E.rng(s * 17 + 3); G.cur = s % n; let g = 0;
    while (G.turn < T && g++ < 3000 && G.factions.filter(f => f.alive).length > 1) { E.runAI(G, G.cur, R); G.log.length = 0; E.endTurn(G); }
    const c = Array(n).fill(0); let all = 0; G.cells.forEach(x => { if (x.t === 3) { all++; if (x.f >= 0) c[x.f]++; else neu++; } });
    c.forEach((v, i) => { sum[i] += v; if (!v) dead[i]++; }); top += Math.max(...c) / all; tot = all;
  }
  return { avg: sum.map(v => v / seeds.length), dead: dead.map(v => v / seeds.length), top: top / seeds.length, all: tot };
}
module.exports = { run, E, M };
if (require.main === module) {
  let bad = 0, cnt = 0, tops = 0, k = 0;
  for (let era = 0; era < 3; era++) E.levelsOf(era).forEach((L, level) => {
    if (only && !only.includes(String(L.map))) return;
    const m = M[L.map], t0 = Date.now(), r = run(era, level, m, Array.from({ length: S }, (_, i) => S0 + i));
    if (process.env.V) { const G = E.newGame({ era, level, player: null, generals: [], seed: 1 }); console.log('  ' + m.factions.map((f, i) => { const own = G.cells.filter(c => c.f === i), inc = E.income(G, i); return f + ' ş' + own.filter(c => c.t === 3).length + ' k' + own.filter(c => c.t === 4).length + ' tarla' + own.filter(c => c.t === 2).length + ' arazi' + own.length + ' gıda' + (inc.food - inc.up) + ' altın' + Math.round(inc.g); }).join(' | ')); }
    bad += r.dead.filter(d => d >= 0.7).length; cnt += m.factions.length; tops += r.top; k++;
    console.log(m.name.padEnd(30), 'en büyük %' + Math.round(r.top * 100), '|', m.factions.map((f, i) => f + ' ' + r.avg[i].toFixed(1) + (r.dead[i] ? ' ☠%' + Math.round(r.dead[i] * 100) : '')).join(', '), ((Date.now() - t0) / 1000 / S).toFixed(1) + 'sn/oyun');
  });
  console.log('ÖZET: çoğu oyunda (>=%70) yıkılan ülke ' + bad + '/' + cnt + ', en büyük ülkenin ortalama payı %' + Math.round(tops / k * 100));
}
