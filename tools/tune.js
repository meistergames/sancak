// Başlangıç dengesini (engine.js HANDI) bot oyunlarıyla ayarlar. kullanım: node tools/tune.js harita,harita çıktı.json [tur sayısı]
const fs = require('fs'); const { run, E, M } = require('../tests/balance.js');
const maps = process.argv[2].split(',').map(Number), out = process.argv[3], IT = +(process.argv[4] || 8), res = {};
for (let era = 0; era < 3; era++) E.levelsOf(era).forEach((L, level) => {
  if (!maps.includes(L.map)) return;
  const m = M[L.map], n = m.factions.length, S = L.map === 5 || L.map === 9 ? 5 : L.map === 12 ? 6 : 8; let h = m.factions.map(f => E.handi(m, f)), best = null;
  for (let it = 0; it < IT; it++) {
    E.HANDI[m.name] = Object.fromEntries(m.factions.map((f, i) => [f, Math.round(h[i] * 2) / 2]));
    const r = run(era, level, m, Array.from({ length: S }, (_, i) => (+process.env.SEED || 1000) + it * 50 + i));
    const cost = r.dead.reduce((a, d) => a + d * d, 0) / n + r.top;
    if (!best || cost < best.cost) best = { cost, h: Object.assign({}, E.HANDI[m.name]), r };
    const fair = r.all * 0.95 / n, step = 1.1 * Math.pow(0.86, it);
    h = h.map((v, i) => Math.max(-4, Math.min(8, v + Math.max(-1.6, Math.min(1.6, step * Math.log2((fair + 0.6) / (r.avg[i] + 0.6)))))));
    console.log(m.name, it, 'maliyet', cost.toFixed(2), 'yıkılan', r.dead.filter(d => d >= 0.7).length + '/' + n, 'en büyük %' + Math.round(r.top * 100));
  }
  res[m.name] = best.h; fs.writeFileSync(out, JSON.stringify(res)); 
});
