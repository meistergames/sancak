/* ===== Kuşatma ekranı: sur, kapı, şehir içi, merdiven, mancınık (meydanui.js'e ek) ===== */
var KU_H = 6.6; // sur yüksekliği (alan birimi)
function kuLift(r) { return kuOnWall(MDU.S, r) ? KU_H * MDU.k : 0; }
function kuEl(c, x, y, rx, ry, f) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = f; c.fill(); }
/* şehir içi: zemin, evler, meydan */
function kuCity(c) {
  var u = MDU, S = u.S, W = S.wall, k = u.k, R = rng(31 + u.d.id), top = W.side === 1, y0 = mdP(0, W.y).y, i;
  c.save(); c.beginPath(); if (top) c.rect(0, 0, u.W, y0); else c.rect(0, y0, u.W, u.H - y0); c.clip();
  var g = c.createLinearGradient(0, top ? 0 : u.H, 0, y0); g.addColorStop(0, '#8b7a58'); g.addColorStop(1, '#a08d66'); c.fillStyle = g; c.fillRect(0, 0, u.W, u.H);
  for (i = 0; i < 70; i++) kuEl(c, R() * u.W, top ? R() * y0 : y0 + R() * (u.H - y0), (3 + R() * 9) * k, (1.2 + R() * 3) * k, ['rgba(120,102,70,.3)', 'rgba(186,166,122,.25)', 'rgba(96,112,62,.25)'][i % 3]);
  var F = mdP(W.flag.x, W.flag.y), G = mdP(W.gate.x, W.y);
  c.lineCap = 'round'; [['rgba(90,74,48,.5)', 11], ['#b7a47c', 9.4]].forEach(function (q) { c.beginPath(); c.moveTo(G.x, G.y); c.lineTo(F.x, F.y); c.strokeStyle = q[0]; c.lineWidth = q[1] * k; c.stroke(); });
  kuEl(c, F.x, F.y, 13.6 * k, 9 * k, 'rgba(90,74,48,.5)'); kuEl(c, F.x, F.y, 13 * k, 8.5 * k, '#bcaa82');
  for (i = 0; i < 90; i++) { var a = R() * 6.3, q2 = Math.sqrt(R()); c.fillStyle = i % 2 ? 'rgba(96,80,54,.35)' : 'rgba(226,212,172,.4)'; c.fillRect(F.x + Math.cos(a) * q2 * 12 * k, F.y + Math.sin(a) * q2 * 7.6 * k, 1.1 * k, 0.5 * k); }
  var L = [{ x: top ? 50 : 23, y: W.flag.y + (top ? -14 : 4), s: 1.45, big: true, v: 0.5 }], tries = 0;
  while (L.length < 26 && tries++ < 400) {
    var h = { x: 4 + R() * 92, q: -(13 + R() * 46), s: 0.85 + R() * 0.45, v: R() }; h.y = kuY(S, h.q);
    if (Math.abs(h.x - 50) < 13 && Math.abs(h.y - W.flag.y) > 0 && h.q > kuQ(S, W.flag.y) - 4 || Math.hypot(h.x - W.flag.x, h.y - W.flag.y) < 21 || (Math.abs(h.x - 50) < 13 && h.q < kuQ(S, W.flag.y)) || L.some(function (o) { return Math.abs(o.x - h.x) < (o.big ? 13 : 10.5) && Math.abs(o.y - h.y) < (o.big ? 12 : 9); })) continue; L.push(h);
  }
  L.sort(function (a, b) { return a.y - b.y; }).forEach(function (h) { var p = mdP(h.x, h.y); kuHouse(c, p.x, p.y, h.s * k, h.v, h.big); });
  c.restore();
}
function kuHouse(c, x, y, k, v, big) {
  var w = 8, d = 5, hh = big ? 6 : 3.6, wall = ['#d9c7a0', '#cdb68c', '#e2d3b2'][Math.floor(v * 3)], roof = big ? '#6f7d88' : ['#b4583a', '#a24c34', '#c06a42', '#8d5a3a'][Math.floor(v * 3.99)];
  c.save(); c.translate(x, y); c.scale(k, k);
  kuEl(c, 1.2, 0.3, 6, 2, 'rgba(24,20,10,.35)');
  c.fillStyle = wall; c.fillRect(-w / 2, -hh, w * 0.62, hh); c.fillStyle = mdShade(wall, -0.28); c.fillRect(-w / 2 + w * 0.62, -hh, w * 0.38, hh);
  // çatı: önde üçgen alın, yanda eğimli yüz
  c.fillStyle = mdShade(wall, 0.12); c.beginPath(); c.moveTo(-w / 2, -hh); c.lineTo(-w / 2 + w * 0.31, -hh - 3); c.lineTo(-w / 2 + w * 0.62, -hh); c.fill();
  c.fillStyle = roof; c.beginPath(); c.moveTo(-w / 2 + w * 0.31, -hh - 3.5); c.lineTo(w / 2 - 0.9, -hh - 3.5); c.lineTo(w / 2 + 0.5, -hh + 0.3); c.lineTo(-w / 2 + w * 0.66, -hh + 0.3); c.closePath(); c.fill();
  c.fillStyle = mdShade(roof, 0.22); c.beginPath(); c.moveTo(-w / 2 + w * 0.31, -hh - 3.5); c.lineTo(-w / 2 - 0.5, -hh + 0.3); c.lineTo(-w / 2 + 0.3, -hh + 0.3); c.lineTo(-w / 2 + w * 0.31, -hh - 2.6); c.closePath(); c.fill();
  c.strokeStyle = mdShade(roof, -0.3); c.lineWidth = 0.18; for (var i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-w / 2 + w * (0.31 + 0.088 * i), -hh - 3.5 + 0.95 * i); c.lineTo(w / 2 - 0.9 + 0.35 * i, -hh - 3.5 + 0.95 * i); c.stroke(); }
  c.fillStyle = '#4a3322'; c.fillRect(-w / 2 + 1.7, -2.2, 1.4, 2.2); c.fillStyle = '#3a4652'; c.fillRect(-w / 2 + 0.5, -hh + 0.8, 0.8, 0.9); c.fillRect(1.9, -hh + 1.2, 0.8, 0.9);
  if (big) { c.fillStyle = '#cfc09a'; c.fillRect(-1.2, -hh - 8.4, 3.2, 6); c.fillStyle = mdShade('#cfc09a', -0.25); c.fillRect(0.8, -hh - 8.4, 1.2, 6); c.fillStyle = roof; c.beginPath(); c.moveTo(-1.7, -hh - 8.3); c.lineTo(0.4, -hh - 12); c.lineTo(2.5, -hh - 8.3); c.fill(); }
  c.restore();
}
/* sur: gövde ve mazgallar ayrı katman; askerler arada durur. W.ver değişince yeniden çizilir */
function kuLayers() {
  var u = MDU, W = u.S.wall; if (u.ku && u.ku.ver === W.ver && u.ku.k === u.k) return u.ku;
  var k = u.k, bh = 24 * k, mk = function () { var cv = document.createElement('canvas'); cv.width = Math.ceil(u.W * u.dpr); cv.height = Math.ceil(bh * u.dpr); var c = cv.getContext('2d'); c.scale(u.dpr, u.dpr); c.translate(u.ox, 19 * k); c.scale(k, k); return [cv, c]; };
  var B0 = mk(), M0 = mk(), b = B0[1], m = M0[1], x0 = -u.ox / k - 1, x1 = (u.W - u.ox) / k + 1, front = W.side === 1, H = KU_H, R = rng(9), stone = W.castle ? '#a5a398' : '#b9a986';
  var gap = W.brk ? [W.brk.x - 8, W.brk.x + 8] : null, seg = function (a, z) {
    if (z <= a) return; var g = b.createLinearGradient(0, -H, 0, 0.5); g.addColorStop(0, mdShade(stone, front ? 0.12 : -0.12)); g.addColorStop(1, mdShade(stone, front ? -0.28 : -0.42));
    b.fillStyle = 'rgba(16,14,8,.35)'; b.fillRect(a, 0, z - a, 1.3); b.fillStyle = g; b.fillRect(a, -H, z - a, H + 0.4);
    b.lineWidth = 0.14; for (var y = 0; y < 6; y++) { b.strokeStyle = 'rgba(40,34,22,.35)'; b.beginPath(); b.moveTo(a, -H + 1.1 * (y + 1)); b.lineTo(z, -H + 1.1 * (y + 1)); b.stroke(); for (var x = a + (y % 2) * 1.2; x < z; x += 2.4) { b.beginPath(); b.moveTo(x, -H + 1.1 * y); b.lineTo(x, -H + 1.1 * (y + 1)); b.stroke(); if (R() < 0.16) { b.fillStyle = R() < 0.5 ? 'rgba(255,246,214,.16)' : 'rgba(40,32,18,.16)'; b.fillRect(x, -H + 1.1 * y, 2.4, 1.1); } } }
    b.fillStyle = mdShade(stone, 0.3); b.fillRect(a, -H - 1.2, z - a, 1.3); // seğirdim yolu
    var my = front ? -H + 0.1 : -H - 1.1; m.fillStyle = mdShade(stone, front ? 0.05 : -0.15); m.fillRect(a, my - 0.9, z - a, 0.9);
    for (x = Math.ceil(a / 2.6) * 2.6; x < z - 1.2; x += 2.6) { m.fillStyle = mdShade(stone, front ? 0.18 : -0.05); m.fillRect(x, my - 2.5, 1.5, 1.7); m.fillStyle = 'rgba(30,24,14,.28)'; m.fillRect(x + 1.1, my - 2.5, 0.4, 1.7); m.fillStyle = 'rgba(255,248,220,.35)'; m.fillRect(x, my - 2.5, 1.5, 0.25); }
  };
  if (gap) { seg(x0, gap[0]); seg(gap[1], x1); } else seg(x0, x1);
  var tower = function (x, w, h) {
    var g = b.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, mdShade(stone, 0.22)); g.addColorStop(0.45, mdShade(stone, 0.02)); g.addColorStop(1, mdShade(stone, -0.42)); b.fillStyle = 'rgba(16,14,8,.35)'; b.fillRect(x - w / 2, 0.2, w + 1.6, 1.4);
    b.fillStyle = g; b.fillRect(x - w / 2, -h, w, h + 0.7); b.fillStyle = mdShade(stone, -0.2); b.fillRect(x - w / 2 - 0.4, -h, w + 0.8, 0.6);
    for (var i = 0; i < 4; i++) { b.fillStyle = mdShade(stone, 0.2 - i * 0.14); b.fillRect(x - w / 2 - 0.4 + i * (w + 0.8 - 1.2) / 3, -h - 1.7, 1.2, 1.8); }
    b.fillStyle = '#2b241a'; b.fillRect(x - 0.3, -h * 0.62, 0.6, 1.7);
  };
  [6, 94].concat(W.lv > 2 ? [28, 72] : []).forEach(function (x) { if (!gap || x < gap[0] - 3 || x > gap[1] + 3) tower(x, 7, H + 4.4); });
  // kapı
  var gx = W.gate.x, op = W.gate.hp <= 0; tower(gx - 7, 5, H + 5.4); tower(gx + 7, 5, H + 5.4);
  b.fillStyle = mdShade(stone, -0.05); b.fillRect(gx - 4.6, -H - 2.6, 9.2, 3.4); b.fillStyle = op ? '#17120b' : '#2b1d10'; b.beginPath(); b.moveTo(gx - 3.8, 0.5); b.lineTo(gx - 3.8, -4.2); b.quadraticCurveTo(gx, -8, gx + 3.8, -4.2); b.lineTo(gx + 3.8, 0.5); b.fill();
  if (!op) { b.save(); b.clip(); for (var i = -4; i < 4; i++) { b.fillStyle = i % 2 ? '#7a5230' : '#6b4527'; b.fillRect(gx + i, -8, 0.92, 9); } b.fillStyle = '#3c4248'; b.fillRect(gx - 4, -4.6, 8, 0.6); b.fillRect(gx - 4, -1.6, 8, 0.6); b.fillStyle = '#20160c'; b.fillRect(gx - 0.12, -8, 0.24, 9); b.restore(); }
  else { b.strokeStyle = '#6b4527'; b.lineWidth = 0.7; [[-3.4, 0.6, -1.2, -1.6], [3.2, 0.8, 1.6, -2.2], [-1, 1, 1.8, 0.3]].forEach(function (q) { b.beginPath(); b.moveTo(gx + q[0], q[1]); b.lineTo(gx + q[2], q[3]); b.stroke(); }); }
  // gedik ve çatlak
  var rub = function (x, y, s) { b.fillStyle = mdShade(stone, -0.35 + R() * 0.45); b.beginPath(); b.moveTo(x - s, y); b.lineTo(x - s * 0.5, y - s * 0.9); b.lineTo(x + s * 0.5, y - s * 0.75); b.lineTo(x + s, y); b.closePath(); b.fill(); };
  if (gap) { for (i = 0; i < 9; i++) { rub(gap[0] + R() * 1.6 - 0.4, 0.4 - i * 0.75, 1.3 - i * 0.08); rub(gap[1] - R() * 1.6 + 0.4, 0.4 - i * 0.75, 1.3 - i * 0.08); } for (i = 0; i < 34; i++) rub(gap[0] + R() * 16, 0.2 + R() * 1.6, 0.5 + R() * 0.8); }
  else if (W.bx) { var dm = 1 - W.whp / W.wmax; b.strokeStyle = 'rgba(28,20,10,.75)'; b.lineWidth = 0.32; for (i = 0; i < Math.round(dm * 9); i++) { var cx = W.bx + (R() - 0.5) * 11, cy = -H + R() * 3; b.beginPath(); b.moveTo(cx, cy); for (var j = 0; j < 4; j++) { cx += (R() - 0.5) * 2; cy += 0.7 + R() * 0.6; b.lineTo(cx, cy); } b.stroke(); } for (i = 0; i < dm * 14; i++) rub(W.bx + (R() - 0.5) * 12, 0.9, 0.3 + R() * 0.6); }
  return u.ku = { ver: W.ver, k: k, body: B0[0], mer: M0[0], h: bh };
}
function kuDrawLayer(c, cv) { var u = MDU, p = mdP(0, u.S.wall.y + (u.S.wall.side ? 1.6 : 1.8)); c.drawImage(cv, 0, p.y - 19 * u.k, u.W, u.ku.h); }
function kuLadder(c, r) {
  var u = MDU, k = u.k, W = u.S.wall, out = W.o, i; for (i = -1; i <= 1; i++) {
    var a = mdP(r.x + i * 5, W.y + out * 4.2), b = mdP(r.x + i * 5 + 0.6, W.y + out * 0.8), by = b.y - (KU_H + 1.6) * k; if (W.side === 0) { b = a; a = mdP(r.x + i * 5, W.y - 5); by = mdP(0, W.y).y - (KU_H + 2.6) * k; }
    c.strokeStyle = '#2a1c0f'; c.lineWidth = 0.75 * k; c.beginPath(); c.moveTo(a.x - 0.9 * k, a.y); c.lineTo(b.x - 0.8 * k, by); c.moveTo(a.x + 0.9 * k, a.y); c.lineTo(b.x + 0.8 * k, by); c.stroke(); c.strokeStyle = '#a87b46'; c.lineWidth = 0.4 * k; c.stroke();
    for (var j = 1; j < 8; j++) { var f = j / 8, x = a.x + (b.x - a.x) * f, y = a.y + (by - a.y) * f; c.beginPath(); c.moveTo(x - 0.85 * k, y); c.lineTo(x + 0.85 * k, y); c.lineWidth = 0.32 * k; c.stroke(); }
  }
}
/* sancak direği, ele geçirme halkası ve kapı/sur durumu */
function kuMarks(c, T) {
  var u = MDU, W = u.S.wall, k = u.k, p = mdP(W.flag.x, W.flag.y), h = 11 * k, col = u.cols[W.side], f = W.flag.t / KU_FLAG;
  kuEl(c, p.x, p.y, 1.6 * k, 1 * k, 'rgba(20,16,8,.4)'); c.strokeStyle = '#3a2a18'; c.lineWidth = 0.7 * k; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, p.y - h); c.stroke();
  c.beginPath(); c.moveTo(p.x, p.y - h); for (var i = 0; i <= 8; i++) c.lineTo(p.x + i * 0.9 * k, p.y - h + Math.sin(T * 5 + i * 0.8) * 0.4 * k * i / 4); for (i = 8; i >= 0; i--) c.lineTo(p.x + i * 0.9 * k, p.y - h + 4.4 * k + Math.sin(T * 5 + i * 0.8) * 0.4 * k * i / 4); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(20,14,8,.7)'; c.lineWidth = 0.25 * k; c.stroke(); kuEl(c, p.x, p.y - h, 0.6 * k, 0.6 * k, '#e2b54a');
  if (f > 0) { c.beginPath(); c.ellipse(p.x, p.y, 11 * k, 7.5 * k, 0, -1.57, -1.57 + 6.283 * f); c.strokeStyle = u.cols[1 - W.side]; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#ffe9a6'; c.lineWidth = 2; c.stroke(); }
  var bar = function (x, v, col2) { var q = mdP(x, W.y), y = q.y - (KU_H + 9.5) * k; c.fillStyle = 'rgba(14,16,20,.82)'; c.fillRect(q.x - 17, y, 34, 7); c.fillStyle = col2; c.fillRect(q.x - 15.5, y + 1.5, 31 * v, 4); };
  if (W.gate.hp > 0 && W.gate.hp < W.gate.max) bar(W.gate.x, W.gate.hp / W.gate.max, '#c98d4e'); if (W.bx && !W.brk) bar(W.bx, W.whp / W.wmax, '#c9c2ae');
}
function kuTip(S) { return S.att === 0 ? 'Birliğine dokun, yolunu çiz. <b>Yaya</b> kapıyı kırar ya da sura tırmanır, <b>mancınık</b> gedik açar. İçerideki sancağı tutan kazanır.' : 'Birliklerin surdan ok ve taş atar. Merdivenleri karşıla, kapıyı ve sancağı koru.'; }
/* mancınık çizimi: üç makine, yanında ikişer asker */
function kuCatapult(c, up, hit, col) {
  var line = function (x1, y1, x2, y2, w, s) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = '#1a130d'; c.lineWidth = w + 0.28; c.stroke(); c.strokeStyle = s; c.lineWidth = w; c.stroke(); };
  kuEl(c, 0.3, 0, 3.4, 1, 'rgba(10,14,6,.38)'); line(-2.4, -1, 2.4, -1, 0.7, '#7a5230'); line(-1.6, -1, 0, -4.6, 0.55, '#8d6238'); line(1.6, -1, 0, -4.6, 0.55, '#6b4527');
  var a = hit ? [0.4, -8.2] : [2.9, -2.9], b = hit ? [-0.3, -2.9] : [-2, -5.4]; line(b[0], b[1], a[0], a[1], 0.46, '#b08a55'); kuEl(c, b[0], b[1], 0.95, 0.95, '#1a130d'); kuEl(c, b[0], b[1], 0.75, 0.75, '#8a8578'); if (!hit) kuEl(c, a[0], a[1] - 0.4, 0.6, 0.6, '#a9a498');
  [-2.3, 2.3].forEach(function (x) { kuEl(c, x, -0.7, 0.95, 0.95, '#1a130d'); kuEl(c, x, -0.7, 0.7, 0.7, '#9a6a38'); kuEl(c, x, -0.7, 0.2, 0.2, '#2b1d10'); });
  [[-3.6, 0], [3.7, -0.2]].forEach(function (q) { kuEl(c, q[0], q[1] - 1.6, 0.85, 1.4, '#1a130d'); kuEl(c, q[0], q[1] - 1.6, 0.65, 1.2, col); kuEl(c, q[0], q[1] - 3.5, 0.75, 0.75, '#1a130d'); kuEl(c, q[0], q[1] - 3.5, 0.55, 0.55, up ? '#8d98a2' : '#dcab82'); });
}
