/* ===== Kuşatma savaşı: kurallar (ekransız), meydan.js'in üstüne kurulur =====
   Şehir ya da kaleye saldırılınca S.wall kurulur. Sur, savunan tarafın önünde boydan boya uzanır.
   q: sura uzaklık; dışarısı artı, içerisi eksi. Sur üstündeki birlikler q = -1'dedir.
   İçeri giriş: kapıyı kırmak (yaya), merdiven (yaya), mancınıkla gedik. Atlı ve okçu ancak açık yerden girer.
   Kazanma: savunanlar bozulur ya da kale sancağının yanında bir süre rakipsiz durulur. Süre biterse savunan kazanır. */
var KU_TIME = 240, KU_FLAG = 7, KU_REACH = 112;
function kuQ(S, y) { return (y - S.wall.y) * S.wall.o; }
function kuY(S, q) { return S.wall.y + q * S.wall.o; }
function kuDef(S, r) { return r.side !== S.att; }
function kuSetup(S, cell) {
  var side = 1 - S.att, lv = cell.t === 4 ? cell.lv + 2 : cell.lv;
  var W = S.wall = { side: side, o: side ? 1 : -1, y: side ? 62 : 138, lv: lv, castle: cell.t === 4, gate: { x: MW / 2, hp: 18 + 8 * lv }, whp: 52 + 15 * lv, bx: 0, brk: null, ver: 0 };
  W.gate.max = W.gate.hp; W.wmax = W.whp; W.flag = { x: MW / 2, y: side ? 22 : 178, t: 0 };
  S.lim = KU_TIME; S.hill.h = 0;
}
function kuPlace(S, r) { if (kuDef(S, r)) { r.y = kuY(S, r.type === 'atli' ? -24 : -1); r.in = true; } else r.in = false; }
function kuOnWall(S, r) { if (!S.wall || !kuDef(S, r) || r.type === 'atli' || !r.in) return false; return kuQ(S, r.y) > -4; }
/* geçilebilir yerlerin x'leri; içeridekiler (ve savunanlar) kapıyı kendileri açar */
function kuOpens(S, r) {
  var W = S.wall, L = []; if (W.gate.hp <= 0 || (r && (r.in || kuDef(S, r)))) L.push(W.gate.x); if (W.brk) L.push(W.brk.x); return L;
}
function kuNearOpen(S, r) { var L = kuOpens(S, r), b = null; L.forEach(function (x) { if (b === null || Math.abs(x - r.x) < Math.abs(b - r.x)) b = x; }); return b; }
/* aralarında aşılmamış sur var mı */
function kuSep(S, a, b) {
  var W = S.wall; if (!W || !!a.in === !!b.in || a.climb > 0 || b.climb > 0) return false;
  var ok = function (x) { return Math.abs(a.x - x) < 11 && Math.abs(b.x - x) < 11; };
  return !((W.gate.hp <= 0 && ok(W.gate.x)) || (W.brk && ok(W.brk.x)));
}
/* yürünecek ara nokta; null: burada durup iş yapar (kapı, merdiven) ya da daha ileri gidemez */
function kuDest(S, r, dest) {
  var W = S.wall, dq = kuQ(S, dest.y), into = !r.in && dq < 6, out = r.in && dq > 0; r.act = '';
  if (!into && !out) {
    if (r.in && dq > -6) return { x: dest.x, y: kuY(S, kuDef(S, r) && r.type !== 'atli' ? -1 : -7) };
    return dest;
  }
  if (out && r.type === 'okcu' && !r.way.length) return null; // surdaki okçu hedef peşinde kapıdan çıkmaz
  var op = kuNearOpen(S, r);
  if (op !== null) {
    var s = r.in ? -1 : 1, q = kuQ(S, r.y);
    if (Math.abs(r.x - op) > 4) { if (Math.abs(q) < 9 && !kuOnWall(S, r)) return { x: op, y: kuY(S, s * 9) }; return { x: op, y: kuY(S, s * 10) }; }
    return { x: op, y: kuY(S, -s * 13), pass: true };
  }
  if (r.type !== 'kilic') { var stop = { x: dest.x, y: kuY(S, r.type === 'atli' ? 22 : 34) }; return Math.hypot(stop.x - r.x, stop.y - r.y) < 2 ? null : stop; }
  var p = { x: Math.abs(dest.x - W.gate.x) < 10 ? W.gate.x : dest.x, y: kuY(S, 6) };
  if (Math.hypot(p.x - r.x, p.y - r.y) > 1.8) return p;
  r.act = p.x === W.gate.x ? 'gate' : 'climb';
  return null;
}
function kuClamp(S, r) {
  var q = kuQ(S, r.y), L = kuOpens(S, r), lane = L.some(function (x) { return Math.abs(r.x - x) < 6.5; });
  if (lane) { if (r.in && q > 3) r.in = false; else if (!r.in && q < -3) r.in = true; if (Math.abs(q) < 14) return; }
  if (r.in) { if (q > -1) r.y = kuY(S, -1); if (!(kuDef(S, r) && r.type !== 'atli') && q > -6) r.y = kuY(S, -6); }
  else if (q < 6) r.y = kuY(S, 6);
}
/* kapı, merdiven, taş, mancınık, sancak */
function kuStep(S, dt) {
  var W = S.wall, regs = S.regs, i;
  regs.forEach(function (r) {
    if (!mdUp(r)) return;
    var kus = r.sk === 'kusatma' || r.sk === 'feth' ? 1.4 : 1;
    if (r.act === 'gate' && !r.foe && W.gate.hp > 0) {
      W.gate.hp -= dt * Math.sqrt(r.men / MD_MEN) * kus; r.ram = true;
      if (W.gate.hp <= 0) { W.gate.hp = 0; W.ver++; r.act = ''; S.ev.push({ t: 'gate', r: r }); }
    } else r.ram = false;
    if (r.act === 'climb') {
      r.climb = (r.climb || 0.001) + dt / (7 + 1.8 * W.lv) * kus * (r.foe ? 0.42 : 1);
      if (r.climb >= 1) { r.climb = 0; r.act = ''; r.in = true; r.y = kuY(S, -7); S.ev.push({ t: 'over', r: r }); }
    } else r.climb = 0;
    // surdan taş: dibindekilere
    if (kuOnWall(S, r) && !r.foe) {
      var t = null; regs.forEach(function (o) { if (o.side !== r.side && mdUp(o) && !o.in && kuQ(S, o.y) < 10 && Math.abs(o.x - r.x) < 17 && (!t || Math.abs(o.x - r.x) < Math.abs(t.x - r.x))) t = o; });
      if (t) { mdHurt(S, t, (0.15 + 0.02 * W.lv) * Math.sqrt(r.men / MD_MEN) * (r.sk === 'plevne' ? 1.8 : 1) * dt, r, 0.8); r.st1 = (r.st1 || 0) - dt; if (r.st1 <= 0) { r.st1 = 1.1; S.ev.push({ t: 'stone', r: r, x: t.x, y: t.y }); } }
    }
    // mancınık
    if (r.type === 'ozel' && !r.foe && !r.moving) {
      r.vol -= dt; if (r.vol > 0) return;
      var x2, y2, d = 0;
      if (!kuDef(S, r) && !W.brk && Math.abs(kuQ(S, r.y)) < KU_REACH) { if (!W.bx) W.bx = r.x < MW / 2 ? Math.min(28, Math.max(16, r.x)) : Math.max(72, Math.min(84, r.x)); x2 = W.bx; y2 = W.y; }
      else { var f = regs.filter(function (o) { return o.side !== r.side && mdUp(o) && mdDist(o, r) < KU_REACH; }).sort(function (a, b) { return mdDist(a, r) - mdDist(b, r); })[0]; if (!f) return; d = f.id; x2 = f.x; y2 = f.y; }
      r.vol = 5; S.arrows.push({ rock: 1, a: r.id, d: d, x: r.x, y: r.y, x2: x2, y2: y2, t: 0, T: 1.4, n: 2.4 * Math.sqrt(r.men / MD_MEN) }); S.ev.push({ t: 'rock', r: r });
    }
  });
  // sancak
  var held = regs.some(function (r) { return !kuDef(S, r) && mdUp(r) && r.in && mdDist(r, W.flag) < 11; }) && !regs.some(function (r) { return kuDef(S, r) && mdUp(r) && mdDist(r, W.flag) < 14; });
  W.flag.t = held ? W.flag.t + dt : Math.max(0, W.flag.t - dt * 0.5);
  if (W.flag.t >= KU_FLAG) S.over = { win: S.att, why: 'flag' };
  else if (!W.brk && W.gate.hp > 0 && !regs.some(function (r) { return !kuDef(S, r) && mdUp(r) && (r.in || r.type === 'kilic' || r.type === 'ozel' || r.ammo > 0); })) S.over = { win: 1 - S.att, why: 'stuck' };
}
function kuRock(S, w) {
  var W = S.wall; if (w.d) { var de = mdGet(S, w.d); if (de && mdAlive(de)) { var m = Math.hypot(de.x - w.x2, de.y - w.y2); mdHurt(S, de, w.n * (m < 5 ? 0.5 : 0.15), mdGet(S, w.a), 0.7); } S.ev.push({ t: 'thud', x: w.x2, y: w.y2, r: mdGet(S, w.a) }); return; }
  W.whp -= 10 * w.n / 2.4; S.ev.push({ t: 'thud', x: w.x2, y: w.y2, r: mdGet(S, w.a) }); W.ver++;
  S.regs.forEach(function (o) { if (kuOnWall(S, o) && Math.abs(o.x - w.x2) < 11) mdHurt(S, o, 0.25, mdGet(S, w.a), 0.8); });
  if (W.whp <= 0 && !W.brk) { W.whp = 0; W.brk = { x: W.bx }; S.ev.push({ t: 'breach', r: mdGet(S, w.a) }); }
}
/* yakın dövüş ve ok çarpanları */
function kuMelee(S, r, foe) { return (r.climb > 0 ? 0.6 : 1) * (foe.climb > 0 ? 1.2 + 0.07 * S.wall.lv : 1); }
function kuArrow(S, r, t) { return (kuOnWall(S, t) ? 0.6 - 0.04 * S.wall.lv : t.in !== r.in ? 0.6 : 1) * (kuOnWall(S, r) ? 1.1 : 1); }

function kuThink(S, r) {
  if (r.foe) return;
  var W = S.wall, foes = S.regs.filter(function (o) { return o.side !== r.side && mdUp(o); }), mine = S.regs.filter(function (o) { return o.side === r.side && mdUp(o); }); if (!foes.length) return;
  var by = function (L, p) { return L.slice().sort(function (a, b) { return mdDist(a, p) - mdDist(b, p); })[0]; };
  var go = function (x, q) { var y = kuY(S, q), w = r.way[0]; if (w && Math.hypot(w.x - x, w.y - y) < 2) return; if (Math.hypot(r.x - x, r.y - y) > 2) mdOrder(S, r, [{ x: x, y: y }], 0); };
  var chase = function (o) { if (o && r.tgt !== o.id) mdOrder(S, r, [], o.id); };
  var inside = foes.filter(function (o) { return o.in; }), open = W.gate.hp <= 0 || !!W.brk;
  if (r.type === 'okcu') {
    if (r.ammo > 0) {
      var t = foes.filter(function (o) { return mdDist(o, r) < mdRng(S, r); }).sort(function (a, b) { return (b.act ? 1 : 0) - (a.act ? 1 : 0) || mdDist(a, r) - mdDist(b, r); })[0];
      if (t) { chase(t); return; }
    }
    if (!kuDef(S, r)) { if (r.ammo > 0 && !r.in && kuQ(S, r.y) > 42) go(r.x, 40); else if (open) chase(by(foes, r)); }
    else { var ent = by(inside.length ? foes.filter(function (o) { return o.in; }) : [], r); if (ent) chase(ent); }
    return;
  }
  if (r.type === 'ozel') return;
  if (!kuDef(S, r)) { // saldıran
    if (r.in || open) { var f = by(inside.filter(function (o) { return mdDist(o, W.flag) < 40 || mdDist(o, r) < 26 || r.type === 'atli'; }), r); if (f) chase(f); else go(W.flag.x, kuQ(S, W.flag.y)); return; }
    if (r.type === 'atli') { var s = by(foes.filter(function (o) { return !o.in; }), r); if (s) chase(s); else if (kuQ(S, r.y) < 58) go(r.x, 62); return; }
    if (r.act || r.climb) return;
    if (S.t < 95 && mine.some(function (o) { return o.type === 'ozel'; })) return; // mancınık gedik açsın
    var K = mine.filter(function (o) { return o.type === 'kilic'; }), i = K.indexOf(r), wall = foes.filter(function (o) { return kuOnWall(S, o) && o.type === 'kilic'; });
    var far = function (x) { return wall.reduce(function (m, o) { return Math.min(m, Math.abs(o.x - x)); }, 99); };
    if (i === 0 && (K.length > 1 || far(W.gate.x) > 14)) go(W.gate.x, -2); else { if (!r.lx) r.lx = far(20) >= far(80) ? 20 + 6 * (i % 2) : 80 - 6 * (i % 2); go(r.lx, -2); }
    return;
  }
  // savunan yaya ve atlı
  var intr = by(foes.filter(function (o) { return o.in; }), r), cl = by(foes.filter(function (o) { return o.climb > 0 || o.act === 'climb'; }), r);
  if (r.type === 'atli') {
    if (intr) { chase(intr); return; }
    var cat = foes.filter(function (o) { return o.type === 'ozel'; })[0];
    if (cat && S.t > 18 && !foes.some(function (o) { return o.type === 'kilic' && mdDist(o, cat) < 26; })) { chase(cat); return; }
    if (r.in) go(W.brk ? W.brk.x : W.gate.x, -20); return;
  }
  var near = intr && (mdDist(intr, W.flag) < 40 || mdDist(intr, r) < 40), other = mine.some(function (o) { return o !== r && o.type === 'kilic' && cl && Math.abs(o.x - cl.x) < Math.abs(r.x - cl.x); });
  if (near) chase(intr); else if (cl && !other) go(cl.x, -1);
  else if (open) go(W.gate.hp <= 0 ? W.gate.x : W.brk.x, -9);
  else if (foes.some(function (o) { return o.act === 'gate'; })) go(W.gate.x, -1);
}
