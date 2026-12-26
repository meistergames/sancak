/* ===== Meydan savaşı: ekran, dokunma, ses (ui.js içine gömülür; kurallar meydan.js) ===== */
var MDU = null;
function meydanMode() { return save.meydan || 0; } // 0 kapalı, 1 her seferinde sor, 2 hep yönet
function fieldReady(G, a, d) { return meydanMode() > 0 && !B.tut && fieldOk(G, a, d); }
function meydanSeg() {
  return '<div class="seg" id="mdSeg">' + ['Kapalı', 'Sor', 'Hep yönet'].map(function (n, i) { return '<button data-md="' + i + '" class="' + (meydanMode() === i ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div>';
}
function wireMeydanSeg() {
  document.querySelectorAll('#mdSeg button').forEach(function (b) { b.onclick = function () { SFX.tap(); save.meydan = +b.dataset.md; persist(); document.querySelectorAll('#mdSeg button').forEach(function (x) { x.classList.toggle('on', x === b); }); if (B && B.preview) renderPanel(); }; });
}
/* düşman saldırınca: sor ya da doğrudan savaş; done(true) savaş yapıldı, done(false) otomatik */
function askDefence(a, d, done) {
  var G = B.G, s = fieldSides(G, a, d);
  var row = function (us) { var col = us[0].f < 0 ? NEUTRAL_COL : FACTIONS[G.factions[us[0].f].id].col; return '<div class="mdq">' + us.map(function (u, i) { return (i === 1 ? '<i class="mdp">+</i>' : '') + '<div><div class="ufig sm">' + ART.figInline(figType(u), col) + '</div>' + hpBar(u.hp) + '</div>'; }).join('') + '</div>'; };
  if (meydanMode() === 2) { startMeydan(a, d, done); return; }
  SFX.turn();
  modal('<div class="mdask"><div class="eyebrow">' + (a.f >= 0 ? ART.flag(G.factions[a.f].id, 'fl mini') : '') + ' Saldırıya uğradın</div><h2>' + esc(a.f >= 0 ? factionName(G, a.f) : 'Tarafsız birlik') + '</h2>' + row(s.a) + '<div class="mdvs">' + I.sword + '</div>' + row(s.d) +
    (s.a.length + s.d.length > 2 ? '<small class="pvn">+ yönetirsen katılır</small>' : '') +
    '<div class="row"><button class="btn ghost" id="mdGo">' + (siegeOf(G, d) ? 'Kuşatmayı yönet' : 'Savaşı yönet') + '</button><button class="btn" id="mdAuto">Otomatik sonuç</button></div></div>');
  $('#mdAuto').onclick = function () { SFX.tap(); closeModal(); done(false); };
  $('#mdGo').onclick = function () { SFX.tap(); closeModal(); startMeydan(a, d, done); };
}

/* ---------- asker çizimi: her tür, renk, yön ve kare için bir kez çizilir ---------- */
var MD_SPR = {};
function mdShade(hex, f) { var n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)); }); return 'rgb(' + c.join(',') + ')'; }
function mdSprite(type, col, up, fr, px, dir, flag) {
  var key = (flag ? 'f' : '') + type + col + (up ? 'u' : 'd') + fr + (dir < 0 ? 'l' : 'r') + '@' + px.toFixed(2); if (MD_SPR[key]) return MD_SPR[key];
  var w = type === 'ozel' ? 10.4 : type === 'atli' ? 14 : 9, h = type === 'ozel' ? 10 : type === 'atli' ? 13.5 : 11, cv = document.createElement('canvas');
  cv.width = Math.ceil(w * px); cv.height = Math.ceil(h * px); cv.ox = w / 2; cv.oy = h - 0.7; cv.w = w; cv.h = h;
  var c = cv.getContext('2d'); c.scale(px, px); c.translate(w / 2, h - 0.7); c.lineCap = 'round'; c.lineJoin = 'round';
  if (type === 'ozel') { kuCatapult(c, up, fr === 3, col); return MD_SPR[key] = cv; }
  if (dir < 0) c.scale(-1, 1);
  ({ atli: mdHorse, okcu: mdArcher, kilic: mdSpear })[type](c, col, up, [0, 0.55, -0.55, 0][fr], fr === 3, flag);
  return MD_SPR[key] = cv;
}
/* çizim yardımcıları: her şey sağa bakar, sola bakan kare aynalanır. Üç tür siluetinden tanınsın diye:
   mızraklı = dik uzun mızrak ve iri kalkan, okçu = kukuleta ve koca yay, atlı = yandan at ve örtüsü */
var MD_O = '#1a130d';
function mdShade2(h, f) { return '#' + mdShade(h, f).match(/\d+/g).map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join(''); }
function mdL(c, x1, y1, x2, y2, s, lw, o) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); if (o) { c.strokeStyle = MD_O; c.lineWidth = lw + 0.3; c.stroke(); } c.strokeStyle = s; c.lineWidth = lw; c.stroke(); }
function mdE(c, x, y, rx, ry, f, o, a) { c.beginPath(); c.ellipse(x, y, rx, ry, a || 0, 0, 7); if (o) { c.strokeStyle = MD_O; c.lineWidth = 0.34; c.stroke(); } c.fillStyle = f; c.fill(); }
function mdF(c, d, f, o) { var P = new Path2D(d); if (o) { c.strokeStyle = MD_O; c.lineWidth = 0.36; c.stroke(P); } c.fillStyle = f; c.fill(P); }
function mdTorso(c, y, col, up) {
  mdF(c, 'M-.95 ' + (y - 3.2) + 'Q0 ' + (y - 3.75) + ' .95 ' + (y - 3.2) + 'L1.1 ' + (y - 1.2) + 'Q0 ' + (y - 0.85) + ' -1.1 ' + (y - 1.2) + 'Z', col, 1);
  c.globalAlpha = 0.55; mdF(c, 'M-.95 ' + (y - 3.2) + 'L-.2 ' + (y - 3.5) + 'L-.45 ' + (y - 1.05) + 'L-1.1 ' + (y - 1.2) + 'Z', mdShade(col, 0.4)); mdF(c, 'M.5 ' + (y - 3.35) + 'L.95 ' + (y - 3.2) + 'L1.1 ' + (y - 1.2) + 'L.6 ' + (y - 1) + 'Z', mdShade(col, -0.5)); c.globalAlpha = 1;
  mdL(c, -0.98, y - 1.95, 0.98, y - 1.95, '#3c2716', 0.3);
}
function mdHelm(c, x, y, up) {
  mdE(c, x, y, 0.8, 0.82, up ? '#8d98a2' : '#dcab82', 1); mdF(c, 'M' + (x - 0.88) + ' ' + (y - 0.05) + 'Q' + (x - 0.9) + ' ' + (y - 1.05) + ' ' + x + ' ' + (y - 1.45) + 'Q' + (x + 0.9) + ' ' + (y - 1.05) + ' ' + (x + 0.88) + ' ' + (y - 0.05) + 'Z', '#aab5bf', 1);
  mdE(c, x - 0.32, y - 0.62, 0.24, 0.36, '#f4f8fb', 0, 0.4); if (!up) mdL(c, x + 0.35, y - 0.15, x + 0.35, y + 0.35, '#5b646c', 0.2);
}
function mdSpear(c, col, up, sw, hit) {
  mdE(c, 0.2, 0, 1.5, 0.52, 'rgba(10,14,6,.4)'); mdL(c, -0.45, -1.7, -0.5 + sw * 0.5, -0.15, '#33241a', 0.6); mdL(c, 0.45, -1.7, 0.5 - sw * 0.5, -0.15, '#33241a', 0.6);
  var a = hit ? [-1.6, -2.2] : [1.35, -0.3], b = hit ? [4.2, -3.4] : [1.55, -9.2];
  if (!hit) { mdL(c, a[0], a[1], b[0], b[1], '#9a6f3e', 0.32, 1); mdF(c, 'M1.55 -10.2L1.95 -9.2L1.55 -8.5L1.15 -9.2Z', '#eef4f8', 1); }
  mdTorso(c, 0, col, up); mdHelm(c, 0, -4.1, up);
  if (hit) { mdL(c, a[0], a[1], b[0], b[1], '#9a6f3e', 0.32, 1); mdF(c, 'M4.45 -3.45L3.7 -3.75L3.5 -3.2L3.75 -2.85Z', '#eef4f8', 1); }
  var x = up ? 0.15 : -0.35; mdF(c, 'M' + (x - 1.25) + ' -3.5Q' + x + ' -4.05 ' + (x + 1.25) + ' -3.5Q' + (x + 1.35) + ' -1.6 ' + x + ' -.45Q' + (x - 1.35) + ' -1.6 ' + (x - 1.25) + ' -3.5Z', '#f0e8d4', 1);
  mdF(c, 'M' + (x - 1) + ' -3.35Q' + x + ' -3.8 ' + (x + 1) + ' -3.35Q' + (x + 1.05) + ' -1.75 ' + x + ' -.8Q' + (x - 1.05) + ' -1.75 ' + (x - 1) + ' -3.35Z', mdShade(col, -0.18)); mdL(c, x, -3.5, x, -1, '#f0e8d4', 0.3); mdL(c, x - 0.9, -2.5, x + 0.9, -2.5, '#f0e8d4', 0.3);
}
function mdArcher(c, col, up, sw, hit) {
  mdE(c, 0.2, 0, 1.4, 0.5, 'rgba(10,14,6,.4)'); mdL(c, -0.45, -1.7, -0.5 + sw * 0.5, -0.15, '#6b4c2e', 0.55); mdL(c, 0.45, -1.7, 0.5 - sw * 0.5, -0.15, '#6b4c2e', 0.55);
  // sadak ve beyaz tüylü oklar
  mdL(c, -0.7, -1.7, -1.55, -3.9, '#6a4526', 0.75, 1); [-1.95, -1.6, -1.25].forEach(function (x) { mdL(c, x + 0.05, -4, x - 0.12, -4.75, '#fbf6e6', 0.3); });
  mdTorso(c, 0, mdShade2(col, 0.22), up);
  // kukuleta: sivri arkalı
  mdE(c, 0.1, -4.1, 0.72, 0.78, '#dcab82', 1); mdF(c, 'M-1.5 -4.9Q-.6 -5.6 .35 -5.2Q.85 -4.9 .72 -4.35Q.2 -4.75 -.2 -4.2Q-.35 -3.6 .1 -3.15Q-.9 -3 -1 -3.8Q-1 -4.5 -1.5 -4.9Z', mdShade(col, -0.35), 1);
  // yay: insandan iri, açık renk
  var x = 1.35, d = hit ? 0.95 : 0.5; c.beginPath(); c.moveTo(x - d, -6.3); c.quadraticCurveTo(x + 1.75, -5.2, x + 1.15, -3); c.quadraticCurveTo(x + 1.75, -0.8, x - d, 0.2); c.strokeStyle = MD_O; c.lineWidth = 0.68; c.stroke(); c.strokeStyle = '#e0b066'; c.lineWidth = 0.38; c.stroke();
  var px = hit ? -0.55 : x - d; mdL(c, x - d, -6.3, px, -3, '#fffbe8', 0.16); mdL(c, px, -3, x - d, 0.2, '#fffbe8', 0.16);
  mdL(c, 0.6, -3.1, x + 1, -3, '#dcab82', 0.5, 1); if (hit) { mdL(c, -0.5, -3, 3.4, -3, '#f7efd8', 0.24); mdF(c, 'M3.9 -3L3.2 -3.35L3.2 -2.65Z', '#eef4f8'); }
}
function mdHorse(c, col, up, sw, hit, flag) {
  var hc = up ? '#5d3a20' : '#7a4c2a', hd = '#3b2210', dk = mdShade(col, -0.3); c.save(); c.scale(1.12, 1.12);
  mdE(c, 0.1, 0, 3.1, 0.75, 'rgba(10,14,6,.4)');
  [[-1.5, sw], [-1.05, -sw], [1.2, -sw], [1.6, sw]].forEach(function (l, i) { mdL(c, l[0], -1.9, l[0] + l[1] * 1.5, -0.95, i % 2 ? hc : hd, 0.5, 1); mdL(c, l[0] + l[1] * 1.5, -0.95, l[0] + l[1] * 1.1, -0.1, i % 2 ? hc : hd, 0.36, 1); });
  c.beginPath(); c.moveTo(-2.1, -3); c.quadraticCurveTo(-3.3, -2.8 - sw * 0.5, -3.1, -1.2); c.strokeStyle = MD_O; c.lineWidth = 0.9; c.stroke(); c.strokeStyle = hd; c.lineWidth = 0.6; c.stroke();
  mdF(c, 'M-2.3 -2.6Q-2.2 -3.6 -.8 -3.5Q.6 -3.3 1.5 -3.7Q2.1 -4.5 2.5 -5.3Q2.75 -5.95 3.15 -5.6Q3.3 -5.3 4.15 -4.65Q4.5 -4.2 4.1 -3.95Q3.5 -3.85 3.1 -4.3Q2.8 -3.3 2.3 -2.4Q1.9 -1.45 .6 -1.6Q-1.2 -1.4 -2 -1.7Q-2.4 -2 -2.3 -2.6Z', hc, 1);
  c.beginPath(); c.moveTo(1.35, -3.8); c.quadraticCurveTo(1.9, -4.8, 2.6, -5.6); c.strokeStyle = hd; c.lineWidth = 0.55; c.stroke(); mdE(c, 3.25, -4.95, 0.13, 0.13, '#0e0805');
  // at örtüsü: ülke rengi, açık kenarlı
  mdF(c, 'M-2.35 -3.05Q-1.2 -3.75 -.2 -3.45Q.9 -3.3 1.65 -3.75L2.35 -2.7Q2.2 -2.2 2.1 -1.95Q1.5 -1.7 .9 -2.05Q.3 -2.25 -.2 -2.1Q-1.2 -1.45 -2.3 -1.75Q-2.6 -2.4 -2.35 -3.05Z', col, 1); c.beginPath(); c.moveTo(-2.25, -1.98); c.quadraticCurveTo(-1.2, -1.7, -0.2, -2.32); c.quadraticCurveTo(0.4, -2.45, 1, -2.25); c.quadraticCurveTo(1.6, -1.95, 2.1, -2.18); c.strokeStyle = '#f0e2b4'; c.lineWidth = 0.24; c.stroke();
  c.globalAlpha = 0.4; mdF(c, 'M-2.3 -3Q-1.2 -3.7 -.2 -3.4L-.3 -2.7Q-1.3 -2.9 -2.4 -2.4Z', '#fff'); c.globalAlpha = 1;
  c.translate(-0.25, 0); mdL(c, 0.1, -3.2, 0.55, -1.6, dk, 0.62, 1); mdTorso(c, -2.1, dk, up); mdHelm(c, 0.05, -6.2, up);
  mdL(c, -0.1, -7.55, -1.1, -7.9, '#f0e2b4', 0.42, 1); // sorguç
  if (hit) { mdL(c, -1.6, -4.1, 5.6, -3.2, '#a87b46', 0.32, 1); mdF(c, 'M6.3 -3.1L5.4 -3.55L5.35 -2.85Z', '#eef4f8', 1); }
  else { mdL(c, 0.7, -2.9, 2.7, -9.6, '#a87b46', 0.32, 1); mdF(c, 'M2.95 -10.4L3.05 -9.4L2.4 -9.6Z', '#eef4f8', 1); if (flag) mdF(c, 'M2.6 -9.2L-.4 -9.3L.4 -8.35L-.5 -7.4L2.1 -7.5Z', col, 1); }
  mdE(c, -0.75, -4.05, 0.72, 0.95, '#f0e8d4', 1); mdE(c, -0.75, -4.05, 0.48, 0.7, col);
  c.restore();
}
/* tür işareti: sancağın yanında, taraf renginde */
var MD_BDG = {};
function mdBadge(type, col, side) {
  var k = type + col + side; if (!MD_BDG[k]) MD_BDG[k] = svgImage('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34" width="68" height="68"><circle cx="17" cy="17" r="15.5" fill="' + mdShade(col, -0.35) + '" stroke="' + (side ? '#ff8a70' : '#d9f5c8') + '" stroke-width="2.6"/><g transform="translate(5.6 5.6) scale(.95)">' + (type === 'ozel' ? '<path d="M4 20h16M7 20l5-11 5 11M5 13L19 5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/><circle cx="19.500" cy="5" r="2.600" fill="#fff"/>' : type === 'kilic' ? '<path d="M5 21L17.500 6.500" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><path d="M20.500 3l-1.300 5.600-4.200-3.700z" fill="#fff"/><path d="M4.500 5.500q4-2 7 0 .5 5-3.500 8-4-3-3.500-8z" fill="#fff"/>' : ART.specInfo(type).icon) + '</g></svg>');
  return MD_BDG[k];
}
function svgImage(s) { var im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); return im; }

/* ---------- savaş ---------- */
function startMeydan(a, d, done) {
  var G = B.G, P = G.player, S = mdCreate(G, a, d, Math.random), root = document.createElement('section');
  if (B.phase === 'player') persistGame(); // oyun savaşta kapanırsa saldırıdan önceki hâle dönülür
  var foeF = a.f === P ? d.f : a.f, cols = [FACTIONS[G.factions[P].id].col, foeF < 0 ? NEUTRAL_COL : FACTIONS[G.factions[foeF].id].col];
  // iki ülkenin rengi birbirine çok yakınsa düşman koyulaşır
  var rgb = function (h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, p0 = rgb(cols[0]), p1 = rgb(cols[1]);
  if (Math.abs(p0[0] - p1[0]) + Math.abs(p0[1] - p1[1]) + Math.abs(p0[2] - p1[2]) < 70) cols[1] = '#4a4038';
  root.id = 'meydan';
  root.innerHTML = '<canvas id="mdCv"></canvas><div class="mdtop"><button class="hbtn" id="mdFlee" aria-label="Geri çekil">' + I.flag + '</button><div class="mdbal">' + ART.flag(G.factions[P].id, 'fl mini') + '<span class="mdbar"><i id="mdBal"></i></span>' + (foeF < 0 ? '' : ART.flag(G.factions[foeF].id, 'fl mini')) + '<b id="mdClock"></b></div>' +
    '<button class="hbtn" id="mdSpeed">1×</button><button class="hbtn" id="mdPause" aria-label="Duraklat">❚❚</button></div><div class="mdmsg" id="mdMsg" hidden></div>' +
    '<div class="mdstart" id="mdStart"><p>' + (S.wall ? kuTip(S) : 'Birliğine dokun, parmağınla yolunu çiz. Yol düşmanda biterse saldırır.') + '</p><button class="btn" id="mdBegin">Savaşı başlat</button></div><div class="mdcards" id="mdCards"></div>';
  $('#app').appendChild(root);
  MDU = { S: S, G: G, a: a, d: d, done: done, root: root, cols: cols, pause: true, begun: false, speed: 1, acc: 0, last: 0, sel: 0, drag: null, sol: {}, fx: [], snd: {}, msgT: 0, bal0: 0 };
  S.regs.forEach(function (r) { MDU.sol[r.id] = []; var n = mdCount(r); for (var i = 0; i < n; i++) { var s = mdSlot(r, i, n); MDU.sol[r.id].push({ x: s.x, y: s.y, j: Math.random(), k: Math.random() }); } });
  mdResize(); mdCards();
  $('#mdPause').onclick = function () { SFX.tap(); if (!MDU.begun) { mdBegin(); return; } MDU.pause = !MDU.pause; mdBtns(); };
  $('#mdSpeed').onclick = function () { SFX.tap(); MDU.speed = MDU.speed === 1 ? 2 : MDU.speed === 2 ? 4 : 1; mdBtns(); };
  $('#mdBegin').onclick = mdBegin;
  $('#mdFlee').onclick = function () {
    var b = $('#mdFlee'); SFX.tap();
    if (b.dataset.sure) { mdRetreat(S); return; }
    b.dataset.sure = 1; b.classList.add('sure'); b.innerHTML = 'Çekil?'; setTimeout(function () { if (b.isConnected) { delete b.dataset.sure; b.classList.remove('sure'); b.innerHTML = I.flag; } }, 2500);
  };
  var cv = $('#mdCv'); cv.onpointerdown = mdDown; cv.onpointermove = mdMove; cv.onpointerup = mdUpP; cv.onpointercancel = function () { MDU.drag = null; };
  window.addEventListener('resize', mdResize); document.addEventListener('visibilitychange', mdHide);
  SFX.turn(); requestAnimationFrame(mdLoop);
}
function mdHide() { if (MDU && document.hidden && MDU.begun) { MDU.pause = true; mdBtns(); } }
function mdBegin() { SFX.tap(); MDU.begun = true; MDU.pause = false; $('#mdStart').hidden = true; mdBtns(); }
function mdBtns() { $('#mdPause').textContent = MDU.pause ? '▶' : '❚❚'; $('#mdPause').classList.toggle('on', MDU.pause); $('#mdSpeed').textContent = MDU.speed + '×'; }
function mdSay(t, bad) { var m = $('#mdMsg'); m.textContent = t; m.className = 'mdmsg' + (bad ? ' bad' : ''); m.hidden = false; clearTimeout(MDU.msgT); MDU.msgT = setTimeout(function () { m.hidden = true; }, 1900); }

function mdCount(r) { return Math.ceil((r.men - 0.001) / (r.type === 'ozel' ? 10 : r.type === 'atli' ? 2 : 1)); } // mancınık: 10 asker bir makine; atlı iri çizildiği için iki kişi bir at
/* sıradaki askerin yeri: birlik yönüne dik saflar; surda iki sıra yan yana */
function mdSlot(r, i, n) {
  if (kuOnWall(MDU.S, r)) { var L = Math.ceil(n / 2), o = MDU.S.wall.o; return { x: r.x + ((i % L) - (L - 1) / 2) * 1.35 + (i < L ? 0 : 0.6), y: r.y - o * (i < L ? 0 : 1.1) }; }
  if (r.type === 'ozel') return { x: r.x + (i - (n - 1) / 2) * 9.5, y: r.y + (i % 2) * 2 };
  var horse = r.type === 'atli', per = Math.min(n, horse ? 4 : r.type === 'okcu' ? 8 : MD_T[r.type].w), row = Math.floor(i / per), inRow = Math.min(per, n - row * per);
  var gx = horse ? 5.2 : r.type === 'okcu' ? 2.75 : 2.05, gy = horse ? 4.9 : r.type === 'okcu' ? 3.5 : 2.5, sh = r.type === 'okcu' && row % 2 ? gx / 2 : 0, rows = Math.ceil(n / per), side = ((i % per) - (inRow - 1) / 2) * gx + sh, dep = ((rows - 1) / 2 - row) * gy;
  var c = Math.cos(r.face), s = Math.sin(r.face);
  return { x: r.x + c * dep - s * side, y: r.y + s * dep + c * side };
}
function mdResize() {
  if (!MDU) return; var cv = $('#mdCv'), W0 = MDU.root.clientWidth, H0 = MDU.root.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1), top = 58, bot = 104;
  cv.width = Math.round(W0 * dpr); cv.height = Math.round(H0 * dpr); MDU.dpr = dpr; MDU.W = W0; MDU.H = H0;
  MDU.tilt = 0.68; var k = Math.min(W0 / MW, (H0 - top - bot) / (MH * MDU.tilt)); if (W0 < H0) k = Math.max(k, Math.min(W0 / MW, (H0 - top - 60) / (MH * MDU.tilt)));
  MDU.k = k; MDU.ox = (W0 - MW * k) / 2; MDU.oy = top + Math.max(0, (H0 - top - bot - MH * MDU.tilt * k) / 2);
  mdGround();
}
function mdP(x, y) { return { x: MDU.ox + x * MDU.k, y: MDU.oy + (y * MDU.tilt - mdHeight(MDU.S, x, y) * 7) * MDU.k }; }
function mdInv(px, py) { var x = (px - MDU.ox) / MDU.k, y = (py - MDU.oy) / MDU.k / MDU.tilt; for (var i = 0; i < 3; i++) y = ((py - MDU.oy) / MDU.k + mdHeight(MDU.S, x, y) * 7) / MDU.tilt; return { x: x, y: y }; }
/* ova zemini: bir kez çizilir; ölenler de bu katmana işlenir */
function mdGround() {
  var u = MDU, cv = u.gr = document.createElement('canvas'); cv.width = Math.round(u.W * u.dpr); cv.height = Math.round(u.H * u.dpr);
  var c = cv.getContext('2d'), R = rng(77 + u.a.id), S = u.S, k = u.k; c.scale(u.dpr, u.dpr);
  var g = c.createLinearGradient(0, 0, 0, u.H); g.addColorStop(0, '#7d9255'); g.addColorStop(0.5, '#8a9c58'); g.addColorStop(1, '#6f8548'); c.fillStyle = g; c.fillRect(0, 0, u.W, u.H);
  var i, x, y, p, tones = ['rgba(176,176,96,.16)', 'rgba(70,98,44,.16)', 'rgba(150,132,80,.13)', 'rgba(96,124,56,.18)'];
  for (i = 0; i < 90; i++) { c.beginPath(); c.ellipse(R() * u.W, R() * u.H, (8 + R() * 22) * k, (3 + R() * 8) * k, R() * 0.5 - 0.25, 0, 7); c.fillStyle = tones[i % 4]; c.fill(); }
  // patika
  c.beginPath(); c.moveTo(-10, u.oy + 128 * u.tilt * k); c.bezierCurveTo(u.W * 0.3, u.oy + 100 * u.tilt * k, u.W * 0.6, u.oy + 150 * u.tilt * k, u.W + 10, u.oy + 84 * u.tilt * k); c.strokeStyle = 'rgba(168,144,96,.32)'; c.lineWidth = 4.2 * k; c.stroke(); c.strokeStyle = 'rgba(196,172,120,.25)'; c.lineWidth = 2.2 * k; c.stroke();
  // tepe: eğime göre ışık ve gölge
  var h = S.hill, hn = 56, hc = document.createElement('canvas'), hx = hc.getContext('2d'), im = hx.createImageData(hn, hn); hc.width = hc.height = hn; im = hx.createImageData(hn, hn);
  for (i = 0; i < hn; i++) for (var jj = 0; jj < hn; jj++) {
    x = h.x + (jj / (hn - 1) - 0.5) * 112; y = h.y + (i / (hn - 1) - 0.5) * 104; var z = mdHeight(S, x, y), l = (mdHeight(S, x + 1.5, y) - mdHeight(S, x - 1.5, y)) * 5 + (mdHeight(S, x, y + 1.5) - mdHeight(S, x, y - 1.5)) * 5, o = (i * hn + jj) * 4;
    var hi = l > 0, al = hi ? Math.min(0.5, l * 0.9 + z * 0.12) : Math.min(0.55, -l * 1.05); im.data[o] = hi ? 246 : 24; im.data[o + 1] = hi ? 240 : 38; im.data[o + 2] = hi ? 170 : 12; im.data[o + 3] = al * 255;
  }
  hx.putImageData(im, 0, 0); p = mdP(h.x, h.y); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(hc, p.x - 56 * k, p.y + 5 * k - 52 * u.tilt * k, 112 * k, 104 * u.tilt * k);
  for (i = 0; i < 420; i++) { x = R() * u.W; y = R() * u.H; var t = (0.7 + R()) * k; c.beginPath(); c.moveTo(x, y); c.lineTo(x - t * 0.4, y - t); c.moveTo(x, y); c.lineTo(x + t * 0.3, y - t * 1.1); c.strokeStyle = i % 3 ? 'rgba(52,74,30,.4)' : 'rgba(206,204,128,.4)'; c.lineWidth = Math.max(0.6, 0.22 * k); c.stroke(); }
  for (i = 0; i < 60; i++) { c.beginPath(); c.arc(R() * u.W, R() * u.H, 0.32 * k, 0, 7); c.fillStyle = ['#e9dfb0', '#d9b34c', '#c9d3e6'][i % 3]; c.fill(); }
  // kenar ağaçları
  for (i = 0; i < 26; i++) {
    var ed = i % 2, tx = (ed ? 97 + R() * 9 : 3 - R() * 9), ty = R() * MH; p = mdP(tx, ty); var q = (2.6 + R() * 1.8) * k;
    c.beginPath(); c.ellipse(p.x + q * 0.3, p.y, q * 1.1, q * 0.45, 0, 0, 7); c.fillStyle = 'rgba(16,24,8,.35)'; c.fill();
    [[0, -0.9, 1, '#2f4a22'], [-0.35, -1.35, 0.75, '#416130'], [0.3, -1.5, 0.65, '#4d7038'], [-0.3, -1.75, 0.42, '#6d8f4a']].forEach(function (b) { c.beginPath(); c.arc(p.x + b[0] * q, p.y + b[1] * q, b[2] * q, 0, 7); c.fillStyle = b[3]; c.fill(); });
  }
  if (S.wall) kuCity(c);
  (u.dead || []).forEach(function (b) { mdCorpse(b); });
}
function mdCorpse(b) {
  var c = MDU.gr.getContext('2d'), p = mdP(b.x, b.y), k = MDU.k; c.save(); c.translate(p.x, p.y); c.rotate(b.a); c.globalAlpha = 0.75;
  c.fillStyle = 'rgba(20,16,8,.4)'; c.beginPath(); c.ellipse(0, 0.2 * k, 1.9 * k, 0.8 * k, 0, 0, 7); c.fill();
  if (b.h) { c.fillStyle = '#5a3820'; c.beginPath(); c.ellipse(-0.6 * k, 0, 2 * k, 0.8 * k, 0, 0, 7); c.fill(); }
  c.fillStyle = mdShade(b.col, -0.3); c.fillRect(-0.9 * k, -0.5 * k, 1.9 * k, 0.95 * k); c.fillStyle = '#9aa4ad'; c.beginPath(); c.arc(1.35 * k, 0, 0.6 * k, 0, 7); c.fill(); c.restore();
}

/* ---------- dokunma ---------- */
function mdHitReg(q, side, rad) { var best = null; MDU.S.regs.forEach(function (r) { if ((side !== undefined && r.side !== side) || !mdUp(r)) return; var L = Math.hypot(r.x - q.x, (r.y - 1.5 - (kuOnWall(MDU.S, r) ? KU_H : 0) - q.y) * 0.85); if (L < rad && (!best || L < best.L)) best = { r: r, L: L }; }); return best && best.r; }
function mdEvt(e) { var b = $('#mdCv').getBoundingClientRect(); return mdInv(e.clientX - b.left, e.clientY - b.top); }
function mdDown(e) {
  if (!MDU || MDU.S.over || MDU.drag) return; e.preventDefault();
  var q = mdEvt(e), r = mdHitReg(q, 0, 13);
  var sel = mdGet(MDU.S, MDU.sel);
  if (r) { MDU.sel = r.id; SFX.sel(); mdCards(); } else if (!sel || !mdUp(sel)) return;
  MDU.drag = { id: MDU.sel, own: !!r, pts: [], q: q, moved: false, pid: e.pointerId, x0: e.clientX, y0: e.clientY };
  try { $('#mdCv').setPointerCapture(e.pointerId); } catch (x) {}
}
function mdMove(e) {
  var D = MDU && MDU.drag; if (!D || e.pointerId !== D.pid) return; var q = mdEvt(e); D.q = q;
  if (Math.hypot(e.clientX - D.x0, e.clientY - D.y0) > 10) D.moved = true;
  var l = D.pts[D.pts.length - 1] || mdGet(MDU.S, D.id); if (D.moved && Math.hypot(q.x - l.x, q.y - l.y) > 6) D.pts.push({ x: Math.max(5, Math.min(MW - 5, q.x)), y: Math.max(5, Math.min(MH - 5, q.y)) });
}
function mdUpP(e) {
  var D = MDU && MDU.drag; if (!D || e.pointerId !== D.pid) return; MDU.drag = null;
  var r = mdGet(MDU.S, D.id); if (!r || !mdUp(r) || (D.own && !D.moved)) return; // yalnız seçim
  var q = mdEvt(e), foe = mdHitReg(q, 1, 12), way = D.moved && D.own ? D.pts.slice() : [];
  if (foe) { way = way.filter(function (p) { return Math.hypot(p.x - foe.x, p.y - foe.y) > 14; }); mdOrder(MDU.S, r, r.rng && r.ammo > 0 && way.length < 4 ? [] : way, foe.id); MDU.fx.push({ k: 'ring', r: foe.id, t: 0, col: '#ff7a5c' }); }
  else { way.push({ x: Math.max(5, Math.min(MW - 5, q.x)), y: Math.max(5, Math.min(MH - 5, q.y)) }); mdOrder(MDU.S, r, way, 0); }
  var W = MDU.S.wall; if (W && r.type !== 'kilic' && !r.in && MDU.S.att === 0 && kuNearOpen(MDU.S, r) === null && kuQ(MDU.S, foe ? foe.y : q.y) < 4 && !(foe && r.rng)) mdSay('Önce kapı ya da gedik açılmalı', true);
  SFX.tap();
}

/* ---------- döngü ---------- */
function mdLoop(ts) {
  var u = MDU; if (!u) return; var dt = Math.min(0.1, (ts - (u.last || ts)) / 1000); u.last = ts; var S = u.S;
  if (!u.pause && !S.over) {
    u.acc += dt * u.speed; var n = 0; while (u.acc >= 1 / 30 && n++ < 14 && !S.over) { mdStep(S, 1 / 30); u.acc -= 1 / 30; } if (n >= 14) u.acc = 0;
    mdEvents(ts);
  }
  mdSoldiers(u.pause ? 0 : dt * u.speed); mdDraw(ts / 1000, dt);
  if (ts - (u.uiT || 0) > 250) { u.uiT = ts; mdHud(); }
  if (S.over && !u.end) { u.end = true; mdHud(); setTimeout(mdFinish, S.over.why === 'retreat' ? 300 : 1300); if (S.over.why === 'time') mdSay('Hava karardı'); }
  requestAnimationFrame(mdLoop);
}
function mdEvents(ts) {
  var u = MDU, S = u.S, once = function (k, gap, fn) { if (!u.snd[k] || ts - u.snd[k] > gap) { u.snd[k] = ts; fn(); } };
  S.ev.splice(0).forEach(function (e) {
    var mine = e.r.side === 0, nm = MD_T[e.r.type].name;
    if (e.t === 'arrow') { once('arrow', 500, SFX.arrow); e.r.shotT = S.t; }
    else if (e.t === 'charge') { SFX.hit(); u.fx.push({ k: 'dust', x: e.r.x, y: e.r.y, t: 0 }); u.shake = 0.25; if (mine) mdSay('Hücum!'); }
    else if (e.t === 'stop') { SFX.hit(); u.fx.push({ k: 'dust', x: e.r.x, y: e.r.y, t: 0 }); mdSay(mine ? 'Atlın mızraklara çarptı' : 'Mızraklar atlıyı durdurdu', mine); }
    else if (e.t === 'rout') { (mine ? SFX.lost : SFX.turn)(); mdSay(mine ? nm + ' birliğin kaçıyor!' : 'Düşman ' + nm.toLocaleLowerCase('tr') + ' birliği bozuldu', mine); }
    else if (e.t === 'dead') { SFX.kill(); mdSay(mine ? nm + ' birliğin yok oldu' : 'Düşman ' + nm.toLocaleLowerCase('tr') + ' birliği yok oldu', mine); }
    else if (e.t === 'gate') { SFX.kill(); u.fx.push({ k: 'dust', x: S.wall.gate.x, y: S.wall.y, t: 0 }); u.shake = 0.3; mdSay(mine ? 'Kapı kırıldı!' : 'Kapıyı kırdılar!', !mine); }
    else if (e.t === 'breach') { SFX.kill(); u.fx.push({ k: 'dust', x: S.wall.brk.x, y: S.wall.y, t: 0 }); u.shake = 0.5; mdSay(mine ? 'Surda gedik açıldı!' : 'Surda gedik açtılar!', !mine); }
    else if (e.t === 'over') { SFX.turn(); mdSay(mine ? 'Surları aştın' : 'Surları aştılar', !mine); }
    else if (e.t === 'rock') { SFX.arrow(); e.r.shotT = S.t; }
    else if (e.t === 'thud') { once('thud', 300, SFX.hit); u.fx.push({ k: 'dust', x: e.x, y: e.y, t: 0.25 }); }
    else if (e.t === 'stone') u.fx.push({ k: 'stone', x: e.r.x + (Math.random() - 0.5) * 12, y: e.r.y, x2: e.x + (Math.random() - 0.5) * 8, y2: e.y, t: 0 });
    else if (e.t === 'gen') { SFX.lost(); mdSay(e.r.gen.name + ' yaralandı', mine); }
  });
  if (S.regs.some(function (r) { return mdUp(r) && r.ram; })) once('ram', 1100, SFX.hit);
  if (S.regs.some(function (r) { return mdUp(r) && r.foe; })) once('clash', 850, SFX.hit);
  if (S.regs.some(function (r) { return r.type === 'atli' && r.moving && mdAlive(r); })) once('gallop', 1500, function () { AUDIO.play('gallop'); });
  else if (S.regs.some(function (r) { return r.moving && mdAlive(r); })) once('step', 1300, SFX.step);
}
function mdSoldiers(dt) {
  var u = MDU; u.dead = u.dead || [];
  u.S.regs.forEach(function (r) {
    var L = u.sol[r.id], n = mdCount(r), foe = r.foe ? mdGet(u.S, r.foe) : null;
    if (r.st === 'gone' && r.fled) { L.length = 0; return; }
    while (L.length > n) { // önce ön saftakiler düşer
      var i = Math.floor(Math.random() * Math.min(L.length, MD_T[r.type].w + 3)), s = L.splice(i, 1)[0], b = { x: s.x, y: s.y, a: Math.random() * 6.3, col: u.cols[r.side], h: r.type === 'atli' && Math.random() < 0.6 }; u.dead.push(b); mdCorpse(b);
    }
    if (!dt) return;
    var v = r.spd * (r.st === 'rout' ? 1.7 : 1.9) * dt;
    L.forEach(function (s, i) {
      var t = mdSlot(r, i, L.length);
      if (r.st === 'rout') { t.x += (s.j - 0.5) * 16; t.y += (s.k - 0.5) * 16; }
      else if (foe) { var a = Math.atan2(foe.y - r.y, foe.x - r.x), pu = i < MD_T[r.type].w * 2 ? 1.8 + 1.5 * Math.sin(u.S.t * 2.2 + s.j * 20) : 0.6; t.x += Math.cos(a) * pu + (s.j - 0.5) * 1.6; t.y += Math.sin(a) * pu + (s.k - 0.5) * 1.6; }
      else { t.x += (s.j - 0.5) * 0.6; t.y += (s.k - 0.5) * 0.6; }
      var dx = t.x - s.x, dy = t.y - s.y, D = Math.hypot(dx, dy), m = Math.min(D, v); s.go = D > 0.35; if (D > 0.01) { s.x += dx / D * m; s.y += dy / D * m; }
    });
  });
}
function mdDraw(T, dt) {
  var u = MDU, S = u.S, c = $('#mdCv').getContext('2d'), k = u.k, dpr = u.dpr;
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(u.gr, 0, 0);
  if (u.shake > 0) u.shake -= dt; var sx = u.shake > 0 ? Math.sin(T * 70) * 2 : 0; c.setTransform(dpr, 0, 0, dpr, sx * dpr, 0);
  // seçim, yollar
  S.regs.forEach(function (r) {
    if (!mdUp(r)) return; var p = mdP(r.x, r.y), on = r.id === u.sel;
    c.save(); c.translate(p.x, p.y); c.scale(1, u.tilt); c.rotate(r.face); c.beginPath(); c.ellipse(0, 0, (r.type === 'atli' ? 9.5 : 6) * k, 12 * k, 0, 0, 7);
    c.fillStyle = r.side ? 'rgba(150,30,20,.13)' : on ? 'rgba(255,236,170,.24)' : 'rgba(30,60,120,.12)'; c.fill(); if (on) { c.strokeStyle = '#ffe9a6'; c.lineWidth = 2; c.stroke(); } c.restore();
    if (r.side === 0 && (r.way.length || r.tgt) && !(r.shoot)) {
      var tg = r.tgt ? mdGet(S, r.tgt) : null; c.beginPath(); c.moveTo(p.x, p.y); r.way.forEach(function (w) { var q = mdP(w.x, w.y); c.lineTo(q.x, q.y); }); if (tg) { var q2 = mdP(tg.x, tg.y); c.lineTo(q2.x, q2.y); }
      c.setLineDash([6, 6]); c.lineDashOffset = -T * 14; c.strokeStyle = tg ? 'rgba(255,120,90,.9)' : 'rgba(255,255,255,.75)'; c.lineWidth = 2.2; c.stroke(); c.setLineDash([]);
    }
  });
  var D = u.drag; if (D && D.moved) { var r0 = mdGet(S, D.id), f0 = mdHitReg(D.q, 1, 12); if (r0) { var s0 = mdP(r0.x, r0.y); c.beginPath(); c.moveTo(s0.x, s0.y); if (D.own) D.pts.forEach(function (w) { var q = mdP(w.x, w.y); c.lineTo(q.x, q.y); }); var e0 = f0 ? mdP(f0.x, f0.y) : mdP(D.q.x, D.q.y); c.lineTo(e0.x, e0.y); c.strokeStyle = f0 ? '#ff7a5c' : '#fff'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.stroke(); c.beginPath(); c.arc(e0.x, e0.y, f0 ? 20 : 8, 0, 7); c.stroke(); } }
  var W = S.wall, KL = W ? kuLayers() : null; if (W) { if (!W.side) c.globalAlpha = 1; }
  // askerler: derinliğe göre sıralı
  var all = []; S.regs.forEach(function (r) { if (!mdAlive(r)) return; var ow = W && kuOnWall(S, r); u.sol[r.id].forEach(function (s) { all.push([s, r, ow ? W.y + (s.y - W.y) * 0.01 + 1.5 : s.y]); }); });
  if (W) { S.regs.forEach(function (r) { if (mdUp(r) && r.climb > 0) all.push([null, r, W.y + W.o * 3.6, 'm']); }); all.push([null, null, W.y + 1.3, W.side ? 'b' : 't'], [null, null, W.side ? W.y + 1.8 : W.y + 1.35, W.side ? 't' : 'b']); if (mdP(0, W.flag.y)) all.push([null, null, W.flag.y, 'f']); }
  all.sort(function (a, b) { return a[2] - b[2]; });
  for (var i = 0; i < all.length; i++) {
    if (all[i][3]) { var z3 = all[i][3]; if (z3 === 'b') kuDrawLayer(c, KL.body); else if (z3 === 't') kuDrawLayer(c, KL.mer); else if (z3 === 'm') kuLadder(c, all[i][1]); else kuMarks(c, T); continue; }
    var s = all[i][0], r = all[i][1], up = Math.sin(r.face) < 0.15, fr = 0, cf = Math.cos(r.face), dir = Math.abs(cf) > 0.35 ? (cf > 0 ? 1 : -1) : r.side ? -1 : 1;
    if (s.go || r.moving) fr = 1 + (Math.floor(T * (r.type === 'atli' ? 9 : 6) + s.j * 2) % 2); else if (r.type === 'ozel') fr = r.shotT !== undefined && S.t - r.shotT < 0.7 ? 3 : 0; else if ((r.foe || r.ram) && !u.pause && (T * 1.6 + s.j * 5) % 1 < 0.4) fr = 3; else if (r.shoot && r.vol < 0.9) fr = 3;
    var im = mdSprite(r.type, u.cols[r.side], up, fr, k * dpr, dir, r.type === 'atli' && s.k < 0.22), z = mdP(s.x, s.y); if (W) { z.y -= kuLift(r); if (r.climb > 0 && u.sol[r.id].indexOf(s) < 9) { var li = u.sol[r.id].indexOf(s), lp = (r.climb * 2.2 + li * 0.33) % 1, la = mdP(r.x + (li % 3 - 1) * 5, W.y + W.o * (4.2 - 3.4 * lp)); z.x = la.x; z.y = la.y - (KU_H + 1) * lp * k; } }
    c.drawImage(im, z.x - im.ox * k, z.y - im.oy * k, im.w * k, im.h * k);
  }
  // oklar
  c.lineWidth = Math.max(1, 0.24 * k); S.arrows.forEach(function (w) {
    var f = w.t / w.T; if (w.rock) { for (var jr = 0; jr < 3; jr++) { var gr = Math.min(1, f + jr * 0.03), rp = mdP(w.x + (jr - 1) * 9 * (1 - gr) + (w.x2 - w.x) * gr, w.y + (w.y2 - w.y) * gr), rh = Math.sin(gr * Math.PI) * 34 * k + (w.d ? 0 : gr * 4 * k); kuEl(c, rp.x, rp.y, 1.1 * k, 0.5 * k, 'rgba(10,10,6,.25)'); kuEl(c, rp.x, rp.y - rh, 1.05 * k, 1.05 * k, '#2a251c'); kuEl(c, rp.x - 0.2 * k, rp.y - rh - 0.2 * k, 0.75 * k, 0.75 * k, '#8f897a'); } return; } for (var j = 0; j < 9; j++) {
      var g = f + (j % 3) * 0.03; if (g >= 1) continue; var ox = ((j * 37) % 17 - 8), oy = ((j * 53) % 9 - 4), a = mdP(w.x + (w.x2 - w.x) * g + ox, w.y + (w.y2 - w.y) * g + oy), h = Math.sin(g * Math.PI) * 17 * k, g2 = g + 0.035, b = mdP(w.x + (w.x2 - w.x) * g2 + ox, w.y + (w.y2 - w.y) * g2 + oy), h2 = Math.sin(Math.min(1, g2) * Math.PI) * 17 * k;
      c.beginPath(); c.moveTo(a.x, a.y - h); c.lineTo(b.x, b.y - h2); c.strokeStyle = j % 2 ? '#2a1d10' : '#5a4022'; c.stroke();
    }
  });
  // efektler
  u.fx = u.fx.filter(function (e) {
    e.t += dt; if (e.k === 'stone') { var sf = e.t / 0.45; if (sf >= 1) return false; var sp = mdP(e.x + (e.x2 - e.x) * sf, e.y + (e.y2 - e.y) * sf); kuEl(c, sp.x, sp.y - (KU_H + 4) * (1 - sf * sf) * k, 0.7 * k, 0.7 * k, '#6f695c'); return true; }
    if (e.k === 'dust') { if (e.t > 0.8) return false; for (var j = 0; j < 9; j++) { var a = j * 0.7, d = e.t * 14, p = mdP(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); c.beginPath(); c.arc(p.x, p.y, (1.4 + e.t * 3) * k, 0, 7); c.fillStyle = 'rgba(214,196,150,' + (0.4 * (1 - e.t / 0.8)).toFixed(2) + ')'; c.fill(); } }
    else { if (e.t > 0.5) return false; var r = mdGet(S, e.r), q = mdP(r.x, r.y); c.beginPath(); c.ellipse(q.x, q.y, (16 - e.t * 10) * k, (11 - e.t * 7) * k, 0, 0, 7); c.strokeStyle = e.col; c.lineWidth = 3; c.stroke(); }
    return true;
  });
  // sancak ve moral
  S.regs.forEach(function (r) {
    if (!mdAlive(r)) return; var p = mdP(r.x, r.y), w = 30; p.y -= W ? kuLift(r) : 0; var x = p.x - w / 2, y = Math.max(66, p.y - (r.type === 'atli' ? 17 : r.type === 'okcu' ? 11.5 : 14.5) * k), m = Math.max(0, r.mor) / 100;
    if (r.st === 'rout') { c.fillStyle = '#fff'; c.fillRect(p.x - 1, y - 12, 2, 16); c.beginPath(); c.moveTo(p.x, y - 12); c.lineTo(p.x + 13, y - 9 + Math.sin(T * 9) * 2); c.lineTo(p.x, y - 4); c.fill(); return; }
    c.fillStyle = 'rgba(14,16,20,.82)'; c.fillRect(x - 1.5, y - 1.5, w + 3, 9); c.fillStyle = r.side ? '#e0684f' : '#8fd07c'; c.fillRect(x, y, w * r.men / MD_MEN, 3.2); c.fillStyle = m > 0.55 ? '#f2d27a' : m > 0.28 ? '#f0953a' : '#ff4b3a'; if (m > 0.28 || Math.floor(T * 5) % 2) c.fillRect(x, y + 4, w * m, 2);
    var bd = mdBadge(r.type, u.cols[r.side], r.side); if (bd.complete) c.drawImage(bd, x - 19, y - 7.5, 20, 20);
    if (r.gen && !r.hurt) { c.font = '700 13px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffe08a'; c.strokeStyle = '#1a130d'; c.lineWidth = 3; c.strokeText('★', p.x, y - 4); c.fillText('★', p.x, y - 4); }
  });
}
function mdCards() {
  var u = MDU; $('#mdCards').innerHTML = u.S.regs.filter(function (r) { return r.side === 0; }).map(function (r) { return '<button class="mdc' + (r.id === u.sel ? ' on' : '') + '" data-r="' + r.id + '"><span class="ufig sm">' + ART.figInline(r.type, u.cols[0]) + (r.gen ? '<u>★</u>' : '') + '</span><b></b><span class="mdm"><i></i></span></button>'; }).join('');
  document.querySelectorAll('.mdc').forEach(function (b) { b.onclick = function () { var r = mdGet(u.S, +b.dataset.r); if (!mdUp(r)) return; SFX.sel(); u.sel = r.id; mdCards(); }; }); mdHud();
}
function mdHud() {
  var u = MDU, S = u.S, m = [0, 0]; S.regs.forEach(function (r) { if (mdUp(r)) m[r.side] += r.men; });
  $('#mdBal').style.width = Math.round(100 * m[0] / Math.max(1, m[0] + m[1])) + '%'; var left = Math.max(0, Math.ceil(S.lim - S.t)); $('#mdClock').textContent = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
  document.querySelectorAll('.mdc').forEach(function (b) { var r = mdGet(S, +b.dataset.r), up = mdUp(r), mo = Math.max(0, r.mor); b.classList.toggle('out', !up); b.querySelector('b').textContent = up ? Math.ceil(r.men) + (r.rng ? ' · ' + r.ammo : '') : r.men > 0 ? 'Kaçtı' : 'Yok'; var i = b.querySelector('.mdm i'); i.style.width = (up ? mo : 0) + '%'; i.className = mo > 55 ? '' : mo > 28 ? 'mid' : 'low'; });
}
function mdFinish() {
  var u = MDU; if (!u) return; var res = mdResult(u.S), win = res.win === 0, G = u.G;
  (win ? SFX.city : SFX.lost)();
  var row = function (side) { return '<div class="mdq">' + res.units.filter(function (r) { return r.side === side; }).map(function (r) { return '<div class="' + (r.hp ? '' : 'dead') + '"><div class="ufig sm">' + ART.figInline(r.type, u.cols[side]) + '</div>' + hpBar(r.hp0, r.hp) + (r.hp ? '' : '<small>Yok oldu</small>') + '</div>'; }).join('') + '</div>'; };
  modal('<div class="mdask"><h2 class="' + (win ? 'good' : 'bad') + '">' + (res.siege ? (win ? (u.S.att === 0 ? 'Surlar aşıldı, zafer senin' : 'Kuşatmayı kırdın') : res.why === 'retreat' ? 'Geri çekildin' : u.S.att === 0 ? 'Surlar dayandı' : 'Surlar düştü') : win ? 'Meydan senin' : res.why === 'retreat' ? 'Geri çekildin' : 'Meydan düşmanın') + '</h2>' + row(0) + '<div class="mdvs">' + I.sword + '</div>' + row(1) + '<div class="row"><button class="btn" id="mdOk">Haritaya dön</button></div></div>');
  $('#mdOk').onclick = function () {
    SFX.tap(); closeModal(); window.removeEventListener('resize', mdResize); document.removeEventListener('visibilitychange', mdHide); u.root.remove(); MDU = null; MD_SPR = {};
    applyField(G, u.a, u.d, res); u.done(true);
  };
}
