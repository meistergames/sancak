/* ===== Sancak arayüz ===== */
(function () {
'use strict';
var $ = function (s, r) { return (r || document).querySelector(s); };
var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
var I = ART.UI;

/* ---------------- kayıt ---------------- */
var SAVE_KEY = 'sancak-v2';
var GAME_KEY = 'sancak-v2-game';
/* 3 kayıt yeri: 0 eski anahtar (geriye uyum), 1 ve 2 yeni */
var SLOTS = 3;
function slotKey(i) { return i ? GAME_KEY + '-' + i : GAME_KEY; }
function loadSlots() { var a = []; for (var i = 0; i < SLOTS; i++) { var g = load(slotKey(i)); a.push(g && !g.over ? g : null); } return a; }
function freeSlot() {
  var a = loadSlots(), best = 0, old = Infinity;
  for (var i = 0; i < SLOTS; i++) { if (!a[i]) return i; if ((a[i].savedAt || 0) < old) { old = a[i].savedAt || 0; best = i; } }
  toast('Kayıt yerleri dolu: en eski kayıt yerine yazıldı'); return best;
}
var save = { medals: 0, stars: {}, gx: {}, sound: true, tut: false, speed: 1 };
function load(k) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
function store(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
(function () { var o = load(SAVE_KEY); if (o) for (var k in o) save[k] = o[k]; })();
function persist() { store(SAVE_KEY, save); }
function eraStars(e) { var n = 0; for (var l = 0; l < levelsOf(e).length; l++) n += save.stars[e + '-' + l] || 0; return n; }
function genXP(id) { return save.gx[id] || 0; }
function genUnlocked(g) { return !!save.allGen || eraStars(g.era) >= g.unlock; }
/* efsaneler: ömür boyu sayaçlar save.ls, açılanlar save.leg */
function legUnlocked(id) { return !!(save.leg && save.leg[id]); }
function legProgress(L) { var v = (save.ls && save.ls[L.goal.k]) || 0; return Math.min(v, L.goal.n); }
function rankLabel(g, era) { return g.legend ? 'Efsane' : ERAS[era].ranks[g.rank - 1] + ' ' + insignia(g.rank); }
// sefere katılabilecek generaller: çağın açık generalleri ve açılmış efsaneler
function availIds(e) {
  return GENERALS.filter(function (g) { return g.era === e && genUnlocked(g); }).map(function (g) { return g.id; })
    .concat(LEGENDS.filter(function (L) { return legUnlocked(L.id); }).map(function (L) { return L.id; }));
}
function chosenGens(e) {
  var ids = availIds(e);
  var sel = save.gsel ? save.gsel.filter(function (id) { return ids.indexOf(id) >= 0; }) : ids;
  return sel.slice(0, MAX_GENS);
}
// normal sefer: bir öncekini kazan; bonus sefer: çağın bütün normal seferlerini kazan
function levelUnlocked(e, l) {
  if (save.allMap) return true;
  var L = levelsOf(e)[l];
  if (L && L.bonus) { for (var k = 0; k < l; k++) if (!levelsOf(e)[k].bonus && !(save.stars[e + '-' + k] > 0)) return false; return true; }
  return l === 0 || (save.stars[e + '-' + (l - 1)] || 0) > 0;
}
function factionName(G, fi) { return fi < 0 ? 'Tarafsız' : fname(G.factions[fi].id, G.era, G.mapIdx); }
function fname(fid, e, mi) { var N = mi != null && MAPS[mi] && ART.nation(MAPS[mi].name, fid); if (N) return N.name; var T = mi != null && MAPS[mi] && MAPS[mi].titles; return FACTIONS[fid].name + ' ' + ((T && T[fid]) || ERAS[e].suffix); }
function insignia(r) { var s = ''; for (var i = 0; i < 5; i++) s += i < r ? '★' : '☆'; return s; }

/* ---------------- ses ---------------- */
var SFX = {
  tap: function () { AUDIO.play('tap'); }, sel: function () { AUDIO.play('sel'); },
  step: function () { AUDIO.play('step'); }, hit: function () { AUDIO.play('clash'); }, arrow: function () { AUDIO.play('arrow'); },
  kill: function () { AUDIO.play('kill'); }, coin: function () { AUDIO.play('coin'); }, build: function () { AUDIO.play('build'); },
  city: function () { AUDIO.play('fanfare'); }, lost: function () { AUDIO.play('lost'); }, turn: function () { AUDIO.play('horn'); },
  win: function () { AUDIO.play('win'); }, lose: function () { AUDIO.play('lose'); }
};
if (save.music === undefined) save.music = true;
AUDIO.setSfx(!!save.sound); AUDIO.setMusic(!!save.music);
/* birliğe göre hareket sesi */
function moveSound(G, uid) {
  var u = unitById(G, uid); if (!u) return 'step';
  if (isNaval(u) || u.emb) return 'row';
  return u.type === 'atli' ? 'gallop' : 'step';
}

/* ---------------- ekranlar ---------------- */
var cur = 'home';
function show(id) {
  ['home', 'era', 'hq', 'gen', 'help', 'set'].forEach(function (s) { $('#scr-' + s).hidden = s !== id; });
  $('#tabbar').hidden = false; $('#scr-battle').hidden = true;
  cur = id;
  AUDIO.playTheme('menu');
  document.querySelectorAll('#tabbar button').forEach(function (b) { b.classList.toggle('on', b.dataset.go === id || (id === 'era' && b.dataset.go === 'home')); });
  if (id === 'home') renderHome();
  if (id === 'gen') renderGenerals();
  if (id === 'hq') renderHQ();
  if (id === 'set') renderSettings();
  $('#scr-' + id).scrollTop = 0;
}
document.querySelectorAll('#tabbar button').forEach(function (b) { b.onclick = function () { SFX.tap(); show(b.dataset.go); }; });
function medalsPill() { return '<span class="pill">' + I.medal + '<span>' + save.medals + '</span></span>'; }

function hexPath(c, x, y, r) {
  c.beginPath();
  for (var k = 0; k < 6; k++) { var a = Math.PI / 180 * (60 * k - 30); var px = x + r * Math.cos(a), py = y + r * Math.sin(a); k ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.closePath();
}
/* ---------------- ANA SAYFA ---------------- */
(function () { var bg = document.getElementById('bgScene'); if (bg) bg.innerHTML = ART.scene(); })();
function renderHome() {
  var el = $('#scr-home .wrap');
  var slots = loadSlots(), g = null;
  ART.setMapStyle(null);
  el.innerHTML =
    '<div class="hero"><canvas id="heroCv"></canvas><div class="hpill">' + medalsPill() + '</div><h1>Sancak</h1><div class="harmy">' +
    [['okcu', 0], ['atli', 0], ['okcu', 1], ['atli', 2]].map(function (x) { return ART.figInline(x[0], '#b3342b', x[1]); }).join('') + '</div></div>' +
    slots.map(function (g, si) {
      if (!g) return '';
      ART.setMapStyle(MAPS[g.mapIdx]);
      return '<div class="resume"><button class="rgo" data-slot="' + si + '"><span>' + ART.flag(g.factions[g.player].id) + '</span><span style="min-width:0;flex:1"><b>' + MAPS[g.mapIdx].name + '</b><span class="muted">Tur ' + g.turn + ' · ' + fname(g.factions[g.player].id, g.era, g.mapIdx) + '</span></span><span class="go">Devam ›</span></button>' +
        '<button class="rdel" data-del="' + si + '" aria-label="Kaydı sil">✕</button></div>';
    }).join('') + (ART.setMapStyle(null) || '') +
        '<div class="eras">' + ERAS.map(function (E, i) {
      var st = eraStars(i), max = Math.max(1, levelsOf(i).length * 3);
      var won = levelsOf(i).filter(function (L, l) { return save.stars[i + '-' + l] > 0; }).length;
      return '<button class="era e' + i + '" data-era="' + i + '"><div class="etx"><div class="nm">' + E.name + '</div><div class="yr">' + E.years + '</div>' +
        '<div class="eprog"><div class="bar"><i style="width:' + Math.round(st / max * 100) + '%"></i></div></div><div class="est"><span>★ ' + st + '/' + max + '</span><span>' + I.flag + won + '/' + levelsOf(i).length + '</span></div></div>' +
        '<div class="earmy">' + ['kilic', 'ozel', 'atli'].map(function (u) { return ART.figInline(u, ['#3c6fb4', '#3f8f4a', '#b3342b'][i], i); }).join('') + '</div></button>';
    }).join('') + '</div>';
  el.querySelectorAll('.era').forEach(function (b) { b.onclick = function () {
    var e = +b.dataset.era;
    SFX.tap(); openEra(e);
  }; });
  el.querySelectorAll('[data-slot]').forEach(function (b) { b.onclick = function () { SFX.tap(); var si = +b.dataset.slot; resumeGame(load(slotKey(si)), si); }; });
  el.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () {
    if (b.dataset.sure) { store(slotKey(+b.dataset.del), null); SFX.tap(); renderHome(); return; }
    b.dataset.sure = 1; b.textContent = 'Sil?'; b.classList.add('sure');
  }; });
  startHero();
}
function startHero() { var cv = $('#heroCv'); if (cv) drawMini(cv, 2); }

/* ---------------- ÇAĞ / SEFERLER ---------------- */
var curEra = 0;
function openEra(e) {
  curEra = e; var E = ERAS[e]; setEra(e); ART.setMapStyle(null);
  show('era');
  var el = $('#scr-era .wrap');
  el.innerHTML = '<div class="topbar"><button class="back" id="eraBack" aria-label="Geri">' + I.back + '</button>' +
    '<div style="flex:1;min-width:0"><div class="eyebrow">' + E.years + '</div><h2>' + E.name + '</h2></div>' + medalsPill() + '</div>' +
    '<div class="tri4">' + E.land.concat('ozel').map(function (t) {
      return '<button class="tcard" data-ut="' + t + '"><div class="tfig">' + ART.figInline(t, '#3c6fb4', e) + '</div><div class="tn">' + UT[t].name + '</div></button>';
    }).join('') + '</div><div class="uinfo" id="uInfo"></div>' +
    '<div class="eyebrow">Seferler</div><div class="levels">' + levelsOf(e).map(function (L, l) {
      var M = MAPS[L.map], st = save.stars[e + '-' + l] || 0, un = levelUnlocked(e, l);
      var nc = M.cells.filter(function (c) { return c[2] === 3; }).length, nk = M.cells.filter(function (c) { return c[2] === 4; }).length;
      return '<button class="lvl' + (un ? '' : ' locked') + (L.bonus ? ' bonus' : '') + '" data-l="' + l + '"><canvas></canvas><div>' + (L.bonus ? '<div class="bonusb">BONUS SEFER</div>' : '') + '<div class="nm">' + M.name + '</div>' +
        '<div class="meta"><span>' + I.flag + M.factions.length + '</span><span>' + I.city + nc + '</span><span>' + I.castle + nk + '</span>' + (M.navy ? '<span>' + I.anchor + '</span>' : '') + '</div>' +
        '<div class="st">' + (un ? [1, 2, 3].map(function (k) { return k <= st ? '<b>★</b>' : '★'; }).join('') : L.bonus ? 'Bütün seferleri kazan' : 'Önceki seferi kazan') + '</div></div>' +
        (un ? '<span class="chev' + (st ? '' : ' new') + '">' + (st ? '›' : 'Oyna') + '</span>' : I.lock) + '</button>';
    }).join('') + '</div>';
  $('#eraBack').onclick = function () { SFX.tap(); show('home'); };
  // birliğe dokununca değerleri ve kimi yendiği yazar
  var pick = function (t) {
    var T = UT[t]; setEra(e);
    el.querySelectorAll('[data-ut]').forEach(function (b) { b.classList.toggle('on', b.dataset.ut === t); });
    $('#uInfo').innerHTML = '<div class="tst"><span>' + I.sword + T.atk + '</span><span>' + I.shield + T.def + '</span><span>' + I.boot + T.mv + '</span><span>' + I.coin + T.cost.g + '</span>' + (T.cost.i ? '<span>' + I.iron + T.cost.i + '</span>' : '') + (T.beats ? '<em>' + UT[T.beats].name + ' ×1,5</em>' : '') + '</div><p>' + T.desc + '</p>';
  };
  el.querySelectorAll('[data-ut]').forEach(function (b) { b.onclick = function () { SFX.tap(); pick(b.dataset.ut); }; });
  pick(E.land[0]);
  el.querySelectorAll('.lvl[data-l]').forEach(function (b) {
    drawMini(b.querySelector('canvas'), levelsOf(e)[+b.dataset.l].map);
    b.onclick = function () {
      if (b.classList.contains('locked')) { toast(b.classList.contains('bonus') ? 'Bonus sefer, çağın bütün seferlerini kazanınca açılır.' : 'Önce bir önceki seferi kazan.'); return; }
      SFX.tap(); openSetup(e, +b.dataset.l);
    };
  });
}

/* ---------------- KURULUM ---------------- */
function openSetup(e, l) {
  var L = levelsOf(e)[l], M = MAPS[L.map]; ART.setMapStyle(M);
  var land = M.cells.filter(function (c) { return c[2]; });
  var sel = M.factions.slice().sort(function (a, b) { return cnt(b) - cnt(a); })[0];
  function cnt(f) { return land.filter(function (c) { return c[3] === f; }).length; }
  // etiket ülkenin haritadaki yerine göre: ortada sıkışan zor, köşedeki kolay (engine.js HANDI)
  function diff(f) { var h = handi(M, f); return h <= -1.5 ? 'Kolay' : h < 3 ? 'Orta' : 'Zor'; }
  var gens = GENERALS.filter(function (g) { return g.era === e; });
  var dfc = save.diff == null ? 1 : save.diff, noDip = !!save.noDip;
  var legs = LEGENDS.filter(function (L) { return legUnlocked(L.id); }), gsel = chosenGens(e);
  function draw() {
    var sc = $('#modal .mbox') ? $('#modal .mbox').scrollTop : 0;
    // generaller: portre kutuları; seçilen altın çerçeve ve onay işaretiyle, seçilmeyen soluk
    var gtile = function (id, por, name, sub, on, locked, leg) {
      return '<button class="gt' + (on ? ' on' : '') + (locked ? ' lock' : '') + (leg ? ' leg' : '') + '"' + (locked ? '' : ' data-gs="' + id + '"') + ' aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="gp">' + por + (on ? '<i class="ck">✓</i>' : '') + (locked ? '<i class="lk">' + I.lock + '</i>' : '') + '</span><span class="gn">' + name + '</span><span class="gs">' + sub + '</span></button>';
    };
    modal('<div class="shead"><div class="eyebrow">' + ERAS[e].name + ' · ' + (L.bonus ? 'Bonus sefer' : 'Sefer ' + (l + 1)) + '</div><h2>' + M.name + '</h2>' + (L.story ? '<p class="story">' + L.story + '</p>' : '') + '</div>' +
      '<div class="eyebrow">Ülkeni seç</div><div class="choices fc">' + M.factions.map(function (fid) {
        var c = land.filter(function (x) { return x[3] === fid && x[2] === 3; }).length;
        var cap = land.filter(function (x) { return x[3] === fid && x[7]; })[0];
        return '<button class="choice' + (sel === fid ? ' on' : '') + '" data-f="' + fid + '">' + ART.flag(fid) + '<div style="min-width:0"><div class="t">' + fname(fid, e, L.map) + '</div>' +
          '<div class="s">' + (cap ? esc(cap[6]) + ' · ' : '') + c + ' şehir · <span class="diff-' + diff(fid) + '">' + diff(fid) + '</span></div></div></button>';
      }).join('') + '</div>' +
      '<div class="eyebrow">Generaller <span class="gcount">' + gsel.length + ' / ' + MAX_GENS + ' seçili</span></div><div class="gtiles">' +
      gens.map(function (g) {
        var un = genUnlocked(g), r = rankOf(genXP(g.id));
        return gtile(g.id, ART.portrait(g, e), g.name, un ? ERAS[e].ranks[r - 1] : '★' + g.unlock, gsel.indexOf(g.id) >= 0, !un, false);
      }).join('') + legs.map(function (Lg) {
        return gtile(Lg.id, ART.portrait({ look: Lg.look, spec: ROLE_TYPE[Lg.role][e] }, e), Lg.name, 'Efsane', gsel.indexOf(Lg.id) >= 0, false, true);
      }).join('') + '</div>' +
      '<div class="srow"><div><div class="eyebrow">Zorluk</div><div class="seg" id="sDiff">' + ['Kolay', 'Normal', 'Zor'].map(function (n, i) {
        return '<button class="' + (dfc === i ? 'on' : '') + '" data-d="' + i + '">' + n + '<small>' + I.medal.replace('<svg', '<svg width="12" height="12"') + '×' + DIFF_MEDAL[i] + '</small></button>';
      }).join('') + '</div></div>' +
      '<div><div class="eyebrow">Diplomasi</div><div class="seg" id="sDip"><button class="' + (noDip ? '' : 'on') + '" data-n="0">' + I.handshake + 'Açık</button><button class="' + (noDip ? 'on' : '') + '" data-n="1">' + I.sword + 'Savaş</button></div></div></div>' +
      '<div class="sfoot"><div class="sgoal">Hedef: şehirlerin <b>%60</b>’ı · ★★★ <b>' + L.par + '</b> tur · sınır <b>' + L.limit + '</b></div>' +
      '<div class="row"><button class="btn ghost" id="sCancel">Vazgeç</button><button class="btn" id="sGo">Sefere çık</button></div></div>', 'setup');
    $('#modal .mbox').scrollTop = sc;
    document.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { SFX.tap(); sel = b.dataset.f; draw(); }; });
    document.querySelectorAll('[data-gs]').forEach(function (b) { b.onclick = function () {
      var id = b.dataset.gs, k = gsel.indexOf(id);
      if (k >= 0) gsel.splice(k, 1);
      else if (gsel.length >= MAX_GENS) { toast('Bir sefere en fazla ' + MAX_GENS + ' general katılır'); return; }
      else gsel.push(id);
      SFX.tap(); save.gsel = gsel.slice(); persist(); draw();
    }; });
    document.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { SFX.tap(); dfc = save.diff = +b.dataset.d; persist(); draw(); }; });
    document.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { SFX.tap(); noDip = save.noDip = b.dataset.n === '1'; persist(); draw(); }; });
    $('#sCancel').onclick = closeModal;
    $('#sGo').onclick = function () { SFX.tap(); closeModal(); startGame(e, l, sel); };
  }
  draw();
}

/* ---------------- modal / bildirim ---------------- */
function modal(html, cls) { var m = $('#modal'); m.innerHTML = '<div class="mbox ' + (cls || '') + '">' + html + '</div>'; m.hidden = false; }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }
$('#modal').addEventListener('click', function (ev) { if (ev.target.id === 'modal' && !B) closeModal(); });
var toastT = 0;
function toast(t) { var el = $('#toast'); el.textContent = t; el.hidden = false; el.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(function () { el.style.opacity = 0; setTimeout(function () { el.hidden = true; }, 300); }, 2000); }

/* ---------------- KARARGÂH ---------------- */
function upLv(id) { return (save.upg && save.upg[id]) || 0; }
function upEffect(u, lv) {
  if (u.kind === 'unit') return 'Saldırı ve savunma +%' + Math.round(u.per * 100 * lv);
  if (u.id === 'hazine') return 'Altın geliri +%' + Math.round(u.per * 100 * lv);
  if (u.id === 'tarim') return 'Her tarla +' + lv + ' gıda';
  if (u.id === 'baslangic') return 'Sefere +' + (u.per * lv) + ' altınla başla';
  if (u.id === 'casus' || u.id === 'suikast') return 'Başarı şansı +%' + Math.round(u.per * 100 * lv);
  if (u.id === 'diplomat') return 'Teklifler daha kolay kabul edilir, yakalanınca öfke ' + lv + ' tur kısa';
  return '';
}
var HQ_NAME = { kilic: 'Yaya', okcu: 'Menzilli', atli: 'Atlı', kadirga: 'Donanma', kule: 'Kuleler', hazine: 'Hazine', tarim: 'Tarım', baslangic: 'Savaş sandığı', casus: 'Casuslar', suikast: 'Suikastçılar', diplomat: 'Diplomatlar' };
function hqShort(u, lv) { // [ne, değer]
  if (u.kind === 'unit') return ['Saldırı, savunma', '%' + Math.round(u.per * 100 * lv)];
  if (u.id === 'hazine') return ['Altın geliri', '%' + Math.round(u.per * 100 * lv)];
  if (u.id === 'tarim') return ['Tarla başına gıda', '' + lv];
  if (u.id === 'baslangic') return ['Başlangıç altını', '' + u.per * lv];
  if (u.id === 'diplomat') return ['İkna gücü', '' + lv];
  return ['Başarı şansı', '%' + Math.round(u.per * 100 * lv)];
}
function renderHQ() {
  var el = $('#scr-hq .wrap');
  function card(u) {
    var lv = upLv(u.id), max = lv >= u.max, cost = max ? 0 : u.cost[lv];
    var pips = ''; for (var i = 0; i < u.max; i++) pips += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
    var art = u.kind === 'unit' ? '<span class="hqfig">' + ART.figInline(u.id === 'kule' ? 'kule' : u.id, '#3c6fb4') + '</span>' :
      '<span class="hqfig ico">' + (u.id === 'hazine' ? I.coin : u.id === 'tarim' ? I.food : u.id === 'casus' ? I.spy : u.id === 'suikast' ? I.dagger : u.id === 'diplomat' ? I.handshake : I.medal) + '</span>';
    var now = hqShort(u, lv), nx = hqShort(u, lv + 1);
    return '<div class="hq' + (max ? ' max' : '') + '"><div class="hqt">' + art + '<div><b>' + HQ_NAME[u.id] + '</b><span class="pips">' + pips + '</span></div></div>' +
      '<div class="hqe"><span>' + now[0] + '</span><strong>' + (lv ? '+' + now[1] : '') + (max ? '' : '<i>' + (lv ? ' → ' : '') + '+' + nx[1] + '</i>') + '</strong></div>' +
      (max ? '<span class="hqmax">✓ En üst seviye</span>' : '<button class="btn small" data-hq="' + u.id + '"' + (save.medals < cost ? ' disabled' : '') + '>' + I.medal + cost + '</button>') + '</div>';
  }
  el.innerHTML = '<div class="topbar"><h2>Karargâh</h2>' + medalsPill() + '</div>' +
    '<p class="muted lead">Kalıcı geliştirmeler, yalnız senin orduna işler.</p>' +
    '<div class="eyebrow">Birlikler</div><div class="hqs">' + UPGRADES.filter(function (u) { return u.kind === 'unit'; }).map(card).join('') + '</div>' +
    '<div class="eyebrow">Hazine ve erzak</div><div class="hqs">' + UPGRADES.filter(function (u) { return u.kind === 'eco'; }).map(card).join('') + '</div>' +
    '<div class="eyebrow">Gizli işler ve diplomasi</div><div class="hqs">' + UPGRADES.filter(function (u) { return u.kind === 'covert'; }).map(card).join('') + '</div>' +
    '<details class="gd"><summary><span class="gi">' + I.medal + '</span>Madalya nasıl kazanılır</summary><div class="gb"><p>Zafer: 20 + yıldız başına 10 + seferin zorluğu. Bir seferde ilk kez aldığın her yıldız için +10. Yenilgide bile 10 madalya. Generallerini Generaller sekmesinden madalyayla eğitebilirsin.</p></div></details>';
  el.querySelectorAll('[data-hq]').forEach(function (b) { b.onclick = function () {
    var u = UPGRADES.filter(function (x) { return x.id === b.dataset.hq; })[0], lv = upLv(u.id);
    if (lv >= u.max || save.medals < u.cost[lv]) return;
    save.medals -= u.cost[lv]; save.upg = save.upg || {}; save.upg[u.id] = lv + 1; persist(); SFX.build();
    toast(u.name + ' seviye ' + (lv + 1) + ': ' + upEffect(u, lv + 1));
    renderHQ();
  }; });
}

/* ---------------- GENERALLER ---------------- */
var genEra = 0;
// uzmanlığın çağdaki adı (Atlı → Süvari → Tank); generaller ekranında seçili çağ oyundakinden farklı olabilir
function specName(sp, era) {
  if (sp === 'kale') return 'Şehir ve kale';
  return ((UT_ERA[era] || {})[sp] || {}).name || (UT_BASE[sp] || {}).name || '—';
}

var genSel = null;
function gdTile(id, por, name, sub, locked, leg) {
  return '<button class="gt show' + (genSel === id ? ' on' : '') + (locked ? ' lock' : '') + (leg ? ' leg' : '') + '" data-gd="' + id + '"><span class="gp">' + por + (locked ? '<i class="lk">' + I.lock + '</i>' : '') + '</span><span class="gn">' + name + '</span><span class="gs">' + sub + '</span></button>';
}
function specChip(sp, name) { var i = ART.specInfo(sp); return '<span class="spec" style="--sc:' + i.col + '"><svg viewBox="0 0 24 24">' + i.icon + '</svg>' + name + '</span>'; }
function legendDetail(L) {
  var un = legUnlocked(L.id), pr = legProgress(L), t = ROLE_TYPE[L.role][0];
  return '<div class="gen leg' + (un ? '' : ' locked') + '"><div class="por">' + ART.portrait({ look: L.look, spec: t }, 0) + '</div><div style="min-width:0">' +
    '<div class="nm">' + (un ? L.name : '???') + '</div><div class="ep">' + (un ? L.epithet : 'Bilinmeyen bir efsane') + '</div>' +
    (un ? specChip(t, { yaya: 'Yaya', atli: 'Atlı', menzil: 'Menzilli', deniz: 'Donanma', kale: 'Şehir ve kale' }[L.role] + ' uzmanı') : '') + '</div><div class="info">' +
    (un ? '<div><b>' + SKILLS[L.skill].name + '</b>: ' + SKILLS[L.skill].desc + '</div><div class="muted">Saldırı, savunma +%' + Math.round((genMul({ rank: 5 }) - 1) * 100) + ' · uzmanlıkta ek +%' + Math.round((specMul({ rank: 5 }) - 1) * 100) + ' · her çağda</div>'
      : '<div>' + L.hint + '</div><div class="xp"><div class="bar"><i style="width:' + Math.round(pr / L.goal.n * 100) + '%"></i></div><span>' + pr + ' / ' + L.goal.n + '</span></div>') + '</div></div>';
}
function generalDetail(g) {
  var E = ERAS[g.era], un = genUnlocked(g), xp = genXP(g.id), r = rankOf(xp), next = RANK_XP[r] || null, prev = RANK_XP[r - 1], gg = { rank: r };
  return '<div class="gen' + (un ? '' : ' locked') + '"><div class="por">' + ART.portrait(g, g.era) + '</div><div style="min-width:0">' +
    '<div class="nm">' + g.name + '</div><div class="rk"><span>' + E.ranks[r - 1] + '</span><span class="ins">' + insignia(r) + '</span></div>' + specChip(g.spec, specName(g.spec, g.era) + ' uzmanı') + '</div>' +
    '<div class="info"><div><b>' + SKILLS[g.skill].name + '</b>: ' + SKILLS[g.skill].desc + '</div>' +
    '<div class="muted">Saldırı, savunma +%' + Math.round((genMul(gg) - 1) * 100) + ' · uzmanlıkta ek +%' + Math.round((specMul(gg) - 1) * 100) + '</div>' +
    (un ? '<div class="xp"><div class="bar"><i style="width:' + (next ? Math.round((xp - prev) / (next - prev) * 100) : 100) + '%"></i></div><span>' + (next ? xp + ' / ' + next + ' TP' : 'En yüksek rütbe') + '</span></div>' +
      (next ? '<button class="btn small' + (save.medals < 25 ? ' ghost' : '') + '" data-train="' + g.id + '"' + (save.medals < 25 ? ' disabled' : '') + '>Eğit +50 TP ' + I.medal.replace('<svg', '<svg width="18" height="18"') + '25</button>' : '')
      : '<div class="xp">' + I.lock + '<span>' + E.name + ' seferlerinde ★ ' + g.unlock + ' topla (şu an ' + eraStars(g.era) + ')</span></div>') + '</div></div>';
}
function renderGenerals() {
  var el = $('#scr-gen .wrap'), E = ERAS[genEra];
  var gens = GENERALS.filter(function (g) { return g.era === genEra; }), n = LEGENDS.filter(function (L) { return legUnlocked(L.id); }).length;
  var leg = LEGENDS.filter(function (L) { return L.id === genSel; })[0], gen = gens.filter(function (g) { return g.id === genSel; })[0];
  if (!leg && !gen) { gen = gens[0]; genSel = gen.id; }
  el.innerHTML = '<div class="topbar"><h2>Generaller</h2>' + medalsPill() + '</div>' +
    (leg ? legendDetail(leg) : generalDetail(gen)) +
    '<div class="tabs">' + ERAS.map(function (x, i) { return '<button data-e="' + i + '" class="' + (i === genEra ? 'on' : '') + '">' + x.name + '</button>'; }).join('') + '</div>' +
    '<div class="gtiles">' + gens.map(function (g) { var un = genUnlocked(g); return gdTile(g.id, ART.portrait(g, g.era), g.name, un ? '★'.repeat(rankOf(genXP(g.id))) : '★ ' + g.unlock, !un); }).join('') + '</div>' +
    '<div class="eyebrow">Efsaneler ' + n + '/' + LEGENDS.length + '</div>' +
    '<div class="gtiles">' + LEGENDS.map(function (L) { var un = legUnlocked(L.id); return gdTile(L.id, ART.portrait({ look: L.look, spec: ROLE_TYPE[L.role][0] }, 0), un ? L.name : '???', un ? 'Efsane' : legProgress(L) + '/' + L.goal.n, !un, true); }).join('') + '</div>' +
    '<details class="gd"><summary><span class="gi">' + I.medal + '</span>Rütbe ve tecrübe</summary><div class="gb"><ul><li>Savaşta generali bir birliğe ata. Bir sefere en fazla ' + MAX_GENS + ' general katılır.</li><li>Saldırı 5 TP, yok edilen düşman 15 TP, zafer 40 TP.</li><li>' + E.ranks.map(function (n, i) { return n + ' ' + RANK_XP[i]; }).join(' → ') + ' TP</li><li>Birliği yok olan general 3 tur, efsane 5 tur dinlenir.</li></ul></div></details>';
  el.querySelectorAll('[data-gd]').forEach(function (b) { b.onclick = function () { SFX.tap(); genSel = b.dataset.gd; var sc = $('#scr-gen').scrollTop; renderGenerals(); $('#scr-gen').scrollTop = Math.min(sc, 0); }; });
  el.querySelectorAll('[data-e]').forEach(function (b) { b.onclick = function () { SFX.tap(); genEra = +b.dataset.e; genSel = null; renderGenerals(); }; });
  el.querySelectorAll('[data-train]').forEach(function (b) { b.onclick = function () {
    if (save.medals < 25) return;
    var id = b.dataset.train, r0 = rankOf(genXP(id));
    save.medals -= 25; save.gx[id] = genXP(id) + 50; persist(); SFX.build();
    var r1 = rankOf(save.gx[id]), g = GENERALS.filter(function (x) { return x.id === id; })[0];
    toast(r1 > r0 ? g.name + ' terfi etti: ' + ERAS[g.era].ranks[r1 - 1] : g.name + ' +50 TP');
    renderGenerals();
  }; });
}

/* ---------------- REHBER / AYARLAR ---------------- */
function renderHelp() {
  // kısa, açılır kartlar: isteyen okur, oyun ekranında yazı yok
  var sec = function (ic, title, body, open) { return '<details class="gd"' + (open ? ' open' : '') + '><summary><span class="gi">' + ic + '</span>' + title + '</summary><div class="gb">' + body + '</div></details>'; };
  $('#scr-help .wrap').innerHTML = '<div class="topbar"><h2>Rehber</h2></div><button class="btn" id="learn">Oynayarak öğren</button>' +
    sec(I.flag, 'Tur nasıl oynanır', '<ol><li>Birliğine dokun: gidebileceği yerler açılır, saldırabileceği düşmanlar kırmızı halkalı.</li><li>Askerin bulunduğu şehre ikinci kez dokun: şehir açılır.</li><li>Boş yere dokun: yürür. Düşmana dokun: tahmin çıkar, <b>Saldır</b>.</li><li>Şehrine dokun: asker al, geliştir. Boş arazine dokun: kule kur.</li><li>Geri al düğmesi açıksa son hamleni geri alabilirsin. Saldırı ve anlaşmalar geri alınmaz.</li><li>Bitince <b>Devam et</b>. Botların turundan sonra kısa bir özet gelir.</li></ol>', true) +
    sec(I.coin, 'Kaynaklar ve ticaret', '<ul><li>Bazı şehirler değerlidir: <b>⚖ ticaret merkezi</b> (limanı varsa daha çok altın), <b>◆ altın madeni</b> ve <b>⛏ demir madeni</b>. Kimin elindeyse ona ek gelir verir.</li><li><b>Altın</b> şehirlerden, <b>gıda</b> tarla ve şehirlerden, <b>demir</b> demirciden gelir. Her birlik turda 1 gıda yer; gıda biterse herkes can kaybeder.</li><li><b>Ordu sınırı:</b> 4 + şehir başına 2 (10. şehirden sonra 1) + kale başına 1. Kuleler sayılmaz.</li><li><b>Ticaret</b> başkentte, turda en fazla ' + TRADE_MAX + ' takas. İlk ' + TRADE_FAIR + ' takas adil, sonrakilerde tüccar her seferinde %25 daha pahalı (kırmızı çerçeve).</li></ul>') +
    sec(I.sword, 'Savaş', '<ul><li>Üçgen: yaya atlıyı, atlı menzilliyi, menzilli yayayı yener (×1,5).</li><li>Her çağın bir özel birliği var, demirci ister, en fazla 3 tane: <b>mancınık</b> surları yok sayar, <b>makineli tüfek</b> vurduğunu yerinde durdurur, <b>İHA</b> her şeyin üstünden uçar ama şehir alamaz.</li><li><b>Meydan savaşı</b> (Ayarlar’dan açılır): Orta Çağ’da düz arazide çarpışmayı kendin yönetirsin. Mızrak atlıyı durdurur, atlı okçuyu ezer, okçu yayayı yıpratır. Yandan ve tepeden saldır, bozulan birlik kaçar.</li><li>Menzilliler uzaktan vurur, uzaktan vurulan karşılık veremez.</li><li>Dağ, şehir ve kale savunma verir. ' + LAST_N + ' ya da daha az şehri kalan ülke <b>son direnişe</b> geçer: şehir ve kalelerini %30 daha güçlü savunur. Yaralı birlik daha zayıf vurur.</li><li>Atlı düşmanı yok ederse zincirleme saldırmaya ve ilerlemeye devam eder.</li><li>Kendi birliklerinin içinden geçebilirsin, dolu hücrede duramazsın.</li></ul>') +
    sec(I.mUp, 'Moral', '<ul><li><b>Sarı ok:</b> yanında 2 dost birlik ya da son turda düşman yok etmek (+%10).</li><li><b>Mavi ok:</b> kıskaç (−%20), ağır kıskaç (−%30), çevrili (−%45). 4 düşmanla sarılınca iki mavi ok.</li><li>Yakın ve Modern Çağ’da şehir ya da kaleden uzaklaşan birlik <b>ikmalsiz</b> kalır: −%15 ve iyileşmez.</li></ul>') +
    sec(I.castle, 'Yapılar ve kuleler', '<ul><li><b>Şehir</b> 6, <b>kale</b> 4, <b>demirci</b> 3, <b>tarla</b> ve <b>liman</b> 2 seviye.</li><li>Alınan şehir geliştirmelerini korur; yalnız alındığı tur gelirin 1/10’unu verir.</li><li>Her tur kendi boş arazine bir kule: <b>savunma</b> (saldırmaz, 2 tur), <b>savaş kulesi</b> (yanındakine saldırır, 2 tur), <b>ok kulesi</b> / top tabyası / füze bataryası (2 hücre uzağa, 3 tur).</li><li>İnşaat sırasında kule yarı savunmalıdır.</li></ul>') +
    sec(I.anchor, 'Deniz ve boğazlar', '<ul><li>Kara birliği denize yalnız kendi limanlı şehrinden biner.</li><li>Gemideki her birlik kıyıya ve düşman gemilerine saldırır, saldırana karşılık verir. Yine de karadakinden zayıftır; yanına savaş gemisi al.</li><li><b>Yeşil çift ok:</b> dar boğaz. Kara birlikleri buradan karşıya yürür, gemiler su yolundan geçer.</li><li><b>Boğaz şehri</b> (İstanbul): gemiler içinden geçer; şehirde düşman garnizonu varsa boğaz kapanır.</li></ul>') +
    sec(I.handshake, 'Diplomasi ve pazarlık', '<ul><li>Savaş ya da ittifak (' + ALLY_TURNS + ' tur, en fazla ' + MAX_ALLIES + ' müttefik). Müttefikin boş şehrine girmek ihanettir.</li><li>Pazarlık masasında her teklifi yapabilirsin. İpucu şansını gösterir; karşı taraf düşünüp cevap verir. Sana ihtiyacı ne kadar çoksa eksik teklifi o kadar kabul eder.</li><li>Gelen tekliflere <b>Pazarlık</b> ile karşı teklif verebilirsin.</li><li>Çok zayıf ülkeyi altınla <b>bağlı krallık</b> yapabilirsin; her ilhak bir sonrakini %25 pahalılaştırır.</li></ul>') +
    sec(I.crown, 'Generaller ve efsaneler', '<ul><li>Sefere en fazla ' + MAX_GENS + ' general seç. General birliğini güçlendirir; birlik yok olursa general yaralanır (3 tur, efsane 5 tur).</li><li>Efsaneler bir başarıyla sürpriz olarak katılır, her çağda kullanılır. Koşulları Generaller sekmesinde.</li></ul>') +
    sec(I.jet, 'Modern Çağ: hava saldırısı', '<p>Her tur bir kez, şehirlerinin ' + AIR_RANGE + ' hücre çevresindeki bir düşmana dokun ve uçak düğmesine bas. Karşılık gelmez; sığınaktakine yarı hasar.</p>') +
    sec(I.spy, 'Casus, suikast ve isyan', '<ul><li><b>İsyan:</b> içinde birlik olmayan şehir ayaklanabilir. Sonradan aldığın şehirde ihtimal zamanla azalır. Baştan beri senin olan şehir yalnız yiyecek bitince ya da düşman casusu kışkırtınca ayaklanır. Ayaklanan şehir eski sahibine döner. Son şehir ayaklanmaz. ' + I.fire + ' işareti ihtimali gösterir.</li><li><b>Casus</b> (turda bir, ' + SPY_COST + ' altın): düşman şehrine dokun, görevi seç: <b>gelir çal</b> (şehrin 4 turluk geliri, en az 45 altın) ya da <b>kışkırt</b>. Başarılı casus 3 tur orada kalır; o şehre saldırınca +%15.</li><li><b>Suikastçı</b> (turda bir, ' + ASSN_COST + ' altın): yalnız düşman generaline. Sınırdaki ve yalnız generale kolay, ülkenin ortasındaki ve korunan generale zor. Başarılıysa general dinlenmeye çekilir. Düşman şehrinde <b>sabotaj</b> da yapar: şehir seviyesini, demirciyi ya da limanı bir düşürür. Başkentte ve ülkenin içlerinde zordur.</li><li><b>Cami, kilise ya da tapınak</b> (ülkene göre) ve <b>konak</b>: şehirde halkı memnun eder, her biri isyan ihtimalini yarıya indirir ve ek altın getirir (+' + CIVIC.temple.gold + ' ve +' + CIVIC.hall.gold + '). Yeni aldığın şehirde önce bunları kur.</li><li>Yakalanırsan o ülke birkaç tur seninle konuşmaz. Karargâh’ta casus, suikastçı ve diplomatları geliştirebilirsin.</li></ul>') +
    sec(I.medal, 'Kazanmak ve madalyalar', '<ul><li>Şehirlerin %60’ını al ya da bütün rakipleri yık. Bir devletin son şehrini alan, kalan bütün topraklarını (kale, tarla, arazi) da alır. Zaferden sonra istersen fethe devam edip istediğin an bitirebilirsin.</li><li>Madalyalar Karargâh’ta kalıcı geliştirmeye ve general eğitimine harcanır. Zor seviye ×1,5, bonus sefer ×1,5.</li><li>Bonus sefer, çağın bütün seferleri kazanılınca açılır. 3 kayıt yerin var.</li></ul>');
  $('#learn').onclick = function () { save.tut = false; persist(); startGame(0, 0, 'sari'); };
}
function renderSettings() {
  $('#scr-set .wrap').innerHTML = '<div class="topbar"><h2>Ayarlar</h2></div>' +
    '<div class="card"><div class="setrow"><div><h3>Ses efektleri</h3><p class="muted">Nal, kılıç, ok, top</p></div><button class="switch' + (save.sound ? ' on' : '') + '" id="swSound" aria-label="Ses efektleri"></button></div>' +
    '<div class="setrow"><div><h3>Müzik</h3><p class="muted">Ud ve ney</p></div><button class="switch' + (save.music ? ' on' : '') + '" id="swMusic" aria-label="Müzik"></button></div></div>' +
    '<div class="card"><h3>Meydan savaşı <span class="beta">deneme</span></h3><p class="muted">Orta Çağ’da, düz arazide ve şehir kuşatmalarında ordunu kendin yönetirsin. Çarpışan iki birliğe komşu yaya, okçu ve atlılar da katılır, taraf başına en fazla 4 birlik.</p>' + meydanSeg() + '</div>' +
    '<div class="card"><div class="setrow"><div><h3>Oynayarak öğren</h3><p class="muted">Birkaç turluk başlangıç</p></div><button class="btn small ghost" id="tutAgain">Başla</button></div></div>' +
    '<div class="card"><h3>İlerlemeyi sil</h3><p class="muted">Yıldız, madalya, general rütbesi ve kayıtlı seferler gider.</p><div class="row" id="resetRow"><button class="btn small ghost" id="resetBtn">İlerlemeyi sil</button></div></div>' +
    '<p class="muted" id="verTap" style="text-align:center">Sürüm 0.9 · Harita: Natural Earth</p>';
  $('#swSound').onclick = function () { save.sound = !save.sound; AUDIO.setSfx(save.sound); persist(); renderSettings(); SFX.tap(); };
  $('#swMusic').onclick = function () { save.music = !save.music; AUDIO.setMusic(save.music); persist(); renderSettings(); };
  wireMeydanSeg(); secretTap($('#verTap'));
  $('#tutAgain').onclick = function () { save.tut = false; persist(); startGame(0, 0, 'sari'); };
  $('#resetBtn').onclick = function () {
    $('#resetRow').innerHTML = '<span class="muted" style="align-self:center">Emin misin?</span><button class="btn small ghost" id="rNo">Hayır</button><button class="btn small" id="rYes">Evet, sil</button>';
    $('#rNo').onclick = renderSettings;
    $('#rYes').onclick = function () { save = { medals: 0, stars: {}, gx: {}, sound: save.sound, tut: false, speed: 1 }; persist(); for (var si = 0; si < SLOTS; si++) store(slotKey(si), null); toast('İlerleme silindi.'); renderSettings(); };
  };
}

/* ======================= SAVAŞ ======================= */
var B = null; // { G, sel, view, reach, targets, preview, anim:[], phase:'player'|'ai'|'done', cam }
var cv = $('#cv'), ctx = cv.getContext('2d');
var W = 0, H = 0, DPR = 1, dirty = true;
function drawMoraleArrow(x, y, w, h, up) {
  var d = up ? -1 : 1, t = y - d * h / 2, tip = y + d * h / 2;
  ctx.beginPath();
  ctx.moveTo(x, tip); ctx.lineTo(x + w / 2, tip - d * h * 0.48); ctx.lineTo(x + w * 0.2, tip - d * h * 0.48); ctx.lineTo(x + w * 0.2, t);
  ctx.lineTo(x - w * 0.2, t); ctx.lineTo(x - w * 0.2, tip - d * h * 0.48); ctx.lineTo(x - w / 2, tip - d * h * 0.48); ctx.closePath();
  ctx.fillStyle = up ? '#f2c230' : '#3d8bf0'; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = up ? '#5a4200' : '#0b2a5c'; ctx.stroke();
}
function resize() {
  DPR = Math.min(2.5, window.devicePixelRatio || 1);
  var r = cv.getBoundingClientRect();
  W = r.width; H = r.height;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  if (B) { fitBounds(B); if (!B.camSet) { focusHome(B); B.camSet = true; } clampCam(B); }
  dirty = true;
}
window.addEventListener('resize', resize);

function startGame(e, l, fid) {
  var gens = chosenGens(e).map(function (id) {
    var g = GENERALS.filter(function (x) { return x.id === id; })[0];
    return g ? { id: g.id, name: g.name, spec: g.spec, skill: g.skill, xp: genXP(g.id), look: g.look } : { id: id };
  });
  var G = newGame({ era: e, level: l, player: fid, generals: gens, diff: save.diff == null ? 1 : save.diff, noDip: !!save.noDip, upgrades: Object.assign({}, save.upg || {}), seed: (Date.now() & 0x7fffffff) | 1 });
  enterBattle(G, freeSlot());
}
function resumeGame(G, slot) { setEra(G.era); patchSave(G); enterBattle(G, slot); }
function enterBattle(G, slot) {
  ART.setMapStyle(MAPS[G.mapIdx]);
  B = { G: G, slot: slot || 0, undo: [], sel: 0, view: null, reach: null, targets: [], preview: null, anim: [], phase: 'player', fast: 1, skip: false, tut: (!save.tut && G.level === 0 && G.turn === 1) ? 1 : 0 };
  if (B.tut) { G.soft = 1; G.grace = Math.max(G.grace || 0, 8); }
  $('#tabbar').hidden = true;
  ['home', 'era', 'hq', 'gen', 'help', 'set'].forEach(function (s) { $('#scr-' + s).hidden = true; });
  $('#scr-battle').hidden = false;
  AUDIO.playTheme('battle');
  G.log.length = 0;
  buildHud();
  resize();
  if (G.cur !== G.player) runAI(); else { banner('Tur ' + G.turn + ' · Senin sıran', 1200); persistGame(); }
  renderPanel();
  requestAnimationFrame(loop);
}
function persistGame() { if (B && !B.G.over) { B.G.savedAt = Date.now(); store(slotKey(B.slot || 0), B.G); } }

/* ---------- kamera ---------- */
var SIDE_MQ = window.matchMedia ? window.matchMedia('(orientation: landscape) and (max-height: 600px)') : { matches: false };
function isSide() { return SIDE_MQ.matches; }
function sideW() { var e = $('#panel'); return isSide() && e && !e.hidden ? e.getBoundingClientRect().width + 8 : 0; }
function fitBounds(b) {
  var minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
  b.G.cells.forEach(function (c) { if (!c.t && !c.nb.some(function (j) { return b.G.cells[j].t; })) return; minx = Math.min(minx, c.x); maxx = Math.max(maxx, c.x); miny = Math.min(miny, c.y); maxy = Math.max(maxy, c.y); });
  b.bounds = { minx: minx - 1, maxx: maxx + 1, miny: miny - 1, maxy: maxy + 1 };
  var top = topH(), bot = botH(), avH = Math.max(80, H - top - bot), avW = Math.max(120, W - sideW());
  b.fit = Math.min(avW / (b.bounds.maxx - b.bounds.minx), avH / (b.bounds.maxy - b.bounds.miny));
  b.oy = top + avH / 2; b.ox = avW / 2; b.aw = avW;
}
function topH() { var e = $('.hud-top'); return e ? e.getBoundingClientRect().height + 4 : 50; }
function botH() {
  var a = $('#actbar'), e = $('#panel'), h = a && !a.hidden ? a.getBoundingClientRect().height + 6 : 0;
  if (!isSide() && e && !e.hidden) h += e.getBoundingClientRect().height;
  return h;
}
function focusHome(b) {
  var G = b.G, cap = G.cells.filter(function (c) { return c.cap && c.f === G.player; })[0] || G.cells.filter(function (c) { return c.f === G.player; })[0];
  b.cam = { s: Math.max(b.fit, Math.min(42, b.fit * (isSide() ? 1.8 : 2.6))), x: cap ? cap.x : 0, y: cap ? cap.y : 0 };
}
function w2s(x, y) { return { x: (x - B.cam.x) * B.cam.s + B.ox, y: (y - B.cam.y) * B.cam.s + B.oy }; }
function s2w(x, y) { return { x: (x - B.ox) / B.cam.s + B.cam.x, y: (y - B.oy) / B.cam.s + B.cam.y }; }
function clampCam(b) {
  var bd = b.bounds;
  b.cam.s = Math.max(b.fit * 0.95, Math.min(64, b.cam.s));
  var hw = b.aw / 2 / b.cam.s, hh = (H - topH() - botH()) / 2 / b.cam.s;
  var cx = (bd.minx + bd.maxx) / 2, cy = (bd.miny + bd.maxy) / 2;
  b.cam.x = hw * 2 >= bd.maxx - bd.minx ? cx : Math.max(bd.minx + hw, Math.min(bd.maxx - hw, b.cam.x));
  b.cam.y = hh * 2 >= bd.maxy - bd.miny ? cy : Math.max(bd.miny + hh, Math.min(bd.maxy - hh, b.cam.y));
}
function cellAt(sx, sy) {
  var p = s2w(sx, sy), best = -1, bd = 1.0;
  B.G.cells.forEach(function (c) { var d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; best = c.i; } });
  return best;
}
function ensureVisible(ci) {
  var c = B.G.cells[ci], p = w2s(c.x, c.y);
  if (p.x < 30 || p.x > B.aw - 30 || p.y < topH() + 20 || p.y > H - botH() - 20) { B.camT = { x: c.x, y: c.y, t: 0 }; }
}

/* ---------- üst bilgi: sadece simgeler ve sayılar ---------- */
function buildHud() {
  var G = B.G, f = G.factions[G.player];
  $('#hud').innerHTML =
    '<div class="hud-top"><button class="hbtn sm" id="hPause" aria-label="Menü">' + I.pause + '</button><button class="hbtn sm" id="hDip" aria-label="Diplomasi">' + I.handshake + '</button>' +
    '<button class="res" id="hRes" aria-label="Kaynaklar">' + ART.flag(f.id, 'f') +
    '<span id="rG">' + I.coin + '<b></b></span><span id="rF">' + I.food + '<b></b></span><span id="rI">' + I.iron + '<b></b></span>' +
    '<span id="rA">' + I.sword + '<b></b></span><span id="rC">' + I.city + '<b></b></span><span id="rT">' + I.hourglass + '<b></b></span></button></div>' +
    '<div id="aiBar" class="aibar" hidden><span id="aiWho"></span><button class="hbtn" id="aiFast" aria-label="Hızlı">' + I.ff + '</button><button class="hbtn" id="aiSkip" aria-label="Atla">' + I.skip + '</button></div>' +
    '<div id="actbar" class="actbar"><button class="hbtn" id="pUndo" aria-label="Geri al">' + I.undo + '</button>' +
    '<button class="hbtn" id="pNext" aria-label="Sıradaki birlik">' + I.next + '<em id="pLeft"></em></button>' +
    '<button class="hbtn" id="hFit" aria-label="Haritayı sığdır">' + I.fit + '</button><span class="sp"></span>' +
    '<button class="btn endturn" id="pEnd"></button></div>' +
    '<div id="hBanner" class="banner" hidden></div><div id="turnSum" class="tsum" hidden></div><div id="hTip" class="tip" hidden></div>';
  $('#hPause').onclick = pauseMenu;
  if (B.G.noDip) $('#hDip').hidden = true;
  $('#hDip').onclick = function () { if (B.phase === 'player') { SFX.tap(); B.didDip = true; dipMenu(); } };
  $('#hRes').onclick = resInfo;
  $('#hFit').onclick = function () { SFX.tap(); if (B.cam.s > B.fit * 1.1) { B.cam.s = B.fit; B.cam.x = (B.bounds.minx + B.bounds.maxx) / 2; B.cam.y = (B.bounds.miny + B.bounds.maxy) / 2; } else focusHome(B); clampCam(B); dirty = true; };
  $('#aiFast').onclick = function () { B.fast = B.fast === 1 ? 3 : 1; this.classList.toggle('on', B.fast > 1); };
  $('#aiSkip').onclick = function () { B.skip = true; };
  $('#pUndo').onclick = undoLast;
  $('#pNext').onclick = function () { SFX.tap(); nextUnit(); };
  $('#pEnd').onclick = function () {
    var G = B.G, left = G.units.filter(function (u) { return u.f === G.player && hasMoves(u); }).length;
    if (left && !B.confirmEnd) { B.confirmEnd = true; SFX.tap(); updateActbar(); clearTimeout(B.confirmT); B.confirmT = setTimeout(function () { if (B) { B.confirmEnd = false; updateActbar(); } }, 3000); return; }
    B.confirmEnd = false; endPlayerTurn();
  };
  updateHud();
  if (B.tut) showTip();
}
function updateHud() {
  var G = B.G, f = G.factions[G.player], inc = income(G, G.player), cs = cityShare(G, G.player);
  var set = function (id, txt, warn) { var e = $(id); e.querySelector('b').textContent = txt; e.classList.toggle('warn', !!warn); };
  set('#rG', Math.floor(f.gold));
  set('#rF', Math.floor(f.food), f.food + inc.food - inc.up < 0);
  set('#rI', Math.floor(f.iron));
  set('#rA', armySize(G, G.player) + '/' + armyCap(G, G.player));
  set('#rC', cs.mine + '/' + (G.endless ? cs.all : cs.need));
  set('#rT', G.turn, !G.endless && G.limit - G.turn < 5);
  updateActbar();
}
function updateActbar() {
  if (!B) return;
  var G = B.G, bar = $('#actbar'); if (!bar) return;
  bar.hidden = B.phase !== 'player';
  var left = G.units.filter(function (u) { return u.f === G.player && hasMoves(u); }).length;
  $('#pLeft').textContent = left || ''; $('#pLeft').hidden = !left;
  $('#pUndo').disabled = !B.undo.length;
  var e = $('#pEnd');
  e.classList.toggle('warn', !!B.confirmEnd);
  e.innerHTML = B.confirmEnd ? 'Bitir? <em>' + left + '</em>' : 'Devam et';
}
function resInfo() {
  SFX.tap();
  var G = B.G, f = G.factions[G.player], inc = income(G, G.player), cs = cityShare(G, G.player);
  var sg = function (n) { return (n >= 0 ? '+' : '') + n; };
  modal('<div class="chd">' + ART.flag(f.id) + '<b>' + factionName(G, G.player) + '</b></div>' +
    '<div class="rinfo">' +
    '<div>' + I.coin + '<span>Altın</span><b>' + Math.floor(f.gold) + '</b><i>' + sg(inc.g) + ' / tur</i></div>' +
    '<div>' + I.food + '<span>Gıda</span><b>' + Math.floor(f.food) + '</b><i class="' + (inc.food - inc.up < 0 ? 'bad' : '') + '">' + sg(inc.food - inc.up) + ' / tur</i></div>' +
    '<div>' + I.iron + '<span>Demir</span><b>' + Math.floor(f.iron) + '</b><i>' + sg(inc.iron) + ' / tur</i></div>' +
    '<div>' + I.sword + '<span>Ordu</span><b>' + armySize(G, G.player) + '</b><i>sınır ' + armyCap(G, G.player) + '</i></div>' +
    '<div>' + I.city + '<span>Şehir</span><b>' + cs.mine + '</b><i>' + (G.endless ? 'fetih: bütün rakipleri yık' : 'zafer için ' + cs.need) + '</i></div>' +
    '<div>' + I.hourglass + '<span>Tur</span><b>' + G.turn + '</b><i>' + (G.endless ? 'sınır yok' : 'sınır ' + G.limit + ' · ★★★ ' + G.par) + '</i></div></div>' +
    '<div class="row"><button class="btn" id="rOk">Tamam</button></div>');
  $('#rOk').onclick = closeModal;
}
var bannerT = 0;
function banner(t, ms) { var el = $('#hBanner'); el.textContent = t; el.hidden = false; clearTimeout(bannerT); bannerT = setTimeout(function () { el.hidden = true; }, ms || 1400); }

/* ---------- oynayarak öğren: gerçek seferin ilk turlarında tek cümlelik adımlar ----------
   Her adım: txt, at() haritada gösterilecek hücre (ya da dom() düğme), ok() yapıldı mı, skip() bu durumda gereksiz mi */
function myUnits() { return B.G.units.filter(function (u) { return u.f === B.G.player && !UT[u.type].tower; }); }
function nearCity(from) {
  var G = B.G, best = null;
  G.cells.forEach(function (c) { if (c.t !== 3 || c.f === G.player || isAlly(G, G.player, c.f)) return; var e = unitAt(G, c.i), d = hd(from, c) + (e ? 3 : 0) + (c.cap ? 6 : 0); if (!best || d < best.d) best = { d: d, c: c }; });
  return best;
}
function scout() { var b = null; myUnits().forEach(function (u) { if (!hasMoves(u)) return; var n = nearCity(B.G.cells[u.c]); if (n && (!b || n.d < b.d)) b = { d: n.d, u: u, c: n.c }; }); return b; }
var LESSONS = [
  { txt: 'Halkası parlayan askerler senin. <b>Birine dokun.</b>', at: function () { var s = scout(); return s ? s.u.c : -1; }, ok: function () { var u = B.sel && unitById(B.G, B.sel); return u && u.f === B.G.player; } },
  { txt: '<b>Beyaz halkaya dokun</b>, asker oraya yürür.', at: function () {
      var u = B.sel && unitById(B.G, B.sel); if (!u || !B.reach) { var s = scout(); return s ? s.u.c : -1; }
      var n = nearCity(B.G.cells[u.c]), b = null; if (!n) return -1;
      Object.keys(B.reach).forEach(function (k) { if (+k === u.c || unitAt(B.G, +k) || B.reach[k].emb) return; var d = hd(B.G.cells[k], n.c); if (!b || d < b.d) b = { d: d, i: +k }; }); return b ? b.i : -1; },
    ok: function () { return myUnits().some(function (u) { return u.moved; }); } },
  { txt: 'Şehrine dokun (içinde asker varsa <b>iki kez</b>) ve bir asker al.', at: function () { var G = B.G, c = G.cells.filter(function (c) { return c.t === 3 && c.f === G.player && recruitInfo(G, c, 'kilic').ok; }).sort(function (a, b) { return !!unitAt(G, a.i) - !!unitAt(G, b.i); })[0]; return c ? c.i : -1; },
    ok: function () { return Object.keys(B.G.factions[B.G.player].recruited || {}).length > 0; }, skip: function () { return B.G.factions[B.G.player].gold < 30 || LESSONS[2].at() < 0; } },
  { txt: 'Bitince <b>Devam et</b>: sıra rakiplere geçer.', dom: '#pEnd', ok: function () { return B.G.turn > B.tutT; } },
  { txt: 'Kırmızı halka düşman. <b>Dokun:</b> sonucu görürsün. <b>Bir daha dokun:</b> saldırırsın.', at: function () {
      var G = B.G, u = B.sel && unitById(G, B.sel); if (u && B.targets.length) return unitById(G, B.preview || B.targets[0]).c;
      var a = myUnits().filter(function (x) { return !x.acted && hasTarget(x); })[0]; return a ? a.c : -1; },
    ok: function () { return B.didAtk; }, wait: 'Düşmana yaklaş. Yanına gelince kırmızı halka çıkar.', skip: function () { return B.G.turn > B.tutT + 4; } },
  { txt: 'Bu şehri al: <b>altının ve asker sınırın artar.</b>', at: function () { var s = scout(); if (s) return s.c.i; var u = myUnits()[0], n = u && nearCity(B.G.cells[u.c]); return n ? n.c.i : -1; }, ok: function () { return B.G.stats.cities > 0; }, skip: function () { return B.G.turn > B.tutT + 6; } },
  { txt: 'Herkesle birden savaşma. <b>Barış ve ittifak burada.</b>', dom: '#hDip', ok: function () { return B.didDip; }, skip: function () { return B.G.noDip; } },
  { txt: '', end: true }
];
function showTip() {
  var el = $('#hTip'), L = B && B.tut ? LESSONS[B.tut - 1] : null;
  document.querySelectorAll('.coach').forEach(function (e) { e.classList.remove('coach'); });
  if (B) B.coach = -1;
  if (!L || !B.cam || B.phase !== 'player') { el.hidden = true; return; } // kamera kurulmadan gösterme
  var at = L.at ? L.at() : -1, txt = L.end ? 'Hazırsın! Kazanmak için <b>' + cityShare(B.G, B.G.player).need + ' şehre</b> ulaş. Takılırsan Rehber’e bak.' : L.wait && at < 0 ? L.wait : L.txt;
  el.hidden = false;
  if (el.dataset.t !== txt) {
    el.dataset.t = txt;
    el.innerHTML = '<i class="tn">' + B.tut + '/' + LESSONS.length + '</i><span>' + txt + '</span><button id="tipNext">' + (L.end ? 'Tamam' : 'Geç') + '</button>';
    $('#tipNext').onclick = function () { SFX.tap(); nextTip(L.end ? 99 : 1); };
  }
  if (L.dom && $(L.dom)) $(L.dom).classList.add('coach');
  if (at >= 0) { if (B.coachSeen !== B.tut) { B.coachSeen = B.tut; var cc = B.G.cells[at], cp = w2s(cc.x, cc.y); if (cp.y < 210 || cp.y > H - 190 || cp.x < 40 || cp.x > W - 40) B.camT = { x: cc.x, y: cc.y }; } B.coach = at; dirty = true; }
}
function nextTip(n) { B.tut += n; if (B.tut > LESSONS.length) { B.tut = 0; save.tut = true; persist(); } showTip(); }
/* her karede değil, saniyede birkaç kez denetlenir */
function coachTick(now) {
  if (!B.tut || now - (B.tutAt || 0) < 220) return; B.tutAt = now;
  if (B.tutT === undefined) B.tutT = B.G.turn;
  var L = LESSONS[B.tut - 1];
  if (B.phase === 'player' && !playing && L && !L.end && (L.ok() || (L.skip && L.skip()))) { B.tut++; }
  showTip();
}
function drawCoach(now) {
  if (!(B.coach >= 0) || B.phase !== 'player') return;
  var c = B.G.cells[B.coach], p = w2s(c.x, c.y), s = B.cam.s, k = (now % 1100) / 1100, y = p.y - s * (1.5 + Math.abs(Math.sin(now / 260)) * 0.28);
  ctx.beginPath(); ctx.ellipse(p.x, p.y + s * 0.2, s * (0.5 + k * 0.7), s * (0.36 + k * 0.5), 0, 0, 7); ctx.strokeStyle = 'rgba(255,223,107,' + (1 - k) + ')'; ctx.lineWidth = Math.max(3, s * 0.1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x, y + s * 0.5); ctx.lineTo(p.x - s * 0.34, y); ctx.lineTo(p.x - s * 0.13, y); ctx.lineTo(p.x - s * 0.13, y - s * 0.42); ctx.lineTo(p.x + s * 0.13, y - s * 0.42); ctx.lineTo(p.x + s * 0.13, y); ctx.lineTo(p.x + s * 0.34, y); ctx.closePath();
  ctx.fillStyle = '#ffdf6b'; ctx.fill(); ctx.lineJoin = 'round'; ctx.strokeStyle = '#3a2a0c'; ctx.lineWidth = Math.max(1.5, s * 0.04); ctx.stroke();
}

/* ---------- seçim paneli (yalnız bir şey seçiliyken) ---------- */
function panelHTML() {
  var G = B.G;
  if (B.preview) return previewHTML();
  if (B.sel) return unitHTML(unitById(G, B.sel));
  if (B.view !== null && B.view !== undefined) return cellHTML(G.cells[B.view]);
  return '';
}
function hasMoves(u) { return UT[u.type].tower ? (!!UT[u.type].tAtk && !u.acted && !u.build && hasTarget(u)) : (u.mp > 0 || (!u.acted && hasTarget(u))); }
function hasTarget(u) { var G = B.G; return G.units.some(function (e) { return canAttack(G, u, e); }); }
function statChips(G, u) {
  return '<span>' + I.sword + Math.round(stat(G, Object.assign({}, u, { hp: 100 }), 'atk', null, G.cells[u.c], true)) + '</span>' +
    '<span>' + I.shield + Math.round(stat(G, Object.assign({}, u, { hp: 100 }), 'def', null, G.cells[u.c], false) * terrainMul(G, G.cells[u.c], u)) + '</span>' +
    (UT[u.type].tower ? '' : '<span>' + I.boot + (u.mp > 0 ? u.mp : 0) + '/' + unitMv(G, u) + '</span>') + (unitRange(G, u) > 1 ? '<span>' + I.bow + unitRange(G, u) + '</span>' : '');
}
function unitName(u) { return u.emb ? UT[u.type].name : u.build ? 'İnşaat' : UT[u.type].name; }
function figType(u) { return u.emb ? 'nakliye' : UT[u.type].tower ? (u.build ? 'insaat' : u.type) : u.type; }
function hpBar(hp, to) {
  var c = hp > 60 ? '#6dbb6f' : hp > 30 ? '#e0b322' : '#d0453a';
  return '<div class="hpb"><i style="width:' + Math.max(0, hp) + '%;background:' + c + '"></i>' + (to !== undefined ? '<u style="left:' + Math.max(0, to) + '%;width:' + Math.max(0, hp - Math.max(0, to)) + '%"></u>' : '') + '<span>' + Math.max(0, Math.round(hp)) + (to !== undefined ? ' → ' + Math.max(0, Math.round(to)) : '') + '</span></div>';
}
function unitHTML(u) {
  var G = B.G; if (!u) return '';
  var mine = u.f === G.player, g = genOf(G, u), col = u.f < 0 ? NEUTRAL_COL : FACTIONS[G.factions[u.f].id].col;
  var tags = '';
  if (u.emb) tags += '<span class="tag">' + I.anchor + '</span>';
  if (u.build) tags += '<span class="tag">' + I.hammer + u.build + '</span>';
  if ((u.chase || u.acted) && u.mp > 0) tags += '<span class="tag good">' + I.boot + '+1</span>';
  tags += moraleTag(G, u, true);
  var s = '<div class="ucard"><div class="ufig' + (mine && !hasMoves(u) && !UT[u.type].tower ? ' done' : '') + '">' + ART.figInline(figType(u), col) + '</div><div class="umain">' +
    '<div class="uh"><b>' + unitName(u) + '</b><span class="ulv">' + '▲'.repeat(u.lvl) + '</span>' + tags + (mine || u.f < 0 ? '' : ART.flag(G.factions[u.f].id, 'fl mini')) + '</div>' +
    hpBar(u.hp) + '<div class="ust">' + statChips(G, u) + '</div></div>';
  // sağdaki eylem simgeleri
  var acts = '';
  if (g) {
    var isSpec = g.spec === roleOf(u.type) || (g.spec === 'kale' && G.cells[u.c].t >= 3);
    acts += '<button class="gbtn' + (isSpec ? ' spec' : '') + '" id="uGen" aria-label="General">' + ART.portrait(g, G.era) + '<em>+' + Math.round((genMul(g) * (isSpec ? specMul(g) : 1) - 1) * 100) + '%</em></button>';
  } else if (mine && !UT[u.type].tower && freeGenerals(G, G.player).length) {
    acts += '<button class="ibtn gold" id="uAssign" aria-label="General ata">' + I.genplus + '</button>';
  }
  if (!mine && g && u.f >= 0 && !isAlly(G, G.player, u.f)) { var as = assnInfo(G, G.player, u.id); acts += '<button class="ibtn' + (as.ok ? '' : ' off') + '" id="uAssn" aria-label="Suikast"' + (as.ok ? '' : ' data-why="' + esc(as.why) + '"') + '>' + I.dagger + '<em>%' + Math.round(as.chance * 100) + '</em></button>'; }
  if (!mine && canAir(G, G.player, u)) acts += '<button class="ibtn gold" id="uAir" aria-label="Hava saldırısı">' + I.jet + '<em>−' + airDmg(G, u) + '</em></button>';
  if (mine) {
    var c = G.cells[u.c];
    if (c.f === G.player && c.t >= 2) acts += '<button class="ibtn" id="uCell" aria-label="Yapı">' + (c.t === 3 ? I.city : c.t === 4 ? I.castle : I.wheat) + '</button>';
    if (hasMoves(u)) acts += '<button class="ibtn" id="uWait" aria-label="Beklet">' + I.hourglass + '</button>';
  }
  return s + (acts ? '<div class="uacts">' + acts + '</div>' : '') + '</div>' + (!mine ? spyRow(G, G.cells[u.c]) : '');
}
/* düşman şehrine casus: görev baştan seçilir (gelir çal ya da kışkırt) */
function spyRow(G, c) {
  if (c.t !== 3 || c.f < 0 || c.f === G.player || isAlly(G, G.player, c.f) || G.player < 0) return '';
  return '<div class="spyrow"><span class="tl">' + I.spy + '<em>' + I.coin + SPY_COST + '</em></span>' + ['steal', 'incite'].map(function (m) {
    var r = spyInfo(G, G.player, c.i, m);
    return '<button class="trb' + (r.ok ? '' : ' off') + '" data-spy="' + m + '" data-c="' + c.i + '"' + (r.ok ? '' : ' data-why="' + esc(r.why) + '"') + '>' +
      (m === 'steal' ? I.coin + '+' + r.gain : I.fire) + '<small>%' + Math.round(r.chance * 100) + '</small></button>';
  }).join('') + '</div>' +
    '<div class="spyrow"><span class="tl">' + I.dagger + '<em>' + I.coin + ASSN_COST + '</em></span>' + [['city', I.city], ['smith', I.hammer], ['port', I.anchor]].map(function (w) {
      var r = sabInfo(G, G.player, c.i, w[0]);
      return '<button class="trb' + (r.ok ? '' : ' off') + '" data-sab="' + w[0] + '" data-c="' + c.i + '"' + (r.ok ? '' : ' data-why="' + esc(r.why) + '"') + '>' + w[1] + '−1<small>%' + Math.round(r.chance * 100) + '</small></button>';
    }).join('') + '</div>';
}
/* moral: sarı yukarı ok yükseliş, mavi aşağı ok düşüş, 4+ düşmanla çevriliyse iki mavi ok */
function moraleTag(G, u, named) {
  var mi = moraleInfo(G, u); if (!mi.lvl) return '';
  var pct = Math.round((mi.m - 1) * 100), ic = mi.lvl > 0 ? I.mUp : mi.lvl < -1 ? I.mDown2 : I.mDown;
  var names = (mi.down ? [MORALE[mi.down].name] : []).concat(mi.ups.map(function (k) { return MORALE_UP[k].name; }));
  return '<span class="tag ' + (mi.lvl > 0 ? 'mup' : 'mdn') + '" title="' + names.join(', ') + '">' + ic + (pct > 0 ? '+' : '−') + Math.abs(pct) + '%' + (named ? '<small>' + names.join(' · ') + '</small>' : '') + '</span>';
}
function previewHTML() {
  var G = B.G, a = unitById(G, B.sel), d = unitById(G, B.preview);
  if (!a || !d) { B.preview = null; return ''; }
  var p = predict(G, a, d);
  var colA = FACTIONS[G.factions[a.f].id].col, colD = d.f < 0 ? NEUTRAL_COL : FACTIONS[G.factions[d.f].id].col;
  var tags = '';
  if (UT[a.type].beats === d.type && !a.emb) tags += '<span class="tag good">×1,5</span>';
  if (UT[d.type].beats === a.type && !d.emb) tags += '<span class="tag bad">×1,5</span>';
  if (terrainMul(G, G.cells[d.c], d) > 1.01 && !(UT[a.type].siege && G.cells[d.c].t >= 3)) tags += '<span class="tag">' + I.shield + '×' + terrainMul(G, G.cells[d.c], d).toFixed(1).replace('.', ',') + '</span>';
  var spl = splashOf(G, a, d); if (spl.length) tags += '<span class="tag good">' + I.fire + '+' + spl.length + '</span>';
  if (plevneLeft(G, a)) tags += '<span class="tag good">' + I.sword + '×' + plevneLeft(G, a) + '</span>';
  if (a.vol && (genOf(G, a) || {}).skill === 'seri') tags += '<span class="tag">' + I.sword + '½</span>';
  if (UT[a.type].siege && G.cells[d.c].t >= 3 && !a.emb) tags += '<span class="tag good">' + I.castle + '×2</span>';
  if (UT[a.type].pins && !p.kill && !UT[d.type].tower) tags += '<span class="tag good">' + I.boot + '0</span>';
  if (marked(G, a, d)) tags += '<span class="tag good">' + I.sword + '+20%</span>';
  if (p.die) tags += '<span class="tag bad">' + I.skull + '</span>';
  tags += moraleTag(G, a) + moraleTag(G, d);
  // yan birlikler yalnız "Savaşı yönet"te katılır
  var fr = fieldReady(G, a, d), fs = fr ? fieldSides(G, a, d) : null, help = '';
  if (fs && fs.a.length + fs.d.length > 2) {
    var mini = function (us, col) { return '<div class="pvh">' + us.slice(1).map(function (u) { return '<div><div class="ufig">' + ART.figInline(figType(u), col) + '</div>' + hpBar(u.hp) + '</div>'; }).join('') + '</div>'; };
    help = mini(fs.a, colA) + '<small class="pvn">Yönetirsen katılır</small>' + mini(fs.d, colD);
  }
  return '<div class="pv"><div class="pvs"><div class="ufig sm">' + ART.figInline(figType(a), colA) + '</div>' + hpBar(a.hp, a.hp - p.back) + '</div>' +
    '<div class="vs">' + I.sword + tags + '</div>' +
    '<div class="pvs"><div class="ufig sm">' + ART.figInline(figType(d), colD) + '</div>' + hpBar(d.hp, d.hp - p.dmg) + '</div>' + help +
    (fr && meydanMode() === 1 ? '<div class="pvb two"><button class="ibtn" id="pvNo" aria-label="Vazgeç">✕</button><button class="btn ghost" id="pvField">' + (siegeOf(G, d) ? 'Kuşatmayı yönet' : 'Savaşı yönet') + '</button><button class="btn" id="pvGo">Otomatik sonuç</button></div></div>' :
    '<div class="pvb"><button class="ibtn" id="pvNo" aria-label="Vazgeç">✕</button><button class="btn" id="pvGo">' + I.sword + (fr ? (siegeOf(G, d) ? ' Kuşatmayı yönet' : ' Savaşı yönet') : ' Saldır') + '</button></div></div>');
}
function resTag(o) { return (o.gold ? I.coin + o.gold : '') + (o.food ? I.food + o.food : '') + (o.iron ? I.iron + o.iron : ''); }
function costTag(g, i) { return '<span class="cost">' + I.coin + g + (i ? ' ' + I.iron + i : '') + '</span>'; }
function tile(attr, icon, title, cost, info) {
  // devre dışı karo dokununca sebebini söyler
  return '<button class="tile' + (info.ok ? '' : ' off') + '" ' + attr + (info.ok ? '' : ' data-why="' + esc(info.why) + '"') + '>' + icon + '<span class="tt">' + title + '</span>' + cost + '</button>';
}
function cellHTML(c) {
  var G = B.G, f = c.f, mine = f === G.player && c.t;
  if (!c.t) return '<div class="chd">' + I.anchor + '<b>Deniz</b></div>';
  var kindIcon = c.t === 3 ? I.city : c.t === 4 ? I.castle : c.t === 2 ? I.wheat : c.mt ? I.mount : I.flag;
  var facts = '';
  if (c.t === 3) facts += '<span>' + I.coin + '+' + Math.round((CITY_INCOME[c.lv] + c.port * 2) * (G.factions[f] ? G.factions[f].eco : 1)) + '</span>' + (c.smith ? '<span>' + I.hammer + c.smith + '</span>' : '') + (c.port ? '<span>' + I.anchor + c.port + '</span>' : '') + '<span>' + I.shield + '+' + (8 * c.lv) + '%</span>';
  if (c.strait) { var su = unitAt(G, c.i); facts += '<span class="' + (su && su.f !== G.player && !isAlly(G, su.f, G.player) ? 'bad' : 'good') + '">' + I.anchor + 'Boğaz' + (su && su.f !== G.player && !isAlly(G, su.f, G.player) ? ': düşman askeri gemileri durduruyor' : ': gemiler geçebilir') + '</span>'; }
  if (c.t === 3 && (c.temple || c.hall)) { var fa2 = c.f >= 0 ? ART.faith(G.factions[c.f].id) : 'kilise'; facts += '<span class="good">' + (c.temple ? I[fa2] : '') + (c.hall ? I.konak : '') + '+' + civicGold(c) + '</span>'; }
  if (c.t === 3 && c.res) facts += '<span class="res">' + (c.res === 't' ? I.scale + 'Ticaret +' + resGold(c) : c.res === 'a' ? I.coin + 'Altın madeni +' + resGold(c) : I.iron + 'Demir madeni +' + RES_IRON.d) + '</span>';
  if (c.t === 3) { var rv = revoltChance(G, c); if (rv >= 0.03) facts += '<span class="bad">' + I.fire + '%' + Math.round(rv * 100) + '</span>'; if (c.spy && c.spy.f === G.player && c.spy.until >= G.turn) facts += '<span class="good">' + I.spy + '</span>'; }
  if (c.t === 4) facts += '<span>' + I.shield + '+' + Math.round(CASTLE_DEF[c.lv] * 100) + '%</span>';
  if (c.t === 2) facts += '<span>' + I.food + '+' + FARM_FOOD[c.lv] + '</span>';
  if (c.mt) facts += '<span>' + I.mount + '+30%</span>';
  var s = '<div class="chd">' + (f >= 0 ? ART.flag(G.factions[f].id) : '') + kindIcon + '<b>' + (c.nm ? esc(c.nm) : (c.t === 1 ? (c.mt ? 'Dağ' : 'Arazi') : c.t === 2 ? 'Tarla' : '')) + '</b>' + (c.t >= 2 ? '<span class="lvtag">' + c.lv + '</span>' : '') + '<span class="facts">' + facts + '</span></div>';
  if (!mine) return s + spyRow(G, c);
  var cols = FACTIONS[G.factions[f].id].col, tiles = [];
  if (c.t === 3 || c.t === 4) {
    var types = c.t === 3 ? ['kilic', 'okcu', 'atli', 'ozel'].concat(G.navy ? ['kadirga'] : []) : ['kilic', 'okcu', 'atli', 'ozel'];
    types.forEach(function (t) { var r = recruitInfo(G, c, t); tiles.push(tile('data-rec="' + t + '"', '<span class="rf">' + ART.figInline(t, cols) + '</span>', UT[t].name, costTag(r.g, r.i), r)); });
  }
  function up(what, icon, label, info) { if (info) tiles.push(tile('data-up="' + what + '"', '<span class="ri">' + icon + '</span>', label + ' ' + info.next, costTag(info.g, info.i), info)); }
  if (c.t === 3) {
    up('city', I.city, 'Şehir', upgradeInfo(G, c, 'city'));
    up('smith', I.hammer, 'Demirci', upgradeInfo(G, c, 'smith'));
    up('port', I.anchor, 'Liman', upgradeInfo(G, c, 'port'));
    var fa = ART.faith(G.factions[f].id);
    civ('temple', I[fa], FAITH_NAME[fa]); civ('hall', I.konak, HALL_NAME[G.era] || 'Konak');
  }
  function civ(what, icon, label) { var info = upgradeInfo(G, c, what); if (info) tiles.push(tile('data-up="' + what + '"', '<span class="ri">' + icon + '</span>', label, costTag(info.g, info.i) + '<em class="tb">+' + CIVIC[what].gold + I.coin + '</em>', info)); }
  if (c.t === 4) up('castle', I.castle, 'Kale', upgradeInfo(G, c, 'castle'));
  if (c.t === 2) up('farm', I.wheat, 'Sulama', upgradeInfo(G, c, 'farm'));
  if (c.t === 1 && !unitAt(G, c.i)) TOWERS.forEach(function (tt) { var ti = towerInfo(G, c, f, tt); tiles.push(tile('data-tower="' + tt + '"', '<span class="rf">' + ART.figInline(tt, cols) + '</span>', UT[tt].name, costTag(ti.g, ti.i) + '<em class="bt">' + I.hourglass.replace('<svg', '<svg width="12" height="12"') + UT[tt].build + '</em>', ti)); });
  if (tiles.length) s += '<div class="tiles">' + tiles.join('') + '</div>';
  if (c.t === 3 && c.cap) {
    s += '<div class="trades"><span class="tl">' + I.scale + '<em>' + (TRADE_MAX - (G.factions[f].trades || 0)) + '</em></span>' + TRADES.map(function (t) {
      var r = tradeInfo(G, f, t.id);
      return '<button class="trb' + (r.ok ? '' : ' off') + (r.t.worse ? ' worse' : '') + '" data-tr="' + t.id + '"' + (r.ok ? '' : ' data-why="' + esc(r.why) + '"') + '>' + resTag(r.t.give) + '<span class="ar">›</span>' + resTag(r.t.get) + '</button>';
    }).join('') + '</div>';
  }
  return s;
}
var FAITH_NAME = { cami: 'Cami', kilise: 'Kilise', tapinak: 'Tapınak' }, HALL_NAME = ['Konak', 'Hükümet konağı', 'Belediye'];
var UP_FX = { temple: 'Halk memnun, gelir arttı', hall: 'Halk memnun, gelir arttı', city: 'Gelir ve savunma arttı', smith: 'Demirci geliştirildi', port: 'Liman geliştirildi', castle: 'Kale güçlendi', farm: 'Tarla sulandı' };
function renderPanel() {
  var el = $('#panel');
  var html = B && B.phase === 'player' ? panelHTML() : '';
  el.hidden = !html;
  el.innerHTML = html;
  if (B) updateActbar();
  if (!B || !html) { if (B) { fitBounds(B); clampCam(B); dirty = true; } return; }
  var G = B.G;
  el.querySelectorAll('[data-why]').forEach(function (b) { b.onclick = function (ev) { ev.stopPropagation(); toast(b.dataset.why); }; });
  if ($('#pvNo')) $('#pvNo').onclick = function () { B.preview = null; renderPanel(); dirty = true; };
  if ($('#pvGo')) $('#pvGo').onclick = function () { doAttack(meydanMode() === 2); };
  if ($('#pvField')) $('#pvField').onclick = function () { SFX.tap(); doAttack(true); };
  if ($('#uWait')) $('#uWait').onclick = function () { var u = unitById(G, B.sel); if (u) act(function () { u.acted = true; u.mp = 0; return true; }); deselect(); nextUnit(true); };
  if ($('#uCell')) $('#uCell').onclick = function () { var u = unitById(G, B.sel); B.view = u.c; B.sel = 0; B.reach = null; B.targets = []; renderPanel(); dirty = true; };
  if ($('#uAssign')) $('#uAssign').onclick = assignMenu;
  if ($('#uGen')) $('#uGen').onclick = genMenu;
  if ($('#uAir')) $('#uAir').onclick = function () {
    var d = unitById(G, B.sel); if (!d) return;
    B.lastAct = d.c; airStrike(G, G.player, d.id); B.undo = []; updateHud();
    playLog(function () { var d2 = unitById(G, d.id); if (d2) selectUnit(d2); else deselect(); updateHud(); checkOver(); });
  };
  if ($('#uAssn') && !$('#uAssn').classList.contains('off')) $('#uAssn').onclick = function () {
    var d = unitById(G, B.sel); if (!d) return;
    assassinate(G, G.player, d.id); B.undo = []; updateHud();
    playLog(function () { renderPanel(); updateHud(); });
  };
  el.querySelectorAll('[data-sab]:not(.off)').forEach(function (b) { b.onclick = function () {
    sabotage(G, G.player, +b.dataset.c, b.dataset.sab); B.undo = []; updateHud();
    playLog(function () { renderPanel(); updateHud(); dirty = true; });
  }; });
  el.querySelectorAll('[data-spy]:not(.off)').forEach(function (b) { b.onclick = function () {
    sendSpy(G, G.player, +b.dataset.c, b.dataset.spy); B.undo = []; updateHud();
    playLog(function () { renderPanel(); updateHud(); dirty = true; });
  }; });
  el.querySelectorAll('[data-up]:not(.off)').forEach(function (b) { b.onclick = function () {
    var what = b.dataset.up;
    if (act(function () { return upgrade(G, B.view, what); })) { SFX.build(); fx({ k: 'text', c: B.view, txt: UP_FX[what], col: '#e8c977' }); updateHud(); renderPanel(); dirty = true; }
  }; });
  el.querySelectorAll('[data-tr]:not(.off)').forEach(function (b) { b.onclick = function () {
    if (act(function () { return trade(G, G.player, b.dataset.tr); })) { SFX.coin(); G.log.length = 0; updateHud(); renderPanel(); }
  }; });
  el.querySelectorAll('[data-tower]:not(.off)').forEach(function (b) { b.onclick = function () {
    var u = act(function () { return buildTower(G, B.view, G.player, b.dataset.tower); });
    if (u) { SFX.build(); G.log.length = 0; fx({ k: 'ring', c: u.c, col: '#e8c977' }); updateHud(); renderPanel(); dirty = true; }
  }; });
  el.querySelectorAll('[data-rec]:not(.off)').forEach(function (b) { b.onclick = function () {
    var u = act(function () { return recruit(G, B.view, b.dataset.rec); });
    if (u) { SFX.coin(); fx({ k: 'ring', c: u.c, col: '#e8c977' }); updateHud(); renderPanel(); dirty = true; G.log.length = 0; }
  }; });
  fitBounds(B); clampCam(B); dirty = true;
}
/* ---------- diplomasi ---------- */
function relTag(G, fi) {
  if (isAlly(G, G.player, fi)) return '<span class="tag good">' + I.handshake + allyLeft(G, G.player, fi) + ' tur</span>';
  return '<span class="tag bad">' + I.sword + 'Savaş</span>';
}
/* diplomasi ve tekliflerde: kendi ekonomin ve haritanın güncel hali (haritaya dokununca büyür) */
function statusHTML() {
  var G = B.G, P = G.player, f = G.factions[P], inc = income(G, P), cs = cityShare(G, P), net = Math.round(inc.food - inc.up);
  var cell = function (ic, v, sub) { return '<span>' + ic + '<b>' + v + '</b><i>' + sub + '</i></span>'; };
  return '<div class="dstat"><canvas id="dMini" aria-label="Harita"></canvas><div class="dres">' +
    cell(I.coin, Math.floor(f.gold), '+' + Math.round(inc.g)) + cell(I.food, Math.floor(f.food), (net >= 0 ? '+' : '') + net) + cell(I.iron, Math.floor(f.iron), '+' + Math.round(inc.iron)) +
    cell(I.city, cs.mine, '/' + cs.all) + cell(I.sword, armySize(G, P), '/' + armyCap(G, P)) + '</div></div>';
}
function wireStatus() {
  var cv = $('#dMini'); if (!cv) return;
  var G = B.G, own = G.cells.map(function (c) { return c.t ? (c.f >= 0 ? G.factions[c.f].id : 'n') : null; });
  drawMini(cv, G.mapIdx, own);
  cv.onclick = function () { cv.classList.toggle('big'); drawMini(cv, G.mapIdx, own); };
}
function dipMenu() {
  var G = B.G, P = G.player, pp = power(G, P);
  var list = G.factions.map(function (f, fi) { return { f: f, fi: fi, rel: power(G, fi) / pp }; })
    .filter(function (o) { return o.fi !== P && o.f.alive; }).sort(function (a, b) { return b.rel - a.rel; });
  var row = function (o) {
    var fi = o.fi, cities = G.cells.filter(function (c) { return c.t === 3 && c.f === fi; }).length, an = annexInfo(G, P, fi);
    var word = o.rel > 1.25 ? ['güçlü', 'hi'] : o.rel < 0.8 ? ['zayıf', 'lo'] : ['denk', 'eq'];
    return '<button class="drow" data-fi="' + fi + '">' + ART.flag(o.f.id) + '<span class="dn">' + factionName(G, fi) + '</span>' +
      (isAlly(G, P, fi) ? relTag(G, fi) : '<span class="chev">›</span>') +
      '<span class="dm"><span>' + I.city + cities + '</span><span class="pw ' + word[1] + '"><i style="width:' + Math.min(100, Math.round(o.rel * 50)) + '%"></i><u></u></span><em class="' + word[1] + '">' + word[0] + '</em>' +
      (G.distrust[fi] > G.turn ? '<em class="hi">hain</em>' : '') + (an.ok || /altın/.test(an.why) ? '<em class="gold">' + I.crown + 'bağlanabilir</em>' : '') + '</span></button>';
  };
  var group = function (title, items) { return items.length ? '<div class="eyebrow">' + title + '</div><div class="drows">' + items.map(row).join('') + '</div>' : ''; };
  var ally = function (o) { return isAlly(G, P, o.fi); };
  modal('<div class="topbar"><h2>Diplomasi</h2><button class="back" id="dClose" aria-label="Kapat">✕</button></div>' + statusHTML() +
    (G.distrust[P] > G.turn ? '<p class="bad">İhanetin yüzünden ' + (G.distrust[P] - G.turn) + ' tur kimse ittifak kurmaz.</p>' : '') +
    group('Müttefikler ' + allyCount(G, P) + '/' + MAX_ALLIES, list.filter(ally)) + group('Savaştakiler', list.filter(function (o) { return !ally(o); })), 'dip');
  wireStatus();
  $('#dClose').onclick = closeModal;
  document.querySelectorAll('[data-fi]').forEach(function (b) { b.onclick = function () { SFX.tap(); dealTable(+b.dataset.fi); }; });
}
function dealTable(fi, preset) {
  var G = B.G, P = G.player;
  var deal = preset || { give: { gold: 0, food: 0, iron: 0, cells: [] }, get: { gold: 0, food: 0, iron: 0, cells: [] }, ally: !isAlly(G, P, fi) };
  var STEP = { gold: 10, food: 10, iron: 1 };
  var hold = 0, openC = deal.give.cells.length + deal.get.cells.length > 0;
  var stepper = function (key, r) {
    var v = deal[key][r] || 0, max = Math.floor(G.factions[key === 'give' ? P : fi][r]);
    return '<div class="stp' + (v ? ' on' : '') + '"><button data-k="' + key + '" data-r="' + r + '" data-d="-1"' + (v ? '' : ' disabled') + ' aria-label="Azalt">−</button><span><b>' + v + '</b><i>/' + max + '</i></span><button data-k="' + key + '" data-r="' + r + '" data-d="1"' + (v < max ? '' : ' disabled') + ' aria-label="Artır">+</button></div>';
  };
  var chips = function (key, owner) {
    return '<div class="cchips">' + (G.cells.filter(function (c) { return tradable(G, c, owner); }).map(function (c) {
      var on = deal[key].cells.indexOf(c.i) >= 0;
      return '<button class="cchip' + (on ? ' on' : '') + '" data-k="' + key + '" data-c="' + c.i + '">' + (c.t === 3 ? I.city : I.castle) + '<span>' + esc(c.nm || (c.t === 3 ? 'Şehir' : 'Kale')) + '</span><em>' + c.lv + '</em></button>';
    }).join('') || '<p class="muted small">Verilebilecek yer yok</p>') + '</div>';
  };
  function draw() {
    var r = proposeDeal(G, P, fi, deal), ally = isAlly(G, P, fi), h = dealHint(G, P, fi, deal);
    var sc = $('#modal .mbox.deal') ? $('#modal .mbox.deal').scrollTop : 0, nC = deal.give.cells.length + deal.get.cells.length;
    var blocked = r.why && r.score === undefined;   // kaynak yetmiyor ya da başkent gibi verilemez şey
    modal('<div class="topbar"><button class="back" id="tBack" aria-label="Geri">' + I.back + '</button><div class="dh">' + ART.flag(G.factions[fi].id) + '<b>' + factionName(G, fi) + '</b></div>' + relTag(G, fi) + '</div>' + statusHTML() +
      '<label class="atog' + (deal.ally ? ' on' : '') + '" id="tAlly">' + I.handshake + '<span>' + (ally ? 'İttifakı uzat' : 'İttifak') + ' <em>' + ALLY_TURNS + ' tur</em></span><i></i></label>' +
      '<div class="dtab"><div class="dhd"><span>Sen verirsin</span><span>O verir</span></div>' +
      [['gold', I.coin], ['food', I.food], ['iron', I.iron]].map(function (r) { return '<div class="dline">' + stepper('give', r[0]) + r[1] + stepper('get', r[0]) + '</div>'; }).join('') +
      '<details class="dcit"' + (openC ? ' open' : '') + '><summary>' + I.city + 'Şehir ve kale<em>' + (nC ? nC + ' seçili' : '') + '</em></summary><div class="dcols">' + chips('give', P) + chips('get', fi) + '</div></details></div>' +
      annexHTML(fi) +
      '<div class="sfoot"><div class="verdict ' + (blocked ? 'bad' : ['bad', 'bad', 'mid', 'good'][h.lvl + 2]) + '">' + (blocked ? '✕ ' + esc(r.why) : ['Çok düşük, büyük ihtimalle reddeder', 'Zor, ama ihtiyacı varsa düşünür', 'Pazarlığa açık', '✓ Büyük ihtimalle kabul eder'][h.lvl + 2]) + '</div>' +
      '<div class="row"><button class="btn ghost" id="tClear">Temizle</button><button class="btn" id="tGo"' + (blocked ? ' disabled' : '') + '>Teklif et</button></div></div>', 'deal');
    $('#modal .mbox').scrollTop = sc;
    $('.dcit summary').onclick = function () { openC = !$('.dcit').open; };
    wireStatus();
    $('#tBack').onclick = function () { dipMenu(); };
    $('#tAlly').onclick = function () { deal.ally = !deal.ally; draw(); };
    if ($('#tAnnex')) $('#tAnnex').onclick = function () {
      if (!annexInfo(G, P, fi).ok) return;
      act(function () { return annex(G, P, fi); }); B.undo = []; updateHud();
      closeModal(); SFX.win();
      playLog(function () { updateHud(); renderPanel(); checkOver(); }); dirty = true;
    };
    $('#tClear').onclick = function () { dealTable(fi); };
    document.querySelectorAll('.stp button').forEach(function (b) {
      var k = b.dataset.k, res = b.dataset.r, step = function () {
        var max = Math.floor(G.factions[k === 'give' ? P : fi][res]), v = deal[k][res] || 0, n = Math.max(0, Math.min(max, v + STEP[res] * (+b.dataset.d)));
        if (n === v) return false; deal[k][res] = n; draw(); return true;
      };
      b.onclick = function () { SFX.tap(); step(); };
      // basılı tutunca hızlanarak artar
      b.onpointerdown = function () {
        clearTimeout(hold); var w = 380;
        var rep = function () { if (!$('.mbox.deal') || !step()) return; w = Math.max(35, w === 380 ? 110 : w * 0.9); hold = setTimeout(rep, w); };
        hold = setTimeout(rep, w);
        var stop = function () { clearTimeout(hold); window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop); };
        window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop);
      };
    });
    document.querySelectorAll('.cchip').forEach(function (b) { b.onclick = function () {
      var arr = deal[b.dataset.k].cells, ci = +b.dataset.c, i = arr.indexOf(ci);
      if (i >= 0) arr.splice(i, 1); else arr.push(ci); SFX.tap(); draw();
    }; });
    $('#tGo').onclick = function () {
      var btn = $('#tGo'); btn.disabled = true; btn.textContent = 'Düşünüyor…';
      setTimeout(function () {
        var a = answerDeal(G, P, fi, deal, Math.random);
        if (!a.ok) { SFX.lost(); toast(factionName(G, fi) + ': ' + a.why); draw(); return; }
        act(function () { applyDeal(G, P, fi, deal); return true; });
        B.undo = []; updateHud(); // anlaşmalar geri alınmaz
        closeModal(); SFX.city(); if (a.grudging) toast(factionName(G, fi) + ' istemeye istemeye kabul etti');
        playLog(function () { updateHud(); renderPanel(); checkOver(); });
        dirty = true;
      }, 900);
    };
  }
  draw();
}
function annexHTML(fi) {
  var G = B.G, a = annexInfo(G, G.player, fi);
  if (!a.ok && !/altın/.test(a.why)) return '<p class="noannex">' + I.crown + '<span>Bağlı krallık: ' + esc(a.why) + '</span></p>';
  return '<button class="annex' + (a.ok ? '' : ' off') + '" id="tAnnex"' + (a.ok ? '' : ' disabled') + '>' + I.crown +
    '<span><b>Bağlı krallık yap</b><i>' + (a.ok ? a.cities + ' şehir ve ' + a.units + ' birlik krallığına katılır' : esc(a.why)) + '</i></span>' + costTag(a.cost) + '</button>';
}
function offerPopup(forced) {
  if (window.__sancakNoOffers && !forced) return; // testler için
  var G = B.G, o = forced || aiOffer(G, Math.random);
  if (!o) return;
  var g = o.deal.give;
  modal('<div class="dh">' + ART.flag(G.factions[o.from].id) + '<b>' + factionName(G, o.from) + '</b></div>' + statusHTML() +
    '<p>İttifak teklif ediyor (' + ALLY_TURNS + ' tur)' + (g.gold ? ' ve karşılığında <b>' + I.coin.replace('<svg', '<svg width="18" height="18" style="vertical-align:-3px"') + g.gold + ' altın</b> veriyor.' : '.') + '</p>' +
    '<div class="row three"><button class="btn ghost" id="oNo">Reddet</button><button class="btn ghost" id="oBar">' + I.scale + ' Pazarlık</button><button class="btn" id="oYes">' + I.handshake + ' Kabul et</button></div>');
  wireStatus();
  $('#oNo').onclick = closeModal;
  // pazarlık: teklif masası onun teklifiyle dolu açılır; istediğini artır, kabul edip etmeyeceğini canlı gör
  $('#oBar').onclick = function () {
    function cp(b) { return { gold: b.gold || 0, food: b.food || 0, iron: b.iron || 0, cells: (b.cells || []).slice() }; }
    dealTable(o.from, { give: cp(o.deal.get || {}), get: cp(o.deal.give || {}), ally: true });
  };
  $('#oYes').onclick = function () {
    closeModal(); applyDeal(G, o.from, G.player, o.deal); B.undo = []; updateHud();
    playLog(function () { updateHud(); renderPanel(); }); dirty = true;
  };
}
function genMenu() {
  var G = B.G, u = unitById(G, B.sel), g = genOf(G, u); if (!g) return;
  var mine = u.f === G.player, si = ART.specInfo(g.spec), isSpec = g.spec === roleOf(u.type) || (g.spec === 'kale' && G.cells[u.c].t >= 3);
  modal('<div class="gm"><span class="gmp">' + ART.portrait(g, G.era) + '</span><div><h3>' + esc(g.name) + '</h3><div class="muted">' + rankLabel(g, G.era) + '</div>' +
    '<span class="spec sm" style="--sc:' + si.col + '"><svg viewBox="0 0 24 24">' + si.icon + '</svg>' + specName(g.spec, G.era) + '</span></div></div>' +
    '<div class="rinfo"><div>' + I.sword + '<span>Güç</span><b>+' + Math.round((genMul(g) - 1) * 100) + '%</b><i>' + (isSpec ? 'uzman: +' + Math.round((specMul(g) - 1) * 100) + '% daha' : 'uzmanlık dışı') + '</i></div>' +
    (g.skill ? '<div>' + I.medal + '<span>' + SKILLS[g.skill].name + '</span><i style="grid-column:2/-1">' + SKILLS[g.skill].desc + '</i></div>' : '') + '</div>' +
    '<div class="row">' + (mine ? '<button class="btn ghost" id="gRecall">Geri çağır</button>' : '') + '<button class="btn" id="gOk">Tamam</button></div>');
  $('#gOk').onclick = closeModal;
  if ($('#gRecall')) $('#gRecall').onclick = function () { closeModal(); if (act(function () { return recallGeneral(G, G.player, u.id); })) { toast('General geri çağrıldı'); selectUnit(u); } };
}
function assignMenu() {
  var G = B.G, u = unitById(G, B.sel), free = freeGenerals(G, G.player);
  modal('<h3>General ata: ' + unitName(u) + '</h3><div class="choices" style="grid-template-columns:1fr">' + free.map(function (g) {
    var spec = g.spec === roleOf(u.type) || (g.spec === 'kale' && (G.cells[u.c].t >= 3)), si = ART.specInfo(g.spec);
    return '<button class="choice" data-g="' + g.id + '"><span class="por">' + ART.portrait(g, G.era) + '</span><div style="min-width:0"><div class="t">' + esc(g.name) + '</div>' +
      '<div class="s">' + rankLabel(g, G.era) + '</div><div class="s"><b>' + SKILLS[g.skill].name + '</b>: ' + SKILLS[g.skill].desc + '</div><div class="s"><span class="spec sm" style="--sc:' + si.col + '"><svg viewBox="0 0 24 24">' + si.icon + '</svg>' + specName(g.spec, G.era) + '</span>' + (spec ? ' <span class="good">✓ bu birliğe uygun</span>' : '') + '</div></div></button>';
  }).join('') + '</div><div class="row"><button class="btn ghost" id="aNo">Vazgeç</button></div>');
  $('#aNo').onclick = closeModal;
  document.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () {
    if (act(function () { return assignGeneral(G, G.player, b.dataset.g, u.id); })) { SFX.city(); closeModal(); fx({ k: 'ring', c: u.c, col: '#e8c977' }); selectUnit(unitById(G, u.id)); }
  }; });
}

/* ---------- seçim ve emirler ---------- */
function selectUnit(u) {
  if (u && u.f === B.G.player) B.lastAct = u.c;
  var G = B.G;
  B.sel = u.id; B.view = null; B.preview = null;
  B.reach = (u.f === G.player && u.mp > 0) ? reach(G, u) : null;
  B.targets = (u.f === G.player && !u.acted) ? G.units.filter(function (e) { return canAttack(G, u, e); }).map(function (e) { return e.id; }) : [];
  renderPanel(); dirty = true;
}
function deselect() { B.sel = 0; B.view = null; B.reach = null; B.targets = []; B.preview = null; renderPanel(); dirty = true; }
function nextUnit(silentIfNone) {
  var G = B.G;
  var list = G.units.filter(function (u) { return u.f === G.player && hasMoves(u); });
  if (!list.length) { deselect(); return; }
  var i = list.findIndex(function (u) { return u.id === B.sel; });
  var u = list[(i + 1) % list.length];
  selectUnit(u); B.camT = { x: G.cells[u.c].x, y: G.cells[u.c].y, t: 0 };
}
function tapCell(ci) {
  var G = B.G, c = G.cells[ci], u = unitAt(G, ci);
  if (B.phase !== 'player') return;
  var sel = B.sel ? unitById(G, B.sel) : null;
  // saldırı hedefi
  if (sel && u && B.targets.indexOf(u.id) >= 0) {
    if (B.preview === u.id) { doAttack(meydanMode() === 2); return; }
    B.preview = u.id; SFX.sel(); renderPanel(); dirty = true; return;
  }
  // hareket
  if (sel && B.reach && B.reach[ci] && !B.reach[ci].pass && ci !== sel.c && !u) {
    if (!B.betrayOk && (c.t === 3 || c.t === 4) && isAlly(G, G.player, c.f)) {
      modal('<h3>İttifak bozulacak</h3><p class="muted">' + esc(c.nm || 'Bu yer') + ' müttefikin ' + factionName(G, c.f) + '’a ait. Girersen şehri alırsın ama ittifak biter ve diğer ülkeler ' + DISTRUST_TURNS + ' tur sana güvenmez.</p>' +
        '<div class="row"><button class="btn ghost" id="bNo">Vazgeç</button><button class="btn warnb" id="bYes">İhanet et</button></div>');
      $('#bNo').onclick = closeModal;
      $('#bYes').onclick = function () { closeModal(); B.betrayOk = true; tapCell(ci); B.betrayOk = false; };
      return;
    }
    var path = act(function () { return moveUnit(G, sel, ci); });
    if (path) B.lastAct = ci;
    if (path) {
      SFX.tap();
      playLog(function () { selectUnit(unitById(G, sel.id)); updateHud(); checkOver(); });
      B.reach = null; B.targets = []; B.preview = null; renderPanel();
    }
    return;
  }
  // içinde birliğin olan şehre/kaleye ikinci dokunuş: şehri aç
  if (sel && u && u.id === sel.id && (c.t === 3 || c.t === 4) && c.f === G.player) { SFX.tap(); B.sel = 0; B.reach = null; B.targets = []; B.preview = null; B.view = ci; renderPanel(); dirty = true; return; }
  if (u) { SFX.sel(); selectUnit(u); return; }
  SFX.tap();
  B.sel = 0; B.reach = null; B.targets = []; B.preview = null; B.view = ci;
  renderPanel(); dirty = true;
}
function doAttack(field) {
  var G = B.G, a = unitById(G, B.sel), d = unitById(G, B.preview);
  if (!a || !d || !canAttack(G, a, d)) return;
  B.lastAct = a.c; B.didAtk = true;
  if (field && fieldReady(G, a, d)) {
    startMeydan(a, d, function () {
      B.undo = []; B.preview = null; B.reach = null; B.targets = []; updateHud();
      var a2 = unitById(G, a.id); if (a2) selectUnit(a2); else deselect();
      G.log.length = 0; updateHud(); renderPanel(); dirty = true; if (!checkOver()) persistGame();
    });
    return;
  }
  attack(G, a, d, Math.random);
  B.undo = []; updateHud();
  B.preview = null; B.reach = null; B.targets = [];
  playLog(function () {
    var a2 = unitById(G, a.id);
    if (a2) selectUnit(a2); else deselect();
    updateHud(); checkOver();
  });
  renderPanel();
}

/*MEYDAN*/
/* ---------- animasyon ---------- */
var FX = [];
function fx(o) { o.t0 = performance.now(); o.dur = o.dur || (o.k === 'text' ? 1100 : o.k === 'boom' ? 800 : 600); FX.push(o); dirty = true; }
var playing = null;
/* G.log'daki olayları sırayla oynatır */
function playLog(done) {
  var G = B.G, evs = G.log.slice(); G.log.length = 0;
  var i = 0;
  function nextEv() {
    if (!B) return;
    if (i >= evs.length) { playing = null; if (done) done(); return; }
    var e = evs[i++], sp = B.phase === 'ai' ? B.fast : 1.6;
    if (B.skip) { applyFxQuick(e); nextEv(); return; }
    var d = animEvent(e, sp);
    setTimeout(nextEv, d);
  }
  playing = true;
  nextEv();
}
function applyFxQuick(e) { /* atlamada görsel yok */ }
function animEvent(e, sp) {
  var G = B.G, d = 0;
  if (e.t === 'move') {
    var per = 200 / sp;
    B.anim.push({ k: 'move', u: e.u, path: e.path, t0: performance.now(), dur: per * (e.path.length - 1) });
    if (B.phase === 'ai') ensureVisible(e.path[e.path.length - 1]);
    d = per * (e.path.length - 1) + 40;
    var ms = moveSound(G, e.u);
    if (ms === 'step') { for (var s = 1; s < e.path.length; s++) AUDIO.play('step', per * (s - 1) / 1000); }
    else AUDIO.play(ms);
  } else if (e.t === 'attack') {
    if (B.phase === 'ai') ensureVisible(e.dc);
    var dur = (e.ranged || e.naval || G.era ? 820 : 720) / sp;
    B.anim.push({ k: 'atk', e: e, t0: performance.now(), dur: dur });
    if (e.naval || (G.era && e.ranged)) AUDIO.play('cannon'); else if (e.ranged) AUDIO.play('arrow'); else if (G.era) AUDIO.play('rifle'); else AUDIO.play('clash');
    setTimeout(function () {
      fx({ k: 'text', c: e.dc, txt: '−' + e.dmg, col: '#ff8a6a' });
      if (e.back) fx({ k: 'text', c: e.ac, txt: '−' + e.back, col: '#ff8a6a' });
      (e.splash || []).forEach(function (x) { fx({ k: 'text', c: x.c, txt: '−' + x.dmg, col: '#ff8a6a' }); if (x.kill) { SFX.kill(); fx({ k: 'boom', c: x.c }); } });
      if (e.killD || e.killA) { SFX.kill(); fx({ k: 'boom', c: e.killD ? e.dc : e.ac }); }
    }, dur * 0.55);
    d = dur + 150 / sp;
  } else if (e.t === 'air') {
    if (B.phase === 'ai') ensureVisible(e.dc);
    AUDIO.play('jet'); fx({ k: 'jet', c: e.dc, dur: 1100 });
    setTimeout(function () {
      fx({ k: 'boom', c: e.dc }); fx({ k: 'text', c: e.dc, txt: '−' + e.dmg, col: '#ff8a6a' });
      if (e.killD) SFX.kill();
    }, 900 / sp);
    d = 1300 / sp;
  } else if (e.t === 'capture') {
    var c = G.cells[e.c];
    fx({ k: 'ring', c: e.c, col: e.to >= 0 ? FACTIONS[G.factions[e.to].id].col : '#ccc' });
    if (c.t === 3) {
      if (e.to === G.player) { SFX.city(); fx({ k: 'text', c: e.c, txt: (c.nm || 'Şehir') + ' alındı!', col: '#e8c977' }); d = 500 / sp; }
      else if (e.from === G.player) { SFX.lost(); toast((c.nm || 'Bir şehrin') + ' düştü!'); d = 500 / sp; }
    }
  } else if (e.t === 'recruit') {
    if (B.phase === 'ai') { fx({ k: 'ring', c: e.c, col: '#fff' }); d = 120 / sp; }
  } else if (e.t === 'build') {
    if (B.phase === 'ai' && e.f !== G.player) d = 40;
  } else if (e.t === 'chase') {
    fx({ k: 'text', c: e.c, txt: 'Takip!', col: '#ffe9a8' }); d = 250 / sp;
  } else if (e.t === 'tower') {
    fx({ k: 'ring', c: e.c, col: '#e8c977' }); if (e.f === G.player) { fx({ k: 'text', c: e.c, txt: 'Kule tamam', col: '#e8c977' }); SFX.build(); }
  } else if (e.t === 'towerDown') {
  } else if (e.t === 'ally') {
    if (e.a === G.player || e.b === G.player) { SFX.city(); toast(factionName(G, e.a === G.player ? e.b : e.a) + ' ile ittifak kuruldu (' + ALLY_TURNS + ' tur)'); }
    d = 500 / sp;
  } else if (e.t === 'betray') {
    SFX.lost(); toast(e.a === G.player ? 'İttifakı bozdun: ' + factionName(G, e.b) + ' artık düşman' : factionName(G, e.a) + ' ihanet etti!'); d = 700 / sp;
  } else if (e.t === 'allyEnd') {
    if (e.a === G.player || e.b === G.player) toast(factionName(G, e.a === G.player ? e.b : e.a) + ' ile ittifak süresi doldu');
  } else if (e.t === 'annex') {
    var capA = G.cells.filter(function (c) { return c.cap && c.f === e.a; });
    capA.forEach(function (c) { fx({ k: 'ring', c: c.i, col: '#e8c977' }); });
    toast(e.a === G.player ? FACTIONS[G.factions[e.b].id].name + ' artık senin bağlı krallığın' : factionName(G, e.b) + ' ' + factionName(G, e.a) + '’a katıldı');
    d = 700 / sp;
  } else if (e.t === 'cede') {
    fx({ k: 'ring', c: e.c, col: e.to >= 0 ? FACTIONS[G.factions[e.to].id].col : '#ccc' });
    if (G.cells[e.c].nm) fx({ k: 'text', c: e.c, txt: G.cells[e.c].nm, col: '#fff' });
    d = 300 / sp;
  } else if (e.t === 'spy' || e.t === 'assn') {
    var me = e.f === G.player, vic = e.to === G.player;
    if (me || vic) {
      var txt = e.t === 'spy' ? (e.ok ? (e.m === 'steal' ? (me ? 'Casus ' + e.amt + ' altın çaldı' : 'Casus ' + e.amt + ' altınını çaldı') : (me ? 'Casus halkı kışkırttı' : 'Casus halkı kışkırtıyor')) : (me ? 'Casus yakalandı' : 'Casus yakalandı: ' + factionName(G, e.f)))
        : (e.ok ? (me ? 'Suikast başarılı' : 'Generaline suikast!') : (me ? 'Suikastçı yakalandı' : 'Suikastçı yakalandı: ' + factionName(G, e.f)));
      fx({ k: 'text', c: e.c, txt: txt, col: e.ok === me ? '#e8c977' : '#ff8a6a' }); toast(txt); d = 600 / sp;
    }
  } else if (e.t === 'sab') {
    if (e.f === G.player || e.to === G.player) {
      var wn = e.w === 'city' ? 'Şehir' : e.w === 'smith' ? 'Demirci' : 'Liman';
      var tx = e.ok ? wn + ' patlatıldı!' : 'Sabotajcı yakalandı';
      if (e.ok) fx({ k: 'boom', c: e.c });
      fx({ k: 'text', c: e.c, txt: tx, col: (e.ok === (e.f === G.player)) ? '#e8c977' : '#ff8a6a' }); toast(tx); d = 700 / sp; dirty = true;
    }
  } else if (e.t === 'revolt') {
    if (e.from === G.player || e.to === G.player || B.phase === 'ai') ensureVisible(e.c);
    fx({ k: 'text', c: e.c, txt: 'İsyan!', col: '#ff8a6a' }); toast((G.cells[e.c].nm || 'Şehir') + ' ayaklandı' + revoltWhy(e)); d = 700 / sp; dirty = true;
  } else if (e.t === 'elim') {
    toast(factionName(G, e.f) + ' yıkıldı!' + (e.by >= 0 ? ' Topraklar → ' + factionName(G, e.by) : '')); d = 700 / sp; dirty = true;
  } else if (e.t === 'wounded') {
    var gg = G.factions[e.f].generals.filter(function (x) { return x.id === e.gen; })[0];
    if (gg && e.f === G.player) toast(gg.name + ' yaralandı');
  } else if (e.t === 'starve') {
    if (e.f === G.player) toast('Gıda bitti!');
  }
  dirty = true;
  return d;
}

/* ---------- tur akışı ---------- */
/* geri alma: saldırı dışındaki her hamleden önce durum saklanır */
function act(fn) {
  var snap = JSON.stringify(B.G);
  var r = fn();
  if (r) {
    B.undo.push(snap); if (B.undo.length > 30) B.undo.shift();
    var su = B.sel ? unitById(B.G, B.sel) : null;
    if (B.view !== null && B.view !== undefined) B.lastAct = B.view; else if (su) B.lastAct = su.c;
  }
  return r;
}
function undoLast() {
  if (!B || B.phase !== 'player' || playing || !B.undo.length) return;
  B.G = JSON.parse(B.undo.pop()); B.G.log = [];
  SFX.tap(); B.anim = []; FX = [];
  B.sel = 0; B.view = null; B.reach = null; B.targets = []; B.preview = null; B.confirmEnd = false;
  updateHud(); renderPanel(); dirty = true;
}
function endPlayerTurn() {
  if (B) B.camMem = { x: B.cam.x, y: B.cam.y, s: B.cam.s };
  var G = B.G;
  B.undo = [];
  if (B.phase !== 'player' || playing) return;
  SFX.tap();
  deselect();
  endTurn(G);
  if (checkOver()) return;
  runAI();
}
function revoltWhy(e) { return e.why === 'spy' ? ': casus kışkırttı' : e.why === 'food' ? ': yiyecek bitti' : ''; }
/* tur özeti: botların turunda sana dokunan olaylar */
function noteLog(G) {
  var P = G.player, S = B.sum;
  G.log.forEach(function (e) {
    if (e._s) return; e._s = 1;
    if (e.t === 'capture' && (G.cells[e.c].t === 3 || G.cells[e.c].t === 4)) {
      if (e.from === P) S.lost.push(G.cells[e.c].nm || 'Bir kale');
      else if (e.to >= 0 && e.to !== P && G.cells[e.c].t === 3) S.moves[e.to] = (S.moves[e.to] || 0) + 1;
    } else if (e.t === 'field') {
      if (e.df === P) S.hits++; S.dead += e.dead; S.kills += e.kills;
    } else if (e.t === 'attack' || e.t === 'air') {
      if (e.df === P) { S.hits++; if (e.killD) S.dead++; }
      if (e.af === P && e.killD) S.kills++;
      if (e.t === 'attack' && e.af !== P && e.killA && e.df === P) S.kills++;
    } else if (e.t === 'ally' && (e.a === P || e.b === P)) S.notes.push(I.handshake + factionName(G, e.a === P ? e.b : e.a) + ' ile ittifak');
    else if (e.t === 'betray' && e.b === P) S.notes.push(I.skull + factionName(G, e.a) + ' ihanet etti');
    else if (e.t === 'revolt' && (e.from === P || e.to === P)) { if (e.from === P) S.rev = e; S.notes.push(I.fire + (G.cells[e.c].nm || 'Şehir') + (e.to === P ? ' isyanla sana döndü' : ' ayaklandı' + revoltWhy(e))); }
    else if (e.t === 'sab' && e.to === P) S.notes.push(I.dagger + factionName(G, e.f) + (e.ok ? ' ' + (G.cells[e.c].nm || 'şehrinde') + ' sabotaj yaptı' : ' sabotajcısı yakalandı'));
    else if ((e.t === 'spy' || e.t === 'assn') && e.to === P) S.notes.push((e.t === 'spy' ? I.spy : I.dagger) + factionName(G, e.f) + (e.ok ? (e.t === 'spy' ? (e.m === 'steal' ? ' ' + e.amt + ' altın çaldı' : ' şehrini kışkırttı') : ' generaline suikast yaptı') : ' casusu yakalandı'));
    else if (e.t === 'elim') S.notes.push(I.flag + factionName(G, e.f) + ' yıkıldı' + (e.by >= 0 ? ' → ' + factionName(G, e.by) : ''));
  });
}
function showTurnSummary() {
  var G = B.G, S = B.sum, P = G.player, lines = [];
  if (S.lost.length) lines.push('<li class="bad">' + I.city + '<span>Kaybettin: <b>' + S.lost.map(esc).join(', ') + '</b></span></li>');
  if (S.hits) lines.push('<li>' + I.sword + '<span>' + S.hits + ' saldırı aldın' + (S.dead ? ', <b class="bad">' + S.dead + ' birlik</b> düştü' : '') + (S.kills ? ', ' + S.kills + ' düşman öldü' : '') + '</span></li>');
  Object.keys(S.moves).forEach(function (fi) { lines.push('<li>' + ART.flag(G.factions[fi].id, 'fl mini') + '<span>' + factionName(G, +fi) + ' ' + S.moves[fi] + ' şehir aldı</span></li>'); });
  S.notes.forEach(function (n) { lines.push('<li>' + n + '</li>'); });
  var el = $('#turnSum'); if (!el) return;
  if (!lines.length) { el.hidden = true; return; }
  el.innerHTML = '<div class="tsh">Tur ' + G.turn + '</div><ul>' + lines.slice(0, 5).join('') + '</ul>';
  el.hidden = false; el.classList.remove('out');
  clearTimeout(B.sumT); B.sumT = setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.hidden = true; }, 300); }, 5000);
  el.onclick = function () { el.hidden = true; };
}
function runAI() {
  var G = B.G;
  B.phase = 'ai'; B.skip = false; renderPanel();
  B.sum = { lost: [], hits: 0, dead: 0, kills: 0, moves: {}, notes: [] };
  $('#aiBar').hidden = false;
  $('#aiFast').classList.toggle('on', B.fast > 1);
  var it = null;
  function nextFaction() {
    if (!B || checkOver()) return;
    if (G.cur === G.player) {
      B.phase = 'player'; B.skip = false; $('#aiBar').hidden = true;
      // kamerayı oyuncunun son hamlesinin olduğu yere geri getir
      var lc = B.lastAct !== undefined ? G.cells[B.lastAct] : null;
      if (B.camMem) B.cam.s = B.camMem.s;
      if (lc) B.camT = { x: lc.x, y: lc.y }; else if (B.camMem) B.camT = { x: B.camMem.x, y: B.camMem.y };
      G.log.length = 0;
      SFX.turn(); showTurnSummary();
      var rv = B.sum.rev; // şehrin ayaklandıysa haritada göster, teklif penceresi biraz beklesin
      if (rv) { var rc = G.cells[rv.c]; B.camT = { x: rc.x, y: rc.y }; fx({ k: 'text', c: rv.c, txt: 'İsyan!', col: '#ff8a6a', dur: 2400 }); toast((rc.nm || 'Şehir') + ' ayaklandı' + revoltWhy(rv)); }
      setTimeout(function () { if (B && B.phase === 'player') offerPopup(); }, rv ? 2800 : 900);
      updateHud(); persistGame(); renderPanel(); dirty = true;
      return;
    }
    G.log.length = 0; persistGame(); // her ülkenin sırası başlarken kaydet: oyun kapanırsa oyuncunun turu ve önceki savaşlar geri gitmez
    $('#aiWho').innerHTML = ART.flag(G.factions[G.cur].id) + '<span>' + esc(factionName(G, G.cur)) + ' oynuyor…</span>';
    it = aiTurn(G, G.cur, Math.random);
    step();
  }
  function step() {
    if (!B) return;
    FIELD_ASK = function (g, a, d) { return !B.skip && fieldReady(g, a, d); };
    var r = it.next(); FIELD_ASK = null;
    noteLog(G);
    if (!r.done && r.value && r.value.field) { // düşman oyuncuya saldırıyor: savaş mı, otomatik mi
      var fa = unitById(G, r.value.field.a), fd = unitById(G, r.value.field.d);
      if (!fa || !fd) { step(); return; }
      var go = function () {
        askDefence(fa, fd, function (played) {
          if (!B) return;
          if (!played) attack(G, fa, fd, Math.random);
          noteLog(G); updateHud(); dirty = true;
          if (played) { G.log.length = 0; if (checkOver()) return; setTimeout(step, 200); } else playLog(function () { if (!checkOver()) setTimeout(step, 60 / B.fast); });
        });
      };
      // önce varsa yürüyüş animasyonu, sonra soru
      if (B.skip) { attack(G, fa, fd, Math.random); noteLog(G); G.log.length = 0; step(); } else playLog(function () { if (!B) return; if (B.skip) { attack(G, fa, fd, Math.random); noteLog(G); G.log.length = 0; step(); } else go(); });
      return;
    }
    if (r.done || G.over) {
      endTurn(G); noteLog(G); G.log.length = 0;
      if (B.skip) { nextFaction(); } else setTimeout(nextFaction, 120 / B.fast);
      return;
    }
    if (B.skip) { G.log.length = 0; step(); return; }
    playLog(function () { setTimeout(step, 60 / B.fast); });
  }
  nextFaction();
}
function checkOver() {
  var G = B.G;
  if (!G.over || B.phase === 'done') return !!G.over && B.phase === 'done';
  B.phase = 'done'; $('#aiBar').hidden = true; renderPanel();
  setTimeout(function () { finish(G.over === 1, G.over === -2); }, 600);
  return true;
}
/* ---------------- GİZLİ KODLAR ----------------
   Ayarlar'daki sürüm yazısına ya da "Sefer menüsü" başlığına 5 kez dokununca açılır. Büyük/küçük harf ve Türkçe harf fark etmez.
   run(G) seferde çalışır (G yoksa kod sefer ister); mesaj döndürür. */
var CHEATS = {
  BOLU: { battle: 1, run: function (G) { var f = G.factions[G.player]; f.gold += 500; f.food += 100; f.iron += 20; return '+500 altın, +100 gıda, +20 demir'; } },
  KOROGLU: { battle: 1, run: function (G) { G.units.forEach(function (u) { if (u.f === G.player && !u.build) { u.hp = 100; u.pin = 0; if (!UT[u.type].tower) { u.acted = false; u.vol = 0; u.mp = unitMv(G, u); } } }); return 'Ordun dinlendi, yeniden hareket edebilir'; } },
  MADALYA: { run: function () { save.medals += 500; return '+500 madalya'; } },
  EFSANE: { run: function () { save.leg = save.leg || {}; LEGENDS.forEach(function (L) { save.leg[L.id] = 1; }); return 'Bütün efsaneler açıldı'; } },
  GENERAL: { run: function () { save.allGen = 1; return 'Bütün generaller açıldı'; } },
  HARITA: { run: function () { save.allMap = 1; return 'Bütün seferler açıldı'; } },
  KAPAT: { run: function () { save.allGen = 0; save.allMap = 0; return 'Açık harita ve general hilesi kapandı'; } }
};
function runCheat(txt) {
  var k = txt.toLocaleUpperCase('tr').replace(/[^A-ZÇĞİÖŞÜ]/g, '').replace(/[ÇĞİÖŞÜ]/g, function (c) { return { 'Ç': 'C', 'Ğ': 'G', 'İ': 'I', 'Ö': 'O', 'Ş': 'S', 'Ü': 'U' }[c]; });
  var C = Object.prototype.hasOwnProperty.call(CHEATS, k) ? CHEATS[k] : null; if (!C) return { ok: false, msg: 'Böyle bir kod yok' };
  if (C.battle && (!B || B.phase !== 'player')) return { ok: false, msg: 'Bu kod seferde, sıra sendeyken çalışır' };
  var msg = C.run(B && B.G); persist();
  if (C.battle) { B.undo = []; deselect(); updateHud(); renderPanel(); dirty = true; persistGame(); }
  return { ok: true, msg: msg };
}
function secretTap(el) {
  var n = 0, t = 0;
  el.addEventListener('click', function () { var now = Date.now(); n = now - t < 700 ? n + 1 : 1; t = now; if (n >= 5) { n = 0; cheatBox(); } });
}
function cheatBox() {
  modal('<h2>Gizli kod</h2><form id="chForm"><input id="chIn" class="chin" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="20" aria-label="Kod"><div class="row"><button type="button" class="btn ghost" id="chNo">Vazgeç</button><button class="btn">Tamam</button></div></form>');
  $('#chIn').focus();
  $('#chNo').onclick = closeModal;
  $('#chForm').onsubmit = function (e) {
    e.preventDefault(); var r = runCheat($('#chIn').value);
    if (r.ok) { SFX.coin ? SFX.coin() : SFX.tap(); closeModal(); if (!B) show('set'); } else { $('#chIn').value = ''; SFX.tap(); }
    toast(r.msg);
  };
}
function pauseMenu() {
  SFX.tap();
  var G = B.G;
  modal('<h2 id="pmTap">Sefer menüsü</h2><p class="muted">' + MAPS[G.mapIdx].name + ' · Tur ' + G.turn + ' / ' + G.limit + '</p>' +
    '<div class="card mini"><b>Ülkeler</b>' + G.factions.map(function (f, i) {
      var cities = G.cells.filter(function (c) { return c.t === 3 && c.f === i; }).length, units = G.units.filter(function (u) { return u.f === i; }).length;
      return '<div class="frow' + (f.alive ? '' : ' dead') + '">' + ART.flag(f.id) + '<span>' + factionName(G, i) + (i === G.player ? ' (sen)' : '') + '</span><span class="muted">' + (f.alive ? cities + ' şehir · ' + units + ' birlik' : 'yıkıldı') + '</span></div>';
    }).join('') + '</div>' +
    (G.era === 0 ? '<div class="eyebrow">Meydan savaşı</div>' + meydanSeg() : '') +
    '<div class="row"><button class="btn" id="pRes">Devam et</button></div>' +
    (G.endless ? '<div class="row"><button class="btn ghost" id="pStop">' + I.flag + ' Fethi burada bitir · +' + conquestMedals(G).medals + ' madalya</button></div>' : '') +
    '<div class="row"><button class="btn ghost" id="pRe">Yeniden başla</button><button class="btn ghost" id="pQuit">Kaydet ve çık</button></div>');
  if ($('#pStop')) $('#pStop').onclick = function () { closeModal(); B.phase = 'done'; renderPanel(); finish(true, false, true); };
  if ($('#mdSeg')) wireMeydanSeg();
  secretTap($('#pmTap'));
  $('#pRes').onclick = closeModal;
  $('#pRe').onclick = function () { closeModal(); var e = G.era, l = G.level, f = G.factions[G.player].id; store(slotKey(B.slot || 0), null); B = null; startGame(e, l, f); };
  $('#pQuit').onclick = function () { closeModal(); if (B.phase === 'player') persistGame(); var e = G.era; B = null; $('#scr-battle').hidden = true; openEra(e); };
}
/* fetih modunda ilerleme ödülü: zaferden sonra alınan her şehir 4, her yok edilen düşman 1 madalya */
function conquestMedals(G) {
  var extraCities = Math.max(0, cityShare(G, G.player).mine - (G.cities0 || 0)), extraKills = Math.max(0, G.stats.kills - (G.kills0 || 0));
  return { cities: extraCities, kills: extraKills, medals: 4 * extraCities + extraKills };
}
function finish(win, timeout, stopped) {
  var G = B.G, key = G.era + '-' + G.level, prev = save.stars[key] || 0;
  var full = win && !!G.endless && !stopped; // %60 zaferinden sonra bütün haritayı fethetti
  var cq = G.endless ? conquestMedals(G) : null;
  if (stopped) win = true;
  var st = win ? (full ? G.stars0 : starsFor(G)) : 0;
  var medals = stopped ? cq.medals : full ? 30 + 10 * G.level + cq.medals : win ? 20 + 10 * st + 10 * G.level : (G.endless ? 0 : 10);
  medals = Math.round(medals * DIFF_MEDAL[G.diff == null ? 1 : G.diff] * (levelsOf(G.era)[G.level].bonus ? 1.5 : 1));   // bonus sefer: madalya ×1,5
  if (stopped || full) st = G.stars0;
  if (win && !full && !stopped && st > prev) { medals += 10 * (st - prev); save.stars[key] = st; }
  var canGoOn = win && !full && !stopped && G.factions.some(function (f, i) { return i !== G.player && f.alive; });
  var before = eraStars(G.era) - (win && !full && !stopped && st > prev ? st - prev : 0);
  var newLegs = bankLegendStats(G, win, st);
  var gens = G.factions[G.player].generals, ups = [];
  gens.forEach(function (g) {
    if (g.legend) { g.add = 0; g.gained = 0; return; }
    var add = g.gained + (win && g.gained > 0 ? 40 : 0);
    g.gained = 0;
    var r0 = rankOf(genXP(g.id)); save.gx[g.id] = genXP(g.id) + add; var r1 = rankOf(save.gx[g.id]);
    g.add = add; if (r1 > r0) ups.push(g.name + ' terfi etti: ' + ERAS[G.era].ranks[r1 - 1] + ' ' + insignia(r1));
  });
  var newGens = GENERALS.filter(function (x) { return x.era === G.era && x.unlock > before && x.unlock <= eraStars(G.era); });
  save.medals += medals; persist(); store(slotKey(B.slot || 0), null);
  (win ? SFX.win : SFX.lose)();
  var hasNext = G.level + 1 < levelsOf(G.era).length && levelUnlocked(G.era, G.level + 1);
  modal('<div class="result">' +
    '<div class="eyebrow">' + MAPS[G.mapIdx].name + ' · ' + G.turn + '. tur</div>' +
    '<h2 class="' + (win ? 'w' : 'l') + '">' + (full ? 'TAM FETİH' : stopped ? 'SEFER TAMAM' : win ? 'ZAFER' : 'YENİLGİ') + '</h2>' +
    (full ? '<p class="muted">Haritadaki bütün ülkeler senin sancağın altında.</p>' : '') +
    (cq ? '<p class="muted">Zaferden sonra: ' + cq.cities + ' şehir alındı, ' + cq.kills + ' düşman yok edildi.</p>' : '') +
    (win ? '<div class="big">' + [1, 2, 3].map(function (k) { return k <= st ? '<b>★</b>' : '★'; }).join('') + '</div>' :
      '<p class="muted">' + (timeout ? 'Tur sınırı doldu. Daha hızlı ilerlemek için asker üretimini artır ve zayıf komşuya yüklen.' : 'Bütün şehirlerini kaybettin. Şehirlerini boş bırakma, kaleleri ve dağları savunmada kullan.') + '</p>') +
    '<div class="rewards"><span class="pill">' + I.medal + '+' + medals + ' madalya</span></div>' +
    '<div class="gsum">' + gens.map(function (g) { return '<div class="gline"><span class="gp">' + ART.portrait(g, G.era) + '</span><span>' + esc(g.name) + '</span><b>' + (g.legend ? 'Efsane' : '+' + g.add + ' TP') + '</b></div>'; }).join('') + '</div>' +
    '<p class="muted">Yok edilen düşman: ' + G.stats.kills + ' · alınan şehir: ' + G.stats.cities + ' · kaybedilen birlik: ' + G.stats.lost + '</p>' +
    ups.map(function (t) { return '<div class="rankup">' + t + '</div>'; }).join('') +
    newGens.map(function (x) { return '<div class="rankup">Yeni general açıldı: ' + x.name + '</div>'; }).join('') +
    '<div class="row"><button class="btn ghost" id="rMap">' + I.fit + ' Haritayı göster</button>' + (G.hist && G.hist.d.length > 1 ? '<button class="btn ghost" id="rFilm">▶ Fetih filmi</button>' : '') + '</div>' +
    (canGoOn ? '<div class="row"><button class="btn" id="rCont">Haritayı fethetmeye devam et</button></div>' : '') +
    '<div class="row">' + (win && hasNext ? '<button class="btn' + (canGoOn ? ' ghost' : '') + '" id="rNext">Sonraki sefer</button>' : '<button class="btn" id="rAgain">' + (win ? 'Tekrar oyna' : 'Tekrar dene') + '</button>') + '</div>' +
    '<div class="row"><button class="btn ghost" id="rMenu">Seferler</button>' + (win && hasNext ? '<button class="btn ghost" id="rAgain">Tekrar</button>' : '') + '</div></div>');
  var x = { e: G.era, l: G.level, f: G.factions[G.player].id };
  if ($('#rNext')) $('#rNext').onclick = function () { closeModal(); B = null; $('#scr-battle').hidden = true; openEra(x.e); openSetup(x.e, x.l + 1); };
  $('#rAgain').onclick = function () { closeModal(); B = null; startGame(x.e, x.l, x.f); };
  if ($('#rCont')) $('#rCont').onclick = function () {
    // ödüller verildi; tur sınırı kalkar, bütün rakipler yıkılınca sefer biter
    closeModal(); G.endless = true; G.stars0 = st; G.over = 0;
    G.cities0 = cityShare(G, G.player).mine; G.kills0 = G.stats.kills;
    B.phase = G.cur === G.player ? 'player' : 'ai';
    updateHud(); renderPanel(); dirty = true; persistGame();
    banner('Fetih sürüyor: bütün rakipleri yık', 1800);
    if (B.phase === 'ai') runAI();
  };
  $('#rMap').onclick = function () {
    // sonuç penceresini gizle, haritanın son halini bütün olarak göster; düğmeyle geri dön
    $('#modal').hidden = true;
    if (B) { B.cam.s = B.fit; B.cam.x = (B.bounds.minx + B.bounds.maxx) / 2; B.cam.y = (B.bounds.miny + B.bounds.maxy) / 2; clampCam(B); dirty = true; }
    var bk = document.createElement('button'); bk.id = 'mapBack'; bk.className = 'btn mapback'; bk.textContent = 'Sonuca dön';
    bk.onclick = function () { bk.remove(); $('#modal').hidden = false; };
    document.body.appendChild(bk);
  };
  if ($('#rFilm')) $('#rFilm').onclick = function () { $('#modal').hidden = true; playFilm(G, function () { $('#modal').hidden = false; }); };
  $('#rMenu').onclick = function () { closeModal(); B = null; $('#scr-battle').hidden = true; openEra(x.e); };
  if (newLegs.length) revealLegends(newLegs, G.era);
}
/* fetih filmi: savaşın baştan sona harita üzerinde oynatılması */
function playFilm(G, done) {
  recordHist(G);
  var H = G.hist, last = G.turn, n = Math.max(1, last - H.t0), step = Math.max(90, Math.min(420, 13000 / n));
  var el = document.createElement('div'); el.id = 'film';
  el.innerHTML = '<div class="fh"><b id="fT"></b><span id="fN"></span></div><canvas></canvas><div class="fbar" id="fB"></div><div class="fleg" id="fL"></div>' +
    '<div class="row"><button class="btn ghost" id="fR">Yeniden oynat</button><button class="btn" id="fX">Sonuca dön</button></div>';
  document.body.appendChild(el);
  var cv = el.querySelector('canvas'), ids = G.factions.map(function (f) { return f.id; }), timer = 0, own, t, k, alive, noteT;
  function counts() { var a = ids.map(function () { return 0; }); G.cells.forEach(function (c) { if (c.t === 3 && own[c.i] >= 0) a[own[c.i]]++; }); return a; }
  function draw() {
    drawMini(cv, G.mapIdx, own.map(function (f) { return f < 0 ? 'n' : ids[f]; }));
    var a = counts(), order = ids.map(function (_, i) { return i; }).filter(function (i) { return a[i]; }).sort(function (x, y) { return a[y] - a[x]; });
    $('#fT').textContent = t + '. tur';
    $('#fB').innerHTML = order.map(function (i) { return '<i style="flex:' + a[i] + ';background:' + FACTIONS[ids[i]].col + '"></i>'; }).join('');
    $('#fL').innerHTML = order.slice(0, 4).map(function (i) { return '<span>' + ART.flag(ids[i]) + '<b>' + a[i] + '</b></span>'; }).join('');
    alive.forEach(function (x, i) { if (x && !a[i]) { alive[i] = 0; $('#fN').textContent = factionName(G, i) + ' yıkıldı'; noteT = t; } });
    if (noteT && t - noteT > Math.ceil(1600 / step)) { $('#fN').textContent = ''; noteT = 0; }
  }
  function tick() {
    if (t >= last) return;
    t++; var ch = false;
    while (k < H.d.length && H.d[k][0] <= t) { var d = H.d[k++][1]; for (var j = 0; j < d.length; j += 2) own[d[j]] = d[j + 1]; ch = true; }
    if (ch || noteT) draw(); else $('#fT').textContent = t + '. tur';
    timer = setTimeout(tick, t >= last ? 0 : step);
  }
  function start() { clearTimeout(timer); own = H.start.slice(); t = H.t0; k = 0; noteT = 0; $('#fN').textContent = ''; alive = [];  alive = counts(); draw(); timer = setTimeout(tick, 700); }
  $('#fR').onclick = start;
  $('#fX').onclick = function () { clearTimeout(timer); el.remove(); done(); };
  start();
}
/* sefer sonunda sayaçları ömür boyu toplamlara ekle; aynı sefer ikinci kez bitince (fethe devam) sadece farkı ekler */
function bankLegendStats(G, win, st) {
  save.ls = save.ls || {}; save.leg = save.leg || {}; G.banked = G.banked || {};
  ['cavK', 'rngK', 'navK', 'pinK', 'forts', 'elims', 'holdK', 'caps'].forEach(function (k) {
    var v = G.stats[k] || 0; save.ls[k] = (save.ls[k] || 0) + v - (G.banked[k] || 0); G.banked[k] = v;
  });
  var d = G.diff == null ? 1 : G.diff;
  if (win && !G.banked.win) { G.banked.win = 1; save.ls.wins = (save.ls.wins || 0) + 1; if (st >= 3 && d >= 1) save.ls.stars3 = (save.ls.stars3 || 0) + 1; if (d === 2) save.ls.hardW = (save.ls.hardW || 0) + 1; }
  var fresh = LEGENDS.filter(function (L) { return !save.leg[L.id] && (save.ls[L.goal.k] || 0) >= L.goal.n; });
  fresh.forEach(function (L) { save.leg[L.id] = 1; });
  persist();
  return fresh;
}
/* sürpriz ekranı: sonuç penceresinin önüne gelir, kapatınca sonuç görünür */
function revealLegends(list, era) {
  var m = $('#modal'), box = m.querySelector('.mbox');
  box.style.display = 'none';
  var L = list[0], d = document.createElement('div');
  d.className = 'mbox reveal';
  d.innerHTML = '<div class="eyebrow">Efsanevi general</div><h2>' + L.name + ' sancağına katıldı!</h2>' +
    '<div class="rv-por">' + ART.portrait({ look: L.look, spec: ROLE_TYPE[L.role][era || 0] }, era) + '</div>' +
    '<p class="rv-ep">' + L.epithet + '</p>' +
    '<div class="rinfo"><div>' + I.medal + '<span>' + SKILLS[L.skill].name + '</span><i style="grid-column:2/-1">' + SKILLS[L.skill].desc + '</i></div>' +
    '<div>' + I.flag + '<span>Neden?</span><i style="grid-column:2/-1">' + L.hint + '</i></div></div>' +
    '<p class="muted">Efsaneler en yüksek rütbeyle savaşır, her çağda ve her haritada sefere katılabilir. Yaralanırsa 5 tur dinlenir.</p>' +
    '<div class="row"><button class="btn" id="rvOk">' + (list.length > 1 ? 'Sıradaki' : 'Harika') + '</button></div>';
  m.appendChild(d);
  AUDIO.play('fanfare');
  $('#rvOk').onclick = function () { SFX.tap(); d.remove(); if (list.length > 1) { box.style.display = ''; revealLegends(list.slice(1), era); } else box.style.display = ''; };
}

/* ---------- dokunma ---------- */
var ptrs = {}, gest = null;
cv.addEventListener('pointerdown', function (ev) {
  if (!B) return;
  cv.setPointerCapture(ev.pointerId);
  var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  ptrs[ev.pointerId] = { x: x, y: y, x0: x, y0: y };
  var ids = Object.keys(ptrs);
  if (ids.length === 2) {
    var a = ptrs[ids[0]], c = ptrs[ids[1]];
    gest = { k: 'pinch', d: Math.hypot(a.x - c.x, a.y - c.y), mx: (a.x + c.x) / 2, my: (a.y + c.y) / 2, s: B.cam.s, cx: B.cam.x, cy: B.cam.y };
  } else gest = { k: 'pan', cx: B.cam.x, cy: B.cam.y, moved: false };
});
cv.addEventListener('pointermove', function (ev) {
  var p = ptrs[ev.pointerId]; if (!p || !B || !gest) return;
  var r = cv.getBoundingClientRect(); p.x = ev.clientX - r.left; p.y = ev.clientY - r.top;
  if (gest.k === 'pinch') {
    var ids = Object.keys(ptrs); if (ids.length < 2) return;
    var a = ptrs[ids[0]], c = ptrs[ids[1]];
    var d = Math.hypot(a.x - c.x, a.y - c.y), mx = (a.x + c.x) / 2, my = (a.y + c.y) / 2;
    var wx = (gest.mx - B.ox) / gest.s + gest.cx, wy = (gest.my - B.oy) / gest.s + gest.cy;
    B.cam.s = gest.s * d / gest.d; clampCam(B);
    B.cam.x = wx - (mx - B.ox) / B.cam.s; B.cam.y = wy - (my - B.oy) / B.cam.s; clampCam(B); dirty = true; return;
  }
  if (Math.hypot(p.x - p.x0, p.y - p.y0) > 9) gest.moved = true;
  if (gest.moved) { B.cam.x = gest.cx - (p.x - p.x0) / B.cam.s; B.cam.y = gest.cy - (p.y - p.y0) / B.cam.s; clampCam(B); B.camT = null; dirty = true; }
});
function up(ev) {
  var p = ptrs[ev.pointerId]; delete ptrs[ev.pointerId];
  if (!B || !p || !gest) return;
  if (gest.k === 'pinch') { if (!Object.keys(ptrs).length) gest = null; return; }
  if (!gest.moved && !playing) { var ci = cellAt(p.x, p.y); if (ci >= 0) tapCell(ci); else deselect(); }
  gest = null;
}
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', function (ev) { delete ptrs[ev.pointerId]; gest = null; });
cv.addEventListener('wheel', function (ev) {
  if (!B) return; ev.preventDefault();
  var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, w = s2w(x, y);
  B.cam.s *= ev.deltaY < 0 ? 1.12 : 0.89; clampCam(B);
  B.cam.x = w.x - (x - B.ox) / B.cam.s; B.cam.y = w.y - (y - B.oy) / B.cam.s; clampCam(B); dirty = true;
}, { passive: false });

/* ---------- çizim ---------- */
var SHC = {};
function sh(c, f) { var k = c + f; return SHC[k] || (SHC[k] = ART.shade(c, f)); }
function landCol(G, c) { return c.f < 0 ? NEUTRAL_COL : FACTIONS[G.factions[c.f].id].col; }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function unitDrawPos(u, now) {
  var G = B.G, c = G.cells[u.c];
  for (var i = 0; i < B.anim.length; i++) {
    var a = B.anim[i];
    if (a.k === 'move' && a.u === u.id) {
      var n = a.path.length - 1; if (n < 1) break;
      var k = Math.max(0, Math.min(1, (now - a.t0) / Math.max(1, a.dur))), f = k * n, s = Math.min(n - 1, Math.floor(f)), t = f - s;
      var A = G.cells[a.path[s]], Bc = G.cells[a.path[s + 1]];
      return { x: A.x + (Bc.x - A.x) * t, y: A.y + (Bc.y - A.y) * t, sea: (t < 0.5 ? A : Bc).t === 0 };
    }
  }
  return { x: c.x, y: c.y, sea: c.t === 0 };
}
/* ---------- arazi: yumuşak kıyılar, kara zemini, dağ ve orman (bir kez çizilir); sahiplik örtüsü sahiplik değişince ---------- */
var TER = null;
function terHash(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
function terKey(x, y) { return Math.round(x * 100) + ',' + Math.round(y * 100); }
/* kenarları birleştirip zincir yapar; kapalı zincirler halka olur */
function terChains(segs) {
  var at = {}, used = new Array(segs.length), out = [];
  segs.forEach(function (s, i) { [terKey(s[0], s[1]), terKey(s[2], s[3])].forEach(function (k) { (at[k] = at[k] || []).push(i); }); });
  for (var i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1; var s = segs[i], pts = [[s[0], s[1]], [s[2], s[3]]];
    for (var dir = 0; dir < 2; dir++) {
      for (;;) {
        var end = dir ? pts[0] : pts[pts.length - 1], cand = at[terKey(end[0], end[1])] || [], nx = -1;
        for (var j = 0; j < cand.length; j++) if (!used[cand[j]]) { nx = cand[j]; break; }
        if (nx < 0) break;
        used[nx] = 1; var t = segs[nx], same = terKey(t[0], t[1]) === terKey(end[0], end[1]), p = same ? [t[2], t[3]] : [t[0], t[1]];
        if (dir) pts.unshift(p); else pts.push(p);
      }
    }
    var a = pts[0], b = pts[pts.length - 1], closed = pts.length > 2 && terKey(a[0], a[1]) === terKey(b[0], b[1]);
    if (closed) pts.pop();
    out.push({ pts: pts, closed: closed });
  }
  return out;
}
function terSmooth(ch, jit) {
  var p = ch.pts.map(function (q, i) {
    if (!ch.closed && (i === 0 || i === ch.pts.length - 1)) return q;
    return [q[0] + (terHash(q[0], q[1]) - 0.5) * jit, q[1] + (terHash(q[1], q[0]) - 0.5) * jit];
  });
  for (var it = 0; it < 3; it++) {
    var n = [], L = p.length;
    if (!ch.closed) n.push(p[0]);
    for (var i = 0; i < (ch.closed ? L : L - 1); i++) {
      var a = p[i], b = p[(i + 1) % L];
      n.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!ch.closed) n.push(p[L - 1]);
    p = n;
  }
  return p;
}
/* hücre kenarları: k yönündeki komşu ve iki köşe */
function terEdges(G, test) {
  var byPos = {}, segs = [];
  G.cells.forEach(function (c) { byPos[terKey(c.x, c.y)] = c; });
  G.cells.forEach(function (c) {
    for (var k = 0; k < 6; k++) {
      var an = Math.PI / 3 * k, n = byPos[terKey(c.x + SQ3 * Math.cos(an), c.y + SQ3 * Math.sin(an))];
      if (!test(c, n)) continue;
      var a1 = an - Math.PI / 6, a2 = an + Math.PI / 6;
      segs.push([c.x + Math.cos(a1), c.y + Math.sin(a1), c.x + Math.cos(a2), c.y + Math.sin(a2)]);
    }
  });
  return segs;
}
function terPath(cx, chains, T) {
  cx.beginPath();
  chains.forEach(function (p) {
    p.forEach(function (q, i) { var x = (q[0] - T.x0) * T.k, y = (q[1] - T.y0) * T.k; i ? cx.lineTo(x, y) : cx.moveTo(x, y); });
    if (p.closed) cx.closePath();
  });
}
/*TERRAIN*/
function render(now) {
  var G = B.G, s = B.cam.s;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#23507a'; ctx.fillRect(0, 0, W, H);
  var vis = [];
  G.cells.forEach(function (c) {
    var p = w2s(c.x, c.y);
    if (p.x < -s * 1.2 || p.x > W + s * 1.2 || p.y < -s * 1.2 || p.y > H + s * 1.2) return;
    vis.push([c, p]);
  });
  drawTerrain(G);
  vis.forEach(function (v) { if (v[0].t === 2 && v[0].lv > 1) drawFarm(v[1].x, v[1].y, s, v[0].i); });
  // boğaz: şehrin içinden geçen su yolu
  vis.forEach(function (v) {
    var c = v[0], p = v[1]; if (!c.strait) return;
    var seas = c.nb.map(function (j) { return G.cells[j]; }).filter(function (o) { return o.t === 0; });
    var a = null, b = null, bd = 0;
    seas.forEach(function (x) { seas.forEach(function (y) { var d = Math.hypot(x.x - y.x, x.y - y.y); if (d > bd) { bd = d; a = x; b = y; } }); });
    if (!a || bd < 2) return;
    var pa = w2s((c.x + a.x) / 2, (c.y + a.y) / 2), pb = w2s((c.x + b.x) / 2, (c.y + b.y) / 2);
    var mx = (pa.x + pb.x) / 2 + s * 0.38, my = (pa.y + pb.y) / 2;
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.quadraticCurveTo(mx, my, pb.x, pb.y);
    ctx.lineCap = 'butt'; ctx.strokeStyle = 'rgba(200,205,175,.75)'; ctx.lineWidth = s * 0.44; ctx.stroke(); ctx.lineCap = 'round'; ctx.strokeStyle = '#5fa0bb'; ctx.lineWidth = s * 0.34; ctx.stroke();
    ctx.strokeStyle = 'rgba(180,220,245,.55)'; ctx.lineWidth = Math.max(1, s * 0.05); ctx.setLineDash([s * 0.12, s * 0.1]); ctx.stroke();
    ctx.restore();
  });
  // geçitler: boğazın iki kıyısı arasında yeşil çift ok (kara birlikleri karşıya geçer)
  vis.forEach(function (v) {
    var c = v[0]; if (!c.link) return;
    c.link.forEach(function (j) {
      if (j < c.i) return;
      var o = G.cells[j], p1 = w2s(c.x, c.y), p2 = w2s(o.x, o.y);
      var dx = p2.x - p1.x, dy = p2.y - p1.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      var a1 = { x: p1.x + ux * s * 0.45, y: p1.y + uy * s * 0.45 }, a2 = { x: p2.x - ux * s * 0.45, y: p2.y - uy * s * 0.45 };
      var hw = Math.max(6, s * 0.3), hl = Math.max(8, s * 0.4);
      function head(px, py, dirx, diry) { ctx.moveTo(px, py); ctx.lineTo(px - dirx * hl - diry * hw, py - diry * hl + dirx * hw); ctx.lineTo(px - dirx * hl + diry * hw, py - diry * hl - dirx * hw); ctx.closePath(); }
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(10,30,10,.7)'; ctx.lineWidth = Math.max(6, s * 0.26); ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
      ctx.strokeStyle = '#5fd06a'; ctx.lineWidth = Math.max(3.5, s * 0.15); ctx.beginPath(); ctx.moveTo(a1.x + ux * hl * 0.8, a1.y + uy * hl * 0.8); ctx.lineTo(a2.x - ux * hl * 0.8, a2.y - uy * hl * 0.8); ctx.stroke();
      ctx.beginPath(); head(a2.x, a2.y, ux, uy); head(a1.x, a1.y, -ux, -uy);
      ctx.fillStyle = '#5fd06a'; ctx.fill(); ctx.strokeStyle = 'rgba(10,30,10,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();
    });
  });
  // vurgular
  if (B.reach && B.phase === 'player') {
    Object.keys(B.reach).forEach(function (k) {
      var ci = +k, c = G.cells[ci]; if (ci === unitById(G, B.sel).c) return;
      if (unitAt(G, ci) || B.reach[k].pass || c.t >= 3) return; // şehir ve kale halkası yapının üstüne çizilir (aşağıda)
      var p = w2s(c.x, c.y);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, s * 0.5, s * 0.36, 0, 0, 7);
      ctx.fillStyle = 'rgba(20,30,45,.25)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(3, s * 0.11); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(p.x, p.y, s * 0.2, s * 0.14, 0, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
      if (B.reach[ci].emb && G.cells[ci].t === 0) { ctx.fillStyle = 'rgba(20,40,60,.7)'; ctx.font = '700 ' + Math.max(10, s * 0.32) + 'px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('BİN', p.x, p.y); }
    });
  }
  if (B.view !== null && B.view !== undefined) { var vc = G.cells[B.view], vp = w2s(vc.x, vc.y); hexPath(ctx, vp.x, vp.y, s * 0.9); ctx.strokeStyle = '#e8c977'; ctx.lineWidth = 3; ctx.stroke(); }
  // yapılar
  var names = [];
  vis.forEach(function (v) {
    var c = v[0], p = v[1];
    if (c.t === 3 || c.t === 4) {
      var im = ART.bImg(c.t === 3 ? 'city' : 'castle', c.lv, culture(G, c), G.era), wd = s * (c.t === 3 ? 2.35 : 2.1), ht = wd * 0.75;
      var occupied = !!unitAt(G, c.i);
      var by = occupied ? p.y - s * 1.12 : p.y - ht * 0.62;
      if (im.complete) ctx.drawImage(im, p.x - wd / 2, by, wd, ht);
      if (c.f >= 0 && s > 14) {
        // şehir ve kale üstünde sahibinin bayrağı
        var fim = ART.flagImg(G.factions[c.f].id), fw = s * 0.4, fx0 = p.x - wd * 0.36, fy0 = by + ht * 0.02;
        ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = Math.max(1, s * 0.035); ctx.beginPath(); ctx.moveTo(fx0, fy0 + fw * 1.25); ctx.lineTo(fx0, fy0); ctx.stroke();
        if (fim.complete) { ctx.drawImage(fim, fx0, fy0, fw, fw * 0.667); ctx.strokeStyle = 'rgba(30,20,10,.6)'; ctx.lineWidth = 0.8; ctx.strokeRect(fx0, fy0, fw, fw * 0.667); }
      }
      if (c.cap) { ctx.fillStyle = '#e8c977'; ctx.strokeStyle = '#4b360c'; ctx.lineWidth = 1.2; star(p.x + wd * 0.42, by + ht * 0.15, s * 0.16); }
      // seviye ve bina rozetleri
      var bx = p.x - s * 0.62, byy = p.y + s * 0.5;
      badge(bx, byy, s, String(c.lv), c.t === 3 ? '#f1e7d2' : '#d7cfbe');
      // demirci ve liman seviyenin üstünde, sol kenarda dizilir
      var side = []; if (c.smith) side.push('smith'); if (c.port) side.push('port'); if (c.f === G.player && revoltChance(G, c) >= 0.03) side.push('fire');
      side.forEach(function (b, i) { icon(b, bx - s * 0.02, byy - s * 0.36 * (i + 1), s); });
      if (c.res) icon(c.res, p.x + s * 0.64, byy - s * 0.04, s * 1.25);
      if (c.nm && s > 22) names.push(occupied ? [c.nm, p.x, by - s * 0.02, s, true] : [c.nm, p.x, p.y + s * 0.62, s]);
    }
  });
  // girilebilecek şehir ve kaleler: halka yapının çevresinde
  if (B.reach && B.phase === 'player') Object.keys(B.reach).forEach(function (k) {
    var ci = +k, c = G.cells[ci]; if (c.t < 3 || B.reach[k].pass || unitAt(G, ci)) return;
    var p = w2s(c.x, c.y), lw = Math.max(3, s * 0.11);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, s * 0.86, s * 0.74, 0, 0, 7); ctx.strokeStyle = 'rgba(20,30,45,.55)'; ctx.lineWidth = lw + 3; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = lw; ctx.stroke();
  });
  // hedefler
  if (B.targets.length && B.phase === 'player') {
    B.targets.forEach(function (id) {
      var u = unitById(G, id); if (!u) return; var p = w2s(G.cells[u.c].x, G.cells[u.c].y);
      ctx.beginPath(); ctx.arc(p.x, p.y, s * 0.8, 0, 7); ctx.strokeStyle = B.preview === id ? '#ffdf6b' : '#ff4a3d'; ctx.lineWidth = Math.max(3, s * 0.1); ctx.setLineDash([s * 0.25, s * 0.12]); ctx.stroke(); ctx.setLineDash([]);
    });
  }
  // savaşı yönetirsen katılacak yan birlikler
  if (B.preview && B.phase === 'player') {
    var pa = unitById(G, B.sel), pd = unitById(G, B.preview);
    if (pa && pd && fieldReady(G, pa, pd)) { var fsd = fieldSides(G, pa, pd); [[fsd.a, '#8fe07c'], [fsd.d, '#ff4a3d']].forEach(function (q) { q[0].slice(1).forEach(function (u) {
      var p = w2s(G.cells[u.c].x, G.cells[u.c].y), lw = Math.max(3, s * 0.1);
      ctx.beginPath(); ctx.arc(p.x, p.y, s * 0.8, 0, 7); ctx.strokeStyle = 'rgba(20,30,45,.6)'; ctx.lineWidth = lw + 3; ctx.stroke(); ctx.strokeStyle = q[1]; ctx.lineWidth = lw; ctx.stroke();
    }); }); }
  }
  // birlikler
  var units = G.units.slice().sort(function (a, b) { return G.cells[a.c].y - G.cells[b.c].y; });
  // saldırıda ölenleri hayalet olarak çiz
  B.anim.forEach(function (a) {
    if (a.k !== 'atk') return;
    var e = a.e;
    if (e.killD && !unitById(G, e.d)) units.push({ id: -e.d, f: e.df, type: e.dtype, c: e.dc, hp: 0, lvl: 1, emb: e.demb, ghost: a });
    if (e.killA && !unitById(G, e.a)) units.push({ id: -e.a, f: e.af, type: e.atype, c: e.ac, hp: 0, lvl: 1, emb: e.aemb, ghost: a });
  });
  units.forEach(function (u) { drawUnit(u, now); });
  names.forEach(function (n) { label.apply(null, n); });
  // efektler
  FX = FX.filter(function (f) { return now - f.t0 < f.dur; });
  FX.forEach(function (f) {
    var k = Math.max(0, (now - f.t0) / f.dur), c = G.cells[f.c], p = w2s(c.x, c.y);
    if (f.k === 'jet') {   // jet izi: sol üstten hedefe, sonra yukarı
      var jx = p.x - s * 6 + s * 12 * k, jy = p.y - s * 3 + Math.pow(k - 0.5, 2) * s * 8;
      ctx.save(); ctx.globalAlpha = 1 - k * 0.6; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(2, s * 0.06);
      ctx.beginPath(); ctx.moveTo(jx - s * 2.2, jy - s * 0.2); ctx.lineTo(jx, jy); ctx.stroke();
      ctx.translate(jx, jy); ctx.fillStyle = '#3b4148';
      ctx.beginPath(); ctx.moveTo(s * 0.45, 0); ctx.lineTo(-s * 0.35, -s * 0.12); ctx.lineTo(-s * 0.15, -s * 0.4); ctx.lineTo(-s * 0.05, -s * 0.08); ctx.lineTo(-s * 0.35, s * 0.12); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (f.k === 'ring') { ctx.beginPath(); ctx.arc(p.x, p.y, s * (0.4 + k * 0.9), 0, 7); ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1; }
if (f.k === 'boom') drawFall(p, s, Math.min(1, k), G.era, c);
    if (f.k === 'text') { ctx.globalAlpha = Math.min(1, 2 - 2 * k); ctx.font = '700 ' + Math.max(15, s * 0.42) + 'px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(f.txt, p.x, p.y - s * 0.7 - k * s * 0.7); ctx.fillStyle = f.col; ctx.fillText(f.txt, p.x, p.y - s * 0.7 - k * s * 0.7); ctx.globalAlpha = 1; }
  });
  // oklar / çarpışma
  B.anim.forEach(function (a) { if (a.k === 'atk') drawAttack(a, now, G, s); });
  B.anim = B.anim.filter(function (a) { return now - a.t0 < a.dur; });
}
function star(x, y, r) { ctx.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; i ? ctx.lineTo(x + rr2 * Math.cos(a), y + rr2 * Math.sin(a)) : ctx.moveTo(x + rr2 * Math.cos(a), y + rr2 * Math.sin(a)); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
function badge(x, y, s, t, col) {
  var r = Math.max(6, s * 0.17);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#2b2015'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#2b2015'; ctx.font = '700 ' + (r * 1.35) + 'px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y + 0.5);
}
function icon(k, x, y, s) { var im = ART.badgeImg(k), r = Math.max(6.5, s * 0.185); if (im.complete) ctx.drawImage(im, x - r, y - r, r * 2, r * 2); }
/* şehrin mimarisi ilk sahibinin kültüründen gelir; fetihle değişmez */
function culture(G, c) { var o = c.o0 === undefined ? c.f : c.o0; return o >= 0 ? ART.faith(G.factions[o].id) : c.f >= 0 ? ART.faith(G.factions[c.f].id) : 'kilise'; }
function label(t, x, y, s, top) {
  ctx.font = '600 ' + Math.max(10, s * 0.26) + 'px "Alegreya Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = top ? 'bottom' : 'top';
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, s * 0.075); ctx.strokeStyle = 'rgba(30,22,14,.75)'; ctx.strokeText(t, x, y); ctx.fillStyle = '#fbf3df'; ctx.fillText(t, x, y);
}
function drawFarm(x, y, s, i) { ctx.drawImage(farmSprite(i % 6, 2), x - s * 0.95, y - s * 0.9, s * 1.9, s * 1.9); }
function drawUnit(u, now) {
  var G = B.G, s = B.cam.s, pos = u.ghost ? { x: G.cells[u.c].x, y: G.cells[u.c].y } : unitDrawPos(u, now);
  var p = w2s(pos.x, pos.y);
  if (p.x < -s * 2 || p.x > W + s * 2 || p.y < -s * 2 || p.y > H + s * 2) return;
  var col = u.f < 0 ? NEUTRAL_COL : FACTIONS[G.factions[u.f].id].col;
  var cell = G.cells[u.c], onBuild = !u.ghost && (cell.t === 3 || cell.t === 4) && !B.anim.some(function (a) { return a.k === 'move' && a.u === u.id; });
  var size = s * (onBuild ? 1.12 : 1.65), cy = p.y + (onBuild ? s * 0.34 : 0); // şehirdeki birlik önde ve küçük durur ki şehir görünsün
  var alpha = 1, dx = 0;
  if (u.ghost) { var k = Math.max(0, Math.min(1, (now - u.ghost.t0) / u.ghost.dur)); alpha = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45; }
  B.anim.forEach(function (a) {
    if (a.k !== 'atk') return; var k = Math.max(0, Math.min(1, (now - a.t0) / a.dur));
    if ((a.e.a === u.id || -a.e.a === u.id) && !a.e.ranged && !a.e.naval) { var A = G.cells[a.e.ac], D = G.cells[a.e.dc]; var lunge = Math.sin(Math.min(1, k / 0.6) * Math.PI) * 0.35; pos = { x: A.x + (D.x - A.x) * lunge, y: A.y + (D.y - A.y) * lunge }; p = w2s(pos.x, pos.y); cy = p.y + (onBuild ? s * 0.34 : 0); }
    if ((a.e.d === u.id || -a.e.d === u.id) && k > 0.5 && k < 0.8) dx = Math.sin(k * 60) * s * 0.06;
  });
  var mine = u.f === G.player, done = mine && !u.ghost && B.phase === 'player' && !UT[u.type].tower && !hasMoves(u);
  ctx.globalAlpha = alpha;
  if (B.sel === u.id) { ctx.beginPath(); ctx.ellipse(p.x, cy + size * 0.38, size * 0.42, size * 0.13, 0, 0, 7); ctx.fillStyle = 'rgba(255,223,107,.55)'; ctx.fill(); ctx.strokeStyle = '#ffdf6b'; ctx.lineWidth = 2; ctx.stroke(); }
  else if (mine && !done && B.phase === 'player') { ctx.beginPath(); ctx.ellipse(p.x, cy + size * 0.38, size * 0.38, size * 0.11, 0, 0, 7); ctx.strokeStyle = 'rgba(255,240,190,.9)'; ctx.lineWidth = 2; ctx.stroke(); }
  var type = figType(u), im = ART.fig(type, col);
  if (done) ctx.filter = 'saturate(.35) brightness(.85)';
  if (im.complete) ctx.drawImage(ART.lit(im), p.x - size / 2 + dx, cy - size * 0.58, size, size);
  else if (!im.onload) im.onload = function () { dirty = true; };   // başka çağın figürü ilk kez yükleniyor
  ctx.filter = 'none';
  if (!u.ghost) {
    // can çubuğu
    var bw = s * 0.95, bh = Math.max(4, s * 0.12), bx = p.x - bw / 2, by = cy + size * 0.42;
    rr(bx - 1, by - 1, bw + 2, bh + 2, bh / 2); ctx.fillStyle = 'rgba(15,10,6,.85)'; ctx.fill();
    var hp = Math.max(0, u.hp) / 100;
    rr(bx, by, bw * hp, bh, bh / 2); ctx.fillStyle = hp > 0.6 ? '#6dcf6a' : hp > 0.3 ? '#e8c03a' : '#e2503f'; ctx.fill();
    var ml = moraleInfo(G, u).lvl;
    if (ml) {
      var ah = Math.max(10, s * 0.32), aw = ah * 0.72, ax = bx - aw / 2 - 3, ay = by + bh / 2;
      var nA = ml < -1 ? 2 : 1;
      for (var ai = 0; ai < nA; ai++) drawMoraleArrow(ax - ai * (aw + 1), ay, aw, ah, ml > 0);
    }
    // renk şeridi (sahiplik)
    rr(bx - 1, by + bh + 1.5, bw + 2, Math.max(2.5, s * 0.06), 2); ctx.fillStyle = col; ctx.fill();
    if (isAlly(G, G.player, u.f)) { ctx.strokeStyle = '#7ee08a'; ctx.lineWidth = 1.5; ctx.stroke(); var hx = bx + bw + 4, hy = by + bh / 2, hr = Math.max(6, s * 0.16); ctx.beginPath(); ctx.arc(hx + hr, hy, hr, 0, 7); ctx.fillStyle = '#2f7a3a'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = '700 ' + (hr * 1.3) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✓', hx + hr, hy + 0.5); }
    if (u.build) { ctx.fillStyle = '#ffe9a8'; ctx.font = '700 ' + Math.max(10, s * 0.3) + 'px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(u.build + ' tur', p.x, cy - size * 0.5); ctx.fillText(u.build + ' tur', p.x, cy - size * 0.5); }
    // seviye
    if (u.lvl > 1 && !UT[u.type].tower) { ctx.fillStyle = '#e8c977'; ctx.font = '700 ' + Math.max(9, s * 0.24) + 'px "Barlow Condensed", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('▲'.repeat(u.lvl - 1), bx + bw + 3, by + bh / 2); }
    // general
    var g = genOf(G, u);
    if (g) {
      var gr = Math.max(8, s * 0.27), gx = p.x - size * 0.36, gy = cy - size * 0.42, pim = ART.portraitImg(g, G.era);
      ctx.save(); ctx.beginPath(); ctx.arc(gx, gy, gr, 0, 7); ctx.clip(); if (pim.complete) { var pn = pim.naturalWidth; ctx.drawImage(pim, pn * 0.2, pn * 0.14, pn * 0.6, pn * 0.6, gx - gr, gy - gr, gr * 2, gr * 2); } else if (!pim.onload) pim.onload = function () { dirty = true; }; ctx.restore();
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, 7); ctx.strokeStyle = '#e8c977'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#e8c977'; ctx.font = '700 ' + Math.max(8, gr * 0.75) + 'px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('★'.repeat(g.rank), gx, gy + gr + 1);
    }
  }
  ctx.globalAlpha = 1;
}
function loop(now) {
  if (!B) return;
  if (B.camT) {
    var t = B.camT; B.cam.x += (t.x - B.cam.x) * 0.18; B.cam.y += (t.y - B.cam.y) * 0.18; clampCam(B);
    if (Math.hypot(t.x - B.cam.x, t.y - B.cam.y) < 0.05) B.camT = null;
    dirty = true;
  }
  coachTick(now);
  if (dirty || B.anim.length || FX.length) { render(now); drawLife(now, true); drawCoach(now); dirty = !!(B.anim.length || FX.length || B.coach >= 0); }
  else drawLife(now);
  requestAnimationFrame(loop);
}
// figürler yüklenince yeniden çiz
['kilic', 'okcu', 'atli', 'ozel', 'kadirga', 'nakliye', 'kule', 'kule2', 'kule3', 'insaat'].forEach(function (t) { Object.keys(FACTIONS).concat(['n']).forEach(function (f) { var im = ART.fig(t, f === 'n' ? NEUTRAL_COL : FACTIONS[f].col); im.onload = function () { dirty = true; }; }); });
ART.onload = function () { dirty = true; };

/* ---------- açılış ---------- */
renderHelp();
show('home');
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { dirty = true; if (cur === 'home') renderHome(); });
window.__sancak = { runCheat: runCheat, meydan: function () { return MDU; }, mdP: mdP, mdDraw: mdDraw, clamp: function () { clampCam(B); }, save: function () { return save; }, B: function () { return B; }, startGame: startGame, openEra: openEra, show: show, endPlayerTurn: endPlayerTurn, tapCell: tapCell, finish: finish, openSetup: openSetup, renderGenerals: renderGenerals, offerPopup: offerPopup };
})();
