/* ===== Sancak motor: sıra tabanlı kurallar, savaş, ekonomi, yapay zekâ (DOM yok) ===== */
var MAPS = (typeof __MAPS__ !== 'undefined') ? __MAPS__ : [];
var SQ3 = Math.sqrt(3);

var FACTIONS = {
  mavi:    { name: 'Mavi',    col: '#2f6fd6', dark: '#173f86', flag: 'cross' },
  siyah:   { name: 'Siyah',   col: '#3d3d44', dark: '#151518', flag: 'eagle' },
  kirmizi: { name: 'Kızıl',   col: '#c8322f', dark: '#7c1715', flag: 'saltire' },
  sari:    { name: 'Sarı',    col: '#d9a91c', dark: '#7f5f05', flag: 'band' },
  turkuaz: { name: 'Turkuaz', col: '#1a9c97', dark: '#0d5f5c', flag: 'circle' },
  yesil:   { name: 'Yeşil',   col: '#3c9a3c', dark: '#1d5a1d', flag: 'tri' },
  bordo:   { name: 'Bordo',   col: '#8c2042', dark: '#4f0f24', flag: 'chev' },
  turuncu: { name: 'Turuncu', col: '#e07b22', dark: '#86430a', flag: 'star' },
  mor:     { name: 'Mor',     col: '#7a3fb0', dark: '#45206a', flag: 'stripes' },
  kahve:   { name: 'Toprak',  col: '#8a5a2b', dark: '#4c2f12', flag: 'diag' },
  buz:     { name: 'Buz',     col: '#7fbde0', dark: '#3e7fa3', flag: 'nordic' }
};
var NEUTRAL_COL = '#a9a395';

var ERAS = [
  { id: 'orta', name: 'Orta Çağ', years: '1100 – 1450', suffix: 'Krallık', ready: true,
    blurb: 'Kale duvarları, şövalye hücumları ve ok yağmurları.',
    land: ['kilic', 'okcu', 'atli'],
    ranks: ['Yiğit', 'Sancaktar', 'Komutan', 'Beylerbeyi', 'Serdar'] },
  { id: 'yakin', name: 'Yakın Çağ', years: '1850 – 1920', suffix: 'İmparatorluk', ready: true,
    blurb: 'Tüfekli piyade, sahra topları ve süvari. Ordular ikmal hattına bağlı.',
    land: ['kilic', 'okcu', 'atli'],
    ranks: ['Albay', 'Tuğgeneral', 'Tümgeneral', 'Korgeneral', 'Mareşal'] },
  { id: 'modern', name: 'Modern Çağ', years: '1990 – bugün', suffix: 'Cumhuriyet', ready: true,
    blurb: 'Tank tümenleri, roketatarlar ve hava gücü. Her tur bir hava saldırısı.',
    land: ['kilic', 'okcu', 'atli'],
    ranks: ['Albay', 'Tuğgeneral', 'Tümgeneral', 'Korgeneral', 'Orgeneral'] }
];

/* birlikler: atk/def taban değerler, mv hareket, rng menzil, cost altın/demir */
var UT = {
  kilic:   { name: 'Kılıçlı',  atk: 28, def: 32, mv: 1, rng: 1, cost: { g: 30, i: 0 }, beats: 'atli', desc: 'Kalkan duvarı. Atlı hücumunu durdurur, sağlam savunur.' },
  okcu:    { name: 'Okçu',     atk: 30, def: 20, mv: 1, rng: 2, cost: { g: 30, i: 0 }, beats: 'kilic', desc: '2 hücre uzağa ok atar. Uzaktan vurunca karşılık almaz.' },
  atli:    { name: 'Atlı',     atk: 36, def: 30, mv: 2, rng: 1, cost: { g: 50, i: 2 }, beats: 'okcu', req: 'smith', pursue: true, desc: '2 hücre gider, düşman hattında durmaz. Düşmanı yok ederse 1 hücre daha ilerler. Demirci ister.' },
  kule:    { name: 'Kule',     atk: 24, def: 40, mv: 0, rng: 1, cost: { g: 40, i: 1 }, tower: true, build: 2, desc: 'Boş araziye kurulur, 2 turda biter. Saldırmaz ama saldırana karşılık verir.' },
  kule2:   { name: 'Savaş kulesi', atk: 30, def: 34, mv: 0, rng: 1, cost: { g: 55, i: 2 }, tower: true, tAtk: true, build: 2, desc: 'Yanındaki düşmana her tur saldırır. 2 turda biter.' },
  kule3:   { name: 'Ok kulesi', atk: 30, def: 24, mv: 0, rng: 2, cost: { g: 70, i: 3 }, tower: true, tAtk: true, build: 3, desc: '2 hücre uzağa ok atar; uzaktan vurunca karşılık almaz. 3 turda biter.' },
  ozel:    { name: 'Mancınık', atk: 24, def: 12, mv: 1, rng: 2, cost: { g: 60, i: 3 }, req: 'smith', max: 3, siege: true, desc: 'Surları yok sayar, şehir ve kaleye iki kat güçlü saldırır. Açık arazide zayıf.' },
  kadirga: { name: 'Kadırga',  atk: 32, def: 26, mv: 3, rng: 2, cost: { g: 60, i: 2 }, naval: true, req: 'port', desc: 'Savaş gemisi. 2 hücre uzağa atış yapar; uzaktan vurunca karşılık almaz. Nakliyeleri batırır, kıyıyı vurur. Liman ister.' }
};
/* Çağlar aynı rol iskeletini kullanır (yaya, menzilli, atlı, kule, gemi); her çağ isim, değer ve çizimi değiştirir.
   Birlik kimlikleri (kilic, okcu, ...) iç anahtardır; oyuncu çağın adını görür. */
var UT_BASE = JSON.parse(JSON.stringify(UT));
var TRANSPORT_BASE = null;
var UT_ERA = [{}, {
  ozel:    { name: 'Makineli tüfek', atk: 24, def: 36, rng: 1, siege: false, pins: true, cost: { g: 55, i: 2 }, desc: 'Vurduğu düşman sonraki turunda yürüyemez. Zor devrilir.' },
  kilic:   { name: 'Piyade', atk: 30, def: 34, desc: 'Tüfekli ve süngülü piyade. Süvari hücumunu durdurur, siperde sağlam savunur.' },
  okcu:    { name: 'Topçu', atk: 33, def: 16, rng: 3, cost: { g: 40, i: 1 }, desc: '3 hücre uzağa top atar; uzaktan vurunca karşılık almaz. Yakın dövüşte zayıftır.' },
  atli:    { name: 'Süvari', atk: 36, def: 28, mv: 3, desc: '3 hücre gider. Düşmanı yok ederse 1 hücre daha ilerler. Topçuya karşı üstün. Demirci ister.' },
  kule:    { name: 'Tabya', atk: 26, def: 46, desc: 'Toprak tabya. Boş araziye kurulur, 2 turda biter. Saldırmaz ama karşılık verir.' },
  kule2:   { name: 'Makineli yuva', atk: 32, def: 36, desc: 'Yanındaki düşmana her tur ateş eder. 2 turda biter.' },
  kule3:   { name: 'Top tabyası', atk: 32, def: 24, rng: 2, desc: '2 hücre uzağa top atar; karşılık almaz. 3 turda biter.' },
  kadirga: { name: 'Zırhlı', atk: 36, def: 32, mv: 4, rng: 2, cost: { g: 70, i: 3 }, desc: 'Buharlı zırhlı gemi. 4 hücre gider, 2 hücre uzağa top atar. Liman ister.' }
}, {
  ozel:    { name: 'İHA', atk: 30, def: 14, mv: 4, rng: 2, siege: false, fly: true, cost: { g: 70, i: 3 }, desc: 'Düşman hattının, dağın ve denizin üstünden uçar. Şehir alamaz.' },
  kilic:   { name: 'Piyade', atk: 30, def: 36, mv: 2, desc: 'Mekanize piyade. Tanksavar füzeleriyle tankı durdurur, şehirde sağlam savunur. 2 hücre gider.' },
  okcu:    { name: 'Roketatar', atk: 36, def: 14, mv: 2, rng: 3, cost: { g: 45, i: 2 }, desc: '3 hücre uzağa roket atar; uzaktan vurunca karşılık almaz. Yakın dövüşte çok zayıf.' },
  atli:    { name: 'Tank', atk: 42, def: 34, mv: 3, cost: { g: 60, i: 3 }, desc: 'Zırhlı tümen. 3 hücre gider, düşmanı yok ederse 1 hücre daha ilerler. Roketatarı ezer. Demirci (fabrika) ister.' },
  kule:    { name: 'Sığınak', atk: 28, def: 50, desc: 'Beton sığınak. Boş araziye kurulur, 2 turda biter. Saldırmaz ama karşılık verir.' },
  kule2:   { name: 'Ağır makineli mevzi', atk: 34, def: 38, desc: 'Yanındaki düşmana her tur ateş eder. 2 turda biter.' },
  kule3:   { name: 'Füze bataryası', atk: 36, def: 24, rng: 2, desc: '2 hücre uzağa füze atar; karşılık almaz. 3 turda biter.' },
  kadirga: { name: 'Fırkateyn', atk: 38, def: 34, mv: 5, rng: 3, cost: { g: 80, i: 3 }, desc: 'Füzeli savaş gemisi. 5 hücre gider, 3 hücre uzağa atış yapar. Liman ister.' }
}];
var TRANSPORT_ERA = [{}, { name: 'Vapur', mv: 3, def: 21 }, { name: 'Çıkarma gemisi', mv: 4, def: 23 }];
var ERA_CUR = 0;
function setEra(e) {
  e = e || 0; ERA_CUR = e;
  for (var k in UT) { var base = JSON.parse(JSON.stringify(UT_BASE[k])); for (var f in UT[k]) delete UT[k][f]; Object.assign(UT[k], base, UT_ERA[e] && UT_ERA[e][k] || {}); }
  if (!TRANSPORT_BASE) TRANSPORT_BASE = JSON.parse(JSON.stringify(TRANSPORT));
  Object.assign(TRANSPORT, TRANSPORT_BASE, TRANSPORT_ERA[e] || {});
}
var ADV = 1.5;
var TRANSPORT = { name: 'Nakliye', def: 21, mv: 2 };

var CITY_INCOME = [0, 8, 12, 17, 23, 30, 38];
var CITY_COST = [0, 0, 35, 60, 90, 130, 180];      // seviyeye çıkmak için altın
var CITY_IRON = [0, 0, 0, 0, 1, 2, 4];
var CASTLE_DEF = [0, 0.3, 0.5, 0.7, 0.9];
var CASTLE_COST = [0, 0, 50, 90, 140];
var CASTLE_IRON = [0, 0, 0, 1, 2];
var SMITH_COST = [0, 50, 90, 140];
var SMITH_IRON = [0, 0, 2, 4];
var FARM_FOOD = [0, 2, 5];
var FARM_COST = 20;
var PORT_COST = [0, 50, 80];
var PORT_IRON = [0, 0, 2];
var TOWER_TURNS = 2;
/* Karargâh: madalyayla kalıcı geliştirmeler (sadece oyuncuya) */
var UPGRADES = [
  { id: 'kilic', kind: 'unit', name: 'Kılıçlı ve piyade eğitimi', max: 5, cost: [30, 50, 80, 120, 170], per: 0.06 },
  { id: 'okcu', kind: 'unit', name: 'Okçu ve topçu eğitimi', max: 5, cost: [30, 50, 80, 120, 170], per: 0.06 },
  { id: 'atli', kind: 'unit', name: 'Atlı ve süvari eğitimi', max: 5, cost: [30, 50, 80, 120, 170], per: 0.06 },
  { id: 'kadirga', kind: 'unit', name: 'Donanma', max: 5, cost: [30, 50, 80, 120, 170], per: 0.06 },
  { id: 'kule', kind: 'unit', name: 'Kule ve tabya ustaları', max: 5, cost: [25, 40, 60, 90, 130], per: 0.08 },
  { id: 'hazine', kind: 'eco', name: 'Hazine', max: 3, cost: [40, 80, 140], per: 0.10 },
  { id: 'tarim', kind: 'eco', name: 'Tarım', max: 2, cost: [40, 90], per: 1 },
  { id: 'baslangic', kind: 'eco', name: 'Savaş sandığı', max: 3, cost: [30, 60, 100], per: 40 },
  { id: 'casus', kind: 'covert', name: 'Casus okulu', max: 4, cost: [30, 60, 100, 150], per: 0.08 },
  { id: 'suikast', kind: 'covert', name: 'Suikastçı loncası', max: 4, cost: [30, 60, 100, 150], per: 0.08 },
  { id: 'diplomat', kind: 'covert', name: 'Diplomatlar', max: 3, cost: [40, 80, 130], per: 6 }
];
function upg(G, fi, id) { var f = fi >= 0 ? G.factions[fi] : null; if (id === 'kule2' || id === 'kule3') id = 'kule'; if (id === 'ozel') id = 'okcu'; return f && f.upg && f.upg[id] || 0; }
/* ordu sınırı: 4 + şehir başına 2 (10. şehirden sonra 1: uzayan cephe) + kale başına 1 */
var CAP_BASE = 4, CAP_BIG = 10;
function armyCap(G, fi) {
  var n = CAP_BASE, k = 0;
  G.cells.forEach(function (c) { if (c.f === fi) { if (c.t === 3) n += ++k > CAP_BIG ? 1 : 2; if (c.t === 4) n += 1; } });
  return n;
}
function armySize(G, fi) { return G.units.filter(function (u) { return u.f === fi && !UT[u.type].tower; }).length; }
/* başkentte ticaret: tur başına en fazla 3 takas */
var TRADES = [
  { id: 'sellFood', give: { food: 10 }, get: { gold: 12 }, name: 'Gıda sat' },
  { id: 'buyFood',  give: { gold: 18 }, get: { food: 10 }, name: 'Gıda al' },
  { id: 'buyIron',  give: { gold: 25 }, get: { iron: 2 },  name: 'Demir al' },
  { id: 'sellIron', give: { iron: 2 },  get: { gold: 14 }, name: 'Demir sat' }
];
var TRADE_MAX = 8, TRADE_FAIR = 3;   // ilk 3 takas adil; sonra her takasta tüccar %25 daha pahalı

var GENERALS = [
  { id: 'demirpence', era: 0, name: 'Demir Pençe', epithet: 'Kılıçların efendisi', spec: 'kilic', skill: 'kalkan', unlock: 0,
    look: { skin: '#e2b48c', hair: '#3b2a1e', beard: 2, hat: 'helm' } },
  { id: 'kartalgoz', era: 0, name: 'Kartalgöz', epithet: 'Okçular onu izler', spec: 'okcu', skill: 'isabet', unlock: 2,
    look: { skin: '#c99872', hair: '#1d1712', beard: 1, hat: 'hood' } },
  { id: 'ruzgaratli', era: 0, name: 'Rüzgâr Atlı', epithet: 'Bozkırdan gelen', spec: 'atli', skill: 'akinci', unlock: 4,
    look: { skin: '#d8a77c', hair: '#5a3b22', beard: 3, hat: 'kalpak' } },
  { id: 'kalebaba', era: 0, name: 'Kale Baba', epithet: 'Hiçbir sur düşmedi', spec: 'kale', skill: 'kusatma', unlock: 6,
    look: { skin: '#e9c19e', hair: '#bdbdbd', beard: 3, hat: 'crown' } },
  { id: 'celikbiyik', era: 1, name: 'Çelik Bıyık', epithet: 'Siperlerin babası', spec: 'kilic', skill: 'siper', unlock: 0, look: { skin: '#e4b893', hair: '#2b2118', beard: 1, hat: 'kepi' } },
  { id: 'topcukurt', era: 1, name: 'Topçu Kurt', epithet: 'Ateş hattının sesi', spec: 'okcu', skill: 'baraj', unlock: 3, look: { skin: '#cf9c76', hair: '#45362a', beard: 2, hat: 'pickel' } },
  { id: 'gok', era: 1, name: 'Gök Süvari', epithet: 'Zırhlı kolun öncüsü', spec: 'atli', skill: 'hucum', unlock: 5, look: { skin: '#dcae88', hair: '#6b4a2c', beard: 0, hat: 'cap' } },
  { id: 'sistilkisi', era: 1, name: 'Sis Tilkisi', epithet: 'Haberi önce o alır', spec: 'kale', skill: 'istihbarat', unlock: 6, look: { skin: '#efc9a6', hair: '#a8a8a8', beard: 1, hat: 'bicorne' } },
  { id: 'demirduvar', era: 2, name: 'Demir Duvar', epithet: 'Paletlerin komutanı', spec: 'atli', skill: 'zirh', unlock: 0, look: { skin: '#d9a982', hair: '#2a2420', beard: 0, hat: 'beret' } },
  { id: 'gecesahini', era: 2, name: 'Gece Şahini', epithet: 'Rotorların sesi', spec: 'okcu', skill: 'vurkac', unlock: 3, look: { skin: '#b9875f', hair: '#16120f', beard: 1, hat: 'pilot' } },
  { id: 'sessizkurt', era: 2, name: 'Sessiz Kurt', epithet: 'Görünmeyen birlik', spec: 'kilic', skill: 'sizma', unlock: 5, look: { skin: '#e6bb95', hair: '#4a3626', beard: 2, hat: 'helmetm' } },
  { id: 'firtina', era: 2, name: 'Fırtına', epithet: 'Lojistiğin ustası', spec: 'kale', skill: 'lojistik', unlock: 6, look: { skin: '#d2a07a', hair: '#9a9a9a', beard: 1, hat: 'peaked' } }
];
var SKILLS = {
  kalkan:  { name: 'Kalkan Duvarı', desc: 'Birlik %25 daha az hasar alır.' },
  isabet:  { name: 'İsabetli Atış', desc: 'Okçu ise menzil +1; diğer birliklerde saldırı +%10.' },
  akinci:  { name: 'Akıncı', desc: 'Birlik her tur +1 hücre fazla hareket eder.' },
  siper:      { name: 'Siper', desc: 'Birlik o tur yürümediyse savunması +%35.' },
  baraj:      { name: 'Baraj Ateşi', desc: 'Hedefin yanındaki düşmanlar da hasarın %25’ini alır.' },
  hucum:      { name: 'Hücum', desc: 'Saldırmadan önce yürüdüğü her hücre saldırıya +%8 ekler (en çok +%24).' },
  istihbarat: { name: 'İstihbarat', desc: 'Sahadayken casus, suikast ve sabotaj şansın +%15; kendisine suikast yapılamaz.' },
  zirh:       { name: 'Çelik Zırh', desc: 'Uzaktan ateşten ve hava saldırısından yarı hasar alır.' },
  vurkac:     { name: 'Vur Kaç', desc: 'Saldırdıktan sonra 1 hücre çekilebilir.' },
  sizma:      { name: 'Sızma', desc: 'Kıskaç ve ikmalsizlik işlemez; saldırırken yarı karşılık alır.' },
  lojistik:   { name: 'Lojistik', desc: 'Yanındaki dost birlikler her tur +15 can kazanır; 2 hücre yakınında ikmal kesilmez.' },
  sifa:      { name: 'Şifa', desc: 'Birlik her tur, düşman toprağında bile, fazladan +25 can kazanır.', legend: 1 },
  bozkir:    { name: 'Bozkır Fırtınası', desc: '+1 hareket; düşman yok edince birlik 20 can kazanır.', legend: 1 },
  dahi:      { name: 'Dahi', desc: '2 hücre çevresindeki bütün dost birliklere saldırı +%15.', legend: 1 },
  feth:      { name: 'Fetih', desc: 'Şehir ve kaleye saldırırken surlar işlemez, saldırı +%20.', legend: 1 },
  derya:     { name: 'Derya Beyi', desc: 'Denizde +1 hareket ve saldırı +%30; çıkarma cezası yok.', legend: 1 },
  pusu:      { name: 'Pusu', desc: 'Saldırdığında düşman karşılık veremez.', legend: 1 },
  sarsilmaz: { name: 'Sarsılmaz', desc: 'Birliğin morali hiç düşmez, hep coşkuludur (+%10).', legend: 1 },
  korku:     { name: 'Korku', desc: 'Yanındaki düşman birliklerin morali düşer (−%15).', legend: 1 },
  islik:     { name: 'Islıklı Ok', desc: 'Vurduğu düşmana o tur öteki birliklerinin saldırısı +%20.', legend: 1 },
  seri:      { name: 'Seri Ateş', desc: 'Turda iki kez saldırır; ikinci saldırı yarı güçtedir.', legend: 1 },
  plevne:    { name: 'Plevne', desc: 'Kendi şehir ve kalesinde iki kat karşılık verir, her tur iki kez saldırır. İkincide düşmanı yok ederse bir kez daha saldırır.', legend: 1 },
  kusatma: { name: 'Kuşatma Ustası', desc: 'Şehir ve kalede savunma +%30; şehir ve kaleye saldırı +%25.' }
};
/* ---------- efsanevi generaller ----------
   Tarihin büyük komutanları. Bir başarıyla açılır (sürpriz ekranı), her çağda ve her haritada kullanılabilir.
   Rütbeleri en üst seviyededir ve her birinin kendine özgü bir yeteneği vardır. Yaralanınca 5 tur dinlenir. */
var LEGENDS = [
  { id: 'selahaddin', name: 'Selahaddin', epithet: 'Kudüs’ün fatihi, cömert hükümdar', role: 'yaya', skill: 'sifa',
    goal: { k: 'wins', n: 1 }, hint: 'İlk zaferini kazan',
    look: { skin: '#c99a6e', hair: '#1d1712', beard: 3, hat: 'sarik', legend: 1, robe: '#e9e2cf' } },
  { id: 'cengiz', name: 'Cengiz Han', epithet: 'Bozkırın fırtınası', role: 'atli', skill: 'bozkir',
    goal: { k: 'cavK', n: 25 }, hint: 'Atlılarınla 25 düşman birliği yok et',
    look: { skin: '#d6a576', hair: '#2a1d14', beard: 1, hat: 'kurk', legend: 1, robe: '#5b3b22' } },
  { id: 'napolyon', name: 'Napolyon', epithet: 'Savaş sanatının dahisi', role: 'menzil', skill: 'dahi',
    goal: { k: 'rngK', n: 25 }, hint: 'Uzaktan saldırıyla 25 düşman birliği yok et',
    look: { skin: '#efcaa6', hair: '#3a2a1e', beard: 0, hat: 'bicorne', legend: 1, robe: '#22324f' } },
  { id: 'fatih', name: 'Fatih Sultan Mehmet', epithet: 'Surları deviren genç sultan', role: 'yaya', skill: 'feth',
    goal: { k: 'forts', n: 6 }, hint: 'Toplam 6 kale ele geçir',
    look: { skin: '#e2b48c', hair: '#3b2a1e', beard: 2, hat: 'kavuk', legend: 1, robe: '#7a1f2b' } },
  { id: 'barbaros', name: 'Barbaros', epithet: 'Akdeniz’in hâkimi', role: 'deniz', skill: 'derya',
    goal: { k: 'navK', n: 12 }, hint: 'Denizde ya da çıkarmayla 12 düşman birliği yok et',
    look: { skin: '#dba67c', hair: '#a8331c', beard: 3, hat: 'sarik', legend: 1, robe: '#1f4d5a' } },
  { id: 'hannibal', name: 'Hannibal', epithet: 'Alpleri aşan stratejist', role: 'yaya', skill: 'pusu',
    goal: { k: 'pinK', n: 15 }, hint: 'Kıskaca alınmış 15 düşman birliğini yok et',
    look: { skin: '#b8835a', hair: '#1a1410', beard: 2, hat: 'tolga', legend: 1, robe: '#6b2a1a' } },
  { id: 'iskender', name: 'Büyük İskender', epithet: 'Hiç yenilmeyen kral', role: 'atli', skill: 'sarsilmaz',
    goal: { k: 'stars3', n: 1 }, hint: 'Bir seferi üç yıldızla kazan (Normal ya da Zor)',
    look: { skin: '#ecc39c', hair: '#b7863b', beard: 0, hat: 'mighfer', legend: 1, robe: '#5a2d6e' } },
  { id: 'timur', name: 'Timur', epithet: 'Adı bile korku salar', role: 'atli', skill: 'korku',
    goal: { k: 'hardW', n: 1 }, hint: 'Zor seviyede bir sefer kazan',
    look: { skin: '#cf9d72', hair: '#2b2018', beard: 3, hat: 'sarik', legend: 1, robe: '#2d4a2a' } },
  { id: 'mete', name: 'Mete Han', epithet: 'Oku ıslık çalan hakan', role: 'menzil', skill: 'islik',
    goal: { k: 'elims', n: 5 }, hint: 'Toplam 5 ülkeyi yık',
    look: { skin: '#d3a172', hair: '#17110d', beard: 1, hat: 'bork', legend: 1, robe: '#274a63' } },
  { id: 'osmanpasa', name: 'Gazi Osman Paşa', epithet: 'Plevne’nin kahramanı', role: 'kale', skill: 'plevne',
    goal: { k: 'holdK', n: 20 }, hint: 'Şehir ve kalelerinde 20 saldırıya dayan',
    look: { skin: '#e0b48e', hair: '#4a4038', beard: 3, hat: 'fes', legend: 1, robe: '#1d2740' } },
  { id: 'yavuz', name: 'Yavuz Sultan Selim', epithet: 'Çaldıran’da topları konuşturan padişah', role: 'menzil', skill: 'seri',
    goal: { k: 'caps', n: 5 }, hint: 'Toplam 5 başkent ele geçir',
    look: { skin: '#dcaa80', hair: '#1c1410', beard: 1, hat: 'selimi', legend: 1, robe: '#6a4312' } }
];
/* özel birlik (mancınık, makineli tüfek, İHA) menzilli eğitiminden ve menzilli uzmanı generalden yararlanır */
function roleOf(type) { return type === 'ozel' ? 'okcu' : type; }
var LEGEND_REST = 5, GEN_REST = 3, MAX_GENS = 5;
// rol → çağın birlik türü (uzmanlık)
var ROLE_TYPE = { yaya: ['kilic', 'kilic', 'kilic'], atli: ['atli', 'atli', 'atli'], menzil: ['okcu', 'okcu', 'okcu'], deniz: ['kadirga', 'kadirga', 'kadirga'], kale: ['kale', 'kale', 'kale'] };
var ENEMY_GENS = [
  { name: 'Kızıl Baron', spec: 'atli', look: { skin: '#e3b28a', hair: '#7a2e1a', beard: 2, hat: 'helm' } },
  { name: 'Yaşlı Kont', spec: 'kilic', look: { skin: '#ecc7a3', hair: '#cfcfcf', beard: 3, hat: 'crown' } },
  { name: 'Kara Şövalye', spec: 'kilic', look: { skin: '#c79a74', hair: '#1b1612', beard: 1, hat: 'helm' } },
  { name: 'Demir Dük', spec: 'atli', look: { skin: '#dcae88', hair: '#3e2b1f', beard: 0, hat: 'kalpak' } },
  { name: 'Gri Kurt', spec: 'okcu', look: { skin: '#cf9e78', hair: '#7a7a7a', beard: 2, hat: 'hood' } },
  { name: 'Aslan Yürek', spec: 'kilic', look: { skin: '#e8bd96', hair: '#b5732e', beard: 2, hat: 'helm' } }
];
var ENEMY_GENS_ERA = [null, [
  { name: 'Demir Mareşal', spec: 'kilic', look: { skin: '#e8c19c', hair: '#cfcfcf', beard: 1, hat: 'pickel' } },
  { name: 'Kara Albay', spec: 'okcu', look: { skin: '#d6a57c', hair: '#1f1813', beard: 1, hat: 'kepi' } },
  { name: 'Kızıl Hüsar', spec: 'atli', look: { skin: '#e3b28a', hair: '#7a2e1a', beard: 1, hat: 'kalpak' } },
  { name: 'Yaşlı Kurmay', spec: 'kilic', look: { skin: '#ecc7a3', hair: '#bdbdbd', beard: 2, hat: 'peaked' } },
  { name: 'Tilki Paşa', spec: 'okcu', look: { skin: '#c99872', hair: '#3b2a1e', beard: 2, hat: 'cap' } },
  { name: 'Çelik Dük', spec: 'atli', look: { skin: '#dcae88', hair: '#3e2b1f', beard: 0, hat: 'bicorne' } }
], [
  { name: 'Demir Yumruk', spec: 'atli', look: { skin: '#e3b28a', hair: '#3b2a1e', beard: 0, hat: 'beret', coat: '#3d4a33' } },
  { name: 'Sessiz Albay', spec: 'kilic', look: { skin: '#cf9e78', hair: '#1f1813', beard: 1, hat: 'helmetm', coat: '#4a5238' } },
  { name: 'Kartal Pilot', spec: 'okcu', look: { skin: '#e8bd96', hair: '#6b4a2c', beard: 0, hat: 'pilot', coat: '#3a4a5c' } },
  { name: 'Yaşlı General', spec: 'kilic', look: { skin: '#ecc7a3', hair: '#cfcfcf', beard: 1, hat: 'peaked', coat: '#3b4c3a' } },
  { name: 'Çöl Tilkisi', spec: 'atli', look: { skin: '#c99872', hair: '#2b2018', beard: 2, hat: 'beret', coat: '#6b5a3a' } },
  { name: 'Gölge', spec: 'okcu', look: { skin: '#d6a57c', hair: '#111', beard: 1, hat: 'cap', coat: '#2f3a2a' } }
]];
var RANK_XP = [0, 120, 320, 650, 1100];
function rankOf(xp) { var r = 1; for (var i = 1; i < RANK_XP.length; i++) if (xp >= RANK_XP[i]) r = i + 1; return r; }

/* sefer ayarları */
var DIFF_ECO = [0.88, 1, 1.15];          // zorluk: bot ekonomisi
var DIFF_MEDAL = [0.75, 1, 1.5];        // zorluk: madalya çarpanı
var ANNEX_STEP = 1.25;                  // her ilhak bir sonrakini %25 pahalı yapar
var ERA_LEVELS = [[
  { map: 0, par: 38, limit: 75, aiEco: 0.8, grace: 3,
    story: 'Yarımada altı sancağa bölünmüş. Kuzeyde dağlar, güneyde verimli ovalar. Tahtı, yarımadayı ilk birleştiren alır.' },
  { map: 1, par: 48, limit: 90, aiEco: 0.85, grace: 3,
    story: 'Zengin şehirler, karlı Alpler ve Akdeniz. Denizi tutan kıyıları, dağları tutan geçitleri tutar.' },
  { map: 2, par: 55, limit: 115, aiEco: 0.85, grace: 3,
    story: 'Doğu ile Batı’nın kavşağı. Sekiz sancak, iki deniz ve bir Boğaz. İstanbul’u tutan iki denizin geçidini tutar; ama her sancak aynı şansla başlar.' },
  { map: 6, par: 50, limit: 105, aiEco: 0.85, grace: 3,
    story: 'Adalar, fiyortlar ve soğuk denizler. Yedi sancağın çoğu denizle ayrılmış: donanmasız fetih olmaz. Yeşil oklar dar boğazlardan karadan geçişi gösterir.' },
  { map: 10, bonus: true, par: 32, limit: 85, aiEco: 1.05, grace: 3,
    story: 'Bonus sefer. Hazar’dan Çin Seddi’ne uçsuz bozkır: sekiz han, şah ve imparator. Deniz yok, mesafe çok; atlılar bozkırın efendisidir.' }
], [
  { map: 3, par: 45, limit: 100, aiEco: 0.85, grace: 3,
    story: 'Demiryolları, fabrikalar ve büyük ordular. Kanal’ın iki yakasında sekiz devlet. Ordun ikmal hattından kopmasın: şehirden ve kaleden 3 hücreden uzaklaşan birlik zayıflar ve iyileşmez.' },
  { map: 4, par: 55, limit: 115, aiEco: 0.85, grace: 3,
    story: 'Uçsuz bozkırlar, bataklıklar ve Karadeniz. Mesafeler uzun, ikmal her şey: şehirden şehre ilerle. Baltık’tan Kafkas eteklerine sekiz devlet.' },
  { map: 7, par: 60, limit: 120, aiEco: 0.85, grace: 3,
    story: 'Nil, çöl kıyıları ve Doğu Akdeniz. Şehirler kıyıda, aralarında uzun yollar var: ikmal hattını denizle ve şehirlerle kur. Yedi devlet, tek deniz.' },
  { map: 11, bonus: true, par: 50, limit: 110, aiEco: 1.0, grace: 3,
    story: 'Bonus sefer. 1904, Uzak Doğu: adalar, yarımada ve Mançurya ovaları. Altı güç Port Arthur ile denizin hâkimiyeti için çarpışıyor.' }
], [
  { map: 8, par: 50, limit: 110, aiEco: 0.85, grace: 3,
    story: 'Fiyortlar, ormanlar ve Baltık. Yedi devlet, dar boğazlar ve uzun kıyılar. Donanma ile hava gücü bu kuzey denizinde kilit.' },
  { map: 9, par: 65, limit: 135, aiEco: 0.85, grace: 3,
    story: 'Cebelitarık’tan Boğaz’a dokuz devlet ve tek deniz. Donanma, hava saldırısı ve çıkarma birlikte kullanılmalı. Yeşil oklar dar boğazdan karadan geçişi gösterir.' },
  { map: 5, par: 55, limit: 130, aiEco: 0.85, grace: 3,
    story: 'Lizbon’dan Anadolu’ya on devlet. Tanklar hızlı, roketler uzağa vurur. Her tur bir hava saldırın var: şehirlerinin 4 hücre çevresindeki bir düşmanı vur.' },
  { map: 12, bonus: true, par: 35, limit: 90, aiEco: 1.15, grace: 3,
    story: 'Bonus sefer. And Dağları’ndan Amazon’a dokuz ülke. Pasifik ile Atlantik birbirine bağlı değil: iki ayrı donanma gerekir. Orman tarafsız ve geniş.' }
]];
var LEVELS = ERA_LEVELS[0];
function levelsOf(e) { return ERA_LEVELS[e || 0] || []; }

function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function hexXY(q, r) { return { x: SQ3 * (q + 0.5 * (r & 1)), y: 1.5 * r }; }
function neighOff(q, r) { return (r & 1) ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]]; }
function cubeOf(q, r) { var x = q - (r - (r & 1)) / 2; return [x, -x - r, r]; }
function linkDist(a, b) { return a.link && a.link.indexOf(b.i) >= 0 ? 1 : hd(a, b); }   // geçit üzerinden mesafe 1
function hd(a, b) { var A = cubeOf(a.q, a.r), B = cubeOf(b.q, b.r); return Math.max(Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1]), Math.abs(A[2] - B[2])); }

/* ============================ Oyun ============================ */
/* başlangıç dengesi (tools/tune.js ile bulunur): harita adı -> ülke rengi -> basamak. 
   Her artı basamak: gelir +%12, 25 altın ve sınırda bir asker; eksi basamak: gelir −%8. Oyuncu yalnız altın ve askerleri alır, geliri değişmez. Ortada kalan ülkeler artı, köşedekiler eksi alır. */
var HANDI = {
  'İtalya ve Akdeniz': { yesil: 8, sari: 0.5, turuncu: -4, mavi: 2, siyah: 8, bordo: -4 },
  'Balkanlar ve Anadolu': { kirmizi: -2, mor: 5, turkuaz: -3, siyah: 6, bordo: 6, yesil: 2.5, sari: -3, kahve: -3 },
  'Akdeniz': { sari: 2, mavi: 3.5, yesil: -0.5, turkuaz: -1, kirmizi: -4, turuncu: 1, kahve: 8, mor: 7.5, siyah: -4 },
  'Avrupa': { mavi: 8, siyah: 5.5, buz: -2.5, sari: -4, yesil: 4, kirmizi: -4, turuncu: 4, bordo: 8, mor: 8, turkuaz: 5, kahve: 7.5 },
  'İber Yarımadası': { sari: 7, kirmizi: 4, kahve: 2, mavi: -2.5 },
  'Moğol Bozkırı': { kahve: 6.5, siyah: 2.5, kirmizi: 3.5, mavi: 4, yesil: 1, mor: 0.5, sari: -3.5, turuncu: 1.5 },
  'Batı Avrupa': { mavi: 2.5, buz: -4, turuncu: 7.5, kahve: 4.5, siyah: -1.5, sari: 8, yesil: -1.5 },
  'Doğu Cephesi ve Kafkasya': { buz: -2, siyah: 2, bordo: 3.5, yesil: 6, kirmizi: -4, mor: 6.5, turuncu: -3, kahve: 6.5 },
  'Uzak Doğu 1904': { kirmizi: -4, buz: 0.5, mavi: 3, sari: 7, yesil: 6.5, turuncu: -4 },
  'İskandinavya ve Baltık': { turkuaz: -2.5, sari: 4, buz: -4, kirmizi: 3, siyah: 1, turuncu: 5.5, yesil: 3.5 },
  'Güney Amerika': { sari: 2.5, mavi: 4.5, yesil: -1.5, mor: -2.5, kahve: 6, turkuaz: -1, buz: 6 }
};
function handi(M, id) { return (HANDI[M.name] && HANDI[M.name][id]) || 0; }
// gelir çarpanı; haritadaki ortalama 1 kalır, yani denge ayarı oyunu oyuncu için zorlaştırmaz
function handiEco(M, id) {
  var raw = function (f) { var h = handi(M, f); return 1 + (h > 0 ? 0.12 : 0.08) * h; };
  return raw(id) * M.factions.length / M.factions.reduce(function (a, f) { return a + raw(f); }, 0);
}
function newGame(o) {
  // o: { era, level, player (faction id), generals: [{id, xp}], seed }
  setEra(o.era || 0);
  var L = levelsOf(o.era)[o.level], M = MAPS[L.map], R = rng(o.seed || 7);
  var diff = o.diff == null ? 1 : o.diff;   // 0 kolay, 1 normal, 2 zor
  var G = { v: 2, era: o.era, level: o.level, mapIdx: L.map, turn: 1, cur: 0, over: 0, seed: (o.seed || 7) | 0, nextId: 1,
    diff: diff, noDip: o.noDip ? 1 : 0, par: L.par, limit: L.limit, grace: L.grace, navy: M.navy, cells: [], units: [], factions: [], log: [], stats: { kills: 0, lost: 0, cities: 0 } };
  var fidx = {};
  G.factions = M.factions.map(function (id, i) {
    fidx[id] = i;
    var me = id === o.player, up = me ? (o.upgrades || {}) : {};
    return { id: id, gold: 100 + 40 * (up.baslangic || 0) + (me && diff === 0 ? 40 : 0), food: 8, iron: 3, alive: true, isPlayer: me, generals: [], eco: me ? 1 + 0.1 * (up.hazine || 0) : L.aiEco * DIFF_ECO[diff] * handiEco(M, id), recruited: {}, upg: up };
  });
  M.cells.forEach(function (c, i) {
    var p = hexXY(c[0], c[1]);
    var cell = { i: i, q: c[0], r: c[1], x: p.x, y: p.y, t: c[2], nb: [] };
    if (c[2]) {
      cell.f = c[3] === 'n' ? -1 : fidx[c[3]]; cell.mt = c[4]; cell.lv = c[5]; cell.nm = c[6] || ''; cell.cap = c[7] || 0; if (c[8]) cell.strait = 1;
      cell.smith = 0; cell.port = 0; cell.o0 = cell.f;
      var rs = RES[M.name] && RES[M.name][cell.nm]; if (rs && cell.t === 3) cell.res = rs;
    } else { cell.f = -1; }
    G.cells.push(cell);
  });
  var byQR = {}; G.cells.forEach(function (c) { byQR[c.q + ',' + c.r] = c.i; });
  G.cells.forEach(function (c) {
    neighOff(c.q, c.r).forEach(function (d) { var j = byQR[(c.q + d[0]) + ',' + (c.r + d[1])]; if (j !== undefined) c.nb.push(j); });
  });
  // geçitler: kaba ızgarada açılan boğazın iki kıyısı; kara birlikleri karşıya geçebilir (yeşil çift ok)
  (M.links || []).forEach(function (l) {
    var a = byQR[l[0] + ',' + l[1]], b = byQR[l[2] + ',' + l[3]]; if (a === undefined || b === undefined) return;
    G.cells[a].nb.push(b); G.cells[b].nb.push(a);
    (G.cells[a].link = G.cells[a].link || []).push(b); (G.cells[b].link = G.cells[b].link || []).push(a);
  });
  G.cells.forEach(function (c) { if (c.t) c.coast = c.nb.some(function (j) { return G.cells[j].t === 0; }) ? 1 : 0; });
  // başlangıç binaları: başkentte demirci 1; denizli haritada kıyı başkentinde liman 1
  G.cells.forEach(function (c) {
    if (c.cap && c.f >= 0) { c.smith = 1; if (G.navy && c.coast) c.port = 1; }
  });
  // başlangıç birlikleri
  G.cells.forEach(function (c) {
    if (c.t === 3 && c.cap) { addUnit(G, c.f, 'kilic', c.i, 1); var n = freeNear(G, c, R); if (n >= 0) addUnit(G, c.f, 'okcu', n, 1); }
    else if (c.t === 3) addUnit(G, c.f, R() < 0.5 ? 'kilic' : 'okcu', c.i, 1);
    else if (c.t === 4) addUnit(G, c.f, c.f < 0 ? 'kilic' : 'okcu', c.i, 1);
  });
  // denge askerleri: komşu ülkelere en yakın boş kendi hücrelerine
  G.factions.forEach(function (f, fi) {
    var h = handi(M, f.id); if (h <= 0) return;
    f.gold += 25 * h;
    if (h >= 6) G.cells.forEach(function (c) { if (c.f === fi && c.t >= 3) c.lv = Math.min(c.t === 3 ? 5 : 4, c.lv + 1); }); // her yanı düşman olan ülke sağlam surlarla başlar
    var bases = G.cells.filter(function (c) { return c.f === fi && c.t >= 3; });
    for (var k = 0; k < Math.round(h); k++) {
      // ordu sınırında en az 3 kişilik yer kalsın ki ilk tur asker alınabilsin; kalanı altın olarak verilir
      if (armySize(G, fi) > armyCap(G, fi) - 4) { f.gold += 30; continue; }
      var spot = null;
      bases.forEach(function (b, bi) { b.nb.forEach(function (j) {
        var n = G.cells[j]; if (!n.t || n.f !== fi || unitAt(G, j)) return;
        var d = 9; G.cells.forEach(function (x) { if (x.t === 3 && x.f >= 0 && x.f !== fi) d = Math.min(d, hd(x, n)); });
        d += ((bi + k) % bases.length) * 0.4; if (!spot || d < spot.d) spot = { d: d, i: j };
      }); });
      if (spot) addUnit(G, fi, k % 2 ? 'okcu' : 'kilic', spot.i, 1);
    }
  });
  // generaller
  var pi = -1;
  G.factions.forEach(function (f, fi) {
    if (f.isPlayer) {
      pi = fi;
      (o.generals || []).slice(0, MAX_GENS).forEach(function (g) {
        var L = LEGENDS.filter(function (x) { return x.id === g.id; })[0];
        if (L) f.generals.push({ id: L.id, name: L.name, spec: ROLE_TYPE[L.role][o.era || 0], skill: L.skill, xp: RANK_XP[RANK_XP.length - 1], rank: RANK_XP.length, unit: 0, rest: 0, look: L.look, gained: 0, legend: 1 });
        else f.generals.push({ id: g.id, name: g.name, spec: g.spec, skill: g.skill, xp: g.xp || 0, rank: rankOf(g.xp || 0), unit: 0, rest: 0, look: g.look, gained: 0 });
      });
    } else {
      var EG = ENEMY_GENS_ERA[G.era] || ENEMY_GENS, eg = EG[(fi + G.seed) % EG.length];
      var rank = Math.max(1, Math.min(RANK_XP.length, 1 + o.level + (R() < 0.4 ? 1 : 0) + diff - 1));
      f.generals.push({ id: 'ai' + fi, name: eg.name, spec: eg.spec, skill: null, xp: RANK_XP[rank - 1], rank: rank, unit: 0, rest: 0, look: eg.look, gained: 0 });
    }
  });
  G.player = pi;
  G.ally = G.factions.map(function () { return G.factions.map(function () { return 0; }); });
  G.distrust = G.factions.map(function () { return 0; });
  // yapay zekâ generalleri başkentteki birliğe
  G.factions.forEach(function (f, fi) {
    if (f.isPlayer) return;
    var u = G.units.filter(function (u) { return u.f === fi; }).sort(function (a, b) { return (G.cells[b.c].cap) - (G.cells[a.c].cap); })[0];
    if (u) { f.generals[0].unit = u.id; u.gen = f.generals[0].id; }
  });
  G.cur = pi >= 0 ? pi : 0;
  startTurn(G, G.cur, true);
  return G;
}
function freeNear(G, c, R) {
  var opts = c.nb.filter(function (j) { var n = G.cells[j]; return n.t && n.f === c.f && !unitAt(G, j); });
  return opts.length ? opts[Math.floor(R() * opts.length)] : -1;
}
function addUnit(G, f, type, ci, lvl) {
  var u = { id: G.nextId++, f: f, type: type, c: ci, hp: 100, lvl: lvl || 1, mp: 0, acted: true, kills: 0, gen: 0, emb: 0 };
  G.units.push(u); return u;
}
function unitAt(G, ci) { for (var i = 0; i < G.units.length; i++) if (G.units[i].c === ci) return G.units[i]; return null; }
function unitById(G, id) { for (var i = 0; i < G.units.length; i++) if (G.units[i].id === id) return G.units[i]; return null; }
function genOf(G, u) { if (!u || !u.gen || u.f < 0) return null; var gs = G.factions[u.f].generals; for (var i = 0; i < gs.length; i++) if (gs[i].id === u.gen) return gs[i]; return null; }
/* bu yetenekteki general şu an bir birliğin başında mı? */
function fieldSkill(G, fi, k) { return fi >= 0 && G.factions[fi].generals.some(function (g) { return g.unit && g.skill === k; }); }
var CHARGE = 0.08, CHARGE_MAX = 3, SPLASH = 0.25, SPY_SKILL = 0.15;
function splashOf(G, a, d) {
  var g = genOf(G, a); if (!g || g.skill !== 'baraj') return [];
  return G.cells[d.c].nb.map(function (j) { return unitAt(G, j); }).filter(function (e) { return e && e.id !== d.id && foe(G, e.f, a.f); });
}
function isNaval(u) { return UT[u.type].naval; }
function unitMv(G, u) {
  if (u.emb) { var ge = genOf(G, u); return TRANSPORT.mv + (ge && ge.skill === 'derya' ? 1 : 0); }
  var g = genOf(G, u); return UT[u.type].mv + (g && (g.skill === 'akinci' || g.skill === 'bozkir' || (g.skill === 'derya' && isNaval(u))) ? 1 : 0);
}
function portBonus(G, u) { return 0; }
function unitRange(G, u) {
  var g = genOf(G, u); var r = UT[u.type].rng;
  if (r > 1 && g && g.skill === 'isabet') r++;
  return r;
}

/* ---------- değerli şehirler: ticaret merkezi (t), altın madeni (a), demir madeni (d); harita adına göre sabit ----------
   Başkentlerde yok; çoğu sınırlarda ve tarafsız yerlerde. Bolu her haritada altın madeni (sahibinin isteği). */
var RES = {
  'İber Yarımadası': { Barselona: 't', Sevilla: 't', Porto: 't', Palma: 't', Badajoz: 'a', Oviedo: 'd', Pamplona: 'd' },
  'İtalya ve Akdeniz': { Venedik: 't', Cenova: 't', Ragusa: 't', Palermo: 't', Sassari: 'a', Graz: 'd', Grenoble: 'd' },
  'Balkanlar ve Anadolu': { Selanik: 't', Ragusa: 't', 'İzmir': 't', Kalas: 't', Kandiye: 't', 'Draç': 't', Bolu: 'a', 'Üsküp': 'a', Mora: 'a', Sofya: 'd' },
  'Batı Avrupa': { Amsterdam: 't', Hamburg: 't', Bordeaux: 't', Bristol: 't', Venedik: 't', 'Zürih': 't', Dresden: 'a', Salzburg: 'a', 'Nürnberg': 'd', Limoges: 'd' },
  'Doğu Cephesi ve Kafkasya': { Danzig: 't', Trabzon: 't', 'Köstence': 't', Minsk: 't', 'Çaritsin': 't', Kolojvar: 'a', Sofya: 'a', Yekaterinoslav: 'd', Voronej: 'd' },
  'Avrupa': { Amsterdam: 't', Hamburg: 't', Marsilya: 't', Barselona: 't', Venedik: 't', Selanik: 't', 'Gdańsk': 't', 'İzmir': 't', Kluj: 'a', Bolu: 'a', Glasgow: 'd', Graz: 'd', Saraybosna: 'd' },
  'Britanya ve Kuzey Denizleri': { Gent: 't', Hamburg: 't', Norwich: 't', Glasgow: 't', Waterford: 't', Ribe: 't', Oslo: 'a', Cardiff: 'd' },
  'Kuzey Afrika ve Doğu Akdeniz': { 'İskenderiye': 't', Halep: 't', Sfaks: 't', Bingazi: 't', 'İzmir': 't', Kandiye: 't', Bari: 't', 'Lefkoşa': 'a', Bolu: 'a', Kayseri: 'd' },
  'İskandinavya ve Baltık': { Bergen: 't', 'Gdańsk': 't', Hamburg: 't', Tallinn: 't', Aarhus: 't', Turku: 't', 'Örebro': 'd', Trondheim: 'a' },
  'Akdeniz': { 'Port Said': 't', Venedik: 't', Barselona: 't', Bordeaux: 't', 'İzmir': 't', Selanik: 't', Sfaks: 't', 'Marakeş': 't', Konstantin: 'd', Saraybosna: 'd', Sofya: 'a', Bolu: 'a' },
  'Moğol Bozkırı': { Buhara: 't', 'Kaşgar': 't', Turfan: 't', Ganzhou: 't', Belh: 't', Kaifeng: 't', Saray: 't', Ulanbatur: 'a', Hotan: 'a', Taiyuan: 'd' },
  'Uzak Doğu 1904': { Qingdao: 't', Busan: 't', Osaka: 't', Harbin: 't', Hangzhou: 't', 'Blagoveşçensk': 'a', Pyongyang: 'd' },
  'Güney Amerika': { Rosario: 't', Guayaquil: 't', Barranquilla: 't', Recife: 't', 'Asunción': 't', Manaus: 't', 'Belo Horizonte': 'a', Cochabamba: 'a', Georgetown: 'a', Antofagasta: 'd', Maracaibo: 'd' }
};
/* halk yapıları: gelir ve memnuniyet (isyan ihtimali her biriyle yarıya iner) */
var CIVIC = { temple: { g: 60, i: 0, gold: 3 }, hall: { g: 90, i: 4, gold: 5 } };
function civicGold(c) { return (c.temple ? CIVIC.temple.gold : 0) + (c.hall ? CIVIC.hall.gold : 0); }
var RES_GOLD = { t: 8, a: 12, d: 0 }, RES_IRON = { t: 0, a: 0, d: 3 };
/* eski kayıtlarda değerli şehir bilgisi yoksa harita adından tamamla (güncellemeden önce başlamış seferler) */
function patchSave(G) {
  var M = MAPS[G.mapIdx], R = M && RES[M.name];
  G.cells.forEach(function (c) {
    if (c.t === 3 && R && R[c.nm] && !c.res) c.res = R[c.nm];
    if (c.o0 === undefined) c.o0 = c.f;
  });
}
function resGold(c) { return c.res ? RES_GOLD[c.res] + (c.res === 't' && c.port ? 4 : 0) : 0; }

/* ---------- ekonomi ---------- */
function income(G, fi) {
  var g = 0, food = 0, iron = 0, up = 0;
  G.cells.forEach(function (c) {
    if (c.f !== fi || !c.t) return;
    if (c.t === 3) {
      if (c.fresh) { g += (CITY_INCOME[c.lv] + c.port * 2 + resGold(c) + civicGold(c)) / 10; return; }
      g += CITY_INCOME[c.lv] + resGold(c) + civicGold(c); food += 1; iron += c.smith + (c.res ? RES_IRON[c.res] : 0); g += c.port * 2;
    }
    if (c.t === 2) food += FARM_FOOD[c.lv] + upg(G, fi, 'tarim');
  });
  G.units.forEach(function (u) { if (u.f === fi && !UT[u.type].tower) up += 1; });
  var e = G.factions[fi].eco;
  return { g: Math.round(g * e), food: food, iron: iron, up: up };
}
function startTurn(G, fi, first) {
  var f = G.factions[fi];
  f.recruited = {}; f.trades = 0; f.towerBuilt = 0;
  if (!first) {
    var inc = income(G, fi);
    f.gold += inc.g; f.iron += inc.iron; f.food += inc.food - inc.up;
    G.cells.forEach(function (c) { if (c.f === fi && c.fresh) c.fresh = 0; });
    revolts(G, fi);
    if (f.food < 0) {
      f.food = 0;
      G.units.forEach(function (u) { if (u.f === fi) u.hp = Math.max(1, u.hp - 8); });
      G.log.push({ t: 'starve', f: fi });
    }
  }
  G.units.forEach(function (u) {
    if (u.f !== fi) return;
    var c = G.cells[u.c];
    if (u.build && !first) {
      u.build--;
      if (!u.build) G.log.push({ t: 'tower', u: u.id, c: u.c, f: fi });
    } else if (!first && !u.emb && c.f === fi && supplied(G, u)) {
      var heal = c.t === 3 ? 15 + 3 * c.lv : c.t === 4 ? 18 : 6;
      if (genOf(G, u)) heal += 10;
      u.hp = Math.min(100, u.hp + heal);
    }
    // şifa her yerde işler ve normal iyileşmenin üstüne eklenir
    if (!first && genOf(G, u) && genOf(G, u).skill === 'sifa') u.hp = Math.min(100, u.hp + 25);
    u.mp = u.pin ? 0 : unitMv(G, u); u.pin = 0; u.acted = !!UT[u.type].tower && !UT[u.type].tAtk; u.moved = false; u.chase = 0; u.run = 0; u.vol = 0;
  });
  if (!first) G.units.forEach(function (u) {
    var g = u.f === fi && genOf(G, u); if (!g || g.skill !== 'lojistik') return;
    G.cells[u.c].nb.forEach(function (j) { var o = unitAt(G, j); if (o && o.f === fi && !UT[o.type].tower) o.hp = Math.min(100, o.hp + 15); });
  });
  f.generals.forEach(function (g) { if (g.rest && g.rest <= G.turn) g.rest = 0; });
}
/* fetih filmi: her tur yalnız el değiştiren hücreler yazılır (kayıt küçük kalsın) */
function recordHist(G) {
  var own = G.cells.map(function (c) { return c.t ? c.f : -2; }), H = G.hist;
  if (!H) { G.hist = { t0: G.turn, start: own, now: own.slice(), d: [] }; return; }
  var ch = [];
  own.forEach(function (f, i) { if (f !== H.now[i]) { ch.push(i, f); H.now[i] = f; } });
  if (ch.length) H.d.push([G.turn, ch]);
}
function endTurn(G) {
  if (!G.hist) recordHist(G);
  // sıradaki yaşayan ülke
  var n = G.factions.length, i = G.cur;
  for (var k = 0; k < n; k++) {
    i = (i + 1) % n;
    if (i === (G.player >= 0 ? G.player : 0)) G.turn++;
    if (G.factions[i].alive) break;
  }
  G.cur = i;
  if (i === (G.player >= 0 ? G.player : 0)) recordHist(G);
  if (i === (G.player >= 0 ? G.player : 0) && G.ally) {
    for (var a = 0; a < G.factions.length; a++) for (var b = a + 1; b < G.factions.length; b++)
      if (G.ally[a][b] && G.ally[a][b] === G.turn - 1) G.log.push({ t: 'allyEnd', a: a, b: b });
  }
  if (G.player >= 0 && G.turn > G.limit && !G.over && !G.endless) { G.over = -2; return; }
  startTurn(G, i);
}

/* ---------- hareket ---------- */
function enemyAdj(G, ci, fi) {
  var c = G.cells[ci];
  for (var k = 0; k < c.nb.length; k++) { var u = unitAt(G, c.nb[k]); if (u && foe(G, u.f, fi)) return true; }
  return false;
}
/* ulaşılabilir hücreler: {ci: {cost, prev}} */
function reach(G, u) { // pass: içinden geçilir, durulamaz
  var res = {}, start = u.c, fi = u.f, naval = isNaval(u);
  res[start] = { cost: 0, prev: -1, emb: u.emb };
  if (u.mp <= 0) return res;
  var q = [start];
  while (q.length) {
    q.sort(function (a, b) { return res[a].cost - res[b].cost; });
    var ci = q.shift(), cur = res[ci], c = G.cells[ci];
    if (cur.stop) continue;
    for (var k = 0; k < c.nb.length; k++) {
      var j = c.nb[k], n = G.cells[j];
      var other = unitAt(G, j), pass = false;
      if (other && other.id !== u.id) {
        if (foe(G, other.f, fi) && !(UT[u.type].fly && !cur.emb)) continue;
        pass = true; // kendi ve müttefik birliğinin içinden geçilebilir ama orada durulamaz
      }
      var cost, emb = cur.emb, stop = false;
      if (UT[u.type].fly && !cur.emb) {
        // uçar: her arazi 1; denizin ve başkasının şehrinin üstünde duramaz
        cost = 1; if (n.t === 0 || ((n.t === 3 || n.t === 4) && n.f !== fi)) pass = true;
      } else if (naval) {
        if (n.t === 0) cost = 1;
        else if (n.t === 3 && n.f === fi && n.port) { cost = 1; stop = n.strait ? false : true; }
        else if (n.strait) { cost = 1; pass = true; }   // boğaz: her gemi şehrin yanından geçer, orada duramaz
        else continue;
      } else if (!cur.emb) {
        if (n.t === 0) {
          // denize sadece limanlı kendi şehrinden binilir
          if (!(c.t === 3 && c.f === fi && c.port) || !G.navy || pass) continue;
          cost = u.mp; emb = 1; stop = true;
          if (ci !== start) continue; // binmek bütün hareketi kullanır ve turun başında olur
        } else {
          cost = n.mt ? 2 : 1;
          if (n.mt && cur.cost + cost > u.mp && cur.cost < u.mp) cost = u.mp - cur.cost; // dağa girmek hareketi bitirir
          if (enemyAdj(G, j, fi) && !UT[u.type].pursue) stop = true;
        }
      } else {
        // gemideyken
        if (n.t === 0) cost = 1;
        else if (n.strait && (n.f === fi || isAlly(G, n.f, fi))) { cost = 1; pass = true; }   // kendi boğazından nakliye geçer
        else { cost = 99; emb = 0; stop = true; if (other) continue; } // karaya çıkış
      }
      var nc = cur.cost + (cost === 99 ? 0 : cost);
      if (cost !== 99 && nc > u.mp) continue;
      if (cost === 99 && cur.cost >= u.mp && ci !== start) { /* hareket kalmadıysa yine de inebilir */ }
      if (pass && stop) continue;
      if (!res[j] || res[j].cost > nc) { res[j] = { cost: cost === 99 ? 999 : nc, prev: ci, emb: emb, stop: stop, pass: pass }; if (!stop) q.push(j); }
    }
  }
  return res;
}
function pathTo(res, ci) { var p = [ci]; while (res[p[0]].prev >= 0) p.unshift(res[p[0]].prev); return p; }

function moveUnit(G, u, ci) {
  var res = reach(G, u);
  if (!res[ci] || res[ci].pass || ci === u.c || unitAt(G, ci)) return null;
  var path = pathTo(res, ci), from = u.c;
  var r = res[ci];
  // yol üzerindeki ele geçirmeler
  for (var k = 1; k < path.length; k++) {
    var c = G.cells[path[k]];
    if (!c.t || c.f === u.f || isNaval(u) || UT[u.type].fly || res[path[k]].emb || res[path[k]].pass) continue;
    if (isAlly(G, u.f, c.f)) {
      // müttefik toprağından geçilir; yalnız boş şehrine/kalesine girmek ihanettir
      if (k === path.length - 1 && (c.t === 3 || c.t === 4)) { breakAlly(G, u.f, c.f); capture(G, c, u.f); }
      continue;
    }
    capture(G, c, u.f);
  }
  u.c = ci;
  u.emb = r.emb ? 1 : 0;
  u.mp = r.cost >= 999 || r.stop ? 0 : Math.max(0, u.mp - r.cost);
  if (r.emb && !res[from].emb) u.mp = 0;
  u.moved = true; u.run = (u.run || 0) + path.length - 1;
  G.log.push({ t: 'move', u: u.id, path: path, f: u.f, emb: u.emb });
  return path;
}
function capture(G, c, fi) {
  var from = c.f;
  if (from === fi) return;
  c.f = fi;
  // geliştirmeler korunur; yeni alınan şehir ilk turda gelirin yalnız 1/10'unu verir
  if (c.t === 3) { c.fresh = 1; c.capT = G.turn; }
  if (fi === G.player && c.t === 3) G.stats.cities++;
  if (fi === G.player && c.cap && from !== fi) G.stats.caps = (G.stats.caps || 0) + 1;
  if (fi === G.player && c.t === 4 && from !== fi) G.stats.forts = (G.stats.forts || 0) + 1;
  if (from >= 0 && c.t === 3) { G.recentLoss = G.recentLoss || []; G.recentLoss[from] = G.turn; }
  G.nc = null;
  G.log.push({ t: 'capture', c: c.i, from: from, to: fi });
  checkElim(G, from, fi);
  checkWin(G);
}
var WIN_SHARE = 0.6; // şehirlerin %60'ı ya da bütün rakiplerin yıkılması
function cityShare(G, fi) {
  var all = 0, mine = 0;
  G.cells.forEach(function (c) { if (c.t === 3) { all++; if (c.f === fi) mine++; } });
  return { all: all, mine: mine, need: Math.ceil(all * WIN_SHARE) };
}
function checkWin(G) {
  if (G.over || G.player < 0 || G.endless) return; // fetih modunda %60 yetmez, herkes yıkılmalı
  var s = cityShare(G, G.player);
  if (s.mine >= s.need) G.over = 1;
}
/* yıkılan devletin kalan toprakları (kale, arazi, çiftlik) son şehrini alana geçer */
function checkElim(G, fi, by) {
  if (fi < 0) return;
  var f = G.factions[fi];
  if (!f.alive) return;
  var has = G.cells.some(function (c) { return c.t === 3 && c.f === fi; });
  if (has) return;
  f.alive = false;
  G.units = G.units.filter(function (u) { return u.f !== fi; });
  var heir = (by !== undefined && by >= 0 && by !== fi && G.factions[by].alive) ? by : -1;
  G.cells.forEach(function (c) {
    if (c.f !== fi) return;
    c.f = heir;
    if (heir >= 0 && heir === G.player && c.t === 4) G.stats.forts = (G.stats.forts || 0) + 1;
  });
  if (heir >= 0 && heir === G.player) G.stats.elims = (G.stats.elims || 0) + 1;
  G.log.push({ t: 'elim', f: fi, by: heir });
  if (fi === G.player) G.over = -1;
  else if (G.player >= 0 && G.factions.every(function (x, i) { return i === G.player || !x.alive; })) G.over = 1;
}


/* ---------- casusluk, isyan, suikast ----------
   İsyan: içinde birlik olmayan şehir her tur küçük bir şansla ayaklanır. Sonradan alınmış şehirde şans yüksek,
   baştan beri senin olan şehir yalnız açlıkta ya da düşman casusu kışkırtınca ayaklanır. Casusun kışkırttığı şehirde şans büyür. Ülkenin son şehri ayaklanmaz.
   Ayaklanan şehir asıl sahibine döner (yaşıyorsa), yoksa bağımsız olur.
   Casus (turda bir): görev baştan seçilir, gelir çal ya da kışkırt. Başarılı casus 3 tur o şehirde kalır, oraya saldırana +%15.
   Suikastçı (turda bir): yalnız generale. Ülkenin içlerindeki ve korunan generale zor, sınırdakine kolay.
   Yakalanan casus ya da suikastçı: o ülke birkaç tur seninle konuşmaz. */
var SPY_COST = 30, ASSN_COST = 50, SPY_TURNS = 3, SPY_ATK = 1.15, ANGER_TURNS = 5;
function angry(G, a, b) { var t = G.anger && G.anger[a + ':' + b]; return t && t >= G.turn ? t - G.turn + 1 : 0; }
function covertLv(G, fi, id) { return fi >= 0 && !G.factions[fi].isPlayer ? 1 : upg(G, fi, id); }
function origOf(c) { return c.o0 === undefined ? c.f : c.o0; }
function incited(G, c) { return c.inc && c.inc.until >= G.turn && c.inc.f !== c.f ? c.inc : null; }
function revoltChance(G, c) {
  if (c.t !== 3 || c.f < 0 || unitAt(G, c.i)) return 0;
  var n = 0; G.cells.forEach(function (x) { if (x.t === 3 && x.f === c.f) n++; });
  if (n < 2) return 0;
  // sonradan alınmış şehirde ihtimal %6'dan başlar, her tur azalır; ~10 turda yerleşik şehir gibi %1'e iner
  var own = origOf(c) === c.f, held = c.capT === undefined ? 10 : G.turn - c.capT;
  var p = own ? 0 : Math.max(0.01, 0.06 - 0.005 * held);
  if (G.factions[c.f].food <= 0) p += 0.04;
  if (incited(G, c)) p += own ? 0.15 : 0.30;
  if (c.temple) p *= 0.5;
  if (c.hall) p *= 0.5;
  return p;
}
function revolts(G, fi) {
  G.cells.forEach(function (c) {
    if (c.f !== fi || c.t !== 3) return;
    var p = revoltChance(G, c);
    if (p && Math.random() < p) {
      var o = origOf(c), to = o >= 0 && o !== fi && G.factions[o].alive ? o : -1;
      var why = incited(G, c) ? 'spy' : G.factions[fi].food <= 0 ? 'food' : '';
      c.inc = null; c.spy = null;
      G.log.push({ t: 'revolt', c: c.i, from: fi, to: to, why: why });
      capture(G, c, to);
    }
  });
}
/* çalınan altın: şehrin 4 turluk geliri, en az 45; casus ücretinden (30) her zaman fazla, sahibinin hazinesiyle sınırlı */
function spyGain(G, c) { return Math.max(45, Math.round((CITY_INCOME[c.lv] + c.port * 2 + resGold(c)) * G.factions[c.f].eco * 4)); }
function spyInfo(G, fi, ci, m) {
  var c = G.cells[ci], f = G.factions[fi], r = { ok: false, cost: SPY_COST, chance: 0, gain: 0 };
  if (!c || c.t !== 3 || c.f < 0 || c.f === fi) { r.why = 'Casus yalnız düşman şehrine'; return r; }
  r.gain = m === 'steal' ? Math.min(spyGain(G, c), G.factions[c.f].gold) : 0;
  var ch = 0.55 + 0.08 * covertLv(G, fi, 'casus') - (unitAt(G, ci) ? 0.10 : 0) + (origOf(c) !== c.f ? 0.05 : 0) + (fieldSkill(G, fi, 'istihbarat') ? SPY_SKILL : 0);
  r.chance = Math.max(0.1, Math.min(0.9, ch));
  if (isAlly(G, fi, c.f)) r.why = 'Müttefike casus gönderilmez';
  else if (G.spyUsed && G.spyUsed[fi] === G.turn) r.why = 'Bu tur casus gönderdin';
  else if (f.gold < SPY_COST) r.why = 'Yetersiz altın';
  else if (m === 'steal' && r.gain <= SPY_COST) r.why = 'Hazinesinde çalmaya değer altın yok';
  else r.ok = true;
  return r;
}
function sendSpy(G, fi, ci, m, R) {
  var r = spyInfo(G, fi, ci, m); if (!r.ok) return false;
  var c = G.cells[ci], f = G.factions[fi], to = c.f;
  f.gold -= SPY_COST; G.spyUsed = G.spyUsed || {}; G.spyUsed[fi] = G.turn;
  var ok = (R || Math.random)() < r.chance, amt = 0;
  if (ok) {
    if (m === 'steal') { amt = r.gain; G.factions[to].gold -= amt; f.gold += amt; }
    else c.inc = { f: fi, until: G.turn + SPY_TURNS };
    c.spy = { f: fi, until: G.turn + SPY_TURNS };
  } else caught(G, to, fi);
  G.log.push({ t: 'spy', f: fi, to: to, c: ci, m: m, ok: ok, amt: amt });
  return true;
}
function caught(G, by, fi) { G.anger = G.anger || {}; G.anger[by + ':' + fi] = G.turn + Math.max(2, ANGER_TURNS - upg(G, fi, 'diplomat')); }
/* generalin ülke içindeki derinliği: sınıra kaç adım */
function depthOf(G, c, f) {
  var seen = {}, q = [c.i], d = 0; seen[c.i] = 1;
  while (q.length && d < 8) {
    d++; var nq = [];
    for (var k = 0; k < q.length; k++) {
      var nb = G.cells[q[k]].nb;
      for (var j = 0; j < nb.length; j++) { var x = G.cells[nb[j]]; if (seen[x.i]) continue; seen[x.i] = 1; if (x.f !== f) return d; nq.push(x.i); }
    }
    q = nq;
  }
  return d;
}
function assnInfo(G, fi, uid) {
  var u = G.units.filter(function (x) { return x.id === uid; })[0], r = { ok: false, cost: ASSN_COST, chance: 0 };
  var g = u && genOf(G, u);
  if (!g || u.f === fi) { r.why = 'Suikastçı yalnız düşman generaline'; return r; }
  var ch = 0.40 + 0.08 * covertLv(G, fi, 'suikast') - 0.07 * (depthOf(G, G.cells[u.c], u.f) - 1) - (g.legend ? 0.10 : 0) + (fieldSkill(G, fi, 'istihbarat') ? SPY_SKILL : 0);
  var c = G.cells[u.c], ring = {}; ring[c.i] = 1;
  c.nb.forEach(function (j) { ring[j] = 1; G.cells[j].nb.forEach(function (k) { ring[k] = 1; }); });
  G.units.forEach(function (x) {
    if (x.id === u.id || !ring[x.c]) return;
    if (x.f === u.f || isAlly(G, x.f, u.f)) ch -= 0.04; else if (x.f === fi) ch += 0.04;
  });
  r.chance = Math.max(0.05, Math.min(0.85, ch));
  if (g.skill === 'istihbarat') { r.chance = 0; r.why = g.name + ' suikastı önceden haber alır'; }
  else if (isAlly(G, fi, u.f)) r.why = 'Müttefike suikast olmaz';
  else if (G.assnUsed && G.assnUsed[fi] === G.turn) r.why = 'Bu tur suikastçı gönderdin';
  else if (G.factions[fi].gold < ASSN_COST) r.why = 'Yetersiz altın';
  else r.ok = true;
  return r;
}
function assassinate(G, fi, uid, R) {
  var r = assnInfo(G, fi, uid); if (!r.ok) return false;
  var u = G.units.filter(function (x) { return x.id === uid; })[0], g = genOf(G, u);
  G.factions[fi].gold -= ASSN_COST; G.assnUsed = G.assnUsed || {}; G.assnUsed[fi] = G.turn;
  var ok = (R || Math.random)() < r.chance;
  if (ok) { u.gen = null; g.unit = 0; g.rest = G.turn + (g.legend ? LEGEND_REST : GEN_REST); G.log.push({ t: 'wounded', f: u.f, gen: g.id, c: u.c }); }
  else caught(G, u.f, fi);
  G.log.push({ t: 'assn', f: fi, to: u.f, c: u.c, ok: ok, gen: g.id });
  return true;
}
/* sabotaj: suikastçı düşman şehrinde şehir seviyesini, demirciyi ya da limanı patlatır (turda bir, suikastla ortak) */
function sabInfo(G, fi, ci, what) {
  var c = G.cells[ci], r = { ok: false, cost: ASSN_COST, chance: 0 };
  if (!c || c.t !== 3 || c.f < 0 || c.f === fi) { r.why = 'Sabotaj yalnız düşman şehrine'; return r; }
  var lv = what === 'city' ? c.lv - 1 : what === 'smith' ? c.smith : c.port;
  var ch = 0.45 + 0.08 * covertLv(G, fi, 'suikast') - (unitAt(G, ci) ? 0.10 : 0) - 0.05 * (depthOf(G, c, c.f) - 1) - (c.cap ? 0.10 : 0) + (fieldSkill(G, fi, 'istihbarat') ? SPY_SKILL : 0);
  r.chance = Math.max(0.05, Math.min(0.85, ch));
  if (isAlly(G, fi, c.f)) r.why = 'Müttefike sabotaj olmaz';
  else if (lv <= 0) r.why = what === 'city' ? 'Şehir daha fazla düşmez' : what === 'smith' ? 'Demirci yok' : 'Liman yok';
  else if (G.assnUsed && G.assnUsed[fi] === G.turn) r.why = 'Bu tur suikastçı gönderdin';
  else if (G.factions[fi].gold < ASSN_COST) r.why = 'Yetersiz altın';
  else r.ok = true;
  return r;
}
function sabotage(G, fi, ci, what, R) {
  var r = sabInfo(G, fi, ci, what); if (!r.ok) return false;
  var c = G.cells[ci], to = c.f;
  G.factions[fi].gold -= ASSN_COST; G.assnUsed = G.assnUsed || {}; G.assnUsed[fi] = G.turn;
  var ok = (R || Math.random)() < r.chance;
  if (ok) {
    if (what === 'city') { c.lv--; c.smith = Math.min(c.smith, Math.max(0, c.lv - 1)); }
    else if (what === 'smith') c.smith--;
    else c.port--;
  } else caught(G, to, fi);
  G.log.push({ t: 'sab', f: fi, to: to, c: ci, w: what, ok: ok });
  return true;
}
/* bot: ara sıra kendi kaybettiği ya da boş bırakılmış düşman şehrini kışkırtır, zengin şehirden çalar, sınırdaki generale suikast dener */
function aiCovert(G, fi, R) {
  var f = G.factions[fi], did = false;
  if (f.gold > 110 && R() < 0.3) {
    var best = null, bs = 0;
    G.cells.forEach(function (c) {
      if (c.t !== 3 || c.f < 0 || c.f === fi || isAlly(G, fi, c.f)) return;
      var inc = !unitAt(G, c.i) && !incited(G, c) ? (origOf(c) === fi ? 3 : origOf(c) !== c.f ? 2 : 1) : 0;
      var st = CITY_INCOME[c.lv] / 15;
      if (inc > bs) { bs = inc; best = { c: c.i, m: 'incite' }; }
      if (st > bs) { bs = st; best = { c: c.i, m: 'steal' }; }
    });
    if (best && sendSpy(G, fi, best.c, best.m, R)) did = true;
  }
  if (f.gold > 150 && R() < 0.15) {
    var bu = null, bc = 0.35;
    G.units.forEach(function (u) { if (u.f >= 0 && u.f !== fi && u.gen) { var a = assnInfo(G, fi, u.id); if (a.ok && a.chance > bc) { bc = a.chance; bu = u.id; } } });
    if (bu && assassinate(G, fi, bu, R)) did = true;
    else {
      var bc2 = null, bl = 3;
      G.cells.forEach(function (c) { if (c.t === 3 && c.f >= 0 && c.f !== fi && !isAlly(G, fi, c.f) && c.lv + c.smith > bl && sabInfo(G, fi, c.i, 'city').chance >= 0.4) { bl = c.lv + c.smith; bc2 = c; } });
      if (bc2 && sabotage(G, fi, bc2.i, bc2.smith > 1 ? 'smith' : 'city', R)) did = true;
    }
  }
  return did;
}

/* ---------- savaş ---------- */
function stat(G, u, kind, vs, cell, attacking) {
  var T = UT[u.type];
  var base = u.emb ? (kind === 'atk' ? T.atk * 0.6 : TRANSPORT.def) : T[kind];
  if (u.build && kind === 'def') base *= 0.5; // inşaat yarı savunmalı
  var m = (1 + 0.15 * (u.lvl - 1)) * (1 + (u.type === 'kule' ? 0.08 : 0.06) * upg(G, u.f, u.type));
  if (!u.emb && vs && !vs.emb && T.beats === vs.type) m *= ADV;
  var g = genOf(G, u);
  if (g) {
    m *= genMul(g);
    if (g.spec === roleOf(u.type)) m *= specMul(g);
    if (g.skill === 'isabet' && kind === 'atk' && T.rng < 2) m *= 1.1;
    if (g.skill === 'siper' && kind === 'def' && !u.moved && !u.emb) m *= 1.35;
    if (g.skill === 'hucum' && kind === 'atk' && attacking && u.run) m *= 1 + CHARGE * Math.min(CHARGE_MAX, u.run);
    if (g.skill === 'kusatma' && cell && (cell.t === 3 || cell.t === 4)) m *= kind === 'def' && !attacking ? 1.3 : (kind === 'atk' && attacking ? 1.25 : 1);
    if (g.spec === 'kale' && cell && (cell.t === 3 || cell.t === 4)) m *= specMul(g);
    if (g.skill === 'derya' && (isNaval(u) || u.emb) && kind === 'atk') m *= u.emb ? 1 / 0.6 : 1.3;
  }
  if (kind === 'atk' && dahiNear(G, u)) m *= 1.15;
  if (kind === 'atk' && attacking && cell && cell.spy && cell.spy.f === u.f && cell.spy.until >= G.turn) m *= SPY_ATK;
  m *= 0.45 + 0.55 * u.hp / 100;
  m *= moraleMul(G, u);
  return base * m;
}
/* ---------- diplomasi: savaş ya da ittifak ----------
   İttifak 10 tur sürer; aynı anda en fazla 2 müttefik. Müttefike saldırılamaz, içinden geçilir.
   Müttefikin boş şehrine/kalesine girmek ihanettir: şehir alınır, ittifak bozulur, ihanet eden 8 tur güvenilmez olur. */
var ALLY_TURNS = 10, MAX_ALLIES = 2, DISTRUST_TURNS = 8;
function isAlly(G, a, b) { return a >= 0 && b >= 0 && a !== b && !!G.ally && G.ally[a][b] >= G.turn; }
function foe(G, a, b) { return a !== b && !isAlly(G, a, b); }
function allyCount(G, a) { var n = 0; for (var b = 0; b < G.factions.length; b++) if (G.factions[b].alive && isAlly(G, a, b)) n++; return n; }
function allyLeft(G, a, b) { return isAlly(G, a, b) ? G.ally[a][b] - G.turn + 1 : 0; }
function makeAlly(G, a, b) { G.ally[a][b] = G.ally[b][a] = G.turn + ALLY_TURNS; G.log.push({ t: 'ally', a: a, b: b }); }
function breakAlly(G, betrayer, other) {
  G.ally[betrayer][other] = G.ally[other][betrayer] = 0;
  G.distrust[betrayer] = G.turn + DISTRUST_TURNS;
  G.log.push({ t: 'betray', a: betrayer, b: other });
}
function power(G, fi) {
  var n = 0;
  G.cells.forEach(function (c) { if (c.f === fi) n += c.t === 3 ? 4 : c.t === 4 ? 2 : 0.2; });
  G.units.forEach(function (u) { if (u.f === fi && !UT[u.type].tower) n += u.hp / 100; });
  return Math.max(1, n);
}
function cellValue(G, c) {
  if (c.t === 3) return 60 + 25 * c.lv + 20 * c.smith + 15 * c.port + (c.res ? 45 : 0) + (c.temple ? 15 : 0) + (c.hall ? 20 : 0);
  if (c.t === 4) return 45 + 15 * c.lv;
  return 0;
}
function tradable(G, c, fi) { return c.f === fi && (c.t === 3 || c.t === 4) && !c.cap; }
/* şehir/kale ve ona bağlı arazi devri; içerideki eski sahibin birlikleri en yakın kendi hücresine çekilir */
function cedeCell(G, ci, to) {
  var c = G.cells[ci], from = c.f;
  var group = [c].concat(c.nb.map(function (j) { return G.cells[j]; }).filter(function (n) {
    return (n.t === 1 || n.t === 2) && n.f === from && !n.nb.some(function (k) { var m = G.cells[k]; return k !== ci && m.f === from && (m.t === 3 || m.t === 4); });
  }));
  group.forEach(function (x) { x.f = to; });
  group.forEach(function (x) { var u = unitAt(G, x.i); if (u && u.f === from) relocate(G, u); });
  G.nc = null;
  G.log.push({ t: 'cede', c: ci, from: from, to: to });
  checkElim(G, from, to);
}
function relocate(G, u) {
  var seen = {}, q = [u.c]; seen[u.c] = 1;
  while (q.length) {
    var ci = q.shift(), c = G.cells[ci];
    if (ci !== u.c && c.t && c.f === u.f && !unitAt(G, ci)) { u.c = ci; u.emb = 0; return; }
    c.nb.forEach(function (j) { if (!seen[j] && G.cells[j].t) { seen[j] = 1; q.push(j); } });
  }
  removeUnit(G, u);
}
/* pazarlık: deal = { give:{gold,food,iron,cells:[]}, get:{...}, ally:bool } — p teklif eder, t değerlendirir */
function bundleValue(G, b) {
  return (b.gold || 0) + 1.2 * (b.food || 0) + 6 * (b.iron || 0) + (b.cells || []).reduce(function (s2, ci) { return s2 + cellValue(G, G.cells[ci]); }, 0);
}
function dealCheck(G, p, t, deal) {
  var fp = G.factions[p], ft = G.factions[t];
  var an = angry(G, t, p); if (an) return 'Casusunu yakaladı, ' + an + ' tur konuşmaz';
  function enough(f, b, fi) {
    if ((b.gold || 0) > f.gold || (b.food || 0) > f.food || (b.iron || 0) > f.iron) return 'Yetersiz kaynak';
    for (var i = 0; i < (b.cells || []).length; i++) if (!tradable(G, G.cells[b.cells[i]], fi)) return 'Bu şehir verilemez';
    return '';
  }
  var w = enough(fp, deal.give, p) || enough(ft, deal.get, t);
  if (w) return w;
  if (deal.ally && !isAlly(G, p, t)) {
    if (allyCount(G, p) >= MAX_ALLIES) return 'En fazla ' + MAX_ALLIES + ' müttefik';
    if (allyCount(G, t) >= MAX_ALLIES) return 'Onun müttefiki yeterli';
  }
  var left = G.cells.filter(function (c) { return c.t === 3 && c.f === t; }).length - (deal.get.cells || []).filter(function (ci) { return G.cells[ci].t === 3; }).length;
  if (left < 1) return 'Son şehrini veremez';
  if (!deal.ally && !bundleValue(G, deal.give) && !bundleValue(G, deal.get)) return 'Boş teklif';
  return '';
}
/* bir şehrin komşularının ne kadarı p'nin elinde: içeride kalmış şehri vermek kolaydır */
function enclaved(G, ci, p) {
  var c = G.cells[ci], land = c.nb.filter(function (j) { return G.cells[j].t; });
  var mine = land.filter(function (j) { var n = G.cells[j]; var u = unitAt(G, j); return n.f === p || (u && u.f === p); }).length;
  return land.length ? mine / land.length : 0;
}
/* karşı tarafın sana ne kadar ihtiyacı var: müttefiklik, güç farkı, yakın kayıp ve elinde tutamayacağı şehirler */
function dealNeed(G, p, t, deal) {
  var need = 0, ratio = power(G, p) / Math.max(1, power(G, t));
  if (isAlly(G, p, t)) need += 12;
  need += 6 * upg(G, p, 'diplomat');
  need += Math.max(0, Math.min(30, (ratio - 1) * 15));
  if (G.recentLoss && G.recentLoss[t] >= G.turn - 3) need += 10;
  (deal.get.cells || []).forEach(function (ci) { var e = enclaved(G, ci, p); if (e >= 0.5) need += cellValue(G, G.cells[ci]) * e * 0.6; });
  return Math.round(need);
}
/* teklife cevap: yeterliyse kabul; biraz eksikse ihtiyaca göre şans; çok eksikse ret. Aynı tur aynı ülkeye en fazla 3 teklif. */
function answerDeal(G, p, t, deal, R) {
  var r = proposeDeal(G, p, t, deal);
  if (r.why && r.score === undefined) return { ok: false, why: r.why };
  G.dealTries = G.dealTries || {};
  var key = t + ':' + G.turn; G.dealTries[key] = (G.dealTries[key] || 0) + 1;
  if (G.dealTries[key] > 3) return { ok: false, why: 'Bu tur artık seninle pazarlık etmiyor' };
  if (r.score >= 0) return { ok: true };
  var need = dealNeed(G, p, t, deal);
  if (-r.score <= need) { var chance = 1 - (-r.score / Math.max(1, need)) * 0.8; if ((R || Math.random)() < chance) return { ok: true, grudging: true }; }
  return { ok: false, why: -r.score > need * 1.5 + 20 ? 'Teklifini hakaret saydı' : 'Kabul etmedi' };
}
function dealHint(G, p, t, deal) {
  var r = proposeDeal(G, p, t, deal); if (r.why && r.score === undefined) return { lvl: -2, why: r.why };
  if (r.score >= 0) return { lvl: 1 };
  var need = dealNeed(G, p, t, deal);
  return { lvl: -r.score <= need * 0.5 ? 0 : -r.score <= need ? -1 : -2 };
}
function dealScore(G, p, t, deal) {
  var gain = bundleValue(G, deal.give), loss = bundleValue(G, deal.get) * 1.3, want = 0;
  if (deal.ally && !isAlly(G, p, t)) {
    if (G.distrust[p] > G.turn) return { score: -999, why: 'Sana güvenmiyor (' + (G.distrust[p] - G.turn) + ' tur)' };
    var pp = power(G, p), pt = power(G, t);
    want = 28 * (pp / pt - 1) - 10;
    if (G.player === p && cityShare(G, p).mine >= cityShare(G, p).all * 0.45) want -= 40; // çok büyüyen oyuncuya güvenmez
    if (G.recentLoss && G.recentLoss[t] >= G.turn - 3) want += 15;
  } else if (deal.ally) want = 10; // uzatma
  var sc = gain - loss + want;
  return { score: sc, why: sc >= 0 ? '' : 'Teklif yetersiz' };
}
function proposeDeal(G, p, t, deal) {
  if (G.noDip) return { ok: false, why: 'Diplomasi kapalı' };
  var w = dealCheck(G, p, t, deal); if (w) return { ok: false, why: w };
  var r = dealScore(G, p, t, deal);
  return { ok: r.score >= 0, why: r.why, score: r.score };
}
function applyDeal(G, p, t, deal) {
  var fp = G.factions[p], ft = G.factions[t];
  function move(from, to, b) { from.gold -= b.gold || 0; to.gold += b.gold || 0; from.food -= b.food || 0; to.food += b.food || 0; from.iron -= b.iron || 0; to.iron += b.iron || 0; }
  move(fp, ft, deal.give); move(ft, fp, deal.get);
  (deal.give.cells || []).forEach(function (ci) { cedeCell(G, ci, t); });
  (deal.get.cells || []).forEach(function (ci) { cedeCell(G, ci, p); });
  if (deal.ally) makeAlly(G, p, t);
  G.log.push({ t: 'deal', a: p, b: t });
  checkWin(G);
}
/* bağlı krallık (ilhak): çok zayıf ülke bedel karşılığında bütünüyle katılır */
function annexInfo(G, p, t) {
  var ft = G.factions[t], fp = G.factions[p];
  var cities = G.cells.filter(function (c) { return c.f === t && (c.t === 3 || c.t === 4); });
  var units = G.units.filter(function (u) { return u.f === t; });
  var ratio = power(G, t) / power(G, p), lost = G.recentLoss && G.recentLoss[t] >= G.turn - 3;
  var cityN = cities.filter(function (c) { return c.t === 3; }).length;
  var desperation = Math.max(0.5, Math.min(1, ratio * 1.6)) * (lost ? 0.85 : 1);
  var cost = Math.round((cities.reduce(function (a, c) { return a + cellValue(G, c); }, 0) * 0.6 + units.length * 12 + ft.gold * 0.5) * desperation * Math.pow(ANNEX_STEP, fp.annexed || 0) / 5) * 5;
  var r = { cost: cost, ok: true, why: '', cities: cityN, units: units.length };
  if (G.noDip) { r.ok = false; r.why = 'Diplomasi kapalı'; }
  else if (!ft.alive || p === t) { r.ok = false; r.why = 'Olmaz'; }
  else if (ratio >= 0.4) { r.ok = false; r.why = 'Henüz güçlü (gücü seninkinin %' + Math.round(ratio * 100) + '’i)'; }
  else if (cityN > 2 && !lost) { r.ok = false; r.why = 'Elinde hâlâ ' + cityN + ' şehir var'; }
  else if (fp.gold < cost) { r.ok = false; r.why = 'Bedel ' + cost + ' altın'; }
  return r;
}
function annex(G, p, t) {
  var r = annexInfo(G, p, t); if (!r.ok) return false;
  var fp = G.factions[p], ft = G.factions[t];
  fp.gold -= r.cost; fp.annexed = (fp.annexed || 0) + 1;
  fp.food += ft.food; fp.iron += ft.iron;
  G.cells.forEach(function (c) { if (c.f === t) c.f = p; });
  G.units.forEach(function (u) { if (u.f === t) { u.f = p; u.gen = 0; u.acted = true; u.mp = 0; } });
  ft.alive = false; ft.generals.forEach(function (g) { g.unit = 0; });
  for (var k = 0; k < G.factions.length; k++) { G.ally[t][k] = G.ally[k][t] = 0; }
  G.log.push({ t: 'annex', a: p, b: t });
  if (G.player >= 0 && G.factions.every(function (x, i) { return i === G.player || !x.alive; })) G.over = 1;
  checkWin(G);
  return true;
}
/* botun oyuncuya teklifi (tur başında en fazla bir) */
function aiOffer(G, R) {
  var P = G.player; if (G.noDip || P < 0 || allyCount(G, P) >= MAX_ALLIES) return null;
  var pp = power(G, P), best = null;
  G.factions.forEach(function (f, fi) {
    if (fi === P || !f.alive || isAlly(G, fi, P) || allyCount(G, fi) >= MAX_ALLIES || G.distrust[P] > G.turn || angry(G, fi, P)) return;
    var ratio = power(G, fi) / pp, lost = G.recentLoss && G.recentLoss[fi] >= G.turn - 2;
    if (ratio > 0.75 && !lost) return;
    var sc = (1 - ratio) + (lost ? 0.5 : 0);
    if (!best || sc > best.sc) best = { sc: sc, fi: fi };
  });
  if (!best || (R || Math.random)() > 0.35) return null;
  var f = G.factions[best.fi], gold = Math.max(0, Math.min(60, Math.floor(f.gold * 0.3 / 5) * 5));
  return { from: best.fi, deal: { give: { gold: gold }, get: {}, ally: true } };
}
/* ---------- moral: kıskaç ve kuşatma ----------
   Birliğin karşılıklı iki yanında düşman varsa kıskaçtadır. Bütün yönleri düşman ya da geçilmez
   olduğunda tamamen çevrilidir. Moral saldırı ve savunmayı birlikte düşürür. */
var MORALE = { kiskac: { m: 0.8, name: 'Kıskaç' }, agir: { m: 0.7, name: 'Ağır kıskaç' }, cevrili: { m: 0.55, name: 'Çevrili' } };
// moral yükselişi: yanında en az iki dost birlik (destek), son turda düşman yok etti (zafer coşkusu)
/* Yakın Çağ ve sonrası: ikmal. Kendi (ya da müttefik) şehir veya kalesinden 3 hücreden uzak kara birliği zayıflar ve iyileşmez. */
var SUPPLY_RANGE = 3, SUPPLY_BY_ERA = [0, 3, 4];
function supplied(G, u) {
  if (!G.era || u.emb || UT[u.type].naval || UT[u.type].tower || u.f < 0) return true;
  var c = G.cells[u.c];
  if (G.factions[u.f].generals.some(function (g) { var x = g.unit && g.skill === 'lojistik' && unitById(G, g.unit); return x && hd(G.cells[x.c], c) <= 2; })) return true;
  for (var i = 0; i < G.cells.length; i++) {
    var o = G.cells[i];
    if ((o.t === 3 || o.t === 4) && (o.f === u.f || isAlly(G, o.f, u.f)) && hd(o, c) <= (SUPPLY_BY_ERA[G.era] || SUPPLY_RANGE)) return true;
  }
  return false;
}
var MORALE_UP = { destek: { m: 1.1, name: 'Destek' }, zafer: { m: 1.1, name: 'Zafer coşkusu' }, korku: { m: 0.85, name: 'Korku' }, ikmal: { m: 0.85, name: 'İkmalsiz' } };
/* birliğin bütün moral durumu: m çarpanı, düşüş türü, yükselişler ve düşüş derecesi (0, 1 ya da 2 ok) */
function moraleInfo(G, u) {
  if (!u || UT[u.type].tower || u.c === undefined) return { m: 1, down: null, ups: [], lvl: 0 };
  var g = genOf(G, u), firm = g && g.skill === 'sarsilmaz', sly = g && g.skill === 'sizma';
  var down = firm || sly ? null : morale(G, u), ups = [], m = down ? MORALE[down].m : 1;
  var c = G.cells[u.c], friends = 0, foes = 0, fear = false;
  for (var k = 0; k < c.nb.length; k++) {
    var o = unitAt(G, c.nb[k]); if (!o) continue;
    if (o.f === u.f || isAlly(G, o.f, u.f)) friends++;
    else if (foe(G, o.f, u.f)) { foes++; var go = genOf(G, o); if (go && go.skill === 'korku') fear = true; }
  }
  if (fear && !firm) { m *= MORALE_UP.korku.m; ups.push('korku'); }
  if (G.era && !firm && !sly && !supplied(G, u)) { m *= MORALE_UP.ikmal.m; ups.push('ikmal'); }
  if (friends >= 2) { m *= MORALE_UP.destek.m; ups.push('destek'); }
  if (firm || (u.won && G.turn - u.won <= 1)) { m *= MORALE_UP.zafer.m; ups.push('zafer'); }
  var lvl = m > 1.001 ? 1 : m < 0.999 ? ((down === 'cevrili' || foes >= 4) ? -2 : -1) : 0;
  return { m: m, down: down, ups: ups, lvl: lvl, foes: foes };
}
function morale(G, u) {
  if (!u || UT[u.type].tower || u.c === undefined) return null;
  var c = G.cells[u.c], dirs = [0, 0, 0, 0, 0, 0], blocked = [1, 1, 1, 1, 1, 1], n = 0;
  var water = isNaval(u) || u.emb;
  for (var k = 0; k < c.nb.length; k++) {
    var o = G.cells[c.nb[k]];
    var d = ((Math.round(Math.atan2(o.y - c.y, o.x - c.x) / (Math.PI / 3)) % 6) + 6) % 6;
    var e = unitAt(G, o.i);
    if (e && foe(G, e.f, u.f)) { dirs[d] = 1; n++; blocked[d] = 1; }
    else blocked[d] = water ? (o.t !== 0 && !(o.t === 3 && o.f === u.f && o.port) ? 1 : 0) : (o.t === 0 ? 1 : 0);
  }
  if (!n) return null;
  var pairs = 0;
  for (var k2 = 0; k2 < 3; k2++) if (dirs[k2] && dirs[k2 + 3]) pairs++;
  if (n >= 3 && blocked.every(function (b) { return b; })) return 'cevrili';
  if (pairs >= 2 || (pairs >= 1 && n >= 4)) return 'agir';
  if (pairs >= 1) return 'kiskac';
  return null;
}
function moraleMul(G, u) { return moraleInfo(G, u).m; }
function dahiNear(G, u) {
  if (u.c === undefined) return false;
  var c = G.cells[u.c];
  for (var i = 0; i < G.units.length; i++) {
    var o = G.units[i]; if (o.f !== u.f || !o.gen) continue;
    var g = genOf(G, o); if (g && g.skill === 'dahi' && hd(G.cells[o.c], c) <= 2) return true;
  }
  return false;
}
function genMul(g) { return 1.25 + 0.05 * g.rank; }   // 1. rütbe +%30 … 5. rütbe +%50
function specMul(g) { return 1.15 + 0.05 * g.rank; }  // uzmanlık ek +%20 … +%40
/* son direniş: 3 ya da daha az şehri kalan ülke şehir ve kalelerini daha güçlü savunur */
var LAST_N = 3, LAST_DEF = 1.3;
function recount(G) { var n = G.factions.map(function () { return 0; }); G.cells.forEach(function (c) { if (c.t === 3 && c.f >= 0) n[c.f]++; }); G.nc = n; }
function lastStand(G, fi) { if (fi < 0) return false; if (!G.nc) recount(G); return G.nc[fi] > 0 && G.nc[fi] <= LAST_N; }
function terrainMul(G, c, u) {
  if (u.emb || isNaval(u) || c.t === 0) return 1;
  var m = 1;
  if (c.mt) m *= 1.3;
  if (c.t === 3) m *= 1 + 0.08 * c.lv;
  if (c.t === 4) m *= 1 + CASTLE_DEF[c.lv];
  if ((c.t === 3 || c.t === 4) && lastStand(G, u.f) && c.f === u.f) m *= LAST_DEF;
  return m;
}
function canAttack(G, a, d) {
  if (!d || d.f === a.f || a.acted || (UT[a.type].tower && !UT[a.type].tAtk) || a.build || isAlly(G, a.f, d.f)) return false;
  var ca = G.cells[a.c], cd = G.cells[d.c], dist = linkDist(ca, cd);
  if (dist < 1 || dist > unitRange(G, a)) return false;
  var ranged = UT[a.type].rng > 1;
  // karadaki yakın dövüş birliği gemiye saldıramaz; gemideki her birlik kıyıya da öteki gemilere de saldırır (yakın dövüşçü bordaya atlar)
  if ((isNaval(d) || d.emb) && !isNaval(a) && !a.emb && !ranged) return false;
  return true;
}
/* ıslıklı ok: Mete'nin bu tur vurduğu düşman; işaret atan birliğin kendisine işlemez */
var MARK_ATK = 1.2, SIEGE_ATK = 2;
function marked(G, a, d) { return !!d.mark && d.mark.t === G.turn && d.mark.f === a.f && d.mark.u !== a.id; }
function predict(G, a, d) {
  var ca = G.cells[a.c], cd = G.cells[d.c], dist = linkDist(ca, cd);
  var A = stat(G, a, 'atk', d, cd, true);
  var gA = genOf(G, a), feth = gA && gA.skill === 'feth' && (cd.t === 3 || cd.t === 4);
  if (feth) A *= 1.2;
  if (UT[a.type].siege && !a.emb && (cd.t === 3 || cd.t === 4)) { A *= SIEGE_ATK; feth = true; }
  if (marked(G, a, d)) A *= MARK_ATK;
  var D = stat(G, d, 'def', a, cd, false) * (feth ? (cd.mt ? 1.3 : 1) : terrainMul(G, cd, d));
  var dmg = 24 * Math.pow(A / Math.max(1, D), 0.7) * (dist > 1 ? 0.85 : 1);
  var gd = genOf(G, d); if (gd && gd.skill === 'kalkan') dmg *= 0.75;
  if (gd && gd.skill === 'zirh' && dist > 1) dmg *= 0.5;
  if (a.vol && gA && gA.skill === 'seri') dmg *= 0.5; // seri ateşin ikinci atışı
  dmg = Math.max(4, dmg);
  var left = d.hp - dmg, back = 0;
  if (left > 0) {
    var canBack = !d.build && (dist <= unitRange(G, d)) && !(isNaval(a) && !isNaval(d) && !d.emb && UT[d.type].rng < 2) && !((isNaval(d)) && !isNaval(a) && false);
    if (dist > 1 && UT[d.type].rng < 2) canBack = false;
    if (gA && gA.skill === 'pusu') canBack = false;
    if (canBack) {
      var dd = Object.assign({}, d, { hp: left });
      var A2 = stat(G, dd, 'atk', a, ca, true);
      // nakliyeden saldıran birlik kendi savunmasının %70'iyle ya da geminin savunmasıyla karşılık yer (hangisi iyiyse)
      var D2 = a.emb ? Math.max(stat(G, a, 'def', d, ca, false), stat(G, Object.assign({}, a, { emb: 0 }), 'def', d, ca, false) * 0.7) : stat(G, a, 'def', d, ca, false) * terrainMul(G, ca, a);
      back = 24 * 0.6 * Math.pow(A2 / Math.max(1, D2), 0.7);
      var ga = genOf(G, a); if (ga && ga.skill === 'kalkan') back *= 0.75;
      if (ga && (ga.skill === 'sizma' || (ga.skill === 'zirh' && dist > 1))) back *= 0.5;
      if (gd && gd.skill === 'plevne' && (cd.t === 3 || cd.t === 4)) back *= 2;
      back = Math.max(2, back);
    }
  }
  return { dmg: dmg, back: back, kill: left <= 0, die: left > 0 && a.hp - back <= 0 };
}
/* Plevne: kendi şehir ya da kalesinden bu tur kalan saldırı hakkı (0: beceri geçerli değil) */
function plevneLeft(G, u) {
  var g = genOf(G, u), c = G.cells[u.c];
  return g && g.skill === 'plevne' && !u.acted && !u.emb && c.f === u.f && (c.t === 3 || c.t === 4) ? Math.max(1, 2 - (u.vol || 0)) : 0;
}
// ikinci saldırı her zaman, üçüncüsü ikincide düşman yok olduysa
function plevneNext(a, kill) { a.vol = (a.vol || 0) + 1; if (a.vol === 1 || (a.vol === 2 && kill)) a.acted = false; }
function attack(G, a, d, R) {
  var p = predict(G, a, d), r = R ? (0.9 + 0.2 * R()) : 1;
  var dmg = Math.round(p.dmg * r), back = Math.round(p.back * (R ? (0.9 + 0.2 * R()) : 1));
  var ca = G.cells[a.c], cd = G.cells[d.c];
  d.hp -= dmg;
  var killD = d.hp <= 0, killA = false;
  if (killD) back = 0;
  else if (back) { a.hp -= back; killA = a.hp <= 0; }
  var plv = plevneLeft(G, a);
  a.acted = true; a.mp = 0;
  var ga = genOf(G, a), gdd = genOf(G, d), spl = splashOf(G, a, d);
  a.run = 0;
  if (ga) ga.gained += 5;
  var ev = { t: 'attack', a: a.id, d: d.id, ac: a.c, dc: d.c, dmg: dmg, back: back, killD: killD, killA: killA, af: a.f, df: d.f, ranged: linkDist(ca, cd) > 1, naval: isNaval(a), atype: a.type, dtype: d.type, aemb: a.emb, demb: d.emb, ahp: a.hp, dhp: d.hp };
  G.log.push(ev);
  if (!killD && UT[a.type].pins && !UT[d.type].tower && !a.emb) d.pin = 1;
  if (!killD && ga && ga.skill === 'islik') d.mark = { f: a.f, t: G.turn, u: a.id };
  if (!killD && d.f === G.player && (cd.t === 3 || cd.t === 4)) G.stats.holdK = (G.stats.holdK || 0) + 1;
  if (killD) {
    var mdD = morale(G, d);
    if (a.f === G.player) {
      var S = G.stats;
      if (a.type === 'atli' || UT[a.type].pursue) S.cavK = (S.cavK || 0) + 1;
      if (linkDist(ca, cd) > 1) S.rngK = (S.rngK || 0) + 1;
      if (isNaval(a) || a.emb || isNaval(d) || d.emb) S.navK = (S.navK || 0) + 1;
      if (mdD) S.pinK = (S.pinK || 0) + 1;
    }
    a.won = G.turn;
    if (ga && ga.skill === 'bozkir' && !killA) a.hp = Math.min(100, a.hp + 20);
  }
  if (killD) { removeUnit(G, d); a.kills++; if (ga) ga.gained += 15; if (a.kills % 2 === 0 && a.lvl < 3) a.lvl++; if (a.f === G.player) G.stats.kills++; }
  if (killA) removeUnit(G, a);
  // baraj ateşi: hedefin yanındaki düşmanlar da pay alır
  spl.forEach(function (e) {
    var sd = Math.max(2, Math.round(dmg * SPLASH)); e.hp -= sd;
    (ev.splash = ev.splash || []).push({ c: e.c, dmg: sd, kill: e.hp <= 0 });
    if (e.hp <= 0) { removeUnit(G, e); if (ga) ga.gained += 15; a.kills++; if (a.f === G.player) G.stats.kills++; }
  });
  if (ga && ga.skill === 'vurkac' && !killA && !a.emb) a.mp = 1;
  if (ga && ga.skill === 'seri' && !killA && !a.vol) { a.vol = 1; a.acted = false; }
  if (plv && !killA) plevneNext(a, killD);
  // atlı takibi: düşmanı yok eden atlı 1 hücre daha hareket edebilir (saldıramaz)
  if (killD && !killA && UT[a.type].pursue && !a.emb) { a.acted = false; a.mp = Math.max(a.mp, 1); a.chase = (a.chase || 0) + 1; G.log.push({ t: 'chase', u: a.id, c: a.c }); }
  return ev;
}
function removeUnit(G, u) {
  G.units = G.units.filter(function (x) { return x.id !== u.id; });
  var g = genOf(G, u);
  if (g) { g.unit = 0; g.rest = G.turn + (g.legend ? LEGEND_REST : GEN_REST); G.log.push({ t: 'wounded', f: u.f, gen: g.id, c: u.c }); }
  if (UT[u.type].tower) G.log.push({ t: 'towerDown', c: u.c, f: u.f });
  if (u.f === G.player) G.stats.lost++;
}

/* ---------- Modern Çağ: hava saldırısı ----------
   Her ülke turda bir kez, kendi şehrinin AIR_RANGE hücre çevresindeki bir düşman birliğini vurur. Karşılık yoktur. */
var AIR_RANGE = 4, AIR_DMG = 22;
function airReady(G, fi) { return G.era === 2 && fi >= 0 && (!G.airUsed || G.airUsed[fi] !== G.turn); }
function canAir(G, fi, d) {
  if (!airReady(G, fi) || !d || d.f === fi || !foe(G, d.f, fi)) return false;
  var cd = G.cells[d.c];
  return G.cells.some(function (c) { return c.t === 3 && c.f === fi && hd(c, cd) <= AIR_RANGE; });
}
function airDmg(G, d) { return Math.round(AIR_DMG * (UT[d.type].tower ? 0.5 : 1) * (G.cells[d.c].mt ? 0.8 : 1) * ((genOf(G, d) || {}).skill === 'zirh' ? 0.5 : 1)); }
function airStrike(G, fi, did) {
  var d = unitById(G, did); if (!canAir(G, fi, d)) return null;
  G.airUsed = G.airUsed || []; G.airUsed[fi] = G.turn;
  var dmg = airDmg(G, d); d.hp -= dmg;
  var ev = { t: 'air', f: fi, d: d.id, dc: d.c, dmg: dmg, killD: d.hp <= 0, df: d.f, dtype: d.type, dhp: d.hp };
  G.log.push(ev);
  if (d.hp <= 0) { removeUnit(G, d); if (fi === G.player) G.stats.kills++; }
  return ev;
}
function aiAir(G, fi) {
  if (!airReady(G, fi)) return null;
  var best = null;
  G.units.forEach(function (d) {
    if (!canAir(G, fi, d)) return;
    var dm = airDmg(G, d), sc = Math.min(dm, d.hp) + (d.hp <= dm ? 40 : 0) + (UT[d.type].atk > 35 ? 5 : 0) + (d.gen ? 8 : 0);
    if (!best || sc > best.sc) best = { sc: sc, id: d.id };
  });
  return best ? airStrike(G, fi, best.id) : null;
}

/* ---------- inşa ve asker alma ---------- */
function canPay(f, g, i) { return f.gold >= g && f.iron >= (i || 0); }
function pay(f, g, i) { f.gold -= g; f.iron -= (i || 0); }
function upgradeInfo(G, c, what) {
  // {cost:{g,i}, ok:bool, why:string, next:lv}
  var f = G.factions[c.f];
  if (what === 'city') { if (c.lv >= 6) return null; return mk(CITY_COST[c.lv + 1], CITY_IRON[c.lv + 1], c.lv + 1); }
  if (what === 'castle') { if (c.lv >= 4) return null; return mk(CASTLE_COST[c.lv + 1], CASTLE_IRON[c.lv + 1], c.lv + 1); }
  if (what === 'farm') { if (c.lv >= 2) return null; return mk(FARM_COST, 0, 2); }
  // halk yapıları: mabet (cami/kilise/tapınak) ve konak; tek seviye, isyanı yarıya indirir, gelir getirir
  if (what === 'temple') { if (c.t !== 3 || c.temple) return null; return mk(CIVIC.temple.g, 0, 1); }
  if (what === 'hall') { if (c.t !== 3 || c.hall) return null; var h = mk(CIVIC.hall.g, CIVIC.hall.i, 1); if (c.lv < 2) { h.ok = false; h.why = 'Şehir seviyesi 2 olmalı'; } return h; }
  if (what === 'smith') {
    if (c.smith >= 3) return null;
    var r = mk(SMITH_COST[c.smith + 1], SMITH_IRON[c.smith + 1], c.smith + 1);
    if (c.lv < c.smith + 2) { r.ok = false; r.why = 'Şehir seviyesi ' + (c.smith + 2) + ' olmalı'; }
    return r;
  }
  if (what === 'port') {
    if (!G.navy || !c.coast || c.port >= 2) return null;
    var p = mk(PORT_COST[c.port + 1], PORT_IRON[c.port + 1], c.port + 1);
    if (c.port === 1 && c.lv < 3) { p.ok = false; p.why = 'Şehir seviyesi 3 olmalı'; }
    return p;
  }
  return null;
  function mk(g, i, nx) { var ok = canPay(f, g, i); return { g: g, i: i, ok: ok, why: ok ? '' : 'Yetersiz kaynak', next: nx }; }
}
function upgrade(G, ci, what) {
  var c = G.cells[ci], f = G.factions[c.f], u = upgradeInfo(G, c, what);
  if (!u || !u.ok) return false;
  pay(f, u.g, u.i);
  if (what === 'smith') c.smith++; else if (what === 'port') c.port++; else if (what === 'temple') c.temple = 1; else if (what === 'hall') c.hall = 1; else c.lv++;
  G.log.push({ t: 'build', c: ci, what: what, f: c.f });
  return true;
}
function recruitInfo(G, c, type) {
  var f = G.factions[c.f], T = UT[type];
  var r = { g: T.cost.g, i: T.cost.i, ok: true, why: '' };
  if (c.t !== 3 && c.t !== 4) { r.ok = false; r.why = 'Şehirde ya da kalede'; return r; }
  if (c.t === 4 && T.naval) { r.ok = false; r.why = 'Kalede gemi olmaz'; return r; }
  if (T.req === 'smith' && c.t === 3 && c.smith < 1) { r.ok = false; r.why = 'Demirci gerekir'; }
  if (T.req === 'smith' && c.t === 4 && c.lv < 3) { r.ok = false; r.why = 'Kale seviyesi 3 olmalı'; }
  if (T.max && G.units.filter(function (x) { return x.f === c.f && x.type === type; }).length >= T.max) { r.ok = false; r.why = 'En fazla ' + T.max + ' ' + T.name; }
  if (T.req === 'port' && c.port < 1) { r.ok = false; r.why = 'Liman gerekir'; }
  if (T.naval && !G.navy) { r.ok = false; r.why = 'Bu haritada deniz yok'; }
  r.at = spawnCell(G, c, T.naval);
  if (r.at < 0) { r.ok = false; r.why = r.why || (T.naval ? 'Liman dolu' : 'Şehir ve çevresi dolu'); }
  if (f.recruited[c.i]) { r.ok = false; r.why = r.why || 'Bu tur asker alındı'; }
  if (armySize(G, c.f) >= armyCap(G, c.f)) { r.ok = false; r.why = r.why || 'Ordu sınırı dolu'; }
  if (r.ok && !canPay(f, r.g, r.i)) { r.ok = false; r.why = 'Yetersiz kaynak'; }
  return r;
}
/* yeni birlik şehrin içine, doluysa bitişik boş kendi hücresine (gemi: şehir ya da bitişik deniz) */
function spawnCell(G, c, naval) {
  if (!unitAt(G, c.i)) return c.i;
  for (var k = 0; k < c.nb.length; k++) {
    var n = G.cells[c.nb[k]];
    if (unitAt(G, n.i)) continue;
    if (naval ? n.t === 0 : (n.t && n.f === c.f)) return n.i;
  }
  return -1;
}
function recruit(G, ci, type) {
  var c = G.cells[ci], f = G.factions[c.f], r = recruitInfo(G, c, type);
  if (!r.ok) return null;
  pay(f, r.g, r.i);
  var lvl = UT[type].naval ? (c.port >= 2 ? 2 : 1) : (c.smith >= 3 ? 3 : c.smith >= 2 ? 2 : 1);
  var u = addUnit(G, c.f, type, r.at, lvl);
  f.recruited[ci] = 1;
  G.log.push({ t: 'recruit', u: u.id, c: ci, f: c.f });
  return u;
}
function assignGeneral(G, fi, gid, uid) {
  var f = G.factions[fi], g = f.generals.filter(function (x) { return x.id === gid; })[0], u = unitById(G, uid);
  if (!g || !u || u.f !== fi || g.unit || g.rest || u.gen || UT[u.type].tower) return false;
  g.unit = u.id; u.gen = g.id;
  G.log.push({ t: 'assign', f: fi, gen: gid, u: uid });
  return true;
}
function recallGeneral(G, fi, uid) {
  var u = unitById(G, uid), g = genOf(G, u);
  if (!g) return false;
  u.gen = 0; g.unit = 0; g.rest = G.turn + 1;
  return true;
}
var TOWERS = ['kule', 'kule2', 'kule3'];
function towerInfo(G, c, fi, type) {
  var f = G.factions[fi], T = UT[type || 'kule'], r = { g: T.cost.g, i: T.cost.i, ok: true, why: '' };
  if (c.t !== 1 || c.f !== fi) { r.ok = false; r.why = 'Sadece kendi boş arazinde'; return r; }
  if (unitAt(G, c.i)) { r.ok = false; r.why = 'Hücre dolu'; }
  else if (f.towerBuilt) { r.ok = false; r.why = 'Her tur bir kule'; }
  else if (!canPay(f, r.g, r.i)) { r.ok = false; r.why = 'Yetersiz kaynak'; }
  return r;
}
function buildTower(G, ci, fi, type) {
  type = type || 'kule';
  var c = G.cells[ci], r = towerInfo(G, c, fi, type);
  if (!r.ok) return null;
  pay(G.factions[fi], r.g, r.i);
  var u = addUnit(G, fi, type, ci, 1);
  u.build = UT[type].build || TOWER_TURNS; u.hp = 100; u.acted = true;
  G.factions[fi].towerBuilt = 1;
  G.log.push({ t: 'recruit', u: u.id, c: ci, f: fi, tower: 1 });
  return u;
}
function tradeInfo(G, fi, id) {
  var f = G.factions[fi], base = TRADES.filter(function (x) { return x.id === id; })[0], ok = true, why = '';
  var n = f.trades || 0, k = 1 + 0.25 * Math.max(0, n - TRADE_FAIR + 1);
  var t = { id: base.id, name: base.name, give: Object.assign({}, base.give), get: Object.assign({}, base.get), worse: n >= TRADE_FAIR };
  if (t.worse) { if (t.give.gold) t.give.gold = Math.round(t.give.gold * k); if (t.get.gold) t.get.gold = Math.max(1, Math.round(t.get.gold / k)); }
  var hasCap = G.cells.some(function (c) { return c.cap && c.f === fi; });
  if (!hasCap) { ok = false; why = 'Başkent gerekir'; }
  else if ((f.trades || 0) >= TRADE_MAX) { ok = false; why = 'Bu tur takas hakkı bitti'; }
  else if ((t.give.gold || 0) > f.gold || (t.give.food || 0) > f.food || (t.give.iron || 0) > f.iron) { ok = false; why = 'Yetersiz kaynak'; }
  return { t: t, ok: ok, why: why };
}
function trade(G, fi, id) {
  var r = tradeInfo(G, fi, id); if (!r.ok) return false;
  var f = G.factions[fi], t = r.t;
  f.gold += (t.get.gold || 0) - (t.give.gold || 0);
  f.food += (t.get.food || 0) - (t.give.food || 0);
  f.iron += (t.get.iron || 0) - (t.give.iron || 0);
  f.trades = (f.trades || 0) + 1;
  G.log.push({ t: 'trade', f: fi, id: id });
  return true;
}
function freeGenerals(G, fi) { return G.factions[fi].generals.filter(function (g) { return !g.unit && !g.rest; }); }
function starsFor(G) { return G.turn <= G.par ? 3 : G.turn <= Math.round(G.par * 1.4) ? 2 : 1; }

/* ============================ Yapay zekâ ============================ */
/* güçler dengesi: botlar öne geçen ülkeyi yakın, can çekişen ülkeyi uzak hedef sayar (oyuncu için de aynı kural).
   Değer, hedefe eklenen "sanal uzaklık": 0 lider, 1,5 olağan, zayıfladıkça 6'ya kadar. Bağımsız şehir her zaman 0. */
/* şehirlerin en az LEAD_SHARE'ini tutan ülke (yoksa -1): ötekiler ona karşı birleşir */
var LEAD_SHARE = 0.33;
function leaderOf(G) {
  var n = G.factions.map(function () { return 0; }), all = 0, b = -1;
  G.cells.forEach(function (c) { if (c.t === 3) { all++; if (c.f >= 0) n[c.f]++; } });
  n.forEach(function (v, i) { if (v >= all * LEAD_SHARE && (b < 0 || v > n[b])) b = i; });
  return b;
}
function targetOff(G, fi) {
  var n = {}, all = 0, alive = 0, off = { '-1': 0 };
  G.cells.forEach(function (c) { if (c.t === 3) { all++; if (c.f >= 0) n[c.f] = (n[c.f] || 0) + 1; } });
  G.factions.forEach(function (f, i) { if (n[i]) alive++; });
  var avg = all / Math.max(2, alive);
  G.factions.forEach(function (f, i) { var k = (n[i] || 0) / avg; off[i] = k >= 1.5 ? 0 : k >= 0.8 ? 1.5 : k >= 0.5 ? 3.5 : 6; });
  var L = leaderOf(G); if (L >= 0 && L !== fi) G.factions.forEach(function (f, i) { if (i !== L) off[i] += 2; }); // önce öne geçene
  return off;
}
/* hedefe uzaklık haritası (kara + liman üzerinden deniz) */
function distMap(G, fi, targets, naval, landOnly, off) {
  var D = {}, q = [];
  targets.forEach(function (t) { D[t] = off ? off[G.cells[t].f] || 0 : 0; q.push(t); });
  while (q.length) {
    q.sort(function (a, b) { return D[a] - D[b]; });
    var ci = q.shift(), c = G.cells[ci];
    for (var k = 0; k < c.nb.length; k++) {
      var j = c.nb[k], n = G.cells[j], w;
      if (naval) { if (n.t !== 0 && !(n.t === 3 && n.f === fi && n.port)) continue; w = 1; }
      else {
        if (n.t === 0) { if (!G.navy || landOnly) continue; w = 0.6; }
        else w = n.mt ? 2 : 1;
        // harita hedeften geriye doğru açılır: n birliğin geldiği hücre, c hedefe yakın olan.
        // n kara, c deniz ise birlik n'den denize biniyor demektir: bu ancak kendi limanından olur.
        if (c.t === 0 && n.t && !(n.t === 3 && n.f === fi && n.port)) w += 12;
      }
      var nd = D[ci] + w;
      if (D[j] === undefined || nd < D[j]) { D[j] = nd; q.push(j); }
    }
  }
  return D;
}

function* aiTurn(G, fi, R) {
  var f = G.factions[fi];
  R = R || Math.random;
  // 0) diplomasi: bir ülke çok büyürse (oyuncu ya da bot) ötekiler birbirleriyle ittifak kurar
  if (!G.noDip && fi !== G.player && allyCount(G, fi) < MAX_ALLIES) {
    var ld = leaderOf(G);
    if (ld >= 0 && ld !== fi && R() < 0.4) {
      var cand = G.factions.map(function (x, j) { return j; }).filter(function (j) { return j !== fi && j !== ld && j !== G.player && G.factions[j].alive && !isAlly(G, fi, j) && allyCount(G, j) < MAX_ALLIES && G.distrust[j] <= G.turn; });
      if (cand.length) { cand.sort(function (a, b) { return power(G, a) - power(G, b); }); makeAlly(G, fi, cand[0]); }
    }
  }
  // 1) ekonomi
  aiEconomy(G, fi, R);
  yield 'eco';
  if (aiAir(G, fi)) yield 'air';
  if (aiCovert(G, fi, R)) yield 'covert';
  // 2) generaller
  freeGenerals(G, fi).forEach(function (g) {
    var best = null;
    G.units.forEach(function (u) { if (u.f === fi && !u.gen && !u.emb && (!best || (u.type === g.spec) - (best.type === g.spec) > 0 || u.hp > best.hp)) best = u; });
    if (best) assignGeneral(G, fi, g.id, best.id);
  });
  // 3) birlikler
  var units = G.units.filter(function (u) { return u.f === fi; });
  // hedefler
  var tgtCities = G.cells.filter(function (c) { return c.t === 3 && foe(G, c.f, fi); }).map(function (c) { return c.i; });
  var castles = G.cells.filter(function (c) { return c.t === 4 && foe(G, c.f, fi); }).map(function (c) { return c.i; });
  var off = targetOff(G, fi), DM = distMap(G, fi, tgtCities.concat(castles), false, false, off);
  DM.off = off;
  // karadan ulaşılabilen hedef varken birlikler karadan yürür; denize yalnız limandakiler ve kara yolu olmayanlar açılır
  DM.land = G.navy ? distMap(G, fi, tgtCities.concat(castles), false, true, off) : DM;
  var DMn = G.navy ? distMap(G, fi, G.units.filter(function (u) { return foe(G, u.f, fi) && (u.emb || isNaval(u) || G.cells[u.c].coast); }).map(function (u) { return u.c; }), true) : {};
  DM.invs = INV_SLOTS.map(function (k) { return invPlan(G, fi, DM, R, k); }).filter(Boolean);
  var first = {}; DM.invs.forEach(function (m) { if (m.v.ph <= 1) first[m.v.port] = 1; }); // limandaki önce çıksın ki arkasındaki girebilsin
  units.sort(function (a, b) { return (first[b.c] || 0) - (first[a.c] || 0) || (DM[a.c] || 99) - (DM[b.c] || 99); });
  for (var k = 0; k < units.length; k++) {
    var u = units[k];
    if (!unitById(G, u.id) || G.over) continue;
    var did = aiUnit(G, u, DM, DMn, R);
    if (FIELD_PEND) { var fp = FIELD_PEND; FIELD_PEND = null; u.acted = true; yield { field: fp }; }
    else if (did) yield did;
  }
}
function nearFoeCity(G, c, fi) { return G.cells.some(function (x) { return (x.t === 3 || x.t === 4) && x.f >= 0 && foe(G, x.f, fi) && hd(x, c) <= 5; }); }
function aiEconomy(G, fi, R) {
  var f = G.factions[fi], inc = income(G, fi);
  var cities = G.cells.filter(function (c) { return c.t === 3 && c.f === fi; });
  var castles = G.cells.filter(function (c) { return c.t === 4 && c.f === fi; });
  var myUnits = G.units.filter(function (u) { return u.f === fi && !UT[u.type].tower; }).length;
  var foodNet = inc.food - inc.up;
  var threatened = function (c) { return G.units.some(function (u) { return foe(G, u.f, fi) && u.f >= 0 && hd(G.cells[u.c], c) <= 2; }); };
  // asker: yiyecek ve sınır dahilinde
  var cap = armyCap(G, fi);
  // donanma payı: harekât varken ya da kasa doluyken savaş gemisine yer ayır
  var hasPort = G.navy && cities.some(function (c) { return c.port; });
  var wantShips = !hasPort ? 0 : f.inv ? (f.gold > 300 ? 3 : 2) : f.gold > 400 ? 2 : 1;
  var haveShips = G.units.filter(function (u) { return u.f === fi && isNaval(u); }).length;
  if (hasPort && f.gold > 120) cap -= Math.max(0, Math.min(wantShips - haveShips, Math.floor(cap / 6)));
  var order = cities.concat(castles.filter(threatened)).sort(function (a, b) { return threatened(b) - threatened(a) || b.lv - a.lv; });
  order.forEach(function (c) {
    if (myUnits >= cap) return;
    if (foodNet < 0 && f.food < 3 && !threatened(c)) return;
    var near = { kilic: 0, okcu: 0, atli: 0 };
    G.units.forEach(function (u) { if (foe(G, u.f, fi) && u.f >= 0 && hd(G.cells[u.c], c) <= 4 && near[u.type] !== undefined) near[u.type]++; });
    var want = near.atli > near.okcu && near.atli > near.kilic ? 'kilic' : near.kilic > near.okcu ? 'okcu' : (c.smith ? 'atli' : 'kilic');
    if (!recruitInfo(G, c, want).ok) want = recruitInfo(G, c, 'kilic').ok ? 'kilic' : 'okcu';
    // özel birlik: ara sıra, çağına uygun yerde
    if (R() < 0.3 && f.gold > 110 && recruitInfo(G, c, 'ozel').ok && (G.era === 1 ? near.kilic + near.atli > 0 : G.era === 2 || nearFoeCity(G, c, fi))) want = 'ozel';
    var keep = threatened(c) ? 0 : 10;
    if (recruitInfo(G, c, want).ok && f.gold - UT[want].cost.g >= keep) { recruit(G, c.i, want); myUnits++; foodNet--; }
  });
  // gemi: denizli haritada ara sıra
  if (G.navy && f.gold > 120) {
    var ports = cities.filter(function (c) { return c.port; });
    // önce harekâtın dışındaki limanlardan: harekât limanı askere açık kalsın
    ports.sort(function (a, b) { return (f.inv ? (a.i === f.inv.port) - (b.i === f.inv.port) : 0); });
    ports.forEach(function (pc) { if (haveShips < wantShips && f.gold > 120 && recruitInfo(G, pc, 'kadirga').ok) { recruit(G, pc.i, 'kadirga'); haveShips++; } });
  }
  // ticaret
  if (foodNet < 0 && f.food + foodNet < 2) { trade(G, fi, 'buyFood'); }
  if (f.food > 40 && f.gold < 40) trade(G, fi, 'sellFood');
  if (f.iron < 2 && f.gold > 160) trade(G, fi, 'buyIron');
  // kule: tehdit altındaki şehre komşu boş araziye
  if (f.gold > 90 && !f.towerBuilt) {
    var spot = null;
    G.cells.forEach(function (c) {
      if (c.t !== 1 || c.f !== fi || unitAt(G, c.i)) return;
      var nearCity = c.nb.some(function (j) { var n = G.cells[j]; return n.f === fi && (n.t === 3 || n.t === 4); });
      var front = G.units.some(function (u) { return foe(G, u.f, fi) && u.f >= 0 && hd(G.cells[u.c], c) <= 2; });
      if (nearCity && front && (!spot || c.mt > spot.mt)) spot = c;
    });
    if (spot) buildTower(G, spot.i, fi, f.gold > 150 && f.iron >= 3 ? 'kule3' : f.gold > 110 && f.iron >= 2 ? 'kule2' : 'kule');
  }
  // yiyecek: tarla geliştir
  if (foodNet < 1) {
    G.cells.forEach(function (c) { if (c.f === fi && c.t === 2 && c.lv < 2 && f.gold >= FARM_COST + 10) upgrade(G, c.i, 'farm'); });
  }
  // başkent ve şehirler
  cities.sort(function (a, b) { return b.cap - a.cap || b.lv - a.lv; });
  cities.forEach(function (c) {
    var ui = upgradeInfo(G, c, 'city');
    if (ui && ui.ok && f.gold - ui.g >= 40 && (c.lv < 5 || f.gold > 500)) upgrade(G, c.i, 'city');
    var si = upgradeInfo(G, c, 'smith');
    if (c.cap && si && si.ok && f.gold - si.g >= 40) upgrade(G, c.i, 'smith');
    if (G.navy && c.coast && !c.port && f.gold > 120 && (f.gold > 350 || !cities.some(function (x) { return x.port; }))) upgrade(G, c.i, 'port');
    // isyan riski olan şehre mabet, zenginse konak; çok zenginse gelir için de yapar
    var rv = revoltChance(G, c);
    if (!c.temple && (rv >= 0.03 || f.gold > 260) && f.gold - CIVIC.temple.g >= 40) upgrade(G, c.i, 'temple');
    if (!c.hall && (rv >= 0.05 || f.gold > 320) && f.gold - CIVIC.hall.g >= 60) upgrade(G, c.i, 'hall');
  });
  G.cells.forEach(function (c) {
    if (c.f === fi && c.t === 4 && threatened(c)) { var ci = upgradeInfo(G, c, 'castle'); if (ci && ci.ok && f.gold - ci.g >= 20) upgrade(G, c.i, 'castle'); }
  });
}
function aiUnit(G, u, DM, DMn, R) {
  var fi = u.f, c0 = G.cells[u.c];
  if (UT[u.type].tower) {
    if (!UT[u.type].tAtk || u.acted || u.build) return null;
    var tb = null;
    G.units.forEach(function (e) { if (canAttack(G, u, e)) { var p = predict(G, u, e); var v = p.dmg - p.back * 1.2 + (p.kill ? 30 : 0); if (!tb || v > tb.v) tb = { v: v, e: e }; } });
    if (tb && tb.v > 0) { aiAttack(G, u, tb.e, R); return 'attack'; }
    return null;
  }
  var res = reach(G, u);
  if (UT[u.type].fly) Object.keys(res).forEach(function (k) { if (res[k].pass && +k !== u.c) delete res[k]; });
  // eğitim seferi: ilk turlarda oyuncunun şehirlerine girilmez
  if (G.soft && G.turn < G.grace) Object.keys(res).forEach(function (k) { var c = G.cells[k]; if (c.f === G.player && c.t >= 3 && +k !== u.c) delete res[k]; });
  // önce boş düşman şehri / kalesi: içeri gir
  var grab = takeEmpty(G, u, res);
  if (grab !== null) {
    moveUnit(G, u, grab);
    res = reach(G, u); c0 = G.cells[u.c];
    var t2 = null;
    G.units.forEach(function (e) { if (canAttack(G, u, e)) { var p = predict(G, u, e); var v = p.dmg - p.back; if (!t2 || v > t2.v) t2 = { v: v, e: e }; } });
    if (t2 && t2.v > 0) aiAttack(G, u, t2.e, R);
    return 'move';
  }
  // savunma: tehdit altındaki şehirde tek birlik ise yerinde kal ve sadece saldır
  // yalnız savunucu kalır; arkasında en az iki dost birlik varsa ileri çıkabilir
  var backup = G.units.filter(function (x) { return x.f === fi && x.id !== u.id && !UT[x.type].tower && hd(G.cells[x.c], c0) <= 2; }).length;
  var hold = (c0.t === 3 || c0.t === 4) && c0.f === fi && landThreat(G, c0, fi, c0.cap ? 3 : 2) && u.hp > 20 && backup < 2;
  // köprübaşı: denizden alınan şehirdeki birlik birkaç tur yerinden ayrılmaz
  if (G.factions[fi].beach && G.factions[fi].beach.c === u.c && !u.emb) hold = true;
  var inv = DM.invs.filter(function (m) { return m.ids[u.id]; })[0] || null, strike = inv && inv.v.ph === 3;
  var best = null;
  // ordu dolduysa bekleyerek bir şey kazanılmaz: kuşatmaya giriş (kendini öldürmeyen saldırılar da yapılır)
  var full = armySize(G, fi) >= armyCap(G, fi) - 1 && u.hp >= 70;
  var cand = hold ? [u.c] : Object.keys(res).map(Number);
  var enemies = G.units.filter(function (e) { return foe(G, e.f, fi); });
  cand.forEach(function (ci) {
    if (ci !== u.c && unitAt(G, ci)) return;
    var r = res[ci]; if (!r) return;
    if (inv && inv.v.ph < 3 && u.emb && !r.emb) return; // harekât toplanmadan karaya çıkma
    if (r.emb && !u.emb) return; // saldırı adayı olarak gemi binişini sayma
    var save = u.c, saveEmb = u.emb; u.c = ci; u.emb = r.emb ? 1 : 0;
    enemies.forEach(function (e) {
      if (!canAttack(G, Object.assign({}, u, { acted: false }), e)) return;
      var p = predict(G, u, e);
      var ec = G.cells[e.c];
      var val = p.dmg * (e.f < 0 ? 0.7 : UT[e.type].tower ? 0.6 : 1) - p.back * 1.1 + (p.kill ? 35 + (ec.t === 3 ? 45 : ec.t === 4 ? 25 : 0) : 0) - (p.die ? 60 : 0);
      if (e.f === G.player && G.turn < G.grace) return;
      if (genOf(G, e)) val += 8;
      if (full && !p.die && (ec.t === 3 || ec.t === 4)) val += 10;
      if (e.f >= 0 && (ec.t === 3 || ec.t === 4) && DM.off) val += 6 - DM.off[e.f] * 5; // zayıfın son şehrine değil liderin şehrine
      if (strike && !p.die && hd(ec, G.cells[inv.v.tgt]) <= 1) val += 12;
      val -= r.cost * 0.5;
      if (!best || val > best.val) best = { val: val, ci: ci, e: e };
    });
    u.c = save; u.emb = saveEmb;
  });
  if (best && best.val > 6) {
    if (best.ci !== u.c) moveUnit(G, u, best.ci);
    var e = unitById(G, best.e.id);
    if (e && canAttack(G, u, e)) aiAttack(G, u, e, R);
    // atlı zinciri: öldürdükçe yeniden saldır
    for (var z = 0; z < 6 && unitById(G, u.id) && !u.acted; z++) {
      var nx = null;
      G.units.forEach(function (e2) { if (canAttack(G, u, e2)) { var p2 = predict(G, u, e2); var v2 = p2.dmg - p2.back * 1.2 + (p2.kill ? 30 : 0) - (p2.die ? 60 : 0); if (!nx || v2 > nx.v) nx = { v: v2, e: e2 }; } });
      if (!nx || nx.v < 8) break;
      aiAttack(G, u, nx.e, R);
    }
    // atlı takibi: boşalan şehre gir
    if (unitById(G, u.id) && u.chase && u.mp > 0) { var g2 = takeEmpty(G, u, reach(G, u)); if (g2 !== null) moveUnit(G, u, g2); }
    return 'attack';
  }
  if (hold) return null;
  // zayıf birlik: kendi şehrine çekil
  if (u.hp < 40 && !u.emb && !isNaval(u)) {
    var safe = null;
    Object.keys(res).map(Number).forEach(function (ci) { var c = G.cells[ci]; if ((ci === u.c || !unitAt(G, ci)) && c.f === fi && (c.t === 3 || c.t === 4) && (!safe || res[ci].cost < res[safe].cost)) safe = ci; });
    if (safe !== null && safe !== u.c) { moveUnit(G, u, safe); return 'move'; }
    if (safe === u.c) return null;
  }
  if (inv) { var im = invMove(G, u, inv, res); if (im !== undefined) return im; }
  // çıkarma: denizdeki nakliye tek başına karaya atılmasın; bir tur yakındaki dost gemileri beklesin
  if (u.emb) {
    u.sea = (u.sea || 0) + 1;
    var nearFriend = G.units.some(function (x) { return x.id !== u.id && x.f === fi && (x.emb || isNaval(x)) && hd(G.cells[x.c], c0) <= 2; });
    if (!nearFriend && u.sea < 2 && DM[u.c] !== undefined && DM[u.c] <= 2) return null;
  } else u.sea = 0;
  // savaş gemisi: kendi nakliyesi varsa ona eşlik et
  if (isNaval(u)) {
    if (DM.invs.some(function (m) { return u.c === m.v.port; })) { var out = Object.keys(res).map(Number).filter(function (ci) { return !G.cells[ci].t && !unitAt(G, ci); })[0]; if (out !== undefined) { moveUnit(G, u, out); return 'move'; } }
    var conv = G.units.filter(function (x) { return x.f === fi && x.emb; })[0];
    if (conv && hd(G.cells[conv.c], c0) > 2) {
      var bestE = null; Object.keys(res).map(Number).forEach(function (ci) { if (ci === u.c || unitAt(G, ci) || G.cells[ci].t) return; var dd = hd(G.cells[ci], G.cells[conv.c]); if (!bestE || dd < bestE.d) bestE = { d: dd, ci: ci }; });
      if (bestE && bestE.d < hd(c0, G.cells[conv.c])) { moveUnit(G, u, bestE.ci); return 'move'; }
    }
  }
  // ilerle
  var D = isNaval(u) ? DMn : DM;
  if (!isNaval(u) && !u.emb && DM.land && DM.land[u.c] !== undefined && !(c0.port && c0.f === fi && R() < 0.5)) D = DM.land;
  var bestM = null, here = D[u.c] !== undefined ? D[u.c] : 999;
  Object.keys(res).map(Number).forEach(function (ci) {
    if (ci === u.c || unitAt(G, ci)) return;
    if (res[ci].emb && !u.emb && seaDanger(G, ci, fi) > 1) return; // fırsatçı çıkış: yalnız su güvenliyse
    if (isNaval(u) && DM.invs.some(function (m) { return ci === m.v.port; })) return;
    var d = D[ci] !== undefined ? D[ci] : 999;
    var c = G.cells[ci];
    var hostile = c.t && foe(G, c.f, fi);
    var sc = d - (hostile ? 0.6 : 0) - (c.t === 3 && hostile ? 3 + (c.res ? 1.5 : 0) : 0) + (R() * 0.3);
    if (!isNaval(u) && !res[ci].emb && enemyAdj(G, ci, fi) && u.hp < 60) sc += 1.5;
    if (!bestM || sc < bestM.sc) bestM = { sc: sc, ci: ci };
  });
  // şehri boş bırakma: başkentteyse ve başka koruyucu yoksa bekle
  if (c0.t === 3 && c0.cap && c0.f === fi && G.units.filter(function (x) { return x.f === fi && hd(G.cells[x.c], c0) <= 1; }).length <= 1 && R() < 0.7) return null;
  if (bestM && bestM.sc < here - 0.1) { moveUnit(G, u, bestM.ci); return 'move'; }
  return null;
}

/* ---------- çıkarma harekâtı ----------
   f.inv = { port, tgt, need, ids, ph, t0, pt }: ph 0 limanda toplan, 1 sırayla bin ve kıyıda bekle, 2 birlikte aç, 3 vur.
   Harekât dışındaki birlik de limandan fırsatçı çıkabilir ama yalnız su güvenliyse; alınan şehir f.beach ile birkaç tur elde tutulur. */
function seaMap(G, tgt, fi) {
  // hedefin kıyısından geriye deniz uzaklığı
  var D = {}, q = [];
  G.cells[tgt].nb.forEach(function (j) { if (!G.cells[j].t) { D[j] = 1; q.push(j); } });
  while (q.length) {
    var ci = q.shift();
    G.cells[ci].nb.forEach(function (j) { var n = G.cells[j]; if (D[j] !== undefined || (n.t && !(n.strait && n.f === fi))) return; D[j] = D[ci] + 1; q.push(j); });
  }
  return D;
}
function landMass(G, from) {
  var L = {}, q = [from]; L[from] = 1;
  while (q.length) { var c = G.cells[q.pop()]; c.nb.forEach(function (j) { if (G.cells[j].t && !L[j]) { L[j] = 1; q.push(j); } }); }
  return L;
}
/* bir deniz hücresindeki nakliyeyi gelecek tur vurabilecek düşman sayısı (yakındaki gemiler ve kıyı okçuları) */
function seaDanger(G, ci, fi) {
  var c = G.cells[ci], n = 0;
  G.units.forEach(function (e) {
    if (e.emb || !foe(G, e.f, fi) || e.f < 0) return;
    var T = UT[e.type], d = hd(G.cells[e.c], c);
    if (T.naval) { if (d <= T.mv + T.rng - 1) n += 1; }
    else if (T.tower ? T.tAtk && d <= T.rng : T.rng > 1 && d <= T.rng + 1) n += 1;
  });
  return n;
}
function invFree(G, u, fi) {
  if (u.f !== fi || u.emb || isNaval(u) || UT[u.type].tower || u.hp < 60) return false;
  var c = G.cells[u.c];
  return !((c.t === 3 || c.t === 4) && landThreat(G, c, fi, 3));
}
var INV_SLOTS = ['inv', 'inv2', 'inv3']; // aynı anda en fazla üç harekât
function invPlan(G, fi, DM, R, key) {
  var f = G.factions[fi], v = f[key], busy = {}, busyP = {}, busyT = {};
  INV_SLOTS.forEach(function (k) { if (k !== key && f[k]) { busyP[f[k].port] = 1; busyT[f[k].tgt] = 1; f[k].ids.forEach(function (id) { busy[id] = 1; }); } });
  if (f.beach && (f.beach.until < G.turn || G.cells[f.beach.c].f !== fi)) f.beach = null;
  if (v) {
    v.ids = v.ids.filter(function (id) { var u = unitById(G, id); return u && u.f === fi; });
    var tc = G.cells[v.tgt], afloat = v.ids.some(function (id) { return unitById(G, id).emb; });
    if (tc.f === fi) { f.beach = { c: v.tgt, until: G.turn + 8 }; v = f[key] = null; }
    else if (!foe(G, tc.f, fi) || G.turn - v.t0 > 24 || v.ids.length < (v.ph > 1 ? 1 : Math.min(2, v.need)) || (!afloat && (v.ph > 1 || G.cells[v.port].f !== fi))) v = f[key] = null;
  }
  if (!v) {
    if (!G.navy) return null;
    var ports = G.cells.filter(function (c) { return c.t === 3 && c.f === fi && c.port && !busyP[c.i]; }); if (!ports.length) return null;
    var free = G.units.filter(function (u) { return !busy[u.id] && invFree(G, u, fi); });
    if (!free.length) return null;
    var best = null, cands = [];
    ports.forEach(function (p) {
      var mass = landMass(G, p.i), here = free.filter(function (u) { return mass[u.c] && hd(G.cells[u.c], p) <= 9; });
      if (!here.length || landThreat(G, p, fi, 2)) return;
      var risk = 9; p.nb.forEach(function (j) { if (!G.cells[j].t) risk = Math.min(risk, seaDanger(G, j, fi)); });
      if (risk > 2) return;
      // karada yapacak iş varken ancak ordu dolunca ve ara sıra denize açıl
      var landWork = DM.land[p.i] !== undefined;
      var bold = !landWork || (armySize(G, fi) >= armyCap(G, fi) * 0.5 && R() < 0.75);
      G.cells.forEach(function (t) {
        if (t.t !== 3 || !foe(G, t.f, fi) || mass[t.i] || busyT[t.i] || !t.coast || hd(t, p) > 14) return;
        if (t.f === G.player && G.turn < G.grace) return;
        var def = 0; G.units.forEach(function (e) { if (foe(G, e.f, fi) && !e.emb && !isNaval(e) && hd(G.cells[e.c], t) <= 2) def += e.c === t.i ? 1.5 : 1; });
        // boş ve savunmasız şehre baskın: bir iki birlik yeter; savunulan şehre toplu çıkarma
        var need = def <= 0 ? 1 : def <= 1 ? 2 : Math.min(3, Math.ceil(def) + 1);
        if (here.length < need || (need > 2 && !bold)) return;
        if (f.beach && hd(t, G.cells[f.beach.c]) <= 5) def -= 2; // ikinci dalga köprübaşına
        var sc = hd(t, p) + risk * 3 + def * 2.5 - (t.res ? 3 : 0) - (t.cap ? 2 : 0) + R() * 2;
        cands.push({ sc: sc, p: p.i, t: t.i, need: need, here: here });
      });
    });
    // en iyi hedefe deniz yolu çok uzunsa sıradakine bak
    cands.sort(function (a, b) { return a.sc - b.sc; });
    for (var q = 0; q < Math.min(6, cands.length) && !best; q++) {
      var S = seaMap(G, cands[q].t, fi), start = 99;
      G.cells[cands[q].p].nb.forEach(function (j) { if (S[j] < start) start = S[j]; });
      if (start <= 24) best = cands[q];
    }
    if (!best) return null;
    best.here.sort(function (a, b) { return hd(G.cells[a.c], G.cells[best.p]) - hd(G.cells[b.c], G.cells[best.p]); });
    v = f[key] = { port: best.p, tgt: best.t, need: best.need, ids: best.here.slice(0, best.need).map(function (u) { return u.id; }), ph: 0, t0: G.turn, pt: G.turn };
  }
  if (v.ph <= 1) {
    var pu = unitAt(G, v.port);
    if (pu && pu.f === fi && !isNaval(pu) && !UT[pu.type].tower && pu.hp >= 50 && !busy[pu.id] && v.ids.indexOf(pu.id) < 0) {
      // en uzaktaki henüz binmemiş üyenin yerine geç
      var fr = -1, fd = 1; v.ids.forEach(function (id, i) { var u = unitById(G, id), d = u.emb ? 0 : hd(G.cells[u.c], G.cells[v.port]); if (d > fd) { fd = d; fr = i; } });
      if (fr >= 0) v.ids[fr] = pu.id; else if (v.ids.length < v.need + 1) v.ids.push(pu.id);
    }
  }
  var U = v.ids.map(function (id) { return unitById(G, id); }), M = { v: v, sea: seaMap(G, v.tgt, fi), port: distMap(G, fi, [v.port], false, true), ids: {} };
  v.ids.forEach(function (id) { M.ids[id] = 1; });
  function next(ph) { v.ph = ph; v.pt = G.turn; }
  if (v.ph === 0) {
    var near = U.filter(function (u) { return u.emb || hd(G.cells[u.c], G.cells[v.port]) <= 2; }).length;
    var calm = G.cells[v.port].nb.some(function (j) { return !G.cells[j].t && seaDanger(G, j, fi) <= (v.need > 2 ? 2 : 1); });
    if (calm && (near >= U.length || (G.turn - v.pt > 4 && near >= Math.min(3, v.need)))) next(1); else if (G.turn - v.pt > 9) { f[key] = null; return null; }
  }
  if (v.ph === 1) {
    var on = U.filter(function (u) { return u.emb; }).length;
    if (on === U.length || G.turn - v.pt > U.length + 3) {
      if (on < Math.min(2, v.need)) { f[key] = null; return null; }
      v.ids = U.filter(function (u) { return u.emb; }).map(function (u) { return u.id; }); next(2);
    }
  }
  if (v.ph === 2) {
    var far = 0; v.ids.forEach(function (id) { var u = unitById(G, id), d = M.sea[u.c]; if (u.emb && d > far) far = d; });
    var hot = v.ids.some(function (id) { var u = unitById(G, id); return u.emb && seaDanger(G, u.c, fi) > 0; }); // ateş altında bekleme, hedefe yüklen
    if (far <= 5 || (hot && far <= 9) || v.ids.length < 2 || G.turn - v.pt > 9) next(3);
  }
  return M;
}
/* harekâttaki birliğin yürüyüşü; undefined: olağan davranış sürsün */
function invMove(G, u, M, res) {
  var v = M.v, c0 = G.cells[u.c], best = null;
  function go(score) {
    Object.keys(res).map(Number).forEach(function (ci) { if (ci !== u.c && unitAt(G, ci)) return; var sc = score(ci, res[ci]); if (sc !== null && (!best || sc < best.sc)) best = { sc: sc, ci: ci }; });
    if (best && best.ci !== u.c) { moveUnit(G, u, best.ci); return 'move'; }
    return null;
  }
  if (!u.emb) {
    if (v.ph > 1) return undefined;
    // binmek için turun başında limanda olmak gerekir
    if (v.ph === 1 && u.c === v.port) return go(function (ci, r) { return r.emb ? seaDanger(G, ci, u.f) : ci === u.c ? 3.9 : null; });
    // ph 0: limanın çevresinde bekle, limanın kendisini boş tut
    return go(function (ci, r) { if (r.emb || M.port[ci] === undefined) return null; return v.ph === 0 && ci === v.port ? 1.5 : M.port[ci]; });
  }
  if (v.ph <= 1) {
    // kıyıda bekle: limanın önünü aç ama ayrılma, düşman gemisinden uzak dur
    return go(function (ci, r) {
      if (!r.emb || G.cells[ci].t) return null;
      var d = hd(G.cells[ci], G.cells[v.port]); if (d > 3) return null;
      return Math.abs(d - 2) * 0.5 + seaDanger(G, ci, u.f) * 2;
    });
  }
  if (v.ph === 2) return go(function (ci, r) {
    if (!r.emb || M.sea[ci] === undefined || G.cells[ci].t) return null;
    // hedefin menziline tek başına girme: 4 hücre açıkta toplan
    return Math.abs(M.sea[ci] - 4) + seaDanger(G, ci, u.f) * 0.7;
  });
  // vur: hedefe bitişik karaya in; yer yoksa kıyıya yanaş
  var tc = G.cells[v.tgt];
  return go(function (ci, r) {
    var c = G.cells[ci];
    if (!r.emb) return hd(c, tc) <= 2 ? hd(c, tc) - (c.mt ? 0.4 : 0) : null;
    return M.sea[ci] === undefined ? null : 3 + M.sea[ci];
  });
}

/* karadan en fazla rad adımda ulaşabilen düşman kara birliği var mı (deniz aşırı düşman tehdit sayılmaz) */
function landThreat(G, c0, fi, rad) {
  var seen = {}, q = [[c0.i, 0]]; seen[c0.i] = 1;
  while (q.length) {
    var it = q.shift(), c = G.cells[it[0]];
    if (it[1] > 0) { var e = unitAt(G, c.i); if (e && e.f >= 0 && foe(G, e.f, fi) && !e.emb && !isNaval(e)) return true; }
    if (it[1] >= rad) continue;
    for (var k = 0; k < c.nb.length; k++) { var j = c.nb[k]; if (!seen[j] && G.cells[j].t) { seen[j] = 1; q.push([j, it[1] + 1]); } }
  }
  return false;
}
function takeEmpty(G, u, res) {
  if (isNaval(u)) return null;
  var best = null;
  Object.keys(res).map(Number).forEach(function (ci) {
    var c = G.cells[ci], r = res[ci];
    if (ci === u.c || r.pass || r.emb || unitAt(G, ci) || c.f === u.f) return;
    if (c.t !== 3 && c.t !== 4) return;
    // müttefike ihanet: yalnız çok güçlüyken ve ara sıra
    if (isAlly(G, u.f, c.f) && !(power(G, u.f) >= 2 * power(G, c.f) && G.turn % 4 === 0)) return;
    var sc = (c.t === 3 ? 10 : 5) + (c.cap ? 5 : 0) + (c.res ? 3 : 0) - r.cost;
    if (!best || sc > best.sc) best = { sc: sc, ci: ci };
  });
  return best ? best.ci : null;
}
/* oyuncunun yerine yapay zekâ (testler için) */
function runAI(G, fi, R) { var it = aiTurn(G, fi, R); while (!it.next().done) { } }

/* ---------- meydan savaşı bağlantısı (kurallar meydan.js) ----------
   Yalnız Orta Çağ'da, düz arazide, yaya / okçu / atlı birlikleri arasında. */
var FIELD_TYPES = { kilic: 1, okcu: 1, atli: 1 }, FIELD_MAX = 4;
function fieldUnit(u) { return !!u && !!FIELD_TYPES[u.type] && !u.emb && !u.build; }
/* kuşatma: savunan şehir ya da kaledeyse. Suru aşacak yaya ya da mancınık yoksa savaş yönetilmez */
function siegeOf(G, d) { return !!d && G.cells[d.c].t > 2; }
function siegeUnit(u) { return fieldUnit(u) || (!!u && u.type === 'ozel' && !u.emb && !u.build); }
function siegeOk(G, a, d) {
  if (G.era !== 0 || G.player < 0 || !siegeUnit(a) || !fieldUnit(d) || (a.f !== G.player && d.f !== G.player) || G.cells[a.c].t === 0) return false;
  return fieldSides(G, a, d).a.some(function (u) { return u.type === 'kilic' || u.type === 'ozel'; });
}
function fieldOk(G, a, d) {
  if (siegeOf(G, d)) return siegeOk(G, a, d);
  if (G.era !== 0 || G.player < 0 || !fieldUnit(a) || !fieldUnit(d) || (a.f !== G.player && d.f !== G.player)) return false;
  return [G.cells[a.c], G.cells[d.c]].every(function (c, i) { return (c.t === 1 || c.t === 2 || (i === 0 && c.t > 2)) && !(i && c.mt); });
}
/* çarpışan iki birlik ve yanlarındaki aynı ülkenin birlikleri; şehir ve kaledeki garnizon yerinde kalır */
function fieldSides(G, a, d) {
  var near = {}; G.cells[a.c].nb.concat(G.cells[d.c].nb).forEach(function (j) { near[j] = 1; });
  var sg = siegeOf(G, d), side = function (m) {
    return [m].concat(G.units.filter(function (u) { return u.id !== m.id && u.f === m.f && near[u.c] && (sg && m === a ? siegeUnit(u) : fieldUnit(u)) && G.cells[u.c].t < 3; })
      .sort(function (x, y) { return y.hp - x.hp; }).slice(0, FIELD_MAX - 1));
  };
  return { a: side(a), d: side(d) };
}
function applyField(G, a, d, res) {
  var P = G.player, ids = {}; res.units.forEach(function (r) { ids[r.id] = r; });
  G.log.push({ t: 'field', af: a.f, df: d.f, ac: a.c, dc: d.c, win: res.win, dead: res.units.filter(function (r) { return !r.hp && r.side === 0; }).length, kills: res.units.filter(function (r) { return !r.hp && r.side === 1; }).length });
  var plv = plevneLeft(G, a), sc = siegeOf(G, d) ? G.cells[d.c] : null, attWon = (a.f === P) === (res.win === 0), took = false;
  if (sc && !attWon && d.f === P) G.stats.holdK = (G.stats.holdK || 0) + 1;
  a.acted = true; a.mp = 0; a.run = 0;
  res.units.forEach(function (r) { var u = unitById(G, r.id), g = genOf(G, u); if (u) u.hp = Math.max(0, Math.min(100, r.hp)); if (g) g.gained += 5; });
  res.units.forEach(function (r) {
    var u = unitById(G, r.id); if (!u) return;
    if (r.hp > 0) {
      var g = genOf(G, u);
      if (r.hurt && g) { g.unit = 0; u.gen = 0; g.rest = G.turn + (g.legend ? LEGEND_REST : GEN_REST); G.log.push({ t: 'wounded', f: u.f, gen: g.id, c: u.c }); }
      return;
    }
    var k = unitById(G, r.by);
    if (k && k.hp > 0 && k.f !== u.f) {
      var gk = genOf(G, k); k.kills++; k.won = G.turn; if (gk) gk.gained += 15; if (k.kills % 2 === 0 && k.lvl < 3) k.lvl++;
      if (k.f === P) { G.stats.kills++; if (k.type === 'atli') G.stats.cavK = (G.stats.cavK || 0) + 1; if (k.type === 'okcu') G.stats.rngK = (G.stats.rngK || 0) + 1; }
    } else if (u.f !== P) G.stats.kills++;
    removeUnit(G, u);
  });
  // general savaşta yaralandıysa ek hak da biter
  if (plv && unitById(G, a.id) && genOf(G, a)) plevneNext(a, !unitById(G, d.id));
  // kuşatma kazanıldıysa garnizon çekilir, ayakta kalan bir birlik şehre girer
  if (sc && attWon) {
    var d2 = unitById(G, d.id); if (d2) relocate(G, d2);
    var ent = [a].concat(G.units.filter(function (u) { return u.f === a.f && u.id !== a.id && ids[u.id]; })).filter(function (u) { return unitById(G, u.id) && !ids[u.id].fled && (u.type === 'kilic' || u.type === 'atli') && sc.nb.indexOf(u.c) >= 0; })[0];
    if (ent && !unitAt(G, sc.i)) { ent.c = sc.i; ent.acted = true; ent.mp = 0; ent.moved = true; took = true; capture(G, sc, ent.f); }
  }
  var a2 = took ? null : unitById(G, a.id); // atlı takibi burada da geçerli
  if (a2 && !unitById(G, d.id) && UT[a2.type].pursue) { a2.acted = false; a2.mp = 1; a2.chase = (a2.chase || 0) + 1; }
}
/* botlar oyuncuya saldırınca ekran önce sorabilsin: FIELD_ASK true dönerse saldırı bekletilir ve aiTurn onu dışarı verir */
var FIELD_ASK = null, FIELD_PEND = null;
function aiAttack(G, a, d, R) {
  if (FIELD_ASK && d.f === G.player && fieldOk(G, a, d) && FIELD_ASK(G, a, d)) { FIELD_PEND = { a: a.id, d: d.id }; a.acted = true; return null; }
  return attack(G, a, d, R);
}
if (typeof module !== 'undefined') module.exports = {
  siegeOf: siegeOf, fieldOk: fieldOk, fieldSides: fieldSides, applyField: applyField,
  recordHist: recordHist, setMaps: function (m) { MAPS = m; }, newGame: newGame, endTurn: endTurn, runAI: runAI, aiTurn: aiTurn, reach: reach, moveUnit: moveUnit,
  attack: attack, canAttack: canAttack, predict: predict, recruit: recruit, upgrade: upgrade, upgradeInfo: upgradeInfo, recruitInfo: recruitInfo,
  assignGeneral: assignGeneral, income: income, annexInfo: annexInfo, answerDeal: answerDeal, dealHint: dealHint, dealNeed: dealNeed, annex: annex, isAlly: isAlly, allyCount: allyCount, makeAlly: makeAlly, proposeDeal: proposeDeal, applyDeal: applyDeal, aiOffer: aiOffer, cedeCell: cedeCell, power: power, morale: morale, moraleInfo: moraleInfo, MORALE: MORALE, MORALE_UP: MORALE_UP, LEGENDS: LEGENDS, MAX_GENS: MAX_GENS, ROLE_TYPE: ROLE_TYPE, SKILLS: SKILLS, armyCap: armyCap, armySize: armySize, UPGRADES: UPGRADES, DIFF_MEDAL: DIFF_MEDAL, ANNEX_STEP: ANNEX_STEP, cityShare: cityShare, buildTower: buildTower, trade: trade, tradeInfo: tradeInfo, towerInfo: towerInfo, TOWERS: TOWERS, TRADE_MAX: TRADE_MAX, unitAt: unitAt, GENERALS: GENERALS, LEVELS: LEVELS, canAir: canAir, airStrike: airStrike, splashOf: splashOf, roleOf: roleOf, marked: marked, SPLASH: SPLASH, spyInfo: spyInfo, terrainMul: terrainMul, HANDI: HANDI, handi: handi, lastStand: lastStand, LAST_DEF: LAST_DEF, LAST_N: LAST_N, patchSave: patchSave, CIVIC: CIVIC, civicGold: civicGold, RES: RES, resGold: resGold, RES_IRON: RES_IRON, sabInfo: sabInfo, sabotage: sabotage, sendSpy: sendSpy, assnInfo: assnInfo, assassinate: assassinate, revoltChance: revoltChance, angry: angry, SPY_COST: SPY_COST, ASSN_COST: ASSN_COST, airReady: airReady, airDmg: airDmg, AIR_RANGE: AIR_RANGE, ERA_LEVELS: ERA_LEVELS, levelsOf: levelsOf, setEra: setEra, supplied: supplied, UT: UT, starsFor: starsFor, rng: rng
};
