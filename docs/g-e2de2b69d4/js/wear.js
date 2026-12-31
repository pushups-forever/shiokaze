// 着せ替え。トップス、ボトムス、くつ、髪型、帽子などを1つずつ選ぶ
import { humanGeo, looks } from './people.js';
import { game } from './state.js';

// 色の見本。左から淡い色 → 濃い色
export const COLORS = ['#ffffff', '#e6e1d6', '#b9bcbd', '#7d8387', '#44494d', '#1b1d22', '#f7c6c9', '#e88f9c', '#e0526a', '#c3141f', '#8c1c2b', '#4d1118', '#ffd9b0', '#f3a45e', '#e2672d', '#b84a1c', '#7a4a2c', '#4a2f1d', '#fff0a8', '#ffd34a', '#f0b429', '#c99a2b', '#8a6a1e', '#d8b45a', '#d5efb0', '#9ccf5e', '#5fae3d', '#3f7d5a', '#2a5136', '#5d6b46', '#c3efe8', '#6fd0c5', '#1fa0a8', '#1f7268', '#134a4a', '#8fe0ff', '#cfe4ff', '#7db4ea', '#2f8fe0', '#2f5fa0', '#1f3a7a', '#1f2a44', '#e6d4ff', '#b79ae6', '#8a5ac9', '#5a3a94', '#3a2560', '#c94fb0'];
export const HAIRC = ['#1b1412', '#2b1c14', '#4a2f1d', '#7a5230', '#a8743c', '#d9b45a', '#f3e3a8', '#c9c9c9', '#ffffff', '#b8432f', '#e2672d', '#e88fb8', '#c94fb0', '#8a5ac9', '#2f8fe0', '#1fa0a8', '#5fae3d', '#1f2a44'];
export const SKINS = ['#f7d9c4', '#f0c8a8', '#e8b996', '#dba680', '#c98f68', '#a87048', '#7d5033', '#573522'];
// [番号, 名前, 値段]
export const WEAR = {
  hair: ['髪型', [['short', 'ショート', 0], ['long', 'ロング', 3800], ['bob', 'ボブ', 3200], ['pony', 'ポニーテール', 3500], ['bun', 'おだんご', 3500], ['twin', 'ツインテール', 4200], ['spiky', 'ツンツン', 4500], ['mohawk', 'モヒカン', 6000], ['afro', 'アフロ', 8800], ['top', 'ちょんまげ風', 5200], ['bald', 'スキンヘッド', 1500]]],
  hat: ['帽子', [['', 'なし', 0], ['cap', 'キャップ', 2900], ['back', '後ろかぶりキャップ', 2900], ['beanie', 'ニット帽', 3400], ['straw', '麦わら帽子', 3900], ['cowboy', 'カウボーイハット', 12000], ['tophat', 'シルクハット', 28000], ['phones', 'ヘッドホン', 24000], ['helmet', 'レーサーのヘルメット', 58000], ['crown', '黄金の王冠', 5000000]]],
  face: ['メガネ', [['', 'なし', 0], ['round', '丸メガネ', 6800], ['sun', 'サングラス', 12800], ['visor', 'サイバーバイザー', 88000]]],
  top: ['トップス', [['jacket', 'いつものジャケット', 0], ['tee', 'Tシャツ', 1900], ['tank', 'タンクトップ', 1700], ['long', '長そでシャツ', 3200], ['stripe', 'ラインTシャツ', 2800], ['hoodie', 'パーカー', 6900], ['aloha', 'アロハシャツ', 7800], ['suit', 'スーツ', 68000], ['coat', 'ロングコート', 98000], ['racer', 'レーシングスーツ', 180000]]],
  bot: ['ボトムス', [['jeans', 'ズボン', 0], ['shorts', 'ハーフパンツ', 2400], ['wide', 'ワイドパンツ', 4900], ['skirt', 'スカート', 3900], ['sweat', 'ライン入りジャージ', 4400]]],
  shoe: ['くつ', [['sneak', 'スニーカー', 0], ['high', 'ハイカット', 9800], ['boots', 'ブーツ', 18000], ['dress', '革ぐつ', 32000], ['sandal', 'サンダル', 1500]]],
  acc: ['小物', [['pack', 'リュック', 0], ['', 'なし', 0], ['chain', '金のネックレス', 380000], ['scarf', 'マフラー', 5800], ['cape', 'マント', 45000]]],
  body: ['体', [['m', 'ふつう', 0], ['slim', 'ほっそり', 0], ['big', 'がっしり', 0], ['fem', 'すらり', 0]]],
};
export const FIRST = { hair: 'short', hairC: '#1b1412', hat: '', hatC: '#c3141f', face: '', faceC: '#1b1d22', top: 'jacket', topC: '#e2672d', bot: 'jeans', botC: '#2a3346', shoe: 'sneak', shoeC: '#ffffff', acc: 'pack', accC: '#1f7268', body: 'm', skin: '#dba680' };
export const priceOf = (k, id) => game.wear.has(k + ':' + id) ? 0 : WEAR[k][1].find(q => q[0] === id)?.[2] || 0;
export function toLook(o) {
  const L = { skin: o.skin, hair: o.hairC, hs: o.hair, top: o.topC, bottom: o.botC, shoes: o.shoeC, bulk: { slim: .93, big: 1.24, fem: 1, m: 1.03 }[o.body], fem: o.body === 'fem', plain: 1 };
  if (o.hat) { L.hat = o.hat; L.hatC = o.hatC; if (o.hat === 'cap') L.cap = o.hatC; } if (o.face) { L.face = o.face; L.faceC = o.faceC; }
  ({ jacket() { L.jacket = '#f3eee0'; }, tee() { L.short = 1; }, tank() { L.short = L.tank = 1; }, stripe() { L.short = 1; L.stripe = o.topC === '#ffffff' ? '#1f2a44' : '#ffffff'; }, hoodie() { L.hood = 1; L.bulk *= 1.08; }, aloha() { L.short = L.dots = 1; L.jacket = '#fff6df'; }, suit() { L.jacket = '#ffffff'; L.tie = '#1b1d22'; }, coat() { L.coat = 1; L.jacket = '#23262b'; }, racer() { L.stripe = '#ffffff'; L.arm2 = '#1b1d22'; L.belt = '#1b1d22'; } })[o.top]?.();
  if (o.bot === 'shorts') L.shorts = 1; if (o.bot === 'skirt') L.skirt = 1; if (o.bot === 'wide') L.wide = 1.28; if (o.bot === 'sweat') { L.wide = 1.1; L.side = '#ffffff'; }
  if (o.shoe === 'high') L.shaft = .2; if (o.shoe === 'boots') { L.shaft = .36; L.sole = '#2a2320'; } if (o.shoe === 'dress') L.sole = '#1a1512'; if (o.shoe === 'sandal') L.sandal = 1;
  if (o.acc === 'pack') L.pack = o.accC; if (o.acc) { L.acc = o.acc; L.accC = o.accC; } return L;
}
let last = null;
export function wear(o) { const g = humanGeo(toLook(o)); game.look = { ...o }; looks().hero = g; game.player.hu.mesh.geometry = g; if (last) last.dispose(); last = g; }
// 前の版のセーブにあった着替えセットを、新しい形に直す
const OLD = [null, { top: 'aloha', topC: '#e0526a', bot: 'shorts', botC: '#e6e1d6', shoe: 'sandal', shoeC: '#7a4a2c', acc: '' }, { top: 'suit', topC: '#1b1d22', botC: '#1b1d22', shoe: 'dress', shoeC: '#1b1d22', acc: '' }, { top: 'long', topC: '#5d6b46', botC: '#7a4a2c', hat: 'straw', hatC: '#d8b45a' }, { hairC: '#d9b45a', top: 'stripe', topC: '#2f8fe0', bot: 'sweat', botC: '#1f2a44', acc: '' }, { top: 'long', topC: '#7d8387', botC: '#44494d', hat: 'cap', hatC: '#f0b429', acc: '' }];
export function loadWear(s) { game.wear = new Set(s?.wear || []); const o = { ...FIRST, ...(s?.look || OLD[s?.outfit] || {}) }; for (const k in WEAR) { if (!WEAR[k][1].some(q => q[0] === o[k])) o[k] = FIRST[k]; else if (o[k]) game.wear.add(k + ':' + o[k]); } if (s?.look || s?.outfit) wear(o); else game.look = { ...FIRST }; }
