/* ===== Meydan savaşı: kurallar (ekransız) =====
   Harita birliklerinden gerçek zamanlı bir savaş kurar, sabit adımla yürütür, sonucu birlik canı olarak geri verir.
   engine.js'ten sonra yüklenir; stat, genOf, unitAt, hd... oradan gelir. G'yi değiştirmez: sonucu engine.js applyField uygular.
   Taraf 0 altta (oyuncu), taraf 1 üstte. Alan MW x MH birim. */
var MW = 100, MH = 200, MD_MEN = 30, MD_TIME = 180, MD_CONTACT = 10;
var MD_T = {
  kilic: { spd: 3.7, name: 'Mızraklı', w: 10 },
  okcu:  { spd: 4.2, name: 'Okçu', w: 10, rng: 56, ammo: 24 },
  atli:  { spd: 8.6, name: 'Atlı', w: 8 },
  ozel:  { spd: 2.2, name: 'Mancınık', w: 3 }
};
/* yakın dövüş çarpanı: vuran → vurulan */
var MD_VS = { kilic: { atli: 1.6 }, atli: { okcu: 1.4, kilic: 0.85, ozel: 1.7 }, okcu: { kilic: 0.5, atli: 0.4, okcu: 0.6 }, ozel: { kilic: 0.3, okcu: 0.4, atli: 0.3 } };
MD_VS.kilic.ozel = 1.7;
var MD_ARROW = { kilic: 1.3, atli: 2.6, okcu: 1, ozel: 0.6 };
var MD_K = 0.33, MD_KA = 0.36, MD_MOR = 185, MD_HOLD = 0.93; // MD_HOLD: mevzisini koruyan savunmacının aldığı hasar

function mdAlive(r) { return r.st !== 'gone' && r.men > 0; }
function mdUp(r) { return mdAlive(r) && r.st !== 'rout'; }
function mdDist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function mdHeight(S, x, y) { var h = S.hill, dx = (x - h.x) / h.rx, dy = (y - h.y) / h.ry; return h.h * Math.exp(-(dx * dx + dy * dy)); }

/* a saldıran, d savunan harita birliği */
function mdCreate(G, a, d, R) {
  var P = G.player, sides = fieldSides(G, a, d), S = { t: 0, regs: [], arrows: [], ev: [], over: null, R: R || Math.random, att: a.f === P ? 0 : 1 };
  S.hill = { x: 28 + 44 * S.R(), y: 92 + 16 * S.R(), rx: 24, ry: 20, h: 1 };
  S.lim = MD_TIME; if (G.cells[d.c].t > 2) kuSetup(S, G.cells[d.c]);
  [a.f === P ? sides.a : sides.d, a.f === P ? sides.d : sides.a].forEach(function (us, side) {
    var ord = { kilic: 1, okcu: 1.5, ozel: 2, atli: 3 }, line = [];
    us.slice().sort(function (x, y) { return ord[x.type] - ord[y.type]; }).forEach(function (u, i) { i % 2 ? line.push(u) : line.unshift(u); });
    line.forEach(function (u, i) {
      var g = genOf(G, u), f = Object.assign({}, u, { hp: 100 }), att = side === S.att, T = MD_T[u.type], back = (u.type === 'okcu' || u.type === 'ozel') && us.length > 1 ? 11 : 0;
      var men = Math.max(2, u.hp / 100 * MD_MEN), sk = g ? g.skill : '';
      S.regs.push({ id: u.id, side: side, type: u.type, x: MW / 2 + (i - (line.length - 1) / 2) * 23, y: side ? 48 - back : 152 + back, face: side ? Math.PI / 2 : -Math.PI / 2,
        men: men, men0: men, hp0: u.hp, A: stat(G, f, 'atk', null, null, att) * (0.89 + 0.22 * S.R()), D: stat(G, f, 'def', null, null, false), gen: g ? { id: g.id, name: g.name } : null, sk: sk,
        spd: T.spd * (sk === 'akinci' || sk === 'bozkir' ? 1.25 : 1), rng: T.rng ? T.rng * (sk === 'isabet' ? 1.25 : 1) : 0, ammo: T.ammo || 0,
        mor: Math.min(100, 72 + (g ? 16 : 0) + 6 * (u.lvl - 1) + 6 * (moraleInfo(G, u).lvl || 0)), st: 'idle', way: [], tgt: 0, foe: 0, mom: 0, brk: 0, vol: 1 + S.R() * 2, think: S.R(), by: 0, mark: 0, pusu: att && sk === 'pusu' ? 7 : 0, pn: 0, sx: 0, sy: 0, main: u.id === a.id || u.id === d.id });
    });
  });
  S.regs.forEach(function (r) { if (S.wall) kuPlace(S, r); r.sx = r.x; r.sy = r.y; });
  return S;
}
/* mevzi: savunan taraf başlangıç hattında durdukça avantajlıdır */
/* menzil: sur üstünden daha uzağa */
function mdRng(S, r) { return r.rng * (kuOnWall(S, r) ? 1.2 : 1); }
function mdDug(S, r) { return !S.wall && r.side !== S.att && !r.moving && Math.hypot(r.x - r.sx, r.y - r.sy) < 14; }
function mdGet(S, id) { for (var i = 0; i < S.regs.length; i++) if (S.regs[i].id === id) return S.regs[i]; return null; }
/* emir: yol noktaları ve/veya hedef birlik */
function mdOrder(S, r, way, tgt) {
  if (!mdUp(r)) return false;
  if (r.foe && !(tgt && tgt === r.foe)) { r.brk = S.t + 4; r.foe = 0; }
  r.way = way || []; r.tgt = tgt || 0; r.st = r.way.length || r.tgt ? 'move' : 'idle'; r.hold = false; r.act = ''; r.climb = 0;
  return true;
}
function mdHurt(S, r, n, by, morK) {
  if (r.sk === 'kalkan') n *= 0.75;
  if (mdDug(S, r)) n *= MD_HOLD;
  if (r.pusu > 0 && r.foe) return;
  n = Math.min(n, r.men); r.men -= n; r.hitT = S.t; if (by) r.by = by.id;
  if (r.sk !== 'sarsilmaz') r.mor -= n / r.men0 * MD_MOR * (morK || 1);
  // general yarası: düşen her askerde küçük bir ihtimal
  if (r.gen && !r.hurt && S.R() < n * 0.011) {
    r.hurt = true; r.A /= 1.2; r.D /= 1.2; if (r.sk !== 'sarsilmaz') r.mor -= 22;
    S.regs.forEach(function (o) { if (o !== r && o.side === r.side && mdUp(o) && o.sk !== 'sarsilmaz') o.mor -= 8; });
    S.ev.push({ t: 'gen', r: r });
  }
  if (r.men < 0.8) {
    r.men = 0; r.st = 'gone'; S.ev.push({ t: 'dead', r: r }); mdPanic(S, r);
    if (by && by.sk === 'bozkir') by.men = Math.min(by.men0, by.men + 6);
  }
}
function mdPanic(S, r) {
  S.regs.forEach(function (o) { if (o !== r && o.side === r.side && mdUp(o) && o.sk !== 'sarsilmaz') o.mor -= (mdDist(o, r) < 38 ? 13 : 5) * (o.gen && !o.hurt ? 0.5 : 1); });
}
/* vuranın yönü: 0 önden, 1 yandan, 2 arkadan */
function mdFlank(r, by) { var c = Math.cos(Math.atan2(by.y - r.y, by.x - r.x) - r.face); return c > 0.45 ? 0 : c > -0.45 ? 1 : 2; }
var MD_FL = [1, 1.4, 1.75];
function mdRatio(a, d) { return Math.pow(a.A / Math.max(1, d.D), 0.8); }
function mdHill(S, a, d) { return 1 + 0.28 * (mdHeight(S, a.x, a.y) - mdHeight(S, d.x, d.y)); }
function mdTurn(r, to, rate) { var d = Math.atan2(Math.sin(to - r.face), Math.cos(to - r.face)); r.face += Math.abs(d) < rate ? d : rate * (d > 0 ? 1 : -1); }

/* düşman komutanı: basit ama birlik türünü bilir */
function mdThink(S, r) {
  if (S.wall) { kuThink(S, r); return; }
  var foes = S.regs.filter(function (o) { return o.side !== r.side && mdUp(o); }); if (!foes.length) return;
  var near = foes.slice().sort(function (a, b) { return mdDist(a, r) - mdDist(b, r); })[0], dn = mdDist(near, r);
  var att = S.att === r.side, shot = S.regs.some(function (o) { return o.side === r.side && (o.foe || o.men < o.men0 * 0.93); }), go = att || S.t > 45 || shot;
  if (r.foe) return;
  if (r.type === 'okcu') {
    var threat = foes.filter(function (o) { return o.type !== 'okcu' && mdDist(o, r) < 20; })[0];
    var edge = r.side ? r.y : MH - r.y;
    if (threat && edge > 16 && threat.type === 'kilic') { mdOrder(S, r, [{ x: r.x + (r.x - threat.x) * 0.3, y: r.side ? Math.max(12, r.y - 18) : Math.min(MH - 12, r.y + 18) }], 0); return; }
    if (r.ammo > 0) {
      var t = foes.filter(function (o) { return mdDist(o, r) < r.rng; }).sort(function (a, b) { return MD_ARROW[b.type] - MD_ARROW[a.type] || mdDist(a, r) - mdDist(b, r); })[0];
      if (t) { if (r.tgt !== t.id) mdOrder(S, r, [], t.id); } else if (go) mdOrder(S, r, [], near.id);
    } else if (go) mdOrder(S, r, [], near.id);
    return;
  }
  if (r.type === 'atli') {
    var prey = foes.filter(function (o) { return o.type === 'okcu'; })[0] || foes.filter(function (o) { return o.foe; })[0] || foes.filter(function (o) { return o.type === 'atli'; })[0];
    // savunurken: okçularımıza yönelen atlıyı karşıla, düşman yaklaşınca bekleme
    var mine = S.regs.filter(function (o) { return o.side === r.side && mdUp(o); });
    if (!att) {
      var raid = foes.filter(function (o) { return o.type === 'atli' && mine.some(function (m) { return m.type === 'okcu' && (o.tgt === m.id || o.foe === m.id); }); })[0];
      if (raid) prey = raid;
      if (foes.some(function (o) { return mine.some(function (m) { return mdDist(o, m) < 60; }); })) go = true;
    }
    if (!go && dn > 34) return;
    if (!prey) { if (S.t > 30 || dn < 26) prey = near; else return; }
    if (r.tgt === prey.id) return;
    // mızraklıların önünden değil, kanattan dolan
    var sx = r.x < MW / 2 ? 7 : MW - 7, way = Math.abs(prey.x - sx) > 14 && mdDist(prey, r) > 34 ? [{ x: sx, y: (r.y + prey.y) / 2 }, { x: sx, y: prey.y + (r.side ? 6 : -6) }] : [];
    mdOrder(S, r, way, prey.id); return;
  }
  if (!go && dn > 40) return;
  var cav = foes.filter(function (o) { return o.type === 'atli' && mdDist(o, r) < 30; })[0], tg = cav || near;
  if (r.tgt !== tg.id) mdOrder(S, r, [], tg.id);
}
function mdStep(S, dt) {
  if (S.over) return;
  S.t += dt; S.n = (S.n || 0) + 1; var i, regs = S.n % 2 ? S.regs : S.regs.slice().reverse(); // sıra değişir ki ilk vuran hep aynı taraf olmasın
  regs.forEach(function (r) {
    if (!mdAlive(r)) return;
    if (r.st === 'rout') { // kendi kenarına kaçar
      var ey = r.side ? -8 : MH + 8; mdTurn(r, r.side ? -Math.PI / 2 : Math.PI / 2, 5 * dt); r.y += (r.side ? -1 : 1) * r.spd * 1.25 * dt; r.moving = true;
      if (r.side ? r.y < ey : r.y > ey) { r.st = 'gone'; r.fled = true; } return;
    }
    if (r.side === 1 || S.auto) { r.think -= dt; if (r.think <= 0) { r.think = 0.6 + S.R() * 0.4; mdThink(S, r); } }
    // temas
    var free = S.t < r.brk, foe = r.foe ? mdGet(S, r.foe) : null;
    if (foe && (!mdAlive(foe) || mdDist(foe, r) > MD_CONTACT + 2.5 || kuSep(S, r, foe))) { foe = null; r.foe = 0; }
    if (!foe && !free) {
      var best = null;
      regs.forEach(function (o) { if (o.side !== r.side && mdAlive(o) && mdDist(o, r) < MD_CONTACT && !kuSep(S, r, o) && (o.st !== 'rout' || r.tgt === o.id) && (!best || o.id === r.tgt || (best.id !== r.tgt && mdDist(o, r) < mdDist(best, r)))) best = o; });
      if (best) {
        foe = best; r.foe = best.id; if (!r.climb) r.way = [];
        if (r.type === 'atli' && r.mom > 1.2 && mdAlive(best)) { // hücum çarpması
          var fl = mdFlank(best, r), m = r.mom / 3, mk = r.men / MD_MEN; // zayıf düşmüş atlı zayıf çarpar
          if (best.type === 'kilic' && !fl && best.st !== 'rout') { mdHurt(S, r, 4.5 * m * (best.men / MD_MEN) * mdRatio(best, r), best, 1.4); S.ev.push({ t: 'stop', r: r }); }
          else { mdHurt(S, best, 3.4 * m * mk * mdRatio(r, best) * (MD_VS.atli[best.type] || 1) * MD_FL[fl], r); if (best.sk !== 'sarsilmaz') best.mor -= 9 * m * mk * MD_FL[fl]; S.ev.push({ t: 'charge', r: r }); }
        }
        r.mom = 0;
      }
    }
    // yürüyüş
    var tgt = r.tgt ? mdGet(S, r.tgt) : null; if (tgt && !mdAlive(tgt)) { tgt = null; r.tgt = 0; }
    var dest = r.way[0] || null, shootAt = null;
    if (r.rng && r.ammo > 0 && !foe && !dest) {
      if (tgt && mdDist(tgt, r) <= mdRng(S, r)) shootAt = tgt;
      else if (!tgt) { regs.forEach(function (o) { if (o.side !== r.side && mdUp(o) && mdDist(o, r) <= mdRng(S, r) && (!shootAt || mdDist(o, r) < mdDist(shootAt, r))) shootAt = o; }); }
    }
    if (!dest && tgt && !foe && !shootAt) dest = tgt;
    var goal = dest; if (S.wall) { if (dest && !foe) dest = kuDest(S, r, dest); else if (!foe || !r.climb) r.act = ''; }
    r.moving = false; r.vx = r.vy = 0;
    if (dest && (!foe || free)) {
      var dx = dest.x - r.x, dy = dest.y - r.y, L = Math.hypot(dx, dy);
      if (r.way[0] && L < 1.6 && (dest === goal || !dest.pass)) { if (dest === goal || kuQ(S, goal.y) * kuQ(S, r.y) > 0) r.way.shift(); }
      else if (L > 0.1) {
        var want = Math.atan2(dy, dx); mdTurn(r, want, (r.type === 'atli' ? 3.4 : 2.6) * dt);
        var slope = mdHeight(S, r.x + dx / L * 3, r.y + dy / L * 3) - mdHeight(S, r.x, r.y);
        var v = r.spd * (1 - Math.max(-0.12, Math.min(0.35, slope * 2))) * (Math.cos(want - r.face) > 0.2 ? 1 : 0.45) * (r.type === 'atli' && r.mom > 1.2 ? 1.25 : 1);
        r.vx = dx / L * v; r.vy = dy / L * v; r.x += r.vx * dt; r.y += r.vy * dt; r.moving = true;
      }
    } else if (!foe && !goal && r.st === 'move' && !shootAt) r.st = 'idle';
    r.mom = r.moving ? Math.min(3, r.mom + dt) : 0;
    r.x = Math.max(5, Math.min(MW - 5, r.x)); r.y = Math.max(5, Math.min(MH - 5, r.y)); if (S.wall) kuClamp(S, r);
    if (!r.moving) {
      var look = foe || shootAt;
      if (!look) regs.forEach(function (o) { if (o.side !== r.side && mdUp(o) && mdDist(o, r) < 45 && (!look || mdDist(o, r) < mdDist(look, r))) look = o; });
      if (look) mdTurn(r, Math.atan2(look.y - r.y, look.x - r.x), (foe ? 0.55 : 1.4) * dt);
    }
    r.shoot = shootAt ? shootAt.id : 0;
    // yakın dövüş
    if (foe && !free) {
      if (r.pusu > 0) r.pusu -= dt;
      var f2 = mdFlank(foe, r), rt = foe.st === 'rout' ? 1.7 : 1;
      var dps = MD_K * Math.sqrt(r.men / MD_MEN) * mdRatio(r, foe) * ((MD_VS[r.type] || {})[foe.type] || 1) * MD_FL[f2] * mdHill(S, r, foe) * rt * (0.65 + 0.35 * Math.max(0, r.mor) / 100) * (r.sk === 'seri' ? 1.2 : 1) * (S.wall ? kuMelee(S, r, foe) : 1) * (foe.mark > S.t && foe.markBy !== r.id ? 1.2 : 1);
      if (r.sk === 'isabet') dps *= 1.05;
      mdHurt(S, foe, dps * dt, r);
      if (f2 && foe.sk !== 'sarsilmaz') foe.mor -= (f2 === 2 ? 3.4 : 2) * dt;
      if (r.sk === 'islik') { foe.mark = S.t + 3; foe.markBy = r.id; }
    }
    // ok
    if (shootAt) {
      r.vol -= dt * (r.sk === 'seri' ? 1.5 : 1);
      if (r.vol <= 0) {
        r.vol = 3; r.ammo--;
        var fly = 0.5 + mdDist(shootAt, r) / 60;
        S.arrows.push({ a: r.id, d: shootAt.id, x: r.x, y: r.y, x2: shootAt.x + (shootAt.vx || 0) * fly, y2: shootAt.y + (shootAt.vy || 0) * fly, t: 0, T: fly, n: MD_KA * 3 * Math.sqrt(r.men / MD_MEN) * mdRatio(r, shootAt) * MD_ARROW[shootAt.type] * mdHill(S, r, shootAt) * (S.wall ? kuArrow(S, r, shootAt) : 1) * (shootAt.mark > S.t && shootAt.markBy !== r.id ? 1.2 : 1) });
        S.ev.push({ t: 'arrow', r: r });
      }
    }
    if (r.sk === 'sifa') r.men = Math.min(r.men0, r.men + 0.06 * dt);
    if (r.sk !== 'sarsilmaz' && !foe && !(S.wall && S.t - r.hitT < 3)) r.mor = Math.min(100, r.mor + 1.4 * dt);
    if (r.sk !== 'sarsilmaz') regs.forEach(function (o) {
      if (o === r || !mdUp(o) || o.hurt) return;
      if (o.side !== r.side && o.sk === 'korku' && mdDist(o, r) < 28) r.mor -= 1.3 * dt;
      if (o.side === r.side && o.gen && mdDist(o, r) < 30) r.mor = Math.min(100, r.mor + 0.7 * dt);
    });
  });
  for (i = S.arrows.length - 1; i >= 0; i--) {
    var w = S.arrows[i]; w.t += dt; if (w.t < w.T) continue; S.arrows.splice(i, 1); if (w.rock) { kuRock(S, w); continue; }
    var ar = mdGet(S, w.a), de = mdGet(S, w.d); if (!de || !mdAlive(de)) continue;
    var miss = Math.hypot(de.x - w.x2, de.y - w.y2); // ok, hedefin gideceği yere atılır; yön değiştiren ya da duran hedefi ıskalar
    mdHurt(S, de, w.n * (miss < 4 ? 1 : miss < 9 ? 0.55 : 0.2), ar, 0.8);
    if (ar && ar.sk === 'islik') { de.mark = S.t + 6; de.markBy = ar.id; }
  }
  // birlikler üst üste binmesin
  regs.forEach(function (a, ai) { if (!mdUp(a)) return; regs.forEach(function (b, bi) {
    if (bi <= ai || !mdUp(b)) return; var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 0.1, min = a.side === b.side ? 9 : 8.2; if (L >= min) return;
    var p = (min - L) * (a.side === b.side ? 0.08 : 0.3); a.x -= dx / L * p; a.y -= dy / L * p; b.x += dx / L * p; b.y += dy / L * p;
  }); });
  if (S.wall) { regs.forEach(function (r) { if (mdUp(r)) kuClamp(S, r); }); kuStep(S, dt); if (S.over) return; }
  // bozgun
  regs.forEach(function (r) { if (mdUp(r) && r.mor <= 0) { r.st = 'rout'; r.foe = 0; r.tgt = 0; r.way = []; S.ev.push({ t: 'rout', r: r }); mdPanic(S, r); } });
  var up = [0, 0]; regs.forEach(function (r) { if (mdUp(r)) up[r.side]++; });
  if (!up[0] || !up[1]) S.over = { win: up[0] ? 0 : 1, why: 'rout' };
  else if (S.t >= S.lim) S.over = { win: 1 - S.att, why: 'time' };
}
/* oyuncu çekilir: çarpışan birlikler sırtını dönerken kayıp verir */
function mdRetreat(S) { S.regs.forEach(function (r) { if (r.side === 0 && mdUp(r) && r.foe) mdHurt(S, r, r.men * 0.12, mdGet(S, r.foe)); }); S.over = { win: 1, why: 'retreat' }; }
/* harita için sonuç: kalan asker oranı → can; 2 askerden az kalan birlik dağılır */
function mdResult(S) {
  return { win: S.over ? S.over.win : 1, why: S.over ? S.over.why : 'retreat', siege: !!S.wall, units: S.regs.map(function (r) {
    var hp = Math.round(r.hp0 * r.men / r.men0); if (r.men < 1.5) hp = 0;
    return { id: r.id, side: r.side, type: r.type, hp0: r.hp0, hp: hp, by: r.by, hurt: !!r.hurt && hp > 0, fled: r.st === 'rout' || !!r.fled };
  }) };
}
if (typeof module !== 'undefined') module.exports.MD = { create: mdCreate, step: mdStep, order: mdOrder, result: mdResult, retreat: mdRetreat };
