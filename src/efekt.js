/* ===== Harita efektleri: saldırı animasyonları, deniz pırıltısı, bulut gölgeleri (ui.js'e gömülür) ===== */
function eEl(x, y, rx, ry, f) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 7); ctx.fillStyle = f; ctx.fill(); }
function eLn(x1, y1, x2, y2, w, st) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = w; ctx.strokeStyle = st; ctx.stroke(); }
function eRnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
/* saldırının görünüşü: çağa ve birliğe göre */
function atkKind(e, era) {
  var far = e.ranged || e.naval, t = e.atype;
  if (!era) return t === 'ozel' ? 'rock' : far || t === 'okcu' || t === 'kule3' ? 'arrows' : 'slash';
  if (era === 1) return t === 'okcu' || t === 'kule3' || t === 'kadirga' ? 'cannon' : t === 'atli' ? 'slash' : 'bullets';
  return t === 'okcu' || t === 'kule3' || t === 'kadirga' || t === 'ozel' ? 'rocket' : t === 'atli' ? 'cannon' : 'bullets';
}
function eFlash(x, y, s, k) { if (k < 0 || k > 1) return; ctx.save(); ctx.globalAlpha = 1 - k; eEl(x, y, s * (0.16 + k * 0.2), s * (0.16 + k * 0.2), '#fff3c4'); eEl(x, y, s * (0.3 + k * 0.25), s * (0.24 + k * 0.2), 'rgba(255,170,60,.55)'); ctx.restore(); }
function eSmoke(x, y, s, k, seed, col) { for (var i = 0; i < 6; i++) { var a = eRnd(seed + i) * 6.3, d = s * (0.1 + k * 0.42) * eRnd(seed + i * 3 + 1); eEl(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 - k * s * 0.35, s * (0.1 + k * 0.2), s * (0.09 + k * 0.17), 'rgba(' + (col || '70,64,58') + ',' + (0.42 * (1 - k)).toFixed(3) + ')'); } }
function eBlast(x, y, s, k, seed) { // patlama: parlama, alev topları, duman, kıvılcım
  if (k < 0 || k >= 1) return; eSmoke(x, y - s * 0.1, s * 1.35, k, seed); if (k < 0.5) { var q = k / 0.5; ctx.globalAlpha = 1 - q; for (var i = 0; i < 7; i++) { var a = i * 0.9 + seed, d = s * 0.42 * q; eEl(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, s * 0.2 * (1 - q * 0.5), s * 0.18 * (1 - q * 0.5), i % 2 ? '#ffb23f' : '#f2662b'); } eEl(x, y, s * 0.3 * (1 - q), s * 0.27 * (1 - q), '#fff0b8'); ctx.globalAlpha = 1; }
  ctx.lineCap = 'round'; for (i = 0; i < 9; i++) { a = eRnd(seed + i * 7) * 6.3; var r = s * (0.25 + k * 0.75) * (0.6 + eRnd(seed + i) * 0.5), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.75 + k * k * s * 0.35; eLn(px, py, px - Math.cos(a) * s * 0.1, py - Math.sin(a) * s * 0.08, Math.max(1, s * 0.035), 'rgba(255,206,110,' + (1 - k).toFixed(2) + ')'); }
}
function eSplash(x, y, s, k) { if (k < 0 || k >= 1) return; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#e6f4fb'; ctx.lineWidth = Math.max(1, s * 0.05); ctx.beginPath(); ctx.ellipse(x, y + s * 0.15, s * (0.15 + k * 0.5), s * (0.07 + k * 0.22), 0, 0, 7); ctx.stroke(); for (var i = -2; i <= 2; i++) eEl(x + i * s * 0.12 * (1 + k), y + s * 0.1 - Math.sin(Math.min(1, k * 1.3) * Math.PI) * s * (0.75 - Math.abs(i) * 0.16), s * 0.055, s * 0.11, '#f3fbff'); ctx.restore(); }
function eDust(x, y, s, k, seed) { eSmoke(x, y + s * 0.18, s * 1.1, k, seed, '196,172,124'); }
function drawAttack(a, now, G, s) {
  var k = Math.max(0, Math.min(1, (now - a.t0) / a.dur)), e = a.e, A = G.cells[e.ac], D = G.cells[e.dc], kind = atkKind(e, G.era), p0 = w2s(A.x, A.y), p1 = w2s(D.x, D.y), i, t, seed = e.a * 13 % 97;
  var L = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1, ux = (p1.x - p0.x) / L, uy = (p1.y - p0.y) / L, sea = !D.t, hit = (k - 0.52) / 0.48; ctx.save(); ctx.lineCap = 'round';
  var arc = function (f, h) { return { x: p0.x + (p1.x - p0.x) * f, y: p0.y + (p1.y - p0.y) * f - Math.sin(f * Math.PI) * h * s - s * 0.12 }; };
  if (kind === 'arrows') {
    for (i = 0; i < 9; i++) {
      t = (k - i * 0.018) / 0.5; if (t <= 0) continue; var ox = (eRnd(seed + i) - 0.5) * s * 0.8, oy = (eRnd(seed + i * 5) - 0.5) * s * 0.5;
      if (t < 1) { var q = arc(t, 0.95), r = arc(Math.max(0, t - 0.09), 0.95); eLn(r.x + ox, r.y + oy, q.x + ox, q.y + oy, Math.max(1.6, s * 0.05), 'rgba(30,18,8,.85)'); eLn(r.x + ox, r.y + oy, q.x + ox, q.y + oy, Math.max(0.8, s * 0.022), '#f0dcae'); }
      else if (!sea) { ctx.globalAlpha = Math.max(0, 1.6 - t * 0.8); eLn(p1.x + ox, p1.y + oy + s * 0.12, p1.x + ox - ux * s * 0.16, p1.y + oy - s * 0.14, Math.max(1.2, s * 0.035), '#4a3018'); ctx.globalAlpha = 1; }
    }
    if (hit > 0) sea ? eSplash(p1.x, p1.y, s * 0.7, hit) : eDust(p1.x, p1.y, s * 0.7, hit, seed);
  } else if (kind === 'rock') {
    t = k / 0.55; if (t < 1) { var ro = arc(t, 1.5); eEl(p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t + s * 0.2, s * 0.13, s * 0.06, 'rgba(0,0,0,.25)'); eEl(ro.x, ro.y, s * 0.15, s * 0.15, '#2b261f'); eEl(ro.x - s * 0.03, ro.y - s * 0.03, s * 0.11, s * 0.11, '#9d968a'); }
    else { t = (k - 0.55) / 0.45; eDust(p1.x, p1.y, s * 1.25, t, seed); for (i = 0; i < 8; i++) { var an = eRnd(seed + i) * 6.3, rr0 = s * t * (0.4 + eRnd(i + seed) * 0.5); eEl(p1.x + Math.cos(an) * rr0, p1.y + Math.sin(an) * rr0 * 0.7 - Math.sin(t * Math.PI) * s * 0.3, s * 0.06 * (1 - t * 0.5), s * 0.05 * (1 - t * 0.5), '#8b8478'); } }
  } else if (kind === 'cannon') {
    eFlash(p0.x + ux * s * 0.5, p0.y + uy * s * 0.5 - s * 0.12, s * 1.15, k / 0.16); if (k < 0.75) eSmoke(p0.x + ux * s * 0.5, p0.y + uy * s * 0.5 - s * 0.12, s, k / 0.75, seed, '216,210,200');
    t = (k - 0.05) / 0.45; if (t > 0 && t < 1) { var b = arc(t, G.era === 2 && !e.naval ? 0.08 : 0.55), b2 = arc(Math.max(0, t - 0.08), G.era === 2 && !e.naval ? 0.08 : 0.55); eLn(b2.x, b2.y, b.x, b.y, s * 0.06, 'rgba(255,220,150,.55)'); eEl(b.x, b.y, s * 0.075, s * 0.075, '#17130f'); }
    if (hit > 0) { eBlast(p1.x, p1.y, s, hit, seed); if (sea) eSplash(p1.x, p1.y, s, hit); }
  } else if (kind === 'rocket') {
    for (i = 0; i < 3; i++) {
      t = (k - i * 0.05) / 0.45; if (t <= 0) continue; var of = (i - 1) * s * 0.16, h = 0.7 + i * 0.12; if (t < 1.35) for (var j = 0; j < 12; j++) { var f = Math.min(1, t) - j * 0.045; if (f <= 0) break; var v = arc(f, h); eEl(v.x - uy * of, v.y + ux * of, s * (0.035 + j * 0.008), s * (0.035 + j * 0.008), 'rgba(236,232,224,' + (0.5 * (1 - j / 12) * Math.min(1, 1.35 - Math.max(0, t - 1) * 3)).toFixed(3) + ')'); }
      if (t < 1) { var m = arc(t, h), m2 = arc(Math.max(0, t - 0.06), h); eLn(m2.x - uy * of, m2.y + ux * of, m.x - uy * of, m.y + ux * of, s * 0.075, '#2b2f33'); eEl(m2.x - uy * of, m2.y + ux * of, s * 0.06, s * 0.06, '#ffc054'); }
    }
    if (hit > 0) { eBlast(p1.x, p1.y, s * 1.1, hit, seed); if (sea) eSplash(p1.x, p1.y, s, hit); }
  } else if (kind === 'bullets') {
    for (i = 0; i < 8; i++) {
      t = (k - i * 0.055) / 0.16; var o2 = (eRnd(seed + i * 3) - 0.5) * s * 0.55, sx = p0.x + ux * s * 0.38 - uy * o2, sy = p0.y + uy * s * 0.38 + ux * o2 - s * 0.1, ex = p1.x - ux * s * 0.2 - uy * o2, ey = p1.y - uy * s * 0.2 + ux * o2 - s * 0.05;
      if (t > 0 && t < 1) { eLn(sx + (ex - sx) * Math.max(0, t - 0.3), sy + (ey - sy) * Math.max(0, t - 0.3), sx + (ex - sx) * t, sy + (ey - sy) * t, Math.max(1.3, s * 0.035), '#ffe59a'); eFlash(sx, sy, s * 0.5, t); }
      if (t >= 1 && t < 2.6) { var h2 = (t - 1) / 1.6; for (j = 0; j < 3; j++) { var a3 = eRnd(seed + i * 9 + j) * 6.3; eLn(ex, ey, ex + Math.cos(a3) * s * 0.22 * h2, ey + Math.sin(a3) * s * 0.18 * h2, 1.4, 'rgba(255,226,150,' + (1 - h2).toFixed(2) + ')'); } }
    }
    if (k < 0.9) eSmoke(p0.x + ux * s * 0.42, p0.y + uy * s * 0.42 - s * 0.1, s * 0.8, k / 0.9, seed, '220,216,206');
  } else { // kılıç, mızrak, süngü: iki çapraz savuruş, kıvılcım ve toz
    var cx = p0.x + (p1.x - p0.x) * 0.62, cy = p0.y + (p1.y - p0.y) * 0.62 - s * 0.12;
    [[0.24, 1], [0.42, -1]].forEach(function (w, n) {
      t = (k - w[0]) / 0.26; if (t <= 0 || t >= 1) return; var th = Math.atan2(uy, ux) + w[1] * (-1.25 + Math.min(1, t * 1.6) * 2.5), th0 = Math.atan2(uy, ux) + w[1] * (-1.25 + Math.max(0, t * 1.6 - 0.75) * 2.5);
      [[0.2, 'rgba(255,255,255,.28)'], [0.09, '#fffdf2']].forEach(function (z) { ctx.beginPath(); ctx.arc(cx - ux * s * 0.35, cy - uy * s * 0.35, s * 0.62, Math.min(th, th0), Math.max(th, th0)); ctx.lineWidth = s * z[0] * (1 - t * 0.7); ctx.strokeStyle = z[1]; ctx.globalAlpha = 1 - t * t; ctx.stroke(); }); ctx.globalAlpha = 1;
      for (i = 0; i < 6; i++) { var a4 = eRnd(seed + i + n * 20) * 6.3, d4 = s * 0.42 * t; eLn(cx + Math.cos(a4) * d4 * 0.6, cy + Math.sin(a4) * d4 * 0.6, cx + Math.cos(a4) * d4, cy + Math.sin(a4) * d4, Math.max(1, s * 0.03), 'rgba(255,222,140,' + (1 - t).toFixed(2) + ')'); }
    });
    if (k > 0.2) sea ? eSplash(p1.x, p1.y, s * 0.7, (k - 0.2) / 0.8) : eDust(p1.x, p1.y, s * 0.85, (k - 0.2) / 0.8, seed);
  }
  ctx.restore();
}
/* yok olan birlik: Orta Çağ'da toz bulutu, sonrasında patlama */
function drawFall(p, s, k, era, c) { if (!c.t) { eBlast(p.x, p.y, s * (era ? 1.1 : 0.01), k, c.i); eSplash(p.x, p.y, s * 1.1, k); } else if (era) eBlast(p.x, p.y, s * 1.25, k, c.i); else eDust(p.x, p.y, s * 1.5, k, c.i); }

/* --- canlı harita: ana tuvalin üstünde ayrı, seyrek çizilen katman. Harita kendisi yeniden çizilmez, pil yormaz --- */
var LIFE = { t: 0, cloud: null, cv: null };
var LIFE_OFF = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function lifeCloud() {
  var c = document.createElement('canvas'); c.width = 300; c.height = 190; var x = c.getContext('2d');
  for (var i = 0; i < 26; i++) { var a = eRnd(i + 3) * 6.3, d = Math.sqrt(eRnd(i + 40)), px = 150 + Math.cos(a) * d * 88, py = 95 + Math.sin(a) * d * 44, r = 26 + eRnd(i + 80) * 26, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(8,16,30,.20)'); g.addColorStop(1, 'rgba(8,16,30,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  return c;
}
function drawLife(now, force) {
  if (LIFE_OFF || !B || !B.G || (!force && (now - LIFE.t < 80 || document.hidden || MDU))) return; LIFE.t = now;
  var el = LIFE.cv = LIFE.cv || $('#cvLife'); if (!el) return; var q = Math.min(1.5, DPR), w = Math.round(W * q), h = Math.round(H * q); if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
  var x = el.getContext('2d'), s = B.cam.s, T = now / 1000, G = B.G; x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, W, H);
  if (!B.lifeBox) { var b = B.lifeBox = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; G.cells.forEach(function (c) { b.x0 = Math.min(b.x0, c.x); b.x1 = Math.max(b.x1, c.x); b.y0 = Math.min(b.y0, c.y); b.y1 = Math.max(b.y1, c.y); }); }
  // deniz pırıltısı: kısa dalga çizgileri belirir, kayar, söner
  x.lineCap = 'round'; x.strokeStyle = '#eaf7ff'; x.lineWidth = Math.max(1, s * 0.035);
  for (var i = 0; i < G.cells.length; i++) {
    var c = G.cells[i]; if (c.t) continue; var p = w2s(c.x, c.y); if (p.x < -s || p.x > W + s || p.y < -s || p.y > H + s) continue;
    for (var n = 0; n < 2; n++) { var ph = (T * 0.16 + eRnd(i * 2 + n)) % 1, al = Math.sin(ph * Math.PI); al = al * al * 0.42; if (al < 0.04) continue; var seed = i * 2 + n + Math.floor(T * 0.16 + eRnd(i * 2 + n)) * 31, wx = p.x + (eRnd(seed) - 0.5) * s * 1.3 + ph * s * 0.25, wy = p.y + (eRnd(seed + 5) - 0.5) * s * 1.2, l = s * (0.13 + eRnd(seed + 9) * 0.13); x.globalAlpha = al; x.beginPath(); x.moveTo(wx - l, wy); x.quadraticCurveTo(wx - l * 0.5, wy - s * 0.07, wx, wy); x.quadraticCurveTo(wx + l * 0.5, wy + s * 0.05, wx + l, wy - s * 0.01); x.stroke(); }
  }
  // bulut gölgeleri soldan sağa süzülür
  LIFE.cloud = LIFE.cloud || lifeCloud(); var bx = B.lifeBox, wd = bx.x1 - bx.x0 + 16, N = Math.max(3, Math.round(wd * (bx.y1 - bx.y0) / 170)); x.globalAlpha = 0.62;
  for (i = 0; i < N; i++) { var cx = bx.x0 - 8 + (eRnd(i + 1) * wd + T * (0.14 + eRnd(i + 7) * 0.1)) % wd, cy = bx.y0 + (i + 0.5) / N * (bx.y1 - bx.y0) + (eRnd(i + 20) - 0.5) * 3, z = s * (6 + eRnd(i + 30) * 4), o = w2s(cx, cy); if (o.x < -z || o.x > W + z || o.y < -z || o.y > H + z) continue; x.drawImage(LIFE.cloud, o.x - z / 2, o.y - z * 0.32, z, z * 0.63); }
  x.globalAlpha = 1;
}
