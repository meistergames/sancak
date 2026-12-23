/* ---------- arazi çizici ----------
   Yükseklik haritası hesaplanıp güneydoğuya gölge düşürülür: dağ, ova, çöl, kar; deniz kıyıya uzaklığa göre derinleşir.
   makeTerrain(cells, k, era, name): k = bir birimin piksel boyu. Aynı çizim savaşta, menü haritalarında ve fetih filminde kullanılır.
   GEO: harita adı -> boylam/enlem doğrusu (x*a+b, y*c+d) ve deniz adları [ad, x, y, boy]. */
var GEO = {"İber Yarımadası":{"g":[0.5659,-10.5965,-0.4264,43.9773],"seas":[]},"İtalya ve Akdeniz":{"g":[0.559,5.189,-0.4182,47.768],"seas":[["Tiren Denizi",12.68,18.07,1.1],["İyon Denizi",22.49,24.36,1.1]]},"Balkanlar ve Anadolu":{"g":[0.5214,15.542,-0.3881,46.3418],"seas":[["Akdeniz",4.71,28.22,1.6],["Adriyatik",1.76,10.88,1.0]]},"Batı Avrupa":{"g":[0.6361,-5.808,-0.4717,55.4153],"seas":[["Kuzey Denizi",14.63,0.18,1.5],["Manş Denizi",6.77,10.77,0.8]]},"Doğu Cephesi ve Kafkasya":{"g":[0.7983,17.5382,-0.5911,56.4676],"seas":[["Karadeniz",20.62,22.45,1.5],["Baltık Denizi",3.83,0.28,1.2]]},"Avrupa":{"g":[0.8338,-10.4624,-0.6208,56.1731],"seas":[["Karadeniz",53.33,20.9,1.5],["Akdeniz",34.14,32.61,1.6],["Akdeniz",18.54,28.95,1.5],["Tiren Denizi",26.94,27.05,1.1],["Biskay Körfezi",6.15,17.01,1.1],["Alboran Denizi",8.95,33.0,0.8],["Kuzey Denizi",16.75,0.6,1.5],["Baltık Denizi",35.34,0.31,1.2]]},"Britanya ve Kuzey Denizleri":{"g":[0.6201,-10.4795,-0.3483,61.1825],"seas":[["Kuzey Denizi",22.54,15.45,1.5],["Skagerrak",31.41,9.14,0.8]]},"Kuzey Afrika ve Doğu Akdeniz":{"g":[0.5758,8.5546,-0.4576,41.2957],"seas":[["Akdeniz",16.4,13.76,1.6],["Akdeniz",35.51,15.29,1.6],["Tiren Denizi",6.98,4.33,1.1]]},"İskandinavya ve Baltık":{"g":[0.7138,4.3557,-0.3867,63.5481],"seas":[["Skagerrak",4.51,15.35,0.8]]},"Akdeniz":{"g":[0.7872,-10.2521,-0.5953,45.3684],"seas":[["Karadeniz",56.21,3.64,1.5],["Akdeniz",35.89,17.42,1.6],["Akdeniz",49.86,18.59,1.6],["Akdeniz",19.38,11.54,1.5],["Biskay Körfezi",6.31,1.11,1.1]]},"Moğol Bozkırı":{"g":[1.6036,51.6219,-1.1178,53.1049],"seas":[]},"Uzak Doğu 1904":{"g":[0.9056,112.6141,-0.6862,50.2237],"seas":[]},"Güney Amerika":{"g":[1.3395,-82.5785,-1.2685,12.6412],"seas":[["Atlas Okyanusu",28.55,5.81,1.4]]}};

function smooth01(a, b, v) { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
/* katmanlı değer gürültüsü: 256'lık tablo, telefonda hızlı */
var NOI = (function () { var t = new Float32Array(65536); for (var i = 0; i < 65536; i++) { var h = Math.sin(i * 12.9898 + 4.1) * 43758.5453; t[i] = h - Math.floor(h); } return t; })();
function noise2(x, y) {
  var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  var a = (yi & 255) << 8, b = ((yi + 1) & 255) << 8, c = xi & 255, d = (xi + 1) & 255;
  var p = NOI[a + c], q = NOI[a + d], r = NOI[b + c], s = NOI[b + d];
  return p + (q - p) * fx + (r - p) * fy + (p - q - r + s) * fx * fy;
}
function fbm(x, y, o) { var v = 0, a = 0.5, n = 0; for (var i = 0; i < o; i++) { v += a * noise2(x, y); n += a; a *= 0.5; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; } return v / n; }
function ridge(x, y, o) { var v = 0, a = 0.5, n = 0; for (var i = 0; i < o; i++) { v += a * (1 - Math.abs(noise2(x, y) * 2 - 1)); n += a; a *= 0.5; x = x * 2.1 + 5.7; y = y * 2.1 + 3.3; } return v / n; }
/* iki geçişli uzaklık dönüşümü (piksel) */
function distField(inside, w, h) {
  var D = new Float32Array(w * h), i, x, y, B = 1e6;
  for (i = 0; i < w * h; i++) D[i] = inside[i] ? B : 0;
  for (y = 1; y < h; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; if (D[i]) D[i] = Math.min(D[i], D[i - 1] + 1, D[i - w] + 1, D[i - w - 1] + 1.414, D[i - w + 1] + 1.414); }
  for (y = h - 2; y >= 0; y--) for (x = w - 2; x > 0; x--) { i = y * w + x; if (D[i]) D[i] = Math.min(D[i], D[i + 1] + 1, D[i + w] + 1, D[i + w + 1] + 1.414, D[i + w - 1] + 1.414); }
  return D;
}
function newCv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
var TSPR = {};
/* ağaç ve tarla resimleri bir kez çizilir */
function treeSprite(kind, v) {
  var key = kind + v; if (TSPR[key]) return TSPR[key];
  var c = newCv(40, 56), x = c.getContext('2d'), i;
  x.fillStyle = 'rgba(25,30,15,.34)'; x.beginPath(); x.ellipse(25, 49, 13, 4.4, 0, 0, 7); x.fill();
  if (kind === 'pine') {
    x.fillStyle = '#4a3420'; x.fillRect(18.6, 42, 3, 8);
    for (i = 0; i < 4; i++) {
      var y0 = 6 + i * 9 - v, hw = 5.5 + i * 2.7;
      x.fillStyle = ['#2f5136', '#2a4a32', '#35583a'][v % 3]; x.beginPath(); x.moveTo(20, y0); x.lineTo(20 + hw, y0 + 15); x.quadraticCurveTo(20, y0 + 18, 20 - hw, y0 + 15); x.closePath(); x.fill();
      x.fillStyle = 'rgba(150,185,110,.38)'; x.beginPath(); x.moveTo(20, y0); x.lineTo(20 - hw, y0 + 15); x.quadraticCurveTo(20 - hw * 0.4, y0 + 15, 20 - hw * 0.15, y0 + 13); x.closePath(); x.fill();
    }
  } else if (kind === 'palm') {
    x.strokeStyle = '#6b4c2c'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, 50); x.quadraticCurveTo(17 + v * 2, 34, 21, 20); x.stroke();
    for (i = 0; i < 7; i++) { var a = -Math.PI * (0.02 + i / 6.2), ex = 21 + Math.cos(a) * 15, ey = 20 + Math.sin(a) * 9 + 7; x.strokeStyle = i % 2 ? '#4f7a3a' : '#6b9447'; x.lineWidth = 3.2; x.beginPath(); x.moveTo(21, 20); x.quadraticCurveTo(21 + Math.cos(a) * 9, 17 + Math.sin(a) * 10, ex, ey); x.stroke(); }
  } else {
    x.fillStyle = '#4d3823'; x.fillRect(18.5, 36, 3.4, 13);
    [[20, 26, 12], [12.5, 30, 8.5], [27.5, 30, 8.5], [20, 18, 9]].forEach(function (q) { x.fillStyle = ['#46683a', '#506f36', '#3f6238'][v % 3]; x.beginPath(); x.arc(q[0], q[1], q[2], 0, 7); x.fill(); });
    [[16, 20, 6.5], [11, 27, 5], [23, 25, 5]].forEach(function (q) { x.fillStyle = 'rgba(165,190,105,.42)'; x.beginPath(); x.arc(q[0], q[1], q[2], 0, 7); x.fill(); });
  }
  return (TSPR[key] = c);
}
function farmSprite(v, lv) {
  var key = 'f' + v + lv; if (TSPR[key]) return TSPR[key];
  var S = 160, c = newCv(S, S), x = c.getContext('2d'), i, j;
  var P = lv > 1 ? ['#7f9f45', '#98b152', '#6d9040', '#b3bf5e', '#87a34b'] : ['#c4ab58', '#b39a4c', '#a7a052', '#cdb768', '#93984e'];
  x.save(); x.translate(S / 2, S / 2); x.rotate((terHash(v, 5) - 0.5) * 0.9); x.transform(1, 0.12, -0.3, 0.74, 0, 0);
  // düzensiz parseller: her sıranın eni ve kesimi farklı
  for (j = -3; j < 3; j++) {
    var ox = -90 + terHash(v, j) * 20;
    while (ox < 90) {
      var wd = 20 + terHash(ox * 3 + v, j) * 26, h = terHash(ox + v * 7, j * 3), sk = (terHash(j, v) - 0.5) * 8;
      x.fillStyle = P[Math.floor(h * 5)]; x.beginPath(); x.moveTo(ox, j * 25); x.lineTo(ox + wd, j * 25 + sk * 0.3); x.lineTo(ox + wd - sk, j * 25 + 25); x.lineTo(ox - sk, j * 25 + 25); x.closePath(); x.fill();
      x.save(); x.clip(); x.strokeStyle = h > 0.5 ? 'rgba(70,55,20,.3)' : 'rgba(255,245,190,.22)'; x.lineWidth = 1.3;
      for (i = -40; i < 80; i += 4.5) { x.beginPath(); if (h > 0.45) { x.moveTo(ox + i, j * 25); x.lineTo(ox + i - 5, j * 25 + 25); } else { x.moveTo(ox - 10, j * 25 + i); x.lineTo(ox + 60, j * 25 + i + 2); } x.stroke(); }
      x.restore(); x.strokeStyle = 'rgba(58,72,30,.65)'; x.lineWidth = 2; x.stroke(); ox += wd;
    }
  }
  if (lv > 1) { x.strokeStyle = '#4f8fb8'; x.lineWidth = 5; x.beginPath(); x.moveTo(-90, -14); x.bezierCurveTo(-30, 14, 20, -22, 90, 8); x.stroke(); x.strokeStyle = 'rgba(210,235,245,.6)'; x.lineWidth = 1.4; x.stroke(); }
  x.restore();
  // kenarlar toprağa karışsın
  var g = x.createRadialGradient(S / 2, S / 2, S * 0.27, S / 2, S / 2, S * 0.47); g.addColorStop(0, '#000'); g.addColorStop(0.75, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'source-over';
  // çiftlik evi
  var hx = 62 + terHash(v, 8) * 30, hy = 60 + terHash(v, 9) * 24;
  x.fillStyle = 'rgba(30,25,10,.35)'; x.fillRect(hx - 2, hy + 10, 24, 5); x.fillStyle = '#e4d8b8'; x.fillRect(hx, hy + 2, 18, 11); x.fillStyle = '#9d4b34'; x.beginPath(); x.moveTo(hx - 2, hy + 3); x.lineTo(hx + 4, hy - 6); x.lineTo(hx + 17, hy - 6); x.lineTo(hx + 21, hy + 3); x.closePath(); x.fill();
  return (TSPR[key] = c);
}
function terShift(T, c) { return [(c.x - T.x0) * T.k, (c.y - T.y0) * T.k]; }
function makeTerrain(cells, k, name) {
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  cells.forEach(function (c) { x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y); x1 = Math.max(x1, c.x); y1 = Math.max(y1, c.y); });
  x0 -= 2; y0 -= 2; x1 += 2; y1 += 2;
  var T = { x0: x0, y0: y0, w: x1 - x0, h: y1 - y0, k: k, own: '' }, geo = GEO[name] || { g: [0, 20, 0, 45], seas: [] };
  var cv = newCv(Math.ceil(T.w * k), Math.ceil(T.h * k)), cx = cv.getContext('2d');
  var coast = T.coast = terChains(terEdges({ cells: cells }, function (c, n) { return c.t && (!n || !n.t); })).map(function (ch) { var p = terSmooth(ch, 0.35); p.closed = ch.closed; return p; });
  // 1) düşük çözünürlükte alanlar
  var r = Math.min(k, 26, Math.sqrt(1.1e6 / (T.w * T.h))), w = Math.ceil(T.w * r), h = Math.ceil(T.h * r), N = w * h, i, x, y;
  var mc = newCv(w, h), mx = mc.getContext('2d'); mx.fillStyle = '#fff'; terPath(mx, coast, { x0: x0, y0: y0, k: r }); mx.fill('evenodd');
  var md = mx.getImageData(0, 0, w, h).data, land = new Uint8Array(N), sea = new Uint8Array(N);
  for (i = 0; i < N; i++) { land[i] = md[i * 4 + 3] > 127 ? 1 : 0; sea[i] = 1 - land[i]; }
  var DL = distField(land, w, h), DS = distField(sea, w, h);
  // harita kenarındaki "deniz" sınırı uzaklığı sıfırlamasın
  var M = new Float32Array(N), F = new Float32Array(N);
  function splat(A, px, py, rad, amp) {
    var R = rad * r, X = (px - x0) * r, Y = (py - y0) * r;
    for (var yy = Math.max(0, Math.floor(Y - R)); yy < Math.min(h, Y + R); yy++) for (var xx = Math.max(0, Math.floor(X - R)); xx < Math.min(w, X + R); xx++) { var d = ((xx - X) * (xx - X) + (yy - Y) * (yy - Y)) / (R * R); if (d < 1) A[yy * w + xx] += amp * (1 - d) * (1 - d); }
  }
  cells.forEach(function (c) {
    if (!c.t) return;
    if (c.mt) { splat(M, c.x, c.y, 1.45, 0.85); }
    if (c.t === 1 && !c.mt && terHash(c.r * 5, c.q * 2) < 0.5) splat(F, c.x, c.y, 1.25, 1);
  });
  // 2) yükseklik
  var H = new Float32Array(N);
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x; if (!land[i]) continue;
    var u = x / r, v = y / r, d = DL[i] / r, m = Math.min(1.15, M[i]);
    var hill = fbm(u * 0.55, v * 0.55, 4);
    H[i] = Math.min(1, d * 1.6) * (0.05 + hill * 0.34 + hill * hill * 0.22);
    if (m > 0.01) { var rg = ridge(u * 0.85 + hill * 0.7, v * 0.85 + hill * 0.7, r > 12 ? 5 : 3); H[i] += Math.min(1, d * 1.8) * m * (0.25 + 1.5 * rg * rg); }
  }
  // 3) renk ve ışık
  var im = mx.createImageData(w, h), px = im.data, L = geo.g, rel = r * 0.62;
  for (y = 0; y < h; y++) {
    var lat = (y / r + y0) * L[2] + L[3], cold = smooth01(56, 66, lat), dryLat = 1 - smooth01(31, 39.5, Math.abs(lat));
    for (x = 0; x < w; x++) {
      i = y * w + x; var o = i * 4, R0, G0, B0, uu = x / r, vv = y / r;
      if (!land[i]) {
        var ds = DS[i] / r, n1 = fbm(uu * 0.35 + 40, vv * 0.6, 3), z = smooth01(0, 3.4, ds + (n1 - 0.5) * 1.1), s1 = Math.exp(-ds * 3.2);
        var rip = noise2(uu * 2.2 + n1 * 3, vv * 6.5) - 0.5;
        R0 = 74 - 40 * z + 62 * s1 + rip * 7; G0 = 130 - 48 * z + 52 * s1 + rip * 9; B0 = 158 - 36 * z + 22 * s1 + rip * 10;
        var ed = smooth01(0, 1.6, Math.min(uu, vv, T.w - uu, T.h - vv)); R0 = 35 + (R0 - 35) * ed; G0 = 80 + (G0 - 80) * ed; B0 = 122 + (B0 - 122) * ed;
        if (ds < 0.16) { var fo = (1 - ds / 0.16) * 0.55; R0 += (225 - R0) * fo; G0 += (232 - G0) * fo; B0 += (222 - B0) * fo; }
      } else {
        var lon = (uu + x0) * L[0] + L[1], wet = fbm(uu * 0.28 + 7, vv * 0.28 + 3, 3), fine = noise2(uu * 7, vv * 7) - 0.5;
        var dry = L[0] > 1.5 ? 0.35 + 0.6 * smooth01(47, 40, lat) : lat < 15 && lon < -30 ? smooth01(-64, -70, lon) * 0.8 : dryLat;
        dry = Math.max(0, Math.min(1, dry + (wet - 0.5) * 0.9));
        var g1 = Math.max(0, Math.min(1, 0.45 + (wet - 0.5) * 2.2 + Math.min(1, F[i]) * 0.3 - dry * 0.5));
        // ova: toprak -> çayır; kurak: kum
        R0 = 186 - 62 * g1; G0 = 172 - 32 * g1; B0 = 122 - 44 * g1;
        R0 += (226 - R0) * dry * 0.9; G0 += (198 - G0) * dry * 0.9; B0 += (142 - B0) * dry * 0.9;
        R0 += (190 - R0) * cold * 0.4; G0 += (196 - G0) * cold * 0.4; B0 += (184 - B0) * cold * 0.4;
        var hh = H[i], rock = smooth01(0.5, 0.95, hh);
        R0 += (168 - R0) * rock; G0 += (152 - G0) * rock; B0 += (130 - B0) * rock;
        var dl = DL[i] / r; if (dl < 0.2) { var sd = (1 - dl / 0.2) * 0.6; R0 += (222 - R0) * sd; G0 += (205 - G0) * sd; B0 += (160 - B0) * sd; }
        // eğimden ışık: kuzeybatıdan
        var gx = (H[x + 1 < w && land[i + 1] ? i + 1 : i] - H[x && land[i - 1] ? i - 1 : i]) * rel, gy = (H[y + 1 < h && land[i + w] ? i + w : i] - H[y && land[i - w] ? i - w : i]) * rel;
        var li = (1 + gx * 0.95 + gy * 1.1) / Math.sqrt(1 + gx * gx + gy * gy);
        li = 0.98 + (Math.max(0.42, Math.min(1.75, li)) - 1) * (0.62 + rock * 0.12) + fine * 0.05;
        var snow = smooth01(1.12 - cold * 0.45, 1.42 - cold * 0.45, hh + fine * 0.12) * (dry > 0.75 ? 0.35 : 1);
        R0 += (243 - R0) * snow; G0 += (245 - G0) * snow; B0 += (248 - B0) * snow;
        R0 *= li; G0 *= li; B0 *= li * (li < 1 ? 1.04 : 0.98);
      }
      px[o] = R0; px[o + 1] = G0; px[o + 2] = B0; px[o + 3] = 255;
    }
  }
  // deniz ve kara ayrı ayrı büyütülür: kıyı çizgisi keskin kalsın
  function layer(isLand) {
    var q = mx.createImageData(w, h), a = q.data, mask = isLand ? land : sea, DD = isLand ? DS : DL;
    for (i = 0; i < N; i++) { var j = i; if (!mask[i]) { if (DD[i] > 3) continue; var bx = i % w, by = (i / w) | 0, best = -1; for (var e = 1; e < 5 && best < 0; e++) { if (bx + e < w && mask[i + e]) best = i + e; else if (bx >= e && mask[i - e]) best = i - e; else if (by + e < h && mask[i + e * w]) best = i + e * w; else if (by >= e && mask[i - e * w]) best = i - e * w; } if (best < 0) continue; j = best; } a[i * 4] = px[j * 4]; a[i * 4 + 1] = px[j * 4 + 1]; a[i * 4 + 2] = px[j * 4 + 2]; a[i * 4 + 3] = 255; }
    mx.putImageData(q, 0, 0); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(mc, 0, 0, w * k / r, h * k / r);
  }
  cx.fillStyle = '#23507a'; cx.fillRect(0, 0, cv.width, cv.height); layer(false);
  cx.save(); terPath(cx, coast, T); cx.clip('evenodd'); layer(true); cx.restore();
  terPath(cx, coast, T); cx.lineJoin = 'round'; cx.strokeStyle = 'rgba(38,44,44,.62)'; cx.lineWidth = Math.max(0.8, k * 0.045); cx.stroke();
  if (k < 14) { T.cv = cv; return T; }
  // tarlalar zemine işlenir ki ülke rengi üstlerinden de görünsün
  cx.save(); terPath(cx, coast, T); cx.clip('evenodd'); cx.globalAlpha = 0.86;
  cells.forEach(function (c) { if (c.t === 2) cx.drawImage(farmSprite(c.i % 6, 1), (c.x - x0 - 0.9) * k, (c.y - y0 - 0.86) * k, k * 1.8, k * 1.8); });
  cx.restore();
  // 4) ağaçlar: orman hücrelerinde küme, dağ eteklerinde seyrek; hücrenin ortası birliğe kalsın
  var deco = [];
  cells.forEach(function (c) {
    if (!c.t || c.t >= 3) return;
    var f = c.t === 1 && !c.mt && terHash(c.r * 5, c.q * 2) < 0.5, n = f ? 9 : c.mt ? 3 : c.t === 2 ? 2 : terHash(c.i, 6) < 0.5 ? 2 : 0, lat = c.y * L[2] + L[3], hot = Math.abs(lat) < 35.5 && !(L[0] > 1.5);
    if (hot && f && Math.abs(lat) > 15) n = 4;
    for (var t = 0; t < n; t++) {
      var a = terHash(t * 3, c.i) * 6.283, d = 0.3 + 0.62 * Math.sqrt(terHash(c.i, t * 5)), tx = c.x + Math.cos(a) * d, ty = c.y + Math.sin(a) * d * 0.9 + (c.mt ? 0.35 : 0);
      var gx = Math.round((tx - x0) * r), gy = Math.round((ty - y0) * r), q = gy * w + gx;
      if (!land[q] || DL[q] < 0.22 * r || H[q] > 0.75) continue;
      var kind = hot && terHash(c.i, 2) < 0.75 ? 'palm' : terHash(c.i, 4) + (lat - 44) * 0.05 > 0.5 || c.mt ? 'pine' : 'oak';
      deco.push([kind, tx, ty, 0.62 + terHash(t, c.q) * 0.3, Math.floor(terHash(c.r, t) * 3)]);
    }
  });
  deco.sort(function (a, b) { return a[2] - b[2]; });
  deco.forEach(function (d) { var s = k * 0.42 * d[3]; cx.drawImage(treeSprite(d[0], d[4]), (d[1] - x0) * k - s * 0.5, (d[2] - y0) * k - s * 1.2, s, s * 1.4); });
  // 5) deniz adları: harita yazısı gibi aralıklı ve eğik
  cx.textAlign = 'center'; cx.textBaseline = 'middle';
  geo.seas.forEach(function (n) {
    var fs = k * 0.62 * n[3]; cx.font = 'italic 500 ' + fs + 'px Georgia, "Times New Roman", serif'; cx.fillStyle = 'rgba(205,226,236,.4)';
    var ls = fs * 0.22, tot = 0, ws = n[0].split('').map(function (ch) { var q = cx.measureText(ch).width + ls; tot += q; return q; }), px0 = (n[1] - x0) * k - tot / 2;
    n[0].split('').forEach(function (ch, j) { var t = (px0 + ws[j] / 2 - (n[1] - x0) * k) / (tot || 1); cx.fillText(ch, px0 + ws[j] / 2, (n[2] - y0) * k + t * t * fs * 1.4 - fs * 0.1); px0 += ws[j]; });
  });
  T.cv = cv;
  return T;
}
/* sahiplik: ülke rengi içte hafif, sınıra doğru koyulaşan şerit */
function paintOwners(cells, T, colOf) {
  if (!T.ov) T.ov = newCv(T.cv.width, T.cv.height);
  var cx = T.ov.getContext('2d'), k = T.k, by = {};
  cx.clearRect(0, 0, T.ov.width, T.ov.height); cx.lineJoin = 'round';
  cells.forEach(function (c) { if (c.t && c.f !== -1 && c.f !== 'n') (by[c.f] = by[c.f] || []).push(c); });
  cx.save(); terPath(cx, T.coast, T); cx.clip('evenodd');
  Object.keys(by).forEach(function (f) {
    var mine = {}; by[f].forEach(function (c) { mine[c.i] = 1; });
    var ring = terChains(terEdges({ cells: cells }, function (c, n) { return mine[c.i] && !(n && mine[n.i]); })).map(function (ch) { var p = terSmooth(ch, 0.15); p.closed = ch.closed; return p; });
    cx.save(); terPath(cx, ring, T); cx.clip('evenodd'); cx.strokeStyle = cx.fillStyle = colOf(f);
    cx.globalAlpha = 0.34; cx.fillRect(0, 0, T.ov.width, T.ov.height);
    cx.globalAlpha = 0.2; [1.5, 1, 0.6, 0.3].forEach(function (q) { terPath(cx, ring, T); cx.lineWidth = k * q; cx.stroke(); });
    cx.restore();
  });
  cx.restore();
  T.bord = terChains(terEdges({ cells: cells }, function (c, n) { return c.t && n && n.t && n.f !== c.f && n.i > c.i; })).map(function (ch) { var p = terSmooth(ch, 0.15); p.closed = ch.closed; return p; });
}
/* zemin + sahiplik + sınırları (ox, oy) köşesine sc ölçeğiyle çiz */
function blitTerrain(c, T, ox, oy, sc) {
  var w = T.cv.width * sc, h = T.cv.height * sc;
  c.drawImage(T.cv, ox, oy, w, h);
  c.globalAlpha = 0.52; c.globalCompositeOperation = 'multiply'; c.drawImage(T.ov, ox, oy, w, h);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.3; c.drawImage(T.ov, ox, oy, w, h); c.globalAlpha = 1;
  c.save(); c.translate(ox, oy); c.scale(sc, sc); c.lineJoin = 'round'; c.lineCap = 'round';
  terPath(c, T.bord, T); c.strokeStyle = 'rgba(35,24,14,.7)'; c.lineWidth = T.k * 0.085; c.stroke();
  if (T.k * sc > 14) { c.strokeStyle = 'rgba(250,238,205,.75)'; c.lineWidth = T.k * 0.035; c.setLineDash([T.k * 0.2, T.k * 0.15]); c.stroke(); c.setLineDash([]); }
  c.restore();
}
function terrainFor(G) {
  var key = G.era + ':' + G.level;
  if (!TER || TER.map !== key || TER.cells !== G.cells.length) {
    var xs = G.cells.map(function (c) { return c.x; }), ys = G.cells.map(function (c) { return c.y; });
    var span = Math.max(Math.max.apply(0, xs) - Math.min.apply(0, xs), Math.max.apply(0, ys) - Math.min.apply(0, ys)) + 4;
    TER = makeTerrain(G.cells, Math.min(48, 2400 / span), MAPS[G.mapIdx].name); // telefonda tuval belleği sınırlı
    TER.map = key; TER.cells = G.cells.length;
  }
  return TER;
}
function drawTerrain(G) {
  var T = terrainFor(G), own = G.cells.map(function (c) { return c.f; }).join(',');
  if (own !== T.own) { paintOwners(G.cells, T, function (f) { return FACTIONS[G.factions[f].id].col; }); T.own = own; }
  var p = w2s(T.x0, T.y0); blitTerrain(ctx, T, p.x, p.y, B.cam.s / T.k);
}
/* küçük haritalar (menü, sefer kartları, fetih filmi): zemin boyuta göre bir kez hesaplanıp saklanır */
var MINI = {};
function drawMini(cv, mi, owners) {
  var M = MAPS[mi], dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 84, Ht = cv.clientHeight || 64;
  if (cv.width !== Math.round(W * dpr)) cv.width = Math.round(W * dpr); if (cv.height !== Math.round(Ht * dpr)) cv.height = Math.round(Ht * dpr);
  var key = mi + ':' + cv.width + 'x' + cv.height, E = MINI[key];
  if (!E) {
    var cells = M.cells.map(function (h, i) { var p = hexXY(h[0], h[1]); return { i: i, q: h[0], r: h[1], x: p.x, y: p.y, t: h[2], mt: h[4] }; });
    var xs = cells.map(function (c) { return c.x; }), ys = cells.map(function (c) { return c.y; });
    var s = Math.min(cv.width / (Math.max.apply(0, xs) - Math.min.apply(0, xs) + 2.4), cv.height / (Math.max.apply(0, ys) - Math.min.apply(0, ys) + 2.4));
    var ks = Object.keys(MINI); if (ks.length > 16) delete MINI[ks[0]];
    E = MINI[key] = { cells: cells, T: makeTerrain(cells, s, M.name) };
  }
  E.cells.forEach(function (c, i) { c.f = owners ? owners[i] : M.cells[i][3]; if (c.f === undefined) c.f = 'n'; });
  var T = E.T, c = cv.getContext('2d'), ox = (cv.width - T.cv.width) / 2, oy = (cv.height - T.cv.height) / 2;
  paintOwners(E.cells, T, function (f) { return FACTIONS[f] ? FACTIONS[f].col : '#999'; });
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#23507a'; c.fillRect(0, 0, cv.width, cv.height); blitTerrain(c, T, ox, oy, 1);
  var big = T.k > 9;
  E.cells.forEach(function (h) {
    if (h.t !== 3) return; var x = ox + (h.x - T.x0) * T.k, y = oy + (h.y - T.y0) * T.k, R = T.k * (big ? 0.24 : 0.3);
    c.beginPath(); c.arc(x, y, R * 1.5, 0, 7); c.fillStyle = '#2b2015'; c.fill(); c.beginPath(); c.arc(x, y, R, 0, 7); c.fillStyle = '#f6eed8'; c.fill();
  });
}
