// Kural testleri: kendi birliğinden geçme, saldırı sonrası ilerleme yok, atlı takibi, kule, ticaret, general gücü
const fs = require('fs'); const assert = require('assert'); const E = require('../src/engine.js');
const M = JSON.parse(fs.readFileSync(__dirname + '/../src/maps.json', 'utf8')); E.setMaps(M);
const gens = [{ id: 'demirpence', name: 'Demir Pençe', spec: 'kilic', skill: 'kalkan', xp: 0 }];
function fresh() { const G = E.newGame({ era: 0, level: 0, player: 'sari', generals: gens, seed: 3 }); G.units = []; G.log.length = 0; return G; }
function add(G, f, type, ci) { const u = { id: G.nextId++, f, type, c: ci, hp: 100, lvl: 1, mp: E.UT[type].mv, acted: false, kills: 0, gen: 0, emb: 0 }; G.units.push(u); return u; }
function line(G) { // kendi topraklarında düz üç hücre: a - b - c
  for (const a of G.cells) { if (!a.t || a.f !== G.player || a.mt) continue;
    for (const j of a.nb) { const b = G.cells[j]; if (!b.t || b.f !== G.player || b.mt) continue;
      for (const k of b.nb) { const c = G.cells[k]; if (k === a.i || !c.t || c.f !== G.player || c.mt || a.nb.includes(k)) continue; return [a, b, c]; } } }
}
let G = fresh(); const P = G.player;
// 1) kendi birliğinin içinden geçme
let [a, b, c] = line(G);
let atli = add(G, P, 'atli', a.i); add(G, P, 'kilic', b.i);
let r = E.reach(G, atli);
assert(r[b.i] && r[b.i].pass, 'kendi birliğinin hücresi geçiş olmalı');
assert(r[c.i] && !r[c.i].pass, 'arkasındaki hücreye gidilebilmeli');
assert(E.moveUnit(G, atli, b.i) === null, 'dolu hücrede durulamaz');
assert(E.moveUnit(G, atli, c.i), 'içinden geçerek gidebilmeli');
console.log('✓ kendi birliğinin içinden geçme');
// 2) saldırı sonrası ilerleme yok + 3) atlı takibi
G = fresh(); [a, b, c] = line(G);
atli = add(G, P, 'atli', a.i); const enemyF = G.factions.findIndex((f, i) => i !== P);
let foe = add(G, enemyF, 'okcu', b.i); foe.hp = 5;
E.attack(G, atli, foe, null);
assert.strictEqual(atli.c, a.i, 'saldıran yerinde kalmalı');
assert(!G.units.includes(foe), 'düşman yok olmalı');
assert.strictEqual(atli.mp, 1, 'atlı takip hareketi kazanmalı');
const far = add(G, enemyF, 'kilic', c.i);
assert(!E.canAttack(G, atli, far), 'menzil dışına saldırı yok');
const adj = G.cells[a.i].nb.find(j => G.cells[j].t && !G.units.some(u => u.c === j));
const foe2 = add(G, enemyF, 'okcu', adj); foe2.hp = 5;
assert(E.canAttack(G, atli, foe2), 'atlı öldürdükten sonra yeniden saldırabilmeli');
E.attack(G, atli, foe2, null); assert(!G.units.includes(foe2) && !atli.acted && atli.mp >= 1, 'zincir sürmeli');
const r2 = E.reach(G, atli); assert(r2[b.i], 'takipte boşalan hücreye gidebilmeli');
let kil = add(G, P, 'kilic', G.cells.find(x => x.t && x.f === P && !G.units.some(u => u.c === x.i) && x.nb.includes(a.i)).i);
foe = G.units.find(u => u.c === c.i); foe.hp = 5;
E.attack(G, kil, foe, null); assert.strictEqual(kil.mp, 0, 'kılıçlı takip almaz');
console.log('✓ saldıran yerinde kalır, atlı takibi');
// 4) kule
G = fresh();
const land = G.cells.find(x => x.t === 1 && x.f === P);
const f = G.factions[P]; f.gold = 500; f.iron = 5;
const t = E.buildTower(G, land.i, P);
assert(t && t.build === 2, 'inşaat 2 tur');
const land2 = G.cells.find(x => x.t === 1 && x.f === P && x.i !== land.i);
assert(!E.buildTower(G, land2.i, P), 'turda bir kule');
const farm = G.cells.find(x => x.t === 2 && x.f === P); assert(!farm || !E.towerInfo(G, farm, P).ok, 'tarlaya kule olmaz');
const att = add(G, enemyF, 'kilic', land.nb.find(j => G.cells[j].t && !G.units.some(u => u.c === j)));
let pr = E.predict(G, att, t); assert.strictEqual(pr.back, 0, 'inşaat karşılık vermez');
E.attack(G, att, t, null); const hpAfter = t.hp; assert(hpAfter < 100 && hpAfter > 0, 'inşaat hasar alıp ayakta kalmalı');
assert(!E.canAttack(G, t, att), 'kule saldıramaz');
// iki tur ilerlet (oyuncu turu başlangıçları)
for (let k = 0; k < 2; k++) { do { E.endTurn(G); } while (G.cur !== P); }
assert.strictEqual(t.build, 0, '2 tur sonra kule tamam');
assert(t.hp >= hpAfter, 'hasarlı kule azalan canla başlar');
att.acted = false; pr = E.predict(G, att, t); assert(pr.back > 0, 'tamamlanan kule karşılık verir');
console.log('✓ kule');
// 5) ticaret
G = fresh(); const F = G.factions[P]; F.gold = 100; F.food = 30; F.iron = 0;
assert(E.trade(G, P, 'sellFood')); assert.strictEqual(F.food, 20); assert.strictEqual(F.gold, 112);
assert(E.trade(G, P, 'buyIron')); assert.strictEqual(F.iron, 2);
assert(E.trade(G, P, 'buyFood'));
{ const g0 = F.gold; assert(E.trade(G, P, 'sellFood'), '4. takas yapılabilir'); assert(F.gold - g0 < 12, '3 takastan sonra oran oyuncu aleyhine'); }
F.gold = 999; F.food = 999; while (E.trade(G, P, 'sellFood')) {} assert.strictEqual(F.trades, E.TRADE_MAX || 8, 'tur başına en fazla 8 takas');
console.log('✓ ticaret');
// 6) general gücü
G = fresh(); [a, b, c] = line(G);
const k1 = add(G, P, 'kilic', a.i), e1 = add(G, enemyF, 'kilic', b.i);
const base = E.predict(G, k1, e1).dmg;
E.assignGeneral(G, P, 'demirpence', k1.id);
const withGen = E.predict(G, k1, e1).dmg;
console.log('  general etkisi: hasar', base.toFixed(1), '->', withGen.toFixed(1));
assert(withGen > base * 1.2, 'general belirgin fark yaratmalı');
console.log('✓ general');
// 7) kalede asker
G = fresh(); const cas = G.cells.find(x => x.t === 4 && x.f === P);
if (cas) {
  G.factions[P].gold = 500; G.factions[P].iron = 9;
  assert(E.recruitInfo(G, cas, 'kilic').ok, 'kalede kılıçlı alınmalı');
  cas.lv = 1; assert(!E.recruitInfo(G, cas, 'atli').ok, 'düşük kalede atlı yok');
  cas.lv = 3; assert(E.recruitInfo(G, cas, 'atli').ok, '3. seviye kalede atlı');
  console.log('✓ kalede asker');
}
// 8) nakliyeden karaya saldırı
G = fresh();
const coast = G.cells.find(x => x.t && x.nb.some(j => G.cells[j].t === 0));
const seaC = coast.nb.find(j => G.cells[j].t === 0);
const boat = add(G, P, 'kilic', seaC); boat.emb = 1;
const shore = add(G, enemyF, 'okcu', coast.i);
assert(E.canAttack(G, boat, shore), 'nakliyeden karaya saldırılabilmeli');
const landK = Object.assign({}, boat, { emb: 0 });
const pe = E.predict(G, boat, shore);
console.log('  çıkarma hasarı', pe.dmg.toFixed(1));
E.attack(G, boat, shore, null); assert(boat.emb === 1, 'gemide kalmalı');
{ // gemi gemiye: her tür saldırır, saldırıya uğrayan karşılık verir; karadaki yaya gemiye saldıramaz
  const g = fresh(), s1 = g.cells.find(x => !x.t && x.nb.some(j => !g.cells[j].t)), s2 = s1.nb.find(j => !g.cells[j].t);
  for (const t of ['kilic', 'atli', 'okcu', 'ozel']) for (const foeT of ['kilic', 'kadirga']) {
    g.units = []; const x = add(g, P, t, s1.i), y = add(g, enemyF, foeT, s2); x.emb = 1; if (foeT === 'kilic') y.emb = 1;
    assert(E.canAttack(g, x, y) && E.canAttack(g, y, x), 'gemideki birlik gemiyle savaşabilmeli: ' + t + ' ' + foeT);
    assert(E.predict(g, x, y).back > 0 && E.predict(g, y, x).back > 0, 'gemiler karşılık vermeli: ' + t + ' ' + foeT);
  }
  const shoreC = g.cells.find(x => x.t && x.nb.some(j => !g.cells[j].t)), w = shoreC.nb.find(j => !g.cells[j].t); g.units = [];
  const l = add(g, P, 'kilic', shoreC.i), b = add(g, enemyF, 'kilic', w); b.emb = 1; assert(!E.canAttack(g, l, b), 'karadaki yaya gemiye saldıramaz');
}
console.log('✓ nakliyeden saldırı');
{ // baştan beri sahip olunan boş şehir sebepsiz ayaklanmaz; açlıkta ve kışkırtılınca ayaklanabilir, sonradan alınan ayaklanabilir
  const g = fresh(), c = g.cells.find(x => x.t === 3 && x.f === P); g.units = g.units.filter(u => u.c !== c.i); g.factions[P].food = 50;
  assert(E.revoltChance(g, c) === 0, 'öz şehir sebepsiz ayaklanmamalı');
  g.factions[P].food = 0; assert(E.revoltChance(g, c) > 0, 'açlıkta isyan'); g.factions[P].food = 50;
  c.inc = { f: enemyF, until: g.turn + 3 }; assert(E.revoltChance(g, c) > 0.1, 'kışkırtma'); c.inc = null;
  c.o0 = enemyF; c.capT = g.turn; assert(E.revoltChance(g, c) > 0.05, 'yeni alınan şehir');
}
console.log('✓ öz şehirde isyan');
// 9) ordu sınırı
G = fresh(); G.factions[P].gold = 9999; G.factions[P].iron = 99;
const cap = E.armyCap(G, P); let made = 0;
for (let t = 0; t < 30 && made < cap + 3; t++) { for (const c of G.cells.filter(x => x.t === 3 && x.f === P)) { G.factions[P].recruited = {}; if (E.recruit(G, c.i, 'kilic')) made++; } }
assert(E.armySize(G, P) <= cap, 'ordu sınırı aşılmamalı');
console.log('✓ ordu sınırı', cap);
// 10) kadırga uzaktan atış
G = fresh();
let shipCell = null, tgtCell = null;
for (const sc of G.cells.filter(x => x.t === 0)) {
  const t2 = G.cells.find(x => x.t && !sc.nb.includes(x.i) && sc.nb.some(j => G.cells[j].nb.includes(x.i)) );
  if (t2) { shipCell = sc; tgtCell = t2; break; }
}
const ship = add(G, P, 'kadirga', shipCell.i), archerT = add(G, enemyF, 'kilic', tgtCell.i);
assert(E.canAttack(G, ship, archerT), 'kadırga 2 hücre uzağa atabilmeli');
assert.strictEqual(E.predict(G, ship, archerT).back, 0, 'kılıçlı uzaktaki gemiye karşılık veremez');
console.log('✓ kadırga uzaktan atış');
// 11) moral: kıskaç ve çevrili
G = fresh();
const mid = G.cells.find(x => x.t && !x.mt && x.nb.length === 6 && x.nb.every(j => G.cells[j].t));
const me = add(G, P, 'kilic', mid.i);
const byDir = {}; for (const j of mid.nb) { const o = G.cells[j]; byDir[((Math.round(Math.atan2(o.y - mid.y, o.x - mid.x) / (Math.PI / 3)) % 6) + 6) % 6] = j; }
assert.strictEqual(E.morale(G, me), null, 'tek başına moral tam');
add(G, enemyF, 'kilic', byDir[0]); assert.strictEqual(E.morale(G, me), null, 'tek düşman kıskaç değil');
add(G, enemyF, 'kilic', byDir[1]); assert.strictEqual(E.morale(G, me), null, 'yan yana iki düşman kıskaç değil');
add(G, enemyF, 'okcu', byDir[3]); assert.strictEqual(E.morale(G, me), 'kiskac', 'karşılıklı iki düşman kıskaç');
const dmgK = E.predict(G, G.units.find(u => u.c === byDir[0]), me).dmg;
add(G, enemyF, 'kilic', byDir[4]); assert.strictEqual(E.morale(G, me), 'agir', 'iki kıskaç ağır');
add(G, enemyF, 'kilic', byDir[2]); add(G, enemyF, 'kilic', byDir[5]); assert.strictEqual(E.morale(G, me), 'cevrili', 'her yön düşman: çevrili');
const dmgC = E.predict(G, G.units.find(u => u.c === byDir[0]), me).dmg;
console.log('  kıskaçta alınan hasar', dmgK.toFixed(1), '· çevriliyken', dmgC.toFixed(1));
assert(dmgC > dmgK, 'çevrili birlik daha çok hasar almalı');
console.log('✓ moral');
// 12) diplomasi
G = fresh();
E.makeAlly(G, P, enemyF);
assert(E.isAlly(G, P, enemyF), 'ittifak kurulmalı');
[a, b, c] = line(G);
const mineU = add(G, P, 'kilic', a.i), allyU = add(G, enemyF, 'kilic', b.i);
assert(!E.canAttack(G, mineU, allyU), 'müttefike saldırılamaz');
assert(E.reach(G, mineU)[b.i] && E.reach(G, mineU)[b.i].pass, 'müttefik birliğinin içinden geçilir');
assert.strictEqual(E.morale(G, mineU), null, 'müttefik kıskaç yapmaz');
// ihanet: müttefikin boş şehrine girmek
const allyCity = G.cells.find(x => x.t === 3 && x.f === enemyF && !x.cap);
G.units = G.units.filter(u => u.c !== allyCity.i);
const nbC = allyCity.nb.find(j => G.cells[j].t); G.units = G.units.filter(u => u.c !== nbC);
const trait = add(G, P, 'kilic', nbC);
assert(E.moveUnit(G, trait, allyCity.i), 'müttefik şehrine girilebilmeli');
assert.strictEqual(allyCity.f, P, 'şehir alınmalı');
assert(!E.isAlly(G, P, enemyF), 'ittifak bozulmalı');
assert(G.distrust[P] > G.turn, 'ihanet eden güvenilmez olmalı');
// süre: 10 tur sonra biter
G = fresh(); E.makeAlly(G, P, enemyF); G.turn += 10; assert(E.isAlly(G, P, enemyF), '10. turda hâlâ müttefik'); G.turn += 1; assert(!E.isAlly(G, P, enemyF), '11. turda bitmeli');
// en fazla 2 müttefik
G = fresh(); const others = G.factions.map((f, i) => i).filter(i => i !== P);
E.makeAlly(G, P, others[0]); E.makeAlly(G, P, others[1]);
assert(!E.proposeDeal(G, P, others[2], { give: { gold: 50 }, get: {}, ally: true }).ok, 'üçüncü ittifak olmaz');
// şehir satın alma
G = fresh(); G.factions[P].gold = 999;
const buy = G.cells.find(x => x.t === 3 && x.f === enemyF && !x.cap);
const low = E.proposeDeal(G, P, enemyF, { give: { gold: 10 }, get: { cells: [buy.i] } });
const high = E.proposeDeal(G, P, enemyF, { give: { gold: 400 }, get: { cells: [buy.i] } });
assert(!low.ok && high.ok, 'ucuza şehir verilmez, iyi fiyata verilir');
E.applyDeal(G, P, enemyF, { give: { gold: 400 }, get: { cells: [buy.i] } });
assert.strictEqual(buy.f, P, 'şehir devredilmeli'); assert(!G.units.some(u => u.c === buy.i && u.f === enemyF), 'eski sahibin askeri çekilmeli');
const capE = G.cells.find(x => x.cap && x.f === enemyF);
assert(!E.proposeDeal(G, P, enemyF, { give: { gold: 999 }, get: { cells: [capE.i] } }).ok, 'başkent satılmaz');
console.log('✓ diplomasi');
// 13) bağlı krallık
G = fresh(); G.factions[P].gold = 2000;
const weak = enemyF;
assert(!E.annexInfo(G, P, weak).ok, 'güçlü ülke katılmaz');
G.cells.forEach(c => { if (c.f === weak && c.t === 3 && !c.cap) c.f = P; });
G.units = G.units.filter(u => u.f !== weak || G.cells[u.c].cap);
G.recentLoss = []; G.recentLoss[weak] = G.turn;
const ai = E.annexInfo(G, P, weak);
console.log('  ilhak bedeli', ai.cost, ai.why);
assert(ai.ok, 'zayıf ülke katılmalı: ' + ai.why);
const capW = G.cells.find(c => c.cap && c.f === weak);
assert(E.annex(G, P, weak), 'ilhak olmalı');
assert(capW.f === P && !G.factions[weak].alive && !G.units.some(u => u.f === weak), 'her şey oyuncuya geçmeli');
console.log('✓ bağlı krallık');
// 14) senaryo: diplomasi kapalı, zorluk
{ const g0 = E.newGame({ era: 0, level: 0, player: 'sari', generals: [], seed: 3, noDip: true, diff: 2 });
  const o = g0.factions.findIndex((f, i) => i !== g0.player);
  assert(!E.annexInfo(g0, g0.player, o).ok && !E.proposeDeal(g0, g0.player, o, { give: { gold: 1 }, get: {} }).ok && E.aiOffer(g0, () => 0) === null, 'diplomasi kapalıyken anlaşma yok');
  const g1 = E.newGame({ era: 0, level: 0, player: 'sari', generals: [], seed: 3, diff: 0 });
  assert(g1.factions[o].eco < g0.factions[o].eco && g1.factions[g1.player].gold > g0.factions[g0.player].gold, 'zorluk ekonomiyi değiştirmeli');
  const G2 = fresh(); const w2 = G2.factions.findIndex((f, i) => i !== G2.player);
  const base = E.annexInfo(G2, G2.player, w2).cost; G2.factions[G2.player].annexed = 2;
  const up = E.annexInfo(G2, G2.player, w2).cost;
  assert(Math.abs(up / base - 1.5625) < 0.06, 'iki ilhaktan sonra bedel 1.25² olmalı: ' + base + ' → ' + up);
  console.log('  ilhak bedeli', base, '→ iki ilhaktan sonra', up); }
console.log('✓ senaryo seçenekleri');
// 15) Boğaz: gemiler İstanbul'un içinden geçer; düşman garnizonu boğazı kapatır
{ const g = E.newGame({ era: 0, level: 2, player: 'siyah', generals: [], seed: 3 });
  const ist = g.cells.find(c => c.strait); assert(ist && ist.nm === 'İstanbul', 'boğaz şehri');
  const seaN = ist.nb.map(j => g.cells[j]).filter(c => c.t === 0);
  // Karadeniz tarafı ve Marmara tarafı: aralarında doğrudan deniz komşuluğu yok
  const north = seaN.find(c => c.r < ist.r), south = seaN.find(c => c.r > ist.r);
  assert(north && south && !north.nb.includes(south.i), 'boğazın iki yakası');
  g.units = g.units.filter(u => u.c !== ist.i);
  const P = g.player, ship = { id: g.nextId++, f: P, type: 'kadirga', c: north.i, hp: 100, lvl: 1, mp: 3, acted: false, kills: 0, gen: 0, emb: 0 };
  g.units.push(ship);
  let R = E.reach(g, ship); assert(R[south.i], 'gemi boşken boğazdan geçmeli'); assert(R[ist.i] && R[ist.i].pass, 'boğazda duramaz');
  assert(!E.moveUnit(g, ship, ist.i), 'boğaz şehrine gemiyle girilmez');
  const own = ist.f; g.units.push({ id: g.nextId++, f: own, type: 'kilic', c: ist.i, hp: 100, lvl: 1, mp: 1, acted: false, kills: 0, gen: 0, emb: 0 });
  R = E.reach(g, ship); assert(!R[south.i] || R[south.i].cost > 3 || !R[ist.i], 'düşman garnizonu boğazı kapatır');
  console.log('✓ boğaz'); }
// 16) geçit: Manş açık, gemi geçer; kara birliği yeşil oktan karşıya geçer ve saldırabilir
{ const g = E.newGame({ era: 1, level: 0, player: 'buz', generals: [], seed: 3 });
  const a = g.cells.find(c => c.link), b = g.cells[a.link[0]];
  const mid = g.cells.find(c => c.t === 0 && a.nb.includes(c.i) && b.nb.includes(c.i)); assert(mid, 'geçidin ortası deniz');
  g.units = g.units.filter(u => u.c !== a.i && u.c !== b.i);
  const P = g.player, u = { id: g.nextId++, f: P, type: 'kilic', c: a.i, hp: 100, lvl: 1, mp: 1, acted: false, kills: 0, gen: 0, emb: 0 };
  g.units.push(u);
  assert(E.reach(g, u)[b.i], 'kara birliği geçitten karşıya geçmeli');
  const en = g.factions.findIndex((f, i) => i !== P && i !== b.f); const e = { id: g.nextId++, f: b.f >= 0 ? b.f : en, type: 'kilic', c: b.i, hp: 100, lvl: 1, mp: 1, acted: false, kills: 0, gen: 0, emb: 0 };
  g.units.push(e); assert(E.canAttack(g, u, e), 'geçit üzerinden saldırı');
  E.setEra(0);
  console.log('✓ geçit'); }
// 17) kuleler: savunma kulesi saldırmaz, savaş kulesi yanındakine, ok kulesi 2 hücre uzağa saldırır
{ E.setEra(0); const g = fresh(); const P = g.player, en = g.factions.findIndex((f, i) => i !== P);
  const mid = g.cells.find(x => x.t && x.nb.length === 6 && x.nb.every(j => g.cells[j].t));
  const n1 = g.cells[mid.nb[0]], far = g.cells.find(x => x.t && !mid.nb.includes(x.i) && x !== mid && x.nb.some(j => mid.nb.includes(j)));
  const mk = (type, c, f) => { const u = { id: g.nextId++, f, type, c: c.i, hp: 100, lvl: 1, mp: 0, acted: false, kills: 0, gen: 0, emb: 0 }; g.units.push(u); return u; };
  const e1 = mk('kilic', n1, en), e2 = mk('kilic', far, en);
  const t1 = mk('kule', mid, P); assert(!E.canAttack(g, t1, e1), 'savunma kulesi saldırmaz');
  t1.type = 'kule2'; assert(E.canAttack(g, t1, e1) && !E.canAttack(g, t1, e2), 'savaş kulesi yalnız yanındakine');
  t1.type = 'kule3'; assert(E.canAttack(g, t1, e2), 'ok kulesi 2 hücre');
  assert(E.predict(g, t1, e2).back === 0, 'uzaktan atışa karşılık yok');
  console.log('✓ kuleler'); }
{ // son direniş, uzayan cephe, başlangıç dengesi
  const g = fresh(), c = g.cells.find(x => x.t === 3 && x.f === P), u = { f: P, c: c.i, type: 'kilic' }, own = g.cells.filter(x => x.t === 3 && x.f === P);
  const other = g.factions.findIndex((f, i) => i !== P);
  g.cells.forEach(x => { if (x.t === 3) x.f = P; }); g.nc = null; const many = E.terrainMul(g, c, u), all = g.cells.filter(x => x.t === 3).length, k = g.cells.filter(x => x.t === 4 && x.f === P).length;
  assert(!E.lastStand(g, P) && E.armyCap(g, P) === 4 + 2 * Math.min(10, all) + Math.max(0, all - 10) + k, 'uzayan cephe: 10. şehirden sonra 1');
  g.cells.forEach(x => { if (x.t === 3 && x !== c) x.f = other; }); g.nc = null;
  assert(E.lastStand(g, P) && Math.abs(E.terrainMul(g, c, u) / many - E.LAST_DEF) < 1e-9, 'son direniş savunması');
  const M = JSON.parse(require('fs').readFileSync(__dirname + '/../src/maps.json', 'utf8'));
  for (const n in E.HANDI) { const m = M.find(x => x.name === n); assert(m && Object.keys(E.HANDI[n]).every(f => m.factions.includes(f)), 'denge tablosu haritayla uyuşmalı: ' + n); }
  [0, 1, 2].forEach(era => E.levelsOf(era).forEach((L, level) => { const g = E.newGame({ era, level, player: M[L.map].factions[0], generals: [], seed: 5 }); g.factions.forEach((f, i) => assert(E.armySize(g, i) < E.armyCap(g, i), 'başlangıçta asker alınabilmeli: ' + M[L.map].name + ' ' + f.id)); }));
  console.log('✓ son direniş, uzayan cephe, denge tablosu'); }
{ // her generalin kendi yeteneği
  const sk = E.GENERALS.map(g => g.skill); assert(new Set(sk).size === 12 && sk.every(k => E.SKILLS[k]), '12 ayrı yetenek');
  const duel = (skill, side, o) => { // iki komşu kara hücresinde karşılaştırma: [yetenekli, yeteneksiz]
    o = o || {}; const g = fresh(), foeF = g.factions.findIndex((f, i) => i !== P && !E.isAlly(g, i, P)); g.units = []; g.era = o.era || 0;
    const c = g.cells.find(x => x.t === 1 && !x.mt && x.nb.filter(j => g.cells[j].t === 1 && !g.cells[j].mt).length >= 4), n = c.nb.filter(j => g.cells[j].t === 1 && !g.cells[j].mt);
    const G0 = g.factions[P].generals[0]; Object.assign(G0, { skill, spec: 'x', unit: 0, rest: 0 });
    const mk = (f, i, t) => { g.units.push({ id: 900 + g.units.length, f, type: t || 'kilic', c: i, hp: 100, lvl: 1, kills: 0, mp: 1, acted: false, moved: !!o.moved, run: o.run || 0, emb: 0, gen: 0 }); return g.units[g.units.length - 1]; };
    const me = mk(P, c.i, o.type), en = mk(foeF, n[0], o.etype), en2 = mk(foeF, n.find(j => j !== n[0] && g.cells[n[0]].nb.includes(j)) ?? n[1]);
    me.gen = G0.id; G0.unit = me.id; const f = () => side === 'atk' ? E.predict(g, me, en) : E.predict(g, en, me);
    const w = f(); G0.skill = null; const wo = f(); G0.skill = skill; return { w, wo, g, me, en, en2, G0 };
  };
  let r = duel('siper', 'def'); assert(r.w.dmg < r.wo.dmg * 0.85, 'siper'); r = duel('siper', 'def', { moved: 1 }); assert(r.w.dmg === r.wo.dmg, 'yürüyünce siper yok');
  r = duel('hucum', 'atk', { run: 2 }); assert(r.w.dmg > r.wo.dmg * 1.08, 'hücum'); r = duel('hucum', 'atk'); assert(r.w.dmg === r.wo.dmg, 'yürümeden hücum yok');
  r = duel('sizma', 'atk'); assert(r.w.back < r.wo.back * 0.6, 'sızma');
  r = duel('baraj', 'atk', { type: 'okcu' }); assert(E.splashOf(r.g, r.me, r.en).includes(r.en2), 'baraj komşuyu bulmalı'); E.attack(r.g, r.me, r.en, null); assert(r.en2.hp < 100 && r.me.hp > 0, 'baraj hasarı');
  r = duel('vurkac', 'atk'); E.attack(r.g, r.me, r.en, null); assert(r.me.acted && r.me.mp === 1 && Object.keys(E.reach(r.g, r.me)).length > 0 && !E.canAttack(r.g, r.me, r.en2), 'vur kaç');
  r = duel('zirh', 'def', { era: 2 }); const c1 = E.airDmg(r.g, r.me); r.G0.skill = null; assert(c1 <= E.airDmg(r.g, r.me) * 0.55, 'zırh hava');
  r = duel('istihbarat', 'def'); const foeF = r.en.f; r.g.factions[foeF].gold = 999; assert(!E.assnInfo(r.g, foeF, r.me.id).ok, 'suikast yapılamaz');
  const ct = r.g.cells.find(x => x.t === 3 && x.f === foeF), s1 = E.spyInfo(r.g, P, ct.i, 'incite').chance; r.G0.unit = 0; assert(s1 > E.spyInfo(r.g, P, ct.i, 'incite').chance, 'casus şansı');
  r = duel('islik', 'atk', { type: 'okcu' }); { const ally = { id: 990, f: P, type: 'kilic', c: r.g.cells[r.en.c].nb.find(j => r.g.cells[j].t === 1 && !r.g.units.some(u => u.c === j)), hp: 100, lvl: 1, kills: 0, mp: 1, acted: false, emb: 0, gen: 0 }; r.g.units.push(ally);
    E.attack(r.g, r.me, r.en, null); assert(E.marked(r.g, ally, r.en) && !E.marked(r.g, r.me, r.en), 'ıslıklı ok işareti'); const m1 = E.predict(r.g, ally, r.en).dmg; r.g.turn++; assert(m1 > E.predict(r.g, ally, r.en).dmg * 1.1, 'işaret yalnız o tur'); }
  r = duel('plevne', 'def'); assert(r.w.back === r.wo.back, 'açık arazide Plevne yok'); r.g.cells[r.me.c].t = 3; r.g.cells[r.me.c].lv = 1; { const b1 = E.predict(r.g, r.en, r.me).back; r.G0.skill = null; assert(Math.abs(b1 / E.predict(r.g, r.en, r.me).back - 2) < 0.01, 'Plevne iki kat karşılık'); }
  for (const kill of [0, 1]) for (const home of [0, 1]) {
    r = duel('plevne', 'atk'); const cell = r.g.cells[r.me.c]; if (home) { cell.t = 4; cell.f = r.me.f; } r.me.hp = 100;
    const hit = hp => { if (r.me.acted) return 0; r.me.hp = 100; r.en.hp = hp; if (!r.g.units.includes(r.en)) r.g.units.push(r.en); E.attack(r.g, r.me, r.en, null); return 1; };
    const n = hit(100) + hit(kill ? 1 : 100) + hit(1) + hit(1); assert(n === (home ? 2 + kill : 1), 'Plevne saldırı hakkı: ' + [kill, home, n]);
  }
  r = duel('seri', 'atk', { type: 'okcu' }); { const p1 = E.predict(r.g, r.me, r.en).dmg; E.attack(r.g, r.me, r.en, null); assert(!r.me.acted && E.canAttack(r.g, r.me, r.en2), 'seri ateş ikinci atış'); r.en.hp = r.me.hp = 100; assert(E.predict(r.g, r.me, r.en).dmg < p1 * 0.6, 'ikinci atış yarı güçte'); E.attack(r.g, r.me, r.en, null); assert(r.me.acted, 'üçüncü atış yok'); }
  { // özel birlikler
    const g1 = E.newGame({ era: 1, level: 0, player: 'mavi', generals: [], seed: 3 }); assert(E.UT.ozel.name === 'Makineli tüfek' && !E.UT.ozel.siege, 'yakın çağ');
    const a1 = g1.units.find(u => u.f === g1.player), c1 = g1.cells[a1.c], j1 = c1.nb.find(j => g1.cells[j].t === 1), f1 = g1.factions.findIndex((f, i) => i !== g1.player); g1.units = [a1]; a1.type = 'ozel';
    const e1 = Object.assign({}, a1, { id: 991, f: f1, c: j1, type: 'kilic', gen: 0 }); g1.units.push(e1); E.attack(g1, a1, e1, null); assert(e1.pin === 1, 'makineli durdurur'); g1.cur = (f1 + g1.factions.length - 1) % g1.factions.length; E.endTurn(g1); assert(g1.cur === f1 && e1.mp === 0 && !e1.pin, 'durdurulan yürüyemez');
    const g2 = E.newGame({ era: 2, level: 0, player: 'kirmizi', generals: [], seed: 3 }), P2 = Math.max(0, g2.player), a2 = g2.units.find(u => u.f === P2); a2.type = 'ozel'; a2.mp = 4; a2.gen = 0; const r2 = E.reach(g2, a2);
    assert(Object.keys(r2).length > 20 && Object.keys(r2).every(k => +k === a2.c || r2[k].pass || (g2.cells[k].t && (g2.cells[k].t < 3 || g2.cells[k].f === P2))), 'İHA yalnız uygun yere iner');
    const to = Object.keys(r2).map(Number).find(k => !r2[k].pass && g2.cells[k].f !== P2 && !g2.units.some(u => u.c === k)); if (to !== undefined) { const of = g2.cells[to].f; E.moveUnit(g2, a2, to); assert(g2.cells[to].f === of && a2.c === to, 'İHA toprak almaz'); }
    const g0 = fresh(), a0 = g0.units.find(u => u.f === P); assert(E.UT.ozel.name === 'Mancınık', 'orta çağ'); const ct = g0.cells.find(c => c.t === 3 && c.f >= 0 && c.f !== P && c.nb.some(j => g0.cells[j].t === 1)); g0.units = []; const at = g0.cells.find(c => c.t === 1 && c.nb.includes(ct.i));
    const m0 = { id: 1, f: P, type: 'ozel', c: at.i, hp: 100, lvl: 1, kills: 0, mp: 1, acted: false, emb: 0, gen: 0 }, d0 = { id: 2, f: ct.f, type: 'kilic', c: ct.i, hp: 100, lvl: 1, kills: 0, mp: 0, acted: false, emb: 0, gen: 0 }; g0.units = [m0, d0]; ct.lv = 5;
    const s1 = E.predict(g0, m0, d0).dmg; m0.type = 'okcu'; const s2 = E.predict(g0, m0, d0).dmg; assert(s1 > s2 * 1.2, 'mancınık surda okçudan güçlü ' + s1.toFixed(1) + ' ' + s2.toFixed(1)); console.log('  5. seviye şehre: mancınık', s1.toFixed(1), 'okçu', s2.toFixed(1)); }
  const heal = sk => { const g = E.newGame({ era: 0, level: 0, player: gens && fresh().factions[P].id, generals: [E.LEGENDS.find(l => l.id === 'selahaddin')], seed: 3 }), p = g.player, G0 = g.factions[p].generals[0]; G0.skill = sk;
    const u = g.units.find(x => x.f === p && g.cells[x.c].t === 3); u.hp = 30; u.gen = G0.id; G0.unit = u.id; g.units = [u]; g.cur = p; let n = 0; do { E.endTurn(g); } while (g.cur !== p && n++ < 20); return u.hp; };
  assert(heal('sifa') === heal(null) + 25, 'şifa kendi şehrinde de fazladan iyileştirmeli');
  console.log('✓ general yetenekleri'); }
console.log('KURAL TESTLERİ TAMAM');
