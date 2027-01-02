// 潮風市: 地形、道路、建物、自宅、空港、宝島
import { chefAt } from './chef.js';
import * as THREE from 'three';
import { lobby, houseRoom, SHOPKIND } from './interior.js';
import { NX, NZ, CITIES, nodeX, nodeZ, blockX, blockZ, isNode, isBridge, NODES, bridgeY, cityAt } from './grid.js';
import { west, showroom, SHOPS, garage, bin, bush } from './west.js';
import { ISLES, south, isles } from './south.js';
import { SITES, siteH, onSite } from './sites.js';
import { digPits } from './pit.js';
import { volPush } from './grid.js';
import { skyTower } from './skytower.js';
import { lot } from './homes.js';
import { game } from './state.js';
import { marinas } from './boats.js';
import { jewel } from './jewel.js';
import { foodBlock } from './food.js';
import { LANDS, EXTRA, EAST_TEXT, east, bayD, gloss, scramble, screens } from './east.js';
import { STATIONS, entrance, monorail } from './transit.js';
import { bankHall } from './bank.js';
import { ESTLAND, estateBase } from './estate.js';
import { bloom } from './decor.js';
import { estateLot, skyLot } from './homes.js';
import { highway } from './highway.js';
import { facade as deco } from './facade.js';
import { sora } from './sora.js';
import { linePush, carve, nearLine } from './roads.js';
import { isleLines } from './lines.js';
import { airDesks } from './air.js';
import { marble } from './estate.js';
import { clamp, lerp, smooth, seeded, fbm, noise, canvasTex, Builder, Colliders, loft, rand } from './util.js';

export const SEA = -1.6, G = .15;                         // 海面と歩道の高さ
export { NX, NZ, nodeX, nodeZ, blockX, blockZ };
export const ISLE = { x: -1300, z: 1500 };
export const POI = {
  home: { x: -200, z: -100 }, homeDoor: { x: -200, z: -100.6 }, bed: { x: -205.2, z: -109.6 }, pc: { x: -195, z: -110.6 },
  garage: { x: -280, z: 64 }, police: { x: -40, z: 71 }, hospital: { x: 120, z: 71 }, bank: { x: 40, z: -22 }, vault: { x: 40, z: -41.6 },
  dealer: { x: 200, z: -14 }, summit: { x: 0, z: -590 }, airport: { x: 440, z: 0 }, harbor: { x: -350, z: 170 }, runway: { x: 640, z: 0 },
  chest: { x: ISLE.x + 118, z: ISLE.z - 88 }, isleStrip: { x: ISLE.x - 30, z: ISLE.z + 60 },
};

/* ---------- 地形 ---------- */
const path = [[0, -244], [0, -300], [42, -350], [-55, -412], [58, -470], [-40, -528], [0, -575]];
export const PATH = (() => {
  const c = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal'), n = 260, L = c.getLength(), o = [];
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), s = i / n * L; o.push({ x: p.x, z: p.z, y: 62 * smooth(0, 1, clamp((s - 58) / (L - 70), 0, 1)) }); }
  return o;
})();
const rectD = (x, z, x0, x1, z0, z1) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
function rawH(x, z) {
  const dx = x - ISLE.x, dz = z - ISLE.z, dr = Math.hypot(dx, dz);
  if (z > 940 && x > 688) return Math.max(-Math.max(0, bayD(x, z) - 5) * .16, -14); if (z > 940 && x > -730) { const d = rectD(x, z, -600, 520, 1000, 1715); return Math.max(-Math.max(0, d - 5) * (z > 1715 ? .06 : .16) + (d > 0 ? noise(x * .05, z * .05) * .5 * smooth(0, 20, d) : 0), -14); }
  if (dr < 420) {
    let h = 3 - Math.max(0, dr - 215) * .13;
    h += 42 * Math.exp(-((dx - 118) ** 2 + (dz + 88) ** 2) / 4200) + 14 * Math.exp(-((dx + 110) ** 2 + (dz + 110) ** 2) / 3000);
    return siteH(SITES.taka, x, z, Math.max(h + (fbm(x * .02, z * .02) - .5) * 5 * smooth(28, 60, Math.abs(dz - 60)), -14));
  }
  const west = x < -380 ? 6 : 1;
  const d = Math.min(rectD(x, z, -380, 380, -300, 685) * west, rectD(x, z, 380, 760, -420, 420) * 1.6, rectD(x, z, -400, 330, -760, -300), rectD(x, z, -1360, -592, -670, 732) * 1.6);
  let h = -Math.max(0, d - 5) * .075 + (d > 0 ? noise(x * .05, z * .05) * .5 * smooth(0, 20, d) : 0);
  const s = -(z + 305), M = (1 - smooth(280, 430, Math.abs(x + 40))) * smooth(0, 150, s) * (1 - smooth(330, 470, s));
  if (M > 0) {
    h += M * (30 + 62 * fbm(x * .008 + 7, z * .008 + 3) + 22 * Math.exp(-(x * x + (z + 590) ** 2) / 20000));
    const ds = Math.hypot(x, z + 595); h = lerp(62, h, smooth(26, 62, ds));
  }
  if (z < -244 && z > -640 && Math.abs(x) < 110) {
    let b = 1e9, y = 0; for (const p of PATH) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < b) { b = q; y = p.y; } }
    h = lerp(y, h, smooth(10, 30, Math.sqrt(b)));
  }
  return Math.max(h, -14);
}
class Patch {
  constructor(x0, z0, nx, nz, s, o = {}) {
    Object.assign(this, { x0, z0, nx, nz, s, o, x1: x0 + nx * s, z1: z0 + nz * s }); const f = o.h || rawH; this.h = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * s, z = z0 + j * s; this.h[j * (nx + 1) + i] = carve(x, z, f(x, z)); }
  }
  at(x, z) {
    const u = (x - this.x0) / this.s, v = (z - this.z0) / this.s; if (u < 0 || v < 0 || u >= this.nx || v >= this.nz) return -14;
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * (this.nx + 1) + i, a = this.h[k], b = this.h[k + 1], c = this.h[k + this.nx + 1], d = this.h[k + this.nx + 2];
    return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g);
  }
  mesh(mat) {
    const P = [], C = [], U = [], I = [], w = this.nx + 1, c = new THREE.Color(), t = new THREE.Color();
    for (let j = 0; j <= this.nz; j++) for (let i = 0; i <= this.nx; i++) {
      const x = this.x0 + i * this.s, z = this.z0 + j * this.s, h = this.h[j * w + i], city = !!cityAt(x, z, -9);
      P.push(x, city ? h - .6 : h, z); U.push(x / 3, z / 3);
      const sl = Math.hypot(this.at(x + 4, z) - this.at(x - 4, z), this.at(x, z + 4) - this.at(x, z - 4)) / 8, n = fbm(x * .03, z * .03);
      c.set('#5f8038').lerp(t.set('#7f9444'), n);
      if (h > 5) c.lerp(t.set('#3b5b2c'), smooth(5, 22, h) * .8);
      c.lerp(t.set('#7d766a'), smooth(.55, .95, sl));
      const sand = this.o.sand ? this.o.sand(x, z, h, n) : Math.max(1 - smooth(-.6, .15, h - n * .3), (z > 654 && z < 860 && x < 380 && x > -380) ? smooth(654, 662, z) : 0, z > 1692 && x > -580 && x < 500 ? smooth(1692, 1700, z) : 0, (z > 900 && h < 2.2 + n * .7) ? 1 : 0);
      c.lerp(t.set('#dcc794'), sand); if (this.o.paint) this.o.paint(c, t, x, z, h, n); if (h < SEA) c.lerp(t.set('#41695f'), smooth(0, 8, SEA - h));
      C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const a = j * w + i; if (Math.max(this.h[a], this.h[a + 1], this.h[a + w], this.h[a + w + 1]) <= -13.9) continue; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
}

/* ---------- テクスチャ ---------- */
function speckle(base, amt, n = 9000, s = 256) {
  return canvasTex(s, s, (g) => { g.fillStyle = base; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { const v = Math.random() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * amt})`; const r = 1 + Math.random() * 2; g.fillRect(Math.random() * s, Math.random() * s, r, r); } });
}
function facade(style) {
  const N = 8, S = 128, W = N * (style === 4 ? 64 : S), R = seeded(style * 77 + 5);
  const lit = Array.from({ length: 64 }, () => R() < [.32, .4, .5, .35, .4][style] ? R.pick(['#ffd9a0', '#ffe9c8', '#fff3dc', '#cfe4ff']) : null);
  const tone = Array.from({ length: 64 }, () => R());
  const paint = kind => canvasTex(W, W, g => { if (style === 4) g.scale(.5, .5);
    const wall = { map: ['#c8ccd0', '#d8d4cc', '#e4ded4', '#c9b7a4', '#dfe8ee'][style], em: '#000', orm: ['#006680', '#00d800', '#00d800', '#009000', '#005590'][style], h: '#ccc' }[kind];
    g.fillStyle = wall; g.fillRect(0, 0, N * S, N * S);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i * S, y = j * S, k = j * N + i, L = lit[k];
      const win = (a, b, w, h) => {
        if (kind === 'map') { const q = g.createLinearGradient(0, y + b, 0, y + b + h), t = 34 + tone[k] * 34; q.addColorStop(0, `rgb(${t + 40},${t + 58},${t + 72})`); q.addColorStop(1, `rgb(${t},${t + 14},${t + 24})`); g.fillStyle = q; g.fillRect(x + a, y + b, w, h); if (tone[k] > .6) { g.fillStyle = 'rgba(235,228,212,.55)'; g.fillRect(x + a, y + b, w * (tone[k] - .45), h); } }
        else if (kind === 'em') { if (L) { g.fillStyle = L; g.fillRect(x + a, y + b, w, h); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + a, y + b + h * .55, w * tone[k], h * .45); } }
        else if (kind === 'h') { g.fillStyle = '#fff'; g.fillRect(x + a - 5, y + b - 5, w + 10, h + 10); g.fillStyle = '#444'; g.fillRect(x + a, y + b, w, h); }
        else { g.fillStyle = '#001a99'; g.fillRect(x + a, y + b, w, h); }
      };
      if (style === 0) { win(3, 6, S - 6, 92); if (kind === 'map') { g.fillStyle = '#5d6a74'; g.fillRect(x, y + 98, S, 30); g.fillStyle = '#e8ecee'; g.fillRect(x, y, 3, S); g.fillRect(x, y + 98, S, 2); } }
      if (style === 4) { win(4, 4, S - 8, 106); if (kind === 'map') { const q = g.createLinearGradient(x, y, x + S, y + 110); q.addColorStop(0, 'rgba(200,222,235,.6)'); q.addColorStop(.5, 'rgba(130,160,180,.4)'); q.addColorStop(1, 'rgba(70,95,115,.4)'); g.fillStyle = q; g.fillRect(x + 4, y + 4, S - 8, 106); g.fillStyle = '#9fb2bf'; g.fillRect(x, y + 110, S, 18); g.fillStyle = '#f3f7fa'; g.fillRect(x, y, 4, S); } }
      if (style === 1) { win(18, 26, 92, 66); if (kind === 'map') { g.fillStyle = '#8d8a84'; g.fillRect(x + 62, y + 26, 4, 66); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 14, y + 92, 100, 6); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, y + 124, S, 4); } }
      if (style === 2) {
        win(10, 16, 108, 76); if (kind === 'map') {
          g.fillStyle = '#6b6f72'; g.fillRect(x + 62, y + 16, 4, 76); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, S, 14);
          g.fillStyle = '#efe9df'; g.fillRect(x, y + 74, S, 44); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + 118, S, 10); g.fillStyle = '#b9b2a6'; g.fillRect(x, y + 72, S, 4); g.fillRect(x, y, 5, S);
          if (tone[k] > .5) { g.fillStyle = ['#e8eef4', '#7fa8c9', '#d78a7c', '#e9d9a6'][k % 4]; g.fillRect(x + 24 + tone[k] * 20, y + 30, 26, 38); }
          if (k % 3 === 0) { g.fillStyle = '#dfe2e2'; g.fillRect(x + 84, y + 48, 32, 25); g.fillStyle = '#8b9194'; g.beginPath(); g.arc(x + 97, y + 60, 9, 0, 7); g.fill(); }
        } else { g.fillStyle = kind === 'em' ? '#000' : kind === 'h' ? '#fff' : '#00d800'; g.fillRect(x, y + 74, S, 44); }
      }
      if (style === 3) { if (kind === 'map') { for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { g.fillStyle = `rgba(${90 + R() * 60},${60 + R() * 40},${45 + R() * 30},.35)`; g.fillRect(x + c * 16 + 1, y + r * 8 + 1, 14, 6); } } win(28, 24, 72, 74); if (kind === 'map') { g.strokeStyle = '#efe7db'; g.lineWidth = 5; g.strokeRect(x + 28, y + 24, 72, 74); g.fillStyle = '#efe7db'; g.fillRect(x + 22, y + 98, 84, 7); } }
    }
  }, { srgb: kind !== 'orm' && kind !== 'h' });
  const orm = paint('orm');
  return new THREE.MeshStandardMaterial({ map: paint('map'), emissiveMap: paint('em'), emissive: '#ffffff', emissiveIntensity: 0, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: .75, vertexColors: true, envMapIntensity: 1, bumpMap: paint('h'), bumpScale: 4 });
}
export const SIGN_TEXT = () => [...H_SIGNS, ...V_SIGNS, ...BIG, ...BIG2, ...BIG3].join("") + EAST_TEXT();
const JP = '"Dela Gothic One","Hiragino Kaku Gothic StdN","Noto Sans JP","Yu Gothic",sans-serif';
const H_SIGNS = ['ラーメン潮や', '薬 みなと堂', '喫茶しおさい', '焼肉 大漁', 'カラオケ夕凪', '書店うみねこ', '花屋こもれび', 'パン工房むぎ', '不動産ナギ', '歯科ハマダ', '電器のタカラ', '寿司 波平丸', '銃砲たてがみ', '釣具マルイソ', '古着カモメ', '整体ほぐし庵'];
const V_SIGNS = ['居酒屋', '麻雀', 'カラオケ', '焼き鳥', 'ホテル', '英会話', '喫茶', '占い', '銭湯', '居酒屋', '囲碁', '学習塾', 'ゲーム', '質屋', '温泉', '酒場'];
const SCOL = [['#c8302a', '#fff'], ['#f5f0e4', '#1c2a55'], ['#17695f', '#fff4d8'], ['#f3b61f', '#2a1a10'], ['#22335f', '#ffe27a'], ['#fff', '#c8302a'], ['#7a2f5e', '#fff'], ['#efe4cc', '#6b2b16']];
const signsH = () => canvasTex(1024, 1024, g => { H_SIGNS.forEach((t, k) => { const x = (k % 2) * 512, y = Math.floor(k / 2) * 128, c = SCOL[(k * 3) % 8]; g.fillStyle = c[0]; g.fillRect(x, y, 512, 128); g.strokeStyle = c[1]; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 494, 110); g.fillStyle = c[1]; g.font = `74px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 68, 460); }); }, { repeat: false });
const signsV = () => canvasTex(1024, 1024, g => { V_SIGNS.forEach((t, k) => { const x = (k % 8) * 128, y = Math.floor(k / 8) * 512, c = SCOL[(k * 5 + 2) % 8], n = [...t]; g.fillStyle = c[0]; g.fillRect(x, y, 128, 512); g.strokeStyle = c[1]; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, 114, 498); g.fillStyle = c[1]; g.textAlign = 'center'; g.textBaseline = 'middle'; const s = Math.min(92, 460 / n.length); g.font = `${s}px ${JP}`; n.forEach((ch, i) => g.fillText(ch === 'ー' ? '｜' : ch, x + 64, y + 256 + (i - (n.length - 1) / 2) * s * 1.06)); }); }, { repeat: false });
const BIG = ['ナギマート', '潮風銀行', '潮風警察署', '潮風病院', 'ゲンさんの車庫', '塗装のヌリカエ', '真鯛モーターズ', '潮風空港', '潮風神社', '宝島', '黒潮オート', 'カモメ中古車', '月見信用金庫', '貸しガレージ', 'ツキミサーキット', '黒船銀行', 'うさぎ銀行', '星浜中央銀行', 'みなと信託銀行', 'きんとき銀行', '白鯨モータース', 'かぐや自動車', '龍宮スーパーカーズ', '星浜インポート', 'ロイヤル金剛', 'スカイタワー星浜', '売地 ナギ不動産', '椰子ノ島リゾート', '火の島温泉', '宝石の真珠堂', 'ジュエリー月光', 'ダイヤ星雲'];
const BIGC = [['#ffffff', '#0d7a6b'], ['#12304f', '#f1e3bd'], ['#e9ecef', '#1b2c4f'], ['#ffffff', '#c22f2f'], ['#e2a11a', '#231a12'], ['#e4572e', '#ffffff'], ['#b0202a', '#ffffff'], ['#14507a', '#ffffff'], ['#a3261c', '#ffe9b8'], ['#5b3b1c', '#ffe08a'], ['#111416', '#e8c46a'], ['#1f7f9a', '#ffffff'], ['#3b2a5c', '#ffe9a8'], ['#39464b', '#ffd34a'], ['#d2382a', '#ffffff'], ['#1d1f24', '#e9d9a6'], ['#f6e7ec', '#a8325a'], ['#0f3d5c', '#ffffff'], ['#1c6b5a', '#fff4d8'], ['#c99a1f', '#3a1410'], ['#f2f5f7', '#1b4a6b'], ['#4a2f6b', '#ffe9a8'], ['#0e4d52', '#ffd86b'], ['#b3131f', '#ffffff'], ['#15181b', '#d8b45a'], ['#1b3444', '#dff1ff'], ['#e2672d', '#ffffff'], ['#f7f2e6', '#1f7f9a'], ['#7a2a1a', '#ffe0b0'], ['#f4eef0', '#2a2440'], ['#1f1b3a', '#f0d9a6'], ['#0f3a4a', '#e8f6ff']];
const BIG2 = ['金剛銀行', '夜桜銀行', '雪うさぎ銀行', '金剛グランドホテル', 'のりもの王国', '夜桜オート', '雪華モータース', '金剛消防署', '地下鉄', 'モノレール', '大観覧車', '夜桜五重塔', '雪華温泉', '金剛モータース', '夜桜座', 'そらの港'];
const BIG3 = ['ファミレスひなた', 'バーガー岬', '回転ずし うず潮', 'ステーキ牧場', 'カレー灯台', 'しおかぜ横丁', 'きせかえ堂', 'タイヤの黒丸', '天空の塔', '潮風ハイウェイ', '出口', '入口', 'きっぷうりば', '月面モーターズ', '改札', '料金所'], BIG3C = [['#f3b61f', '#5a1f10'], ['#c3141f', '#ffe27a'], ['#ffffff', '#1f5fa8'], ['#2a1a12', '#ffb45a'], ['#7a3f12', '#ffd34a'], ['#1b1d24', '#ff7a4a'], ['#f7e6ee', '#a8325a'], ['#17191b', '#f0c419'], ['#0f2f4a', '#e8f6ff'], ['#0b7a4a', '#ffffff'], ['#f0c419', '#17191b'], ['#1f6fb5', '#ffffff'], ['#17695f', '#ffffff'], ['#15181b', '#b9e6ff'], ['#ffffff', '#17695f'], ['#6a2f8f', '#ffffff']];
BIGC.push(['#111416', '#ffd86b'], ['#8f1f4a', '#ffe0ec'], ['#e6f1f7', '#1f5f8a'], ['#1b1a16', '#ffd98a'], ['#f0a51e', '#1b1d20'], ['#2a1436', '#ff9ad2'], ['#dfeef6', '#123a5a'], ['#c3141f', '#ffffff'], ['#1f6fb5', '#ffffff'], ['#1fa0a8', '#ffffff'], ['#ffffff', '#e2467a'], ['#7a1f1a', '#ffe0a0'], ['#1f5f8a', '#ffffff'], ['#15181b', '#e8c46a'], ['#5a1440', '#ffd34a'], ['#14507a', '#ffffff']);
const signsB = (BIG, o, C) => canvasTex(1024, 128 * BIG.length, g => BIG.forEach((t, i) => { const k = i + o, y = i * 128, c = C ? C[i] : BIGC[k]; g.fillStyle = c[0]; g.fillRect(0, y, 1024, 128); if (!k && !C) { g.fillStyle = '#f08a24'; g.fillRect(0, y, 1024, 18); g.fillStyle = '#0d7a6b'; g.fillRect(0, y + 104, 1024, 24); } g.fillStyle = c[1]; g.font = `84px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, y + 64, 980); }), { repeat: false });
const shopTex = () => canvasTex(1024, 256, (g) => { for (let k = 0; k < 4; k++) { const x = k * 256; g.fillStyle = '#3a3a3c'; g.fillRect(x, 0, 256, 256); const q = g.createLinearGradient(0, 60, 0, 236); q.addColorStop(0, '#5d6f78'); q.addColorStop(1, '#27323a'); g.fillStyle = q; g.fillRect(x + 8, 60, 150, 176); g.fillStyle = k % 2 ? '#8b9298' : '#4b5b63'; g.fillRect(x + 168, 60, 80, 188); if (k % 2) { g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 16; i++) g.fillRect(x + 168, 62 + i * 12, 80, 3); } g.fillStyle = ['#d8b27a', '#c56c5a', '#e8e0d0', '#7ba08c'][k]; for (let i = 0; i < 5; i++) g.fillRect(x + 16 + i * 28, 168 + (i % 3) * 8, 20, 62); } });

/* ---------- 木 ---------- */
// 葉のついた枝のカードをたくさん重ねて茂みにする。左上のすみは幹用の不透明な部分
const leafTex = () => canvasTex(256, 256, g => { g.clearRect(0, 0, 256, 256); const R = seeded(9); for (let i = 0; i < 150; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 104, x = 128 + Math.cos(a) * r, y = 132 + Math.sin(a) * r * .95, v = 150 + R() * 105; g.save(); g.translate(x, y); g.rotate(R() * 6.28); g.fillStyle = `rgb(${v},${v},${v * .9})`; g.beginPath(); g.ellipse(0, 0, 5 + R() * 4, 13 + R() * 6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 12); g.stroke(); g.restore(); } g.fillStyle = '#fff'; g.fillRect(0, 0, 18, 18); }, { repeat: false });
const solidUV = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .02, .98); return g; };
function foliage(trunk, n, at, col) {
  const b = new Builder({}, 0), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1), c0 = new THREE.Color(col); for (const [g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of trunk) b.at('a', solidUV(g), x, y, z, c, ry, 1, 1, 1, rx, rz); const o = b.b.get('a');
  for (let k = 0; k < n; k++) { const [x, y, z, s, m] = at(k), N = new THREE.Vector3(x - m[0], y - m[1], z - m[2]).normalize(); q.setFromUnitVectors(up, new THREE.Vector3(N.x + noise(k, 1) - .5, N.y * .6 + noise(k, 5) - .3, N.z + noise(k, 9) - .5).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(up, k * 1.7)); const i = o.p.length / 3, l = .55 + .45 * (N.y * .5 + .5) + (noise(k * 3.1, 4) - .5) * .3; for (const [a, e, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { const P = new THREE.Vector3(a * s * .62, e * s * .62, 0).applyQuaternion(q); o.p.push(x + P.x, y + P.y, z + P.z); o.n.push(N.x, N.y, N.z); o.u.push(u === 0 && v === 1 ? .08 : u, u === 0 && v === 1 ? .92 : v); o.c.push(c0.r * l, c0.g * l, c0.b * l); } o.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  return Builder.toGeo(o);
}
function blob(r, seed, sy = 1) { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (noise(x * 2.3 / r + seed, z * 2.3 / r + y * 2 / r) - .5) * .55; p.setXYZ(i, x * k, y * k * sy, z * k); const s = .5 + .5 * smooth(-r, r, y) + (noise(x * 5 + seed, z * 5 + y * 4) - .5) * .35; c.push(s, s, s); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }
function merge(parts) { const b = new Builder({}, 0); for (const [g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) b.at('a', g, x, y, z, col, ry, 1, 1, 1, rx, rz); return Builder.toGeo(b.b.get('a')); }
const cyl = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s).translate(0, h / 2, 0);
const TREES = () => ({
  round: foliage([[cyl(.1, .2, 3), '#5b4632'], [cyl(.05, .09, 1.6), '#5b4632', .3, 2.4, .1, 0, 0, -.6], [cyl(.05, .09, 1.6), '#5b4632', -.3, 2.3, -.1, 0, 0, .6]], 120, k => { const a = k * 2.4, y = 1 - 2 * ((k + .5) / 120), q = Math.sqrt(1 - y * y), r = 1.15 + .75 * noise(k * 7.3, 2); return [Math.cos(a) * q * r * 1.1, 3.9 + y * r * .95, Math.sin(a) * q * r * 1.1, 1.15, [0, 3.5, 0]]; }, '#6d9a48'),
  cedar: foliage([[cyl(.06, .26, 7.6), '#54402f']], 130, k => { const t = k / 130, y = 1.5 + t * 6.2, a = k * 2.4, r = (1 - t) * 1.75 + .1; return [Math.cos(a) * r * .75, y, Math.sin(a) * r * .75, 1.5 - t * .7, [0, y - 1, 0]]; }, '#467548'),
  bush: foliage([[cyl(.05, .08, .3), '#5b4632']], 60, k => { const a = k * 2.4, y = 1 - ((k + .5) / 60) * 1.2, q = Math.sqrt(Math.max(0, 1 - y * y)), r = .85 + .3 * noise(k * 5.1, 3); return [Math.cos(a) * q * r * 1.2, .75 + y * r * .8, Math.sin(a) * q * r * 1.2, .8, [0, .4, 0]]; }, '#5c8a3e'),
  palm: merge([[solidUV(cyl(.16, .26, 6.2)), '#8a7355'], ...Array.from({ length: 9 }, (_, i) => { const g = new THREE.PlaneGeometry(.75, 3.2, 1, 5), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = (p.getY(k) + 1.6) / 3.2; p.setXYZ(k, p.getX(k) * (1 - t * .75), .5 * Math.sin(t * 2.6) - t * t * 1.3, t * 3); } g.computeVertexNormals(); return [solidUV(g), i % 2 ? '#5d8b3b' : '#4b7a33', 0, 6.1, 0, 0, i * Math.PI * 2 / 9]; })]),
});

/* ---------- 街をつくる ---------- */
const SMALL = new Set(['mark', 'glow', 'glass', 'dark', 'wood', 'signH', 'signV', 'signC', 'news', 'shop', 'pave', 'grass', ...'gyr'.split('').flatMap(c => ['s' + c + 0, 's' + c + 1])]); // 遠くでは見えない細かい物
export const BANKS = { bank: [1, '潮風銀行'], bank2: [12, '月見信用金庫'], bank3: [15, '黒船銀行'], bank4: [16, 'うさぎ銀行'], bank5: [17, '星浜中央銀行'], bank6: [18, 'みなと信託銀行'], bank7: [19, 'きんとき銀行'], bank8: [32, '金剛銀行'], bank9: [33, '夜桜銀行'], bank10: [34, '雪うさぎ銀行'] };
export class World {
  constructor(scene, quality) {
    this.scene = scene; this.col = new Colliders(); this.col.extra = (...a) => volPush(...a) || linePush(...a); this.group = new THREE.Group(); scene.add(this.group);
    this.parking = []; this.shops = []; this.atms = []; this.vending = []; this.props = []; this.lampPos = []; this.planes = []; this.paintShops = []; this.rng = seeded(20); this.wires = []; this.trees = { round: [], cedar: [], palm: [], bush: [] }; this.hides = []; this.vaults = []; this.dealers = []; this.green = new Map(); this.wetMats = []; this.guards = []; this.baths = []; this.lots = []; this.lifts = []; this.spouts = []; this.steam = []; this.cases = []; this.jewels = []; this.foods = []; this.seats = []; this.marinas = [];
    this.main = new Patch(-560, -860, 180, 215, 8); this.west = new Patch(-1424, -720, 108, 190, 8); this.isle = new Patch(ISLE.x - 400, ISLE.z - 400, 100, 100, 8); this.southP = new Patch(-720, 948, 176, 118, 8); this.patches = [this.main, this.west, this.isle, this.southP, ...[...LANDS, ESTLAND].map(q => new Patch(q.x0, q.z0, q.nx, q.nz, 8, q)), ...ISLES.map(q => q.patch = new Patch(q.px ?? q.x - q.r, q.pz0 ?? q.z - q.r, q.nx ?? Math.ceil(q.r * 2 / q.s), q.nz ?? Math.ceil(q.r * 2 / q.s), q.s, q))];
    this.places = []; this.lights = []; this.boats = []; this.signNames = H_SIGNS; this.materials(); const b = this.b = new Builder(this.mats, 240); this.bi = new Builder(this.mats, 48); this.quality = quality; this.bt = new Builder(this.mats, 0);
    for (const p of this.patches) this.group.add(p.mesh(this.mats.terrain));
    this.inner = new THREE.Group(); this.group.add(this.inner); const flat = ['asphalt', 'pave', 'mark', 'grass', 'glow', 'signH', 'signV', 'signB', 'signC', 'signD', 'led', 'news', 'concrete', ...'gyr'.split('').flatMap(c => ['s' + c + 0, 's' + c + 1])];
    const flush = () => { b.lazy(this.group, flat); this.bi.lazy(this.inner, Object.keys(this.mats)); }; // 寸法だけ控えて、近づいた区画から形にする（showInner）
    this.roads(); this.city(); this.airport(); this.coast(); this.piers(); this.mountain(); this.treasure(); flush(); west(this); flush(); south(this); isles(this); marinas(this); flush(); east(this); monorail(this); flush(); highway(this); isleLines(this); estateBase(this); flush(); estateLot(this); skyLot(this); airDesks(this); flush(); this.airStation(); flush(); this.bt.lazy(this.group, flat); for (const [i, j] of [[4, 3], [4, 4], [-8, 3], [3, 19], [5, 19], [18, 21], [30, 21], [30, 8]]) scramble(this, i, j); flush();
    this.finish();
  }
  // 近くの区画だけを形にして見せ、遠くなった区画は捨てる。1回に作る量は、とつぜん遠くへ移ったとき以外は小分けにする
  showInner(x, y, z, q = 2, all) {
    this.far ||= this.group.children.filter(m => m.isMesh && m !== this.sea && !m.userData.skip).map(m => { if (!m.userData.c) { if (m.isInstancedMesh) m.computeBoundingSphere(); else m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); m.userData.c = m.isInstancedMesh ? m.boundingSphere : m.geometry.boundingSphere; } return m; }); this.nearIn ||= this.inner.children.slice();
    const D = y > 40 ? (q < 2 ? 1500 : 3000) : q < 2 ? 800 : 1150, D2 = y > 40 ? D * (q < 2 ? .4 : .55) : q < 2 ? 300 : 380, jump = all || Math.hypot(x - (this.sx0 ?? 1e9), z - (this.sz0 ?? 1e9)) > 160, L = []; this.sx0 = x; this.sz0 = z; this.sky?.show(x, y, z);
    const see = (m, lim) => { const c = m.userData.c, d = Math.hypot(c.center.x - x, c.center.z - z) - c.radius, on = d < lim; if (!m.userData.rec) { m.visible = on; return; } if (on) { if (m.userData.up) m.visible = true; else L.push([d, m]); } else { m.visible = false; if (m.userData.up && d > lim + 90) { Builder.sleep(m); m.userData.up = 0; } } };
    for (const m of this.nearIn) see(m, y < 45 ? 48 : -1e9); for (const m of this.far) see(m, m.userData.tree ? Math.min(D, m.userData.tree) : SMALL.has(m.name) ? D2 : D);
    if (L.length) { L.sort((a, b) => a[0] - b[0]); let n = q < 2 ? 60000 : 120000; for (const [d, m] of L) { if (!jump && n < 0 && d > 60) break; n -= Builder.wake(m); m.userData.up = 1; m.visible = true; } }
    for (const c of this.cases) c.g.visible = Math.hypot(c.x - x, c.z - z) < 60 && y < 45 && c.cd <= game.clock; if (jump || Math.hypot(x - this.px, z - this.pz) > 40) this.nearProps(x, z);
  }
  airStation() { const s = STATIONS.find(s => !s.b); entrance(this, s, s.x, s.z); this.planes.push({ type: 'bizjet', x: 560, z: 120, h: Math.PI / 2 }, { type: 'acro', x: 560, z: 150, h: Math.PI / 2 }, { type: 'bizjet', x: 530, z: -165, h: Math.PI / 2 }, { type: 'ufo', x: ISLE.x + 60, z: ISLE.z + 60, h: 0 }); this.parking.push({ x: 160, z: 109, h: 0, type: 'fire', show: 1 }, { x: 140, z: 88, h: 0, type: 'ambul', show: 1 }, { x: -370, z: 262, h: 0, type: 'dozer', show: 1 }, { x: -371, z: 205, h: 0, type: 'deco', show: 1 }, { x: -893, z: -300, h: Math.PI, type: 'formula', show: 1 }, { x: -924, z: -300, h: Math.PI, type: 'kart', show: 1 }, { x: 30, z: 664, h: 1.57, type: 'buggy', show: 1 }); }
  materials() {
    const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...o }), basic = o => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
    const grain = speckle('#f4f4f4', .05), asp = speckle('#66676a', .16, 16000), pv = canvasTex(256, 256, g => { g.fillStyle = '#b4afa6'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const v = 165 + Math.random() * 24; g.fillStyle = `rgb(${v},${v - 4},${v - 11})`; g.fillRect(i * 64 + (j % 2) * 32 + 1, j * 32 + 1, 62, 30); } });
    this.mats = {
      terrain: std({ map: speckle('#eeeeee', .2), roughness: 1 }), asphalt: std({ map: asp, roughness: .93 }), pave: std({ map: pv }), concrete: std({ map: speckle('#c9c7c1', .12) }), grass: std({ map: speckle('#7f9a55', .16), roughness: 1 }),
      plain: std({ map: grain }), metal: std({ roughness: .45, metalness: .55 }), wood: std({ map: canvasTex(256, 256, g => { g.fillStyle = '#d0a878'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,50,20,${Math.random() * .14})`; g.fillRect(0, Math.random() * 256, 256, 1 + Math.random() * 2); } g.fillStyle = 'rgba(60,30,10,.4)'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, 256, 2); }), roughness: .6 }),
      tile: std({ map: canvasTex(128, 128, g => { for (let i = 0; i < 4; i++) { const q = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); q.addColorStop(0, '#777'); q.addColorStop(.5, '#fff'); q.addColorStop(1, '#666'); g.fillStyle = q; g.fillRect(i * 32, 0, 32, 128); } g.fillStyle = 'rgba(0,0,0,.4)'; for (let j = 0; j < 4; j++) g.fillRect(0, j * 32, 128, 4); }), roughness: .55 }),
      glass: new THREE.MeshStandardMaterial({ color: '#a9c6cf', roughness: .06, metalness: .4, transparent: true, opacity: .3, vertexColors: true }), dark: std({ roughness: .15, metalness: .6 }),
      mark: std({ roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), glow: basic(), signH: basic({ map: signsH() }), signV: basic({ map: signsV() }), signB: basic({ map: signsB(BIG, 0) }), signC: basic({ map: signsB(BIG2, BIG.length) }), signD: basic({ map: signsB(BIG3, 0, BIG3C) }),
      shop: std({ map: shopTex(), roughness: .4, metalness: .1, emissive: '#ffca86', emissiveMap: null, emissiveIntensity: 0 }), f0: facade(0), f1: facade(1), f2: facade(2), f3: facade(3), f4: facade(4), leaf: std({ roughness: .9, map: leafTex(), alphaTest: .45, side: THREE.DoubleSide }),
    };
    this.mats.winlit = std({ roughness: .2, metalness: .3, emissive: '#ffc77d', emissiveIntensity: 0 }); this.mats.water2 = std({ color: '#3f8f9c', roughness: .08, metalness: .2 });
    marble(this.mats); this.mats.shop.emissiveMap = this.mats.shop.map; screens(this.mats, basic);
    this.mats.leaf.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); };
    for (const [k, v] of [['asphalt', 1.2], ['pave', 1.6], ['concrete', .5], ['tile', 3], ['wood', .8]]) { this.mats[k].bumpMap = this.mats[k].map; this.mats[k].bumpScale = v; }
    for (const a of [0, 1]) for (const [k, c] of [['g', '#19e0a0'], ['y', '#ffc02e'], ['r', '#ff3b30']]) { const m = this.mats['s' + k + a] = new THREE.MeshBasicMaterial({ color: c }); m.userData.on = new THREE.Color(c); m.userData.off = new THREE.Color(c).multiplyScalar(.08); }
  }
  // 地形だけの高さ。橋は y が路面より下なら海底を返す
  base(x, z, y = 1e9) {
    if (y < -20) return -60; // 地下鉄の駅。床は当たり判定の箱
    const br = bridgeY(x, z); if (br !== null && y > br - 1.2) return br;
    const c = cityAt(x, z); if (c) { const u = ((x + 320) % 80 + 80) % 80 - 40, v = ((z + 240) % 80 + 80) % 80 - 40; return Math.abs(u) < 33 && Math.abs(v) < 33 && x > c.x0 + 7 && x < c.x1 - 7 && z > c.z0 + 7 && z < c.z1 - 7 ? G : 0; }
    if (x < -320 && x > -396 && z > -40 && z < 647) return 0;
    const p = this.patch(x, z), h = p ? p.at(x, z) : -14;
    return h;
  }
  patch(x, z) { for (const p of this.patches) if (x >= p.x0 && x < p.x1 && z >= p.z0 && z < p.z1) return p; return null; }
  // 地面の高さ。y を渡すと、その高さから乗れる屋根や床も見る
  ground(x, z, y = 1e9) {
    const q = this.hole?.(x, z, y); if (q !== null && q !== undefined) return q; let h = this.base(x, z, y);
    if (y < 1e8) { const t = this.col.top(x, z, y + .55); if (t > h) h = t; }
    return h;
  }
  flat(mat, x, z, w, d, y, color, u = .12) { this.b.box(mat, x, y - .02, z, w, .02, d, { faces: 'Y', color, u, v: u }); }
  solid(mat, x, y, z, w, h, d, o = {}) { this.b.box(mat, x, y, z, w, h, d, o); this.col.box(x, z, w, d, y, y + h, o.tag); }
  roads() {
    const b = this.b; for (const c of CITIES) this.flat('asphalt', (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, c.x1 - c.x0, c.z1 - c.z0, 0, '#fff', .5);
    for (const [i, j] of NODES) { if (isBridge(i, j)) continue;
      const x = nodeX(i), z = nodeZ(j);
      for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const ni = i + dx, nj = j + dz; const nb = isNode(ni, nj), out = isBridge(ni, nj); if (!nb && !(i === 4 && j === 0 && dz < 0) && !(i === 8 && j === 3 && dx > 0) && !(i === -7 && j === 0 && dz < 0)) continue;
        for (let k = -6; k <= 6; k++) { const o = k * 1.0; this.flat('mark', x + dx * 10 + dz * o, z + dz * 10 + dx * o, dx ? 3 : .5, dz ? 3 : .5, .015, '#e6e4dc'); }
        const L = 3.4; this.flat('mark', x + dx * 13 + dz * -L, z + dz * 13 + dx * L, dx ? .4 : 6, dz ? .4 : 6, .015, '#e6e4dc');
        if ((dx > 0 || dz > 0) && nb && !out) for (let s = 16; s < 66; s += 9) this.flat('mark', x + dx * s, z + dz * s, dx ? 5 : .18, dz ? 5 : .18, .015, '#e6e4dc');
        // 信号機: 進行方向の奥・左の角
        const lx = dz, lz = -dx, px = x - dx * -8 + lx * 8, pz = z - dz * -8 + lz * 8; if (!nb) continue;
        const ax = dx ? 0 : 1, ry = Math.atan2(-dx, -dz);
        b.box('metal', px, 0, pz, .2, 6.2, .2, { color: '#8d9296' }); this.col.box(px, pz, .25, .25, 0, 6);
        b.box('metal', px - lx * 2.2, 5.9, pz - lz * 2.2, lx ? 4.4 : .1, .1, lz ? 4.4 : .1, { color: '#8d9296' });
        const hx = px - lx * 3.9, hz = pz - lz * 3.9; b.box('plain', hx, 5.6, hz, 1.5, .5, .25, { color: '#3b4043', ry });
        ['g', 'y', 'r'].forEach((c, k) => b.at('s' + c + ax, new THREE.CircleGeometry(.18, 14), hx - dx * .14 - lx * (k - 1) * -.45, 5.85, hz - dz * .14 - lz * (k - 1) * -.45, '#fff', ry));
      }
    }
    this.flat('asphalt', 365, 0, 80, 14, .05, '#fff', .5); for (let s = 332; s < 400; s += 9) this.flat('mark', s, 0, 5, .18, .07, '#e6e4dc');
    // 山道
    const p = [], n = [], u = [], c = [], I = []; PATH.forEach((q, i) => { const a = PATH[Math.max(0, i - 1)], e = PATH[Math.min(PATH.length - 1, i + 1)], l = Math.hypot(e.x - a.x, e.z - a.z) || 1, nx = -(e.z - a.z) / l, nz = (e.x - a.x) / l; for (let k = -2; k <= 2; k++) { const x = q.x + nx * k * 2, z = q.z + nz * k * 2; p.push(x, Math.max(this.main.at(x, z), z > -248 ? 0 : -9) + .14, z); n.push(0, 1, 0); u.push(x * .5, z * .5); c.push(1, 1, 1); if (i && k < 2) { const o = i * 5 + k + 2; I.push(o - 5, o - 4, o, o, o - 4, o + 1); } } });
    const g = Builder.toGeo({ p, n, u, c, i: I }), m = new THREE.Mesh(g, this.mats.asphalt.clone()); m.material.side = THREE.DoubleSide; m.receiveShadow = true; this.group.add(m);
  }
  sign(kind, k, x, y, z, w, h, ry = 0, both = false) {
    if (kind === 'signB' && k >= BIG.length) { kind = 'signC'; k -= BIG.length; } if (kind === 'signC' && k >= BIG2.length) { kind = 'signD'; k -= BIG2.length; } const [U, V, du, dv] = kind === 'led' ? [(k % 2) * .5, 1 - ((k >> 1) + 1) / 4, .5, .25] : kind === 'signD' ? [0, 1 - (k + 1) / BIG3.length, 1, 1 / BIG3.length] : kind === 'signC' ? [0, 1 - (k + 1) / BIG2.length, 1, 1 / BIG2.length] : kind === 'signH' ? [(k % 2) * .5, 1 - (Math.floor(k / 2) + 1) / 8, .5, .125] : kind === 'signV' ? [(k % 8) / 8, 1 - (Math.floor(k / 8) + 1) / 2, .125, .5] : [0, 1 - (k + 1) / BIG.length, 1, 1 / BIG.length];
    this.b.box(kind, x, y, z, w, h, .22, { ry, faces: both ? 'Zz' : 'Z', ou: U, ov: V, u: du / w, v: dv / h }); this.b.box('plain', x, y, z, w, h, .2, { ry, color: '#4a4a4a' });
  }
  lamp(x, z, ry) { this.props.push({ t: 'lamp', x, z, y: this.ground(x, z), ry }); }
  prop(t, x, z, ry = 0) { this.props.push({ t, x, z, y: this.ground(x, z), ry }); }
  tree(t, x, z, s = 1, tint) { if (z > 1286 && z < 1294 && [120, 1120, 2080].some(q => Math.abs(x - q) < 24)) return; if (nearLine(x, z, 12)) { this.rng(); return; } if (t === 'cherry') { t = 'round'; tint = '#ffb3c4'; } else if (t === 'snow') { t = 'cedar'; tint = '#e8f2f5'; } this.trees[t].push([x, this.ground(x, z), z, s, this.rng() * 6.3, tint]); this.col.box(x, z, .5 * s, .5 * s, -5, this.ground(x, z) + { round: 5, cedar: 7.6, palm: 6.2, bush: 1 }[t] * s).thin = 1; }

  tower(x, z, w, d, h, st, face, kind0) {
    const b = this.b, R = this.rng, tint = R.pick(['#ffffff', '#f1ece2', '#dfe5ea', '#ead9c6', '#d5dcd6', '#c9d2dc']), fl = 3.4, base = 4.4, sky = h > 70; h = base + Math.round((h - base) / fl) * fl;
    const o = { color: tint, u: 1 / (3.2 * 8), v: 1 / (fl * 8), ou: R.int(0, 7) / 8, ov: R.int(0, 7) / 8, faces: 'xXzZ' };
    let hk = kind0 === 'gun' ? 12 : R.int(0, 15); if (hk === 12) { this.nGun = (this.nGun || 0) + 1; if (this.nGun > 4 && kind0 !== 'gun') hk = 0; } const kind = kind0 || SHOPKIND[hk]; lobby(this, x, z, w, d, base, face, kind, hk, h, '#6a6e70'); b.box('plain', x, G + base - .5, z, w + .5, .5, d + .5, { color: R.pick(['#8d4a35', '#40524d', '#d9d3c5', '#5a5f66', '#b88b46']) });
    if (sky) { st = 4; o.color = ['#ffffff', '#a9d4f5', '#ffd9a0', '#9fb4e6', '#a8e6d8', '#f0c0a0', '#e6e0ff'][Math.abs(Math.round(x * 3 + z)) % 7]; } (h > 90 ? this.bt : b).box('f' + st, x, G + base, z, w, h - base, d, o); if (h > 24) gloss(this, x, z, w, d, h, face); b.box('concrete', x, G + h, z, w, .02, d, { faces: 'Y', color: '#9da09f', u: .1, v: .1 });
    for (const [px, pz, a, e] of [[0, d / 2, w, .3], [0, -d / 2, w, .3], [w / 2, 0, .3, d], [-w / 2, 0, .3, d]]) { b.box('plain', x + px, G + h, z + pz, a, 1.1, e, { color: tint }); this.rail(x + px, z + pz, a, e, G + h, 1.1); }
    deco(this, x, z, w, d, h, tint); if (R() < .6) { b.at('metal', cyl(1.2, 1.2, 2.4, 14), x - w * .25, G + h + .8, z + d * .2, '#d8d2c4'); this.col.box(x - w * .25, z + d * .2, 2.2, 2.2, G + h, G + h + 3.2); } for (let k = 0; k < 3; k++) this.solid('metal', x - w * .3 + k * 2.2, G + h, z - d * .32, 1.6, 1.2, 1, { color: '#c9cdcd' });
    if (h > 48) { const [mx, mz] = this.lifts.at(-1).mast; const mh = h > 90 ? 28 : 9; b.at('metal', cyl(.08, h > 90 ? .5 : .14, mh, 6), mx, G + h + 3, mz, '#c8442f'); b.box('glow', mx, G + h + 3 + mh, mz, .35, .35, .35, { color: '#ff4a38' }); }
    // 看板
    if (face === 'S' || face === 'N') { const s = face === 'S' ? 1 : -1; this.sign('signH', hk, x, G + 3.2, z + s * (d / 2 + .1), Math.min(w * .75, 8), Math.min(w * .75, 8) / 4, s > 0 ? 0 : Math.PI); if (R() < .75 && h > 14) this.sign('signV', R.int(0, 15), x + w / 2 - .5, G + 5.4, z + s * (d / 2 + .85), 1.4, 5.6, Math.PI / 2, true); }
    else { const s = face === 'E' ? 1 : -1; this.sign('signH', hk, x + s * (w / 2 + .1), G + 3.2, z, Math.min(d * .75, 8), Math.min(d * .75, 8) / 4, s * Math.PI / 2); if (R() < .75 && h > 14) this.sign('signV', R.int(0, 15), x + s * (w / 2 + .85), G + 5.4, z + d / 2 - .5, 1.4, 5.6, 0, true); }
  }
  // 屋上のふち。見た目より内側に厚い当たり判定をつけて、走ってもすり抜けない
  rail(x, z, w, d, y, h) { this.col.box(x, z, Math.max(w, .7), Math.max(d, .7), y - 1, y + h); }
  roof(x, y, z, w, d, h, color, alongX = true) { // 切妻屋根
    const b = this.b, W = alongX ? w : d, D = (alongX ? d : w) + 1.4, ry = alongX ? 0 : Math.PI / 2, a = Math.atan2(h, D / 2), L = Math.hypot(h, D / 2) + .1;
    const g = new THREE.BoxGeometry(W + 1.2, .16, L), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W / 1.4, uv.getY(i) * L / 1.4);
    const q = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry));
    for (const s of [1, -1]) b.geo('tile', g, q.clone().multiply(new THREE.Matrix4().makeTranslation(0, h / 2, s * D / 4)).multiply(new THREE.Matrix4().makeRotationX(s * a)), color);
    b.geo('tile', new THREE.BoxGeometry(W + 1.3, .28, .4), q.clone().multiply(new THREE.Matrix4().makeTranslation(0, h + .08, 0)), color);
    const t = new THREE.BufferGeometry(), X = W / 2, Z = D / 2 - .7, H = h * (1 - .7 / (D / 2)); t.setAttribute('position', new THREE.Float32BufferAttribute([X, 0, Z, X, 0, -Z, X, H, 0, -X, 0, -Z, -X, 0, Z, -X, H, 0, X, 0, -Z, X, 0, Z, X, H, 0, -X, 0, Z, -X, 0, -Z, -X, H, 0], 3)); t.computeVertexNormals(); b.geo('plain', t, q, '#e9e2d4');
  }
  house(x, z, s) { // s: 正面の向き +1 南 / -1 北
    const b = this.b, R = this.rng, w = R.range(8.5, 10.5), d = R.range(7.5, 9), two = R() < .75, h = two ? 5.8 : 3.1, wall = R.pick(['#efe8da', '#d9cbb2', '#e8e8e4', '#c8b79c', '#b8c2c4', '#a88a6c']), rc = this.snow ? '#f2f6f8' : R.pick(['#4b5560', '#5c3d34', '#3f4a48', '#6a6f75', '#7c4b3a']);
    houseRoom(this, x, z, w, d, 2.9, s, wall); this.solid('plain', x, G + 2.9, z, w, h - 2.9, d, { color: wall }); for (const q of [-1, 1]) b.box('plain', x + q * w / 2, G, z, .12, .5, d + .1, { color: '#8f8b84' }); this.roof(x, G + h, z, w, d, 1.9, rc, R() < .7);
    if (two) { this.roof(x, G + 2.9, z + s * (d / 2 + .6), w * .9, 1.6, .5, rc); b.box('plain', x + w * .18, G + 3.3, z + s * (d / 2 + .5), w * .5, .9, 1, { color: '#d8d2c6' }); }
    const f = z + s * (d / 2 + .02), win = (px, py, a, c) => { b.box('metal', px, py, f, a + .16, c + .16, .06, { color: '#5b5550' }); b.box(R() < .45 ? 'winlit' : 'dark', px, py + .08, f, a, c, .1, { color: '#54666f' }); };
    win(x - w * .24, G + .8, 2.4, 1.6); if (two) { win(x - w * .24, G + 3.7, 1.8, 1.3); win(x + w * .22, G + 3.7, 1.8, 1.3); }
    b.box('metal', x + w * .45, G + .3, z, .5, .9, 1, { color: '#d5d8d6' });
    for (const sx of [-1, 1]) { b.box('dark', x + sx * (w / 2 + .02), G + 1.1, z - 1, .08, 1.1, 1.5, { color: '#54666f' }); }
    const e = z + s * 11; for (const [a, l] of [[-4.6, 4], [.4, 1.6]]) this.solid('plain', x + a, G, e, l, 1.25, .2, { color: '#b7b1a6' });
    this.parking.push({ x: x + 5, z: z + s * 7.6, h: s > 0 ? 0 : Math.PI, home: 1 }); if (R() < .8) this.tree('round', x - 5.4, z + s * 8.2, R.range(.6, .95));
  }
  // 中に入れる建物の外側（南向き）
  room(x, z, w, d, h, o) {
    const T = .24, X = w / 2, Z = d / 2, b = this.b, y = o.y ?? G; b.box(o.floorMat || 'concrete', x, y, z, w, .03, d, { faces: 'Y', color: o.floor || '#fff', u: .35, v: .35 });
    const W = (px, pz, a, c, y0 = 0, hh = h) => { this.solid('plain', px, y + y0, pz, a, hh, c, { color: o.wall }); };
    W(x, z - Z, w, T); if (o.sideWin) for (const s of [-1, 1]) { W(x + s * X, z - d * .28, T, d * .44); W(x + s * X, z + d * .3, T, d * .4); W(x + s * X, z - .02 * d, T, d * .24, 0, 1); W(x + s * X, z - .02 * d, T, d * .24, 2.2, h - 2.2); this.solid('glass', x + s * X, y + 1, z - .02 * d, .06, 1.2, d * .24); } else for (const s of [-1, 1]) W(x + s * X, z, T, d);
    const dx = o.door || 0, dw = o.doorW || 1.8, f = z + Z, L = x + dx - dw / 2 - (x - X), Rr = x + X - (x + dx + dw / 2);
    const seg = (cx, l) => { if (l < .1) return; if (o.glassFront) { this.solid('glass', cx, y + .3, f, l, 2.5, .08); W(cx, f, l, T, 0, .3); W(cx, f, l, T, 2.8, h - 2.8); for (let k = 0; k <= Math.floor(l / 2); k++) b.box('metal', cx - l / 2 + k * 2, y, f, .1, 2.8, .16, { color: '#e2e5e5' }); } else { const ww = Math.min(l * .55, 3); W(cx - (l + ww) / 4, f, (l - ww) / 2, T); W(cx + (l + ww) / 4, f, (l - ww) / 2, T); W(cx, f, ww, T, 0, .9); W(cx, f, ww, T, 2.2, h - 2.2); this.solid('glass', cx, y + .9, f, ww, 1.3, .06); b.box('wood', cx, y + 1.52, f, ww, .06, .12, { color: '#7a5a3a' }); } };
    seg(x - X + L / 2, L); seg(x + X - Rr / 2, Rr); W(x + dx, f, dw, T, 2.4, h - 2.4); this.solid('plain', x, y + h, z, w, .2, d, { color: o.ceil || '#eee9de' });
  }
  home() {
    const b = this.b, x = -200, z = -106, w = 14, d = 11, y = G; this.homeBox = { x0: x - 7, x1: x + 7, z0: z - 5.5, z1: z + 5.5 };
    this.room(x, z, w, d, 3.1, { wall: '#e8dcc4', floorMat: 'wood', floor: '#f2dcc0', sideWin: true, doorW: 1.7 });
    b.box('plain', x, y + 3.3, z, w, 2.9, d, { color: '#e8dcc4' }); this.col.box(x, z, w, d, y + 3.3, y + 6.2); this.roof(x, y + 6.2, z, w, d, 2.5, '#3f5b66'); this.roof(x, y + 2.95, z + 6.2, 12, 2, .6, '#3f5b66');
    for (const k of [-1, 0, 1]) { b.box('wood', x + k * 4.2, y + 4, z + 5.52, 2.6, 1.5, .1, { color: '#6b4a30' }); b.box('winlit', x + k * 4.2, y + 4.1, z + 5.55, 2.4, 1.3, .1, { color: '#6a7a80' }); }
    // 室内: 畳、布団、こたつ、テレビ、台所、机
    b.box('plain', x - 4, y + .03, z - 2.4, 5.4, .03, 5.6, { color: '#b9b878', u: .5, v: .5 }); for (const t of [-1.3, 1.4]) b.box('plain', x - 4 + t, y + .04, z - 2.4, .07, .03, 5.6, { color: '#3d4a38' });
    this.solid('plain', x - 5.2, y + .06, z - 3.7, 1.5, .22, 2.6, { color: '#f4f1ea' }); b.box('plain', x - 5.2, y + .28, z - 3.2, 1.56, .12, 1.7, { color: '#c25b4a' }); b.box('plain', x - 5.2, y + .28, z - 4.6, .8, .14, .45, { color: '#fff' });
    this.solid('wood', x - 2.6, y + .06, z - 1.2, 1.5, .42, 1.2, { color: '#8a5a34' }); b.box('plain', x - 2.6, y + .08, z - 1.2, 2, .26, 1.7, { color: '#4a6a8a' }); b.at('plain', blob(.09, 3), x - 2.4, y + .56, z - 1.1, '#f08a24'); b.at('plain', blob(.09, 5), x - 2.65, y + .56, z - 1.3, '#f08a24');
    this.solid('wood', x - 1.6, y, z - 5.05, 2, .5, .6, { color: '#6a4a34' }); b.box('dark', x - 1.6, y + .55, z - 5.05, 1.7, 1, .08, { color: '#1a1d20' }); b.box('glow', x - 1.6, y + .6, z - 5, 1.6, .9, .02, { color: '#6fb3c9' });
    this.solid('wood', x + 5, y, z - 5, 2, .75, .8, { color: '#b98a5a' }); b.box('dark', x + 5, y + .85, z - 5.1, .8, .5, .05, { color: '#15181a' }); b.box('glow', x + 5, y + .88, z - 5.07, .74, .44, .02, { color: '#3fc7a0' }); b.box('plain', x + 5, y + .45, z - 4.1, .5, .06, .5, { color: '#a33' }); b.box('plain', x + 5, y, z - 4.1, .08, .45, .08, { color: '#333' });
    this.solid('plain', x + 6.4, y, z + 1.8, .8, .9, 3.4, { color: '#dfe3e0' }); b.box('metal', x + 6.4, y + .9, z + 1.8, .82, .05, 3.42, { color: '#b9c0c2' }); this.solid('plain', x + 6.3, y, z + 4.3, .9, 1.9, .9, { color: '#d6e4e0' });
    this.solid('wood', x + 1.6, y, z - 3.7, .18, 3.1, 3.4, { color: '#9a7048' }); b.box('plain', x + 1.7, y + 1.3, z - 3.4, .06, 1.1, .8, { color: '#d94f30' }); b.box('plain', x + 1.74, y + 1.5, z - 3.4, .04, .5, .5, { color: '#ffe08a' });
    this.solid('wood', x - 6.5, y, z + 2, .5, 1.7, 2.2, { color: '#8a5a34' }); for (let k = 0; k < 14; k++) b.box('plain', x - 6.42, y + .4 + (k % 2) * .6, z + 1.1 + (k >> 1) * .27, .4, .42, .2, { color: ['#c8302a', '#22335f', '#e2a11a', '#17695f', '#efe4cc'][k % 5] });
    b.box('plain', x, y + .03, z + 4.8, 1.6, .03, 1, { color: '#7a6a4a' }); b.at('glow', new THREE.SphereGeometry(.28, 14, 10), x - 2.6, y + 2.6, z - 1.2, '#fff0cf'); b.at('glow', new THREE.SphereGeometry(.2, 14, 10), x + 4, y + 2.75, z, '#fff0cf');
    this.homeLight = new THREE.PointLight('#ffd9a0', 14, 13, 1.7); this.homeLight.position.set(x, y + 2.5, z); this.group.add(this.homeLight);
    this.places.push({ x: x - 5.5, z: z + 2, y: G, kind: 'stash', cd: 0 }); chefAt(this, x + 5.35, G, z + 1.6, -Math.PI / 2, 'first', 1, 2.2);
    // 庭
    for (const [a, l] of [[-9.5, 13], [8, 10]]) this.solid('plain', x + a, y, -91.3, l, 1.1, .22, { color: '#a79f90' }); b.box('wood', x + 2.6, y + .8, -91.16, .6, .3, .05, { color: '#7a4a2c' });
    this.flat('grass', x - 9.5, -96, 13, 9, G + .03, '#fff', .5); for (let k = 0; k < 5; k++) b.at('concrete', cyl(.55, .55, .06, 9), x + (k % 2) * .3, G, -99.8 + k * 1.8, '#d8d3c8');
    this.tree('round', x - 12, -96, 1.1, '#ffb3c4'); this.tree('round', x - 6, -94.5, .6);
  }
  konbini(x, z) { // z は建物中心
    const b = this.b, y = G, w = 17, d = 11; this.room(x, z, w, d, 3.4, { wall: '#eef0ec', floor: '#ffffff', glassFront: true, doorW: 2.6 }); this.sign('signB', 0, x, y + 3.3, z + d / 2 + .2, 14, 1.4); b.box('plain', x, y + 3.6, z, w + .3, .9, d + .3, { color: '#f4f4ee' });
    for (const k of [-1, 0, 1]) { const sx = x - 2.5 + k * 2.7 - 1, sz = z - .8; this.solid('plain', sx, y, sz, .8, 1.5, 4.6, { color: '#e2e4e0' }); for (let r = 0; r < 3; r++) for (let c = 0; c < 11; c++) for (const s of [-1, 1]) b.box('plain', sx + s * .38, y + .2 + r * .45, sz - 2 + c * .4, .14, .3, .28, { color: this.rng.pick(['#d94f30', '#f0b429', '#2f7f6f', '#f3ede0', '#3a62a8', '#e88fa0', '#79502f']) }); }
    this.solid('plain', x + 5.4, y, z - 1.2, .8, 1.05, 5, { color: '#0d7a6b' }); b.box('plain', x + 5.4, y + 1.05, z - 1.2, .9, .05, 5.1, { color: '#fff' }); for (const s of [-1, 1]) b.box('dark', x + 5.4, y + 1.1, z - 1.2 + s * 1.2, .4, .4, .45, { color: '#23282a' });
    this.solid('metal', x - 2, y, z - 5, 11, 2.1, .7, { color: '#cfd8d8' }); b.box('glow', x - 2, y + .3, z - 4.63, 10.4, 1.5, .02, { color: '#bcd9dc' }); for (const s of [-4, 0, 4]) b.box('glow', x + s, y + 3.32, z, .3, .05, 8, { color: '#f7fbff' });
    this.solid('metal', x - 7.4, y, z + 3.8, .8, 1.6, .8, { color: '#e8eceb' }); b.box('glow', x - 6.98, y + .95, z + 3.8, .02, .4, .5, { color: '#58b7e0' }); this.atms.push({ x: x - 6.6, z: z + 3.8, cd: 0 });
    this.shops.push({ x: x + 4.4, z: z - 1.2, clerk: { x: x + 6.7, z: z - 1.2, h: -Math.PI / 2 }, cd: 0, name: 'ナギマート' });
    for (let k = -2; k <= 2; k++) { this.flat('mark', x + k * 3.4 - 1.7, z + d / 2 + 6, .14, 5, G + .035, '#fff'); if (Math.abs(k) < 2) this.parking.push({ x: x + k * 3.4, z: z + d / 2 + 6, h: Math.PI }); }
    this.vend(x + 7.5, z + d / 2 + .7, 0);
  }
  vend(x, z, ry) { const b = this.b, c = this.rng.pick(['#c8302a', '#f4f4f0', '#1f5fa8', '#17695f']); b.box('plain', x, G, z, 1, 1.85, .75, { color: c, ry }); const fx = Math.sin(ry), fz = Math.cos(ry); b.box('glow', x + fx * .38, G + .85, z + fz * .38, .84, .85, .02, { color: '#dff1ff', ry }); for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { const o = -.35 + k * .14; b.box('plain', x + fx * .4 + fz * o, G + .95 + r * .38, z + fz * .4 - fx * o, .08, .22, .04, { ry, color: ['#d94f30', '#f0b429', '#2f7f6f', '#3a62a8'][(r * 5 + k) % 4] }); } this.col.box(x, z, 1, 1, 0, 2); this.vending.push({ x: x + fx, z: z + fz, cd: 0 }); }

  city() {
    const R = this.rng, b = this.b; 
    const special = { '1,1': 'home', '4,2': 'bank', '3,3': 'police', '5,3': 'hospital', '4,1': 'park', '6,2': 'dealer', '0,3': 'genzo', '0,2': 'port', '0,4': 'port', '0,5': 'port', '2,1': 'konbini', '5,1': 'konbini', '2,4': 'konbini', '6,3': 'konbini', '1,3': 'paint', '6,4': 'paint', '7,3': 'lot', '2,3': 'lux', '7,5': 'hideout', '1,5': 'hideout', '2,0': 'lots', '3,0': 'mansion', '5,2': 'bank3', '1,4': 'lux2', '1,2': 'food', '5,6': 'food', '3,4': 'sora' };
    Object.assign(special, { '3,5': 'jewel', '1,7': 'konbini', '6,8': 'konbini', '3,9': 'paint', '4,9': 'park', '0,7': 'hideout', '7,6': 'hideout', '2,7': 'lot', '5,7': 'jewel2', '1,9': 'park', '6,10': 'konbini' });
    for (let i = 0; i < 8; i++) for (let j = 0; j < NZ - 1; j++) {
      const res = j < 2 || j === 10 || j === 9 && (i < 3 || i > 5), t = special[i + ',' + j] || (res ? 'res' : i >= 2 && i <= 6 && (j <= 3 || j === 7 || j === 8) ? 'down' : 'mid'); if (t === 'res' || t === 'park' || t === 'home') this.green.set(i + ',' + j, t); this.block(i, j, t, { res, tall: i === 4 || i === 3, tree: j >= 2 && i > 0, wire: res || i === 1 });
    }
  }
  block(i, j, t, o) {
    const R = this.rng, b = this.b; {
      const x = blockX(i), z = blockZ(j);
      b.box('concrete', x, 0, z, 66, G, 66, { faces: 'xXzZ', color: '#d6d3cc', u: .3, v: 1 }); this.flat('pave', x, z, 66, 66, G, '#fff', .4); const inner = !this.snow && (t === 'park' || t === 'res' || t === 'home') ? 'grass' : 'concrete'; this.flat(inner, x, z, 58, 58, G + .015, inner === 'grass' ? '#e4e6c8' : '#c9c8c2', .45); if (this.snow) this.flat('mark', x, z, 57.6, 57.6, G + .028, '#f0f5f8', .45);
      const zone = (n, m, h0, h1) => { for (let a = 0; a < n; a++) for (let c = 0; c < m; c++) { const w = 58 / n, d = 58 / m, px = x - 29 + w * (a + .5), pz = z - 29 + d * (c + .5); this.tower(px, pz, w - R.range(1.2, 4), d - R.range(1.2, 5), R.range(h0, h1), R.int(0, 3), m === 1 || c === m - 1 ? 'S' : c === 0 ? 'N' : a ? 'E' : 'W'); } };
      const houses = (rows = [-1, 1]) => { for (const s of rows) for (let a = 0; a < 4; a++) this.house(x - 21.7 + a * 14.5, z + s * 14.5, s); };
      if (t === 'res') { houses(); bush(this, x - 10, z); bush(this, x + 14, z + 1); } else if (t === 'down') { zone(2, 2, o.tall ? 46 : 30, o.tall ? 172 : 88); bin(this, x, z + 29.4); } else if (t === 'mid') { if (R() < .5) zone(3, 2, 12, 36); else { zone(2, 2, 16, 52); bin(this, x, z - 29.4); } }
      else if (t === 'home') { houses([-1]); this.home(); this.house(x + 21.7, z + 14.5, 1); this.house(x - 22.4, z + 14.5, 1); }
      else if (t === 'konbini') { o.res ? houses([-1]) : this.towerRow(x, z - 15, R); this.konbini(x - 14, z + 10); this.tower(x + 17, z + 14, 20, 24, 20, 2, 'S'); }
      else if (t === 'park') this.park(x, z, i + ',' + j); else if (t === 'sora') sora(this, x, z); else if (EXTRA[t]) EXTRA[t](this, x, z); else if (t === 'food') foodBlock(this, x, z); else if (t === 'port') this.port(x, z);
      else if (SHOPS[t]) showroom(this, x, z, SHOPS[t]); else if (t === 'mansion' || t === 'palace' || t === 'regalia') lot(this, t, x, z); else if (t === 'lots') { lot(this, 'cottage', x - 14.6, z, 27, 56); lot(this, 'modern', x + 14.6, z, 27, 56); }
      else if (t === 'sky') skyTower(this, x, z); else if (t.startsWith('jewel')) jewel(this, x, z, t);
      else if (t === 'hideout') { garage(this, x - 14, z + 11); this.tower(x + 13, z + 12, 26, 28, R.range(12, 24), 1, 'S'); this.towerRow(x, z - 17, R); }
      else if (BANKS[t]) {
        const [sg, nm] = BANKS[t]; this.post(x, z + 22.8, 3.6, 'bank');
        this.room(x, z + 8, 30, 26, 5.4, { wall: '#d9d2c2', floor: '#e8ded0', glassFront: true, doorW: 3.4, ceil: '#f4efe2' }); this.b.box('f0', x, G + 5.6, z + 8, 30, 44.2, 26, { faces: 'xXzZ', u: 1 / 25.6, v: 1 / 27.2, color: '#e8e2d2' }); b.box('concrete', x, G + 49.8, z + 8, 30.6, .8, 26.6, { color: '#ddd' }); this.col.box(x, z + 8, 30, 26, G + 5.6, G + 49.8 + .8); for (const s of [-1, 1]) { b.box('plain', x + s * 14.9, G + 50.6, z + 8, .4, 1.1, 26, { color: '#e8e2d2' }); this.rail(x + s * 14.9, z + 8, .4, 26, G + 50.6, 1.1); b.box('plain', x, G + 50.6, z + 8 + s * 12.9, 30, 1.1, .4, { color: '#e8e2d2' }); this.rail(x, z + 8 + s * 12.9, 30, .4, G + 50.6, 1.1); } this.sign('signB', sg, x, G + 3.9, z + 21.4, 13, 1.7); this.vaults.push({ x, z: z - 1.6, cd: 0, name: nm }); if (t !== 'bank') this.lights.push([x, z + 8, G + 4.6, 80]); bankHall(this, x, z, nm);
        for (const s of [-1, 1]) for (const k of [0, 1]) { b.at('concrete', cyl(.5, .6, 5.4, 16), x + s * 8, G, z + 2 + k * 11, '#efe8d8'); this.col.box(x + s * 8, z + 2 + k * 11, 1, 1, 0, 5); }
        for (const s of [-1, 1]) { this.solid('wood', x + s * 8.6, G, z + 1, 11, 1.1, .8, { color: '#7a4f30' }); this.solid('plain', x + s * 9.3, G, z - 1.6, 11.4, 5.4, .3, { color: '#c4bba6' }); }
        b.at('metal', new THREE.TorusGeometry(2, .35, 10, 28), x, G + 2, z - 4.6, '#aeb6ba'); b.at('metal', new THREE.CylinderGeometry(1.7, 1.7, .5, 28).rotateX(Math.PI / 2), x, G + 2, z - 4.8, '#ccd2d4'); b.at('metal', new THREE.TorusGeometry(.6, .07, 8, 20), x, G + 2, z - 4.4, '#d8b45a'); for (let k = 0; k < 3; k++) b.at('metal', new THREE.BoxGeometry(1.3, .08, .08), x, G + 2, z - 4.4, '#d8b45a', 0, 1, 1, 1, 0, k * Math.PI / 3);
        for (const s of [-1, 1]) b.box('glow', x + s * 5, G + 5.32, z + 8, .4, .05, 18, { color: '#fff4dc' }); this.atms.push({ x: x + 13, z: z + 18, cd: 0 }); this.solid('metal', x + 14, G, z + 18, .8, 1.7, .8, { color: '#dfe4e6' }); this.tower(x - 14, z - 18, 24, 18, 40, 1, 'N'); this.tower(x + 14, z - 18, 24, 18, 30, 3, 'N');
      }
      else if (t === 'police') { this.tower(x, z - 8, 40, 30, 22, 1, 'x', 'police'); this.sign('signB', 2, x, G + 5, z + 7.2, 14, 1.8); b.box('glow', x, G + 7.3, z + 7.5, .8, .8, .3, { color: '#ffcf4a' }); for (let k = -2; k <= 2; k++) this.parking.push({ x: x + k * 5 + 12, z: z + 17, h: 0, police: 1 }); }
      else if (t === 'hospital') { this.tower(x, z - 9, 46, 28, 28, 2, 'x', 'hospital'); this.sign('signB', 3, x, G + 5, z + 5.2, 14, 1.8); b.box('glow', x, G + 9, z + 5.3, 3, .9, .2, { color: '#e0453c' }); b.box('glow', x, G + 7.95, z + 5.3, .9, 3, .2, { color: '#e0453c' }); for (let k = -3; k <= 3; k++) this.parking.push({ x: x + k * 5, z: z + 16, h: 0 }); }
      else if (t === 'dealer') { this.post(x, z + 15.6, 4.4, 'cars'); this.room(x, z + 6, 34, 16, 5, { wall: '#e8e8e6', floor: '#d6d8da', glassFront: true, doorW: 6 }); this.sign('signB', 6, x, G + 5, z + 14.3, 18, 1.9); b.box('plain', x, G + 5.2, z + 6, 34.4, 1.6, 16.4, { color: '#b0202a' }); for (const s of [-1, 1]) this.parking.push({ x: x + s * 10, z: z + 6, h: s * .4, type: 'sports', color: s > 0 ? '#c3141f' : '#e9eaec', dealer: 1 }); for (let k = -2; k <= 2; k++) this.parking.push({ x: x + k * 5.5, z: z + 22, h: 0, type: ['sedan', 'kei', 'sports', 'sedan', 'kei'][k + 2] }); this.tower(x - 14, z - 17, 24, 20, 30, 0, 'N'); this.tower(x + 14, z - 17, 24, 20, 38, 3, 'N'); }
      else if (t === 'genzo') { this.room(x, z + 6, 22, 14, 5.2, { wall: '#8f7d62', floor: '#a9a59c', doorW: 9, ceil: '#8f8f8a' }); this.roof(x, G + 5.4, z + 6, 22, 14, 2.6, '#a8513a'); this.sign('signB', 4, x, G + 4, z + 13.3, 12, 1.5); this.genzo = { x: x, z: z + 8 }; this.port(x, z - 16, 1); for (let k = 0; k < 5; k++) b.at('plain', new THREE.TorusGeometry(.32, .13, 8, 16).rotateX(Math.PI / 2), x - 9, G + .13 + k * .25, z + 1.5, '#232323'); this.solid('wood', x + 9.6, G, z + 5, 1.4, .95, 6, { color: '#6d5238' }); }
      else if (t === 'paint') { const px = x - 12, pz = z + 10; this.room(px, pz, 12, 14, 4.6, { wall: '#e4572e', floor: '#8f9294', doorW: 7.5, ceil: '#ddd' }); this.sign('signB', 5, px, G + 4.6, pz + 7.3, 11, 1.4); this.paintShops.push({ x: px, z: pz + 1 }); this.tower(x + 15, z + 12, 24, 28, 18, 3, 'S', 'gun'); this.towerRow(x, z - 17, R); }
      // 街灯・並木・小物
      const { tree, wire } = o;
      for (const [ex, ez, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) for (const o of [-22, 0, 22]) { const px = x + ex * 32 + ez * o, pz = z + ez * 32 + ex * o; if (o) this.lamp(px, pz, ry); if (tree && t !== 'port' && Math.abs(o) === 22) { const K = this.trKind; this.tree(K === 'palm' ? 'palm' : K === 'snow' ? 'cedar' : 'round', px + ez * 9 * -Math.sign(o), pz + ex * 9 * -Math.sign(o), R.range(.8, 1.1), K === 'cherry' ? '#ffb3c4' : K === 'snow' ? '#e8f2f5' : undefined); } if (R() < .4) this.prop(R.pick(['bin', 'cone', 'hyd', 'bin']), px + ez * 4, pz + ex * 4, R() * 6); }
      if (t !== 'port' && t !== 'park' && t !== 'home' && t !== 'genzo' && !['mansion', 'palace', 'lots', 'sky'].includes(t) && R() < .7) this.vend(x + (R() < .5 ? -29.6 : 29.6), z + 29.4, 0);
      if (wire) for (let k = 0; k < 2; k++) { const px = x - 31.6, pz = z - 26 + k * 48; b.at('concrete', cyl(.13, .2, 9.5, 8), px, G, pz, '#9b978e'); b.box('metal', px, 8.6, pz, 2, .12, .12, { color: '#7d7a72' }); b.at('metal', cyl(.28, .28, .9, 10), px + .45, 6.7, pz, '#a9aaa4'); this.col.box(px, pz, .4, .4, 0, 9); this.wires.push([px, 8.7, pz, pz + (k ? 32 : 48)]); }
    }
  }
  post(x, z, s, kind) { for (const k of [-1, 1]) { this.guards.push({ x: x + k * s, z, h: 0, kind, cx: x, dz: z - 1.7 }); if (kind === 'bank' || kind === 'jewel') this.guards.push({ x: x + k * 2.7, z: z - 5.4, h: 0, kind, cx: x, dz: z - 1.7, inn: 1 }); } } // 入口に2人。銀行と宝石店は中にも2人
  treeGeo(k) { return (this.tg ||= TREES())[k]; }
  // 地面の上に作るプール。まわりがデッキ、南北に階段
  pool(x, z, w, d, y, col, deck = .7) {
    const b = this.b, h = 1.1, W = w - deck * 2, D = d - deck * 2; for (const s of [-1, 1]) { this.solid('wood', x + s * (w - deck) / 2, y, z, deck, h, d, { color: col }); this.solid('wood', x, y, z + s * (d - deck) / 2, W, h, deck, { color: col }); for (const k of [1, 2]) this.solid('wood', x, y, z + s * (d / 2 + .25 + (2 - k) * .5), 3.4, k * .37, .5, { color: col }); }
    for (const k of [1, 2]) this.solid('plain', x, y, z + D / 2 - .25 - (2 - k) * .5, 3, k * .37, .5, { color: '#e8f3f5' }); b.box('plain', x, y + .03, z, W, .02, D, { faces: 'Y', color: '#8fd3df' }); b.box('water2', x, y + .92, z, W, .02, D, { faces: 'Y', color: '#a8f0ff' }); for (const s of [-1, 1]) b.box('glow', x + s * (W / 2 - .05), y + .98, z, .06, .05, D, { color: '#c8f6ff' }); this.baths.push({ x, z, w: W, d: D, y, top: y + .94 });
  }
  towerRow(x, z, R) { for (let a = 0; a < 3; a++) this.tower(x - 19.3 + a * 19.3, z, 17, 22, R.range(10, 24), R.int(1, 3), 'N'); }
  park(x, z, key) {
    const b = this.b, st = STATIONS.find(s => s.b === key), K = this.trKind; this.flat('concrete', x, z, 58, 3.4, G + .03, '#d9cdb0'); this.flat('concrete', x, z, 3.4, 58, G + .035, '#d9cdb0'); b.at('concrete', cyl(6.4, 6.6, .6, 32), x, G, z, '#d3cec2'); b.at('water2', new THREE.CircleGeometry(5.7, 32).rotateX(-Math.PI / 2), x, G + .62, z, '#fff'); b.at('concrete', cyl(.5, 1.2, 2, 14), x, G, z, '#d3cec2'); this.col.box(x, z, 11, 11, 0, .75);
    for (let k = 0; k < 26; k++) { const px = x + this.rng.range(-27, 27), pz = z + this.rng.range(-27, 27); if (Math.abs(px - x) > 4 && Math.abs(pz - z) > 4 && Math.hypot(px - x, pz - z) > 10 && !(st && Math.abs(px - x + 18) < 7 && Math.abs(pz - z + 22) < 8)) this.tree(K === 'snow' ? 'cedar' : K === 'palm' && k % 2 ? 'palm' : 'round', px, pz, this.rng.range(.8, 1.4), K === 'snow' ? '#e8f2f5' : this.rng() < .6 || K === 'cherry' ? '#ffb3c4' : undefined); } for (const [a, c] of [[-20, 16], [20, -18], [18, 20]]) bush(this, x + a, z + c);
    if (st) entrance(this, st, x - 18, z - 23);
    for (const s of [-1, 1]) for (const t of [-1, 1]) { this.solid('wood', x + s * 13, G + .35, z + t * 2.6, 2, .1, .5, { color: '#9a6a3c' }); b.box('metal', x + s * 13, G, z + t * 2.6, 1.6, .35, .1, { color: '#333' }); }
  }
  port(x, z, small) {
    const R = this.rng, b = this.b; if (!small) { for (const s of [-1, 1]) { const px = x + s * 14, w = 24, d = 26; { const c = { color: R.pick(['#7f9aa3', '#a8917a', '#8b9d8a']), u: .4, v: .4 }, f = z - 14 + d / 2; this.solid('metal', px, G, z - 14 - d / 2, w, 7.5, .4, c); for (const q of [-1, 1]) { this.solid('metal', px + q * w / 2, G, z - 14, .4, 7.5, d, c); this.solid('metal', px + q * 8, G, f, 8, 7.5, .4, c); } this.solid('metal', px, G + 5, f, 8, 2.5, .4, c); this.col.box(px, z - 14, w, d, G + 7.5, G + 8.4); for (let k = 0; k < 7; k++) { const q = 1 + R() * .8; this.solid('wood', px + (k % 2 ? -1 : 1) * R.range(6, 9.5), G, z - 24 + k * 3, q, q, q, { color: R.pick(['#b98a5a', '#9a6a3c']) }); } for (const q of [-6, 4]) b.box('glow', px, G + 7.2, z - 14 + q, .4, .08, 5, { color: '#fff3dc' }); this.lights.push([px, z - 14, G + 6, 40]); this.places.push({ x: px, z: z - 25, y: G, kind: 'crate', cd: 0 }); this.solid('plain', px, G, z - 26, 2, .8, 1, { color: '#55603f' }); } this.roof(px, G + 7.5, z - 14, w, d, 2.4, '#8a5a48', false); } }
    const cols = ['#b8432f', '#2e6b8a', '#d9a02b', '#4d7a4a', '#c9c4b8', '#7a3b52']; for (let k = 0; k < (small ? 5 : 8); k++) { const px = x - 21 + (k % 4) * 14, pz = z + (small ? -6 + (k >> 2) * 5 : 10 + (k >> 2) * 9), n = R.int(1, small ? 2 : 3); for (let l = 0; l < n; l++) { const c = R.pick(cols); b.box('metal', px, G + l * 2.6, pz, 12, 2.55, 2.5, { color: c }); for (let r = 0; r < 20; r++) b.box('metal', px - 5.7 + r * .6, G + .15 + l * 2.6, pz, .12, 2.25, 2.62, { color: c, faces: 'xXzZ' }); } this.col.box(px, pz, 12, 2.5, 0, G + n * 2.6); }
  }
  coast() {
    const b = this.b; b.box('concrete', -361.5, -8, 303.5, 69, 8.02, 687, { color: '#cfccc4', u: .1, v: .1 }); for (let z = -30; z < 640; z += 14) { b.box('plain', -394.5, 0, z, 1, .5, 7, { color: (z / 14 | 0) % 2 ? '#e8b71f' : '#2a2a2a' }); }
    for (const z of [30, 150, 330]) { const x = -378; for (const s of [-1, 1]) for (const t of [-1, 1]) { this.solid('metal', x + s * 9, 0, z + t * 8, 1.4, 26, 1.4, { color: '#c9432f' }); } for (const t of [-1, 1]) b.box('metal', x - 14, 26, z + t * 8, 62, 1.8, 1.4, { color: '#e9e6de' }); for (const s of [-1, 1]) b.box('metal', x + s * 9, 25, z, 1.4, 1.6, 17, { color: '#c9432f' }); b.box('plain', x - 24, 23, z, 4, 3, 12, { color: '#3b4a55' }); }
    // 貨物船
    b.box('metal', -440, -5, 90, 24, 11, 120, { color: '#27405a' }); b.box('metal', -440, -5, 90, 24.2, 3.8, 120.2, { color: '#a5382b' }); b.box('plain', -440, 6, 138, 20, 12, 12, { color: '#ece7db' }); b.box('dark', -440, 14, 131.9, 19, 2, .3, { color: '#33434c' }); for (let k = 0; k < 24; k++) b.box('metal', -447 + (k % 3) * 7, 6 + Math.floor(k / 12) * 2.6, 42 + (Math.floor(k / 3) % 4) * 20, 6, 2.5, 12, { color: ['#b8432f', '#2e6b8a', '#d9a02b', '#4d7a4a'][k % 4] }); this.col.box(-440, 90, 24, 120, -5, 6);
    for (let x = -300; x < 320; x += 17) if (Math.abs(x) > 14) this.tree('palm', x + this.rng.range(-3, 3), 658 + this.rng.range(-3, 3), this.rng.range(.9, 1.25)); for (let k = 0; k < 16; k++) { const x = -280 + k * 37, z = 678 + this.rng.range(-6, 8), c = this.rng.pick(['#d94f30', '#f0b429', '#2f7f6f', '#f3ede0']), y = this.ground(x, z); b.at('metal', cyl(.04, .04, 2.3, 6), x, y, z, '#eee'); b.at('plain', new THREE.ConeGeometry(1.6, .6, 10), x, y + 2.3, z, c); b.box('plain', x + 1.5, y + .05, z, .9, .12, 2, { color: '#f7f2e6' }); }
  }
  pier(x, z0, z1, w, y = .1) { const b = this.b, z = (z0 + z1) / 2, d = Math.abs(z1 - z0); b.box('wood', x, y - .22, z, w, .22, d, { color: '#a88a66', u: .3, v: .3 }); this.col.box(x, z, w, d, y - .3, y); for (let k = 0; k <= d / 6; k++) for (const s of [-1, 1]) b.at('wood', cyl(.16, .18, 5, 8), x + s * (w / 2 - .15), -4.3, Math.min(z0, z1) + k * 6, '#6b5238'); }
  piers() {
    const pier = (...a) => this.pier(...a);
    pier(60, 684, 746, 4); pier(60, 744, 748, 16); pier(ISLE.x, ISLE.z - 282, ISLE.z - 236, 4, .3);
    this.boats.push(['motor', 63.8, 732, 0], ['jetski', 56.8, 736, 0], ['jetski', 56.8, 730, 0], ['fishing', 45.8, 746, 1.57], ['motor', -397.4, 176, 0], ['fishing', -398, 195, 0], ['jetski', -396.9, 0, 0], ['motor', ISLE.x + 3.8, ISLE.z - 272, 0]);
  }
  wave(x, z, t) { return SEA + Math.sin(x * .11 + t * 1.1) * .13 + Math.sin(z * .09 - t * .9 + x * .03) * .12 + Math.sin((x + z) * .31 + t * 1.9) * .04; }
  airport() {
    const b = this.b, rx = 640; this.flat('asphalt', rx, 0, 46, 780, .05, '#d8d8d8', .4); this.flat('concrete', 530, 0, 110, 330, .045, '#d2d0ca', .4); this.flat('asphalt', 435, 0, 66, 90, .06, '#fff', .5); for (const z of [-140, 0, 140]) this.flat('asphalt', 602, z, 50, 20, .055, '#e0e0e0', .4); this.flat('asphalt', 480, 0, 40, 16, .062, '#fff', .5);
    for (let z = -330; z <= 330; z += 30) this.flat('mark', rx, z, .9, 16, .08, '#fff'); for (const s of [-1, 1]) { this.flat('mark', rx + s * 21, 0, .8, 770, .08, '#fff'); for (let k = -5; k <= 5; k++) if (k) this.flat('mark', rx + k * 3.4, s * 370, 1.8, 26, .08, '#fff'); for (let z = -385; z <= 385; z += 22) b.box('glow', rx + s * 24.5, 0, z, .3, .3, .3, { color: Math.abs(z) > 370 ? '#ff5a48' : '#ffe9b0' }); }
    for (const z of [-140, 0, 140]) this.flat('mark', 590, z, 60, .35, .08, '#f0b429'); this.flat('mark', 560, 0, .35, 300, .08, '#f0b429');
    // ターミナル
    lobby(this, 440, -85, 60, 34, 4.4, 'S', 'airport', 8, 10.9, '#6a6e70'); b.box('f0', 440, 4.4, -85, 60, 5.8, 34, { faces: 'xXzZ', u: 1 / 25.6, v: 1 / 27.2, color: '#fff' }); b.box('plain', 440, 10.2, -85, 68, 1, 42, { color: '#eef0ee' }); this.sign('signB', 7, 440, 11.2, -65, 26, 3.2); this.solid('concrete', 492, 0, -90, 7, 30, 7, { color: '#e8e4da' }); b.at('dark', cyl(7.4, 5.4, 4.5, 10), 492, 30, -90, '#3d5560'); b.at('plain', cyl(7.8, 7.8, .8, 10), 492, 34.5, -90, '#e9ece9'); b.at('metal', cyl(.1, .16, 9, 6), 492, 35.3, -90, '#c8442f'); this.col.box(492, -90, 10, 10, 30, 35);
    for (const z of [95, 140]) { this.solid('metal', 445, 0, z, 44, 13, .6, { color: '#a9b6ba' }); this.solid('metal', 423, 0, z + 19, .6, 13, 38, { color: '#a9b6ba' }); this.roof(445, 13, z + 19, 44, 38, 5, '#6d7f88'); }  this.solid('metal', 445, 0, 178, 44, 13, .6, { color: '#a9b6ba' });
    const fence = (x, z, w, d) => { this.col.box(x, z, Math.max(w, .3), Math.max(d, .3), 0, 2.4); for (const y of [.4, 1.3, 2.3]) b.box('metal', x, y, z, Math.max(w, .07), .07, Math.max(d, .07), { color: '#9aa1a3' }); const n = Math.floor(Math.max(w, d) / 4); for (let k = 0; k <= n; k++) b.box('metal', w > d ? x - w / 2 + k * 4 : x, 0, d > w ? z - d / 2 + k * 4 : z, .09, 2.5, .09, { color: '#858c8f' }); };
    fence(400, -205, 0, 394); fence(400, 205, 0, 394); fence(575, -405, 350, 0); fence(575, 405, 350, 0);
    this.planes.push({ type: 'prop', x: 560, z: 60, h: Math.PI / 2 }, { type: 'prop', x: 560, z: 84, h: Math.PI / 2 }, { type: 'jet', x: 530, z: -45, h: Math.PI / 2 }, { type: 'jet', x: 530, z: -110, h: Math.PI / 2 }, { type: 'heli', x: 505, z: 60, h: 1.57 }, { type: 'heli', x: 117, z: 34, h: 0, y: 30 }, { type: 'prop', x: ISLE.x - 140, z: ISLE.z + 60, h: Math.PI / 2 });
    for (let k = 0; k < 6; k++) this.parking.push({ x: 412 + k * 5, z: 30, h: 0 }); for (const [x, z] of [[405, 11], [405, -11], [470, 14], [470, -30], [585, 170], [585, -170], [500, 160], [500, 30]]) this.lamp(x, z, 0);
  }
  mountain() {
    const R = this.rng, b = this.b; let n = 0; while (n < 850) { const x = R.range(-420, 340), z = R.range(-770, -312), h = this.main.at(x, z); if (h < 1.5) { n++; continue; } let ok = Math.hypot(x, z + 595) > 34; for (const p of PATH) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 110) { ok = false; break; } if (ok) n % 40 === 0 ? bush(this, x, z) : R() < .72 ? this.tree('cedar', x, z, R.range(.8, 1.7)) : this.tree('round', x, z, R.range(1, 1.8)); n++; }
    const y = 62, torii = (x, z, s) => { for (const k of [-1, 1]) { b.at('plain', cyl(.24 * s, .3 * s, 5 * s, 12), x + k * 2.2 * s, this.ground(x, z), z, '#c8351f'); this.col.box(x + k * 2.2 * s, z, .6 * s, .6 * s, 0, this.ground(x, z) + 5 * s); } const g = this.ground(x, z); b.box('plain', x, g + 3.9 * s, z, 5.2 * s, .35 * s, .35 * s, { color: '#c8351f' }); b.box('plain', x, g + 5 * s, z, 6.6 * s, .45 * s, .5 * s, { color: '#c8351f' }); b.box('plain', x, g + 5.45 * s, z, 7 * s, .2 * s, .7 * s, { color: '#2a2220' }); };
    torii(0, -572, 1.3); torii(0, -578, 1.1); torii(0, -255, 1.9); this.flat('concrete', 0, -588, 7, 26, y + .1, '#cfc9ba'); b.box('concrete', 0, y, -604, 15, 1, 11, { color: '#b9b2a2' }); this.col.box(0, -604, 15, 11, y - 3, y + 1); for (const x of [-4.5, 4.5]) { b.at('plain', cyl(.2, .2, 3.4), x, y + 1, -600, '#8a3a22'); } this.solid('wood', 0, y + 1, -605, 9, 3.2, 6, { color: '#a8794c' }); this.roof(0, y + 4.2, -604, 13, 10, 3.2, '#3f4a48'); this.sign('signB', 8, 0, y + 3.3, -601.9, 5, .7); b.box('wood', 0, y + 1, -600.6, 2, .8, .8, { color: '#6d4a2c' }); b.box('concrete', 0, y, -597.8, 5, .5, 1.4, { color: '#c3bcac' }); this.col.box(0, -597.8, 5, 1.4, y - 3, y + .5);
    for (const s of [-1, 1]) for (const z of [-583, -592]) { b.box('concrete', s * 5, y, z, .8, .3, .8, { color: '#a9a294' }); b.at('concrete', cyl(.16, .2, 1.1), s * 5, y + .3, z, '#a9a294'); b.box('glow', s * 5, y + 1.4, z, .5, .45, .5, { color: '#ffcf85' }); b.at('concrete', new THREE.ConeGeometry(.65, .5, 4), s * 5, y + 2.1, z, '#8f897c', .78); }
  }
  treasure() {
    const b = this.b, R = this.rng, X = ISLE.x, Z = ISLE.z; b.box('plain', X - 30, 3.02, Z + 60, 300, .03, 26, { faces: 'Y', color: '#b7a273', u: .2, v: .2 }); for (let k = 0; k < 16; k++) for (const s of [-1, 1]) b.box('plain', X - 175 + k * 19, 3, Z + 60 + s * 13.5, 1.4, .4, .8, { color: '#efe7d2' });
    for (let k = 0; k < 170; k++) { const a = R() * 6.28, r = Math.sqrt(R()) * 215, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; if (Math.abs(z - Z - 60) < 26 || Math.hypot(x - POI.chest.x, z - POI.chest.z) < 14) continue; const s = R.range(.9, 1.5); if (onSite(x, z)) R(); else this.tree('palm', x, z, s); }
    const { x, z } = POI.chest, y = this.ground(x, z); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28, h = R.range(2, 5.5), px = x + Math.cos(a) * 9, pz = z + Math.sin(a) * 9; b.at('concrete', cyl(.6, .75, h, 10), px, this.ground(px, pz) - 1, pz, '#c2b79a'); this.col.box(px, pz, 1.2, 1.2, 0, this.ground(px, pz) - 1 + h); }
    this.chest = new THREE.Group(); const bb = new Builder(this.mats, 0); bb.box('wood', 0, 0, 0, 1.6, .8, 1, { color: '#7a4a24' }); bb.at('wood', new THREE.CylinderGeometry(.5, .5, 1.6, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), 0, .8, 0, '#8a5628'); for (const s of [-.55, .55]) bb.box('metal', s, 0, 0, .14, 1.32, 1.06, { color: '#d8b45a' }); bb.box('metal', 0, .6, .5, .3, .36, .1, { color: '#ffd86b' }); bb.build(this.chest); this.chest.position.set(x, y, z); this.group.add(this.chest);
  }
  finish() {
    const G0 = this.group, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color(), T = this.tg ||= TREES();
    for (const k in this.trees) { // 遠くの木を省くため区画ごとに分ける
      const cells = new Map(); for (const t of this.trees[k]) { const c = Math.floor(t[0] / 200) + ',' + Math.floor(t[2] / 200) + (t[5] || ''); cells.has(c) ? cells.get(c).push(t) : cells.set(c, [t]); }
      for (const L of cells.values()) { const m = new THREE.InstancedMesh(L[0][5] === '#ffb3c4' ? bloom(this, k, L[0][5]) : T[k], this.mats.leaf, L.length); L.forEach((t, i) => { m.setMatrixAt(i, M.compose(P.set(t[0], t[1] - .1, t[2]), Q.setFromEuler(E.set(0, t[4], 0)), S.set(t[3], t[3] * (.9 + (i % 5) * .06), t[3]))); m.setColorAt(i, col.set(t[5] && t[5] !== '#ffb3c4' ? t[5] : '#fff')); }); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.tree = { round: 620, cedar: 1150, palm: 900, bush: 300 }[k]; G0.add(m); }
    }
    const w = []; for (const [x, y, z, z1] of this.wires) for (const o of [-.8, 0, .8]) for (let k = 0; k < 8; k++) for (const q of [k, k + 1]) { const t = q / 8; w.push(x + o, y - Math.sin(t * Math.PI) * .9, lerp(z, z1, t)); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(w, 3)); G0.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#26282a' })));
    // 倒せる小物
    const geo = {
      lamp: merge([[cyl(.07, .12, 6.4, 8), '#5b6468'], [new THREE.BoxGeometry(.12, .1, 1.8), '#5b6468', 0, 6.35, .8], [new THREE.BoxGeometry(.34, .14, .8), '#e9e4d4', 0, 6.3, 1.7]]), bin: merge([[cyl(.32, .27, .9, 12), '#3f6b57'], [cyl(.35, .35, .08, 12), '#28332e', 0, .9]]),
      cone: merge([[new THREE.BoxGeometry(.5, .05, .5), '#c9421c', 0, .03], [cyl(.04, .19, .7, 12), '#ee5a22'], [cyl(.1, .14, .16, 12), '#fff', 0, .3]]), hyd: merge([[cyl(.14, .16, .7, 12), '#c8302a'], [new THREE.SphereGeometry(.16, 12, 8), '#c8302a', 0, .72], [new THREE.CylinderGeometry(.07, .07, .5, 8).rotateZ(1.57), '#e8c04a', 0, .5]]),
    }; this.pm = {};
    for (const k in geo) { const L = this.props.filter(p => p.t === k), m = this.pm[k] = new THREE.InstancedMesh(geo[k], k === 'lamp' ? this.mats.metal : this.mats.plain, Math.min(L.length, 420)); m.count = 0; m.userData.skip = 1; L.forEach(p => { p.i = -1; p.st = 0; p.x0 = p.x; p.z0 = p.z; p.y0 = p.y; p.rx = p.rz = 0; p.ry0 = p.ry; }); m.castShadow = true; m.frustumCulled = false; G0.add(m); }
    const lampN = 420;
    this.poolMat = new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,150,.75)'); q.addColorStop(.5, 'rgba(255,196,120,.25)'); q.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, { repeat: false }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2), this.poolMat, lampN); this.pools.userData.skip = 1; this.pools.frustumCulled = false; this.headMat = new THREE.MeshBasicMaterial({ color: '#ffdca0' }); this.heads = new THREE.InstancedMesh(new THREE.BoxGeometry(.28, .05, .7), this.headMat, lampN); this.heads.userData.skip = 1; this.heads.frustumCulled = false; G0.add(this.pools, this.heads);
    this.moving = new Set(); this.cells = new Map(); for (const p of this.props) { const k = Math.floor(p.x / 20) + ',' + Math.floor(p.z / 20); this.cells.has(k) ? this.cells.get(k).push(p) : this.cells.set(k, [p]); }
    // 海
    const nt = canvasTex(256, 256, (g) => { const im = g.createImageData(256, 256), H = new Float32Array(65536); for (let k = 0; k < 40; k++) { const fx = Math.round(rand(-9, 9)), fy = Math.round(rand(-9, 9)), a = 1 / (1 + Math.hypot(fx, fy)), ph = rand(6.28); for (let i = 0; i < 65536; i++) H[i] += a * Math.sin(((i & 255) * fx + (i >> 8) * fy) / 256 * 6.283 + ph); } for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = y * 256 + x, dx = H[y * 256 + (x + 1 & 255)] - H[i], dy = H[(y + 1 & 255) * 256 + x] - H[i]; im.data.set([128 - dx * 260, 128 - dy * 260, 230, 255], i * 4); } g.putImageData(im, 0, 0); }, { srgb: false }); nt.repeat.set(420, 420); this.waveTex = nt;
    this.waterMat = new THREE.MeshStandardMaterial({ color: '#1d5f6e', roughness: .12, metalness: .1, normalMap: nt, normalScale: new THREE.Vector2(.55, .55), transparent: true, opacity: .9 });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2), this.waterMat); sea.position.y = SEA;  G0.add(sea); this.sea = sea; digPits(this);
    G0.updateMatrixWorld(true); this.phase = 0; this.sigT = 0; this.homeLight.castShadow = false;
  }
  // 街灯や小物は、主人公のまわりの物だけを並べる
  nearProps(x, z) { this.px = x; this.pz = z; const n = {}; for (const k in this.pm) n[k] = 0; for (const p of this.shown || []) p.i = -1; this.shown = []; const r = Math.ceil(260 / 20), ci = Math.floor(x / 20), cj = Math.floor(z / 20); for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { const L = this.cells.get(i + ',' + j); if (L) for (const p of L) if (n[p.t] < this.pm[p.t].instanceMatrix.count) { p.i = n[p.t]++; this.shown.push(p); } } for (const k in n) this.pm[k].count = n[k]; this.heads.count = this.pools.count = n.lamp; for (const p of this.shown) this.placeProp(p); }
  placeProp(p) {
    if (p.i < 0) return;
    const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx, p.ry, p.rz, 'XZY')), M = new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), Q, new THREE.Vector3(1, 1, 1)); this.pm[p.t].setMatrixAt(p.i, M); this.pm[p.t].instanceMatrix.needsUpdate = true;
    if (p.t === 'lamp') { const v = new THREE.Vector3(0, 6.2, 1.7).applyMatrix4(M); this.heads.setMatrixAt(p.i, new THREE.Matrix4().makeTranslation(v.x, p.st ? -50 : v.y, v.z).multiply(new THREE.Matrix4().makeRotationY(p.ry))); this.pools.setMatrixAt(p.i, new THREE.Matrix4().makeTranslation(v.x, p.st ? -50 : p.y0 + .05 + .0002 * p.i, v.z)); this.heads.instanceMatrix.needsUpdate = this.pools.instanceMatrix.needsUpdate = true; }
  }
  hitProps(x, z, r, vx, vz) { // 車がぶつかった小物を飛ばす
    let n = null; const ci = Math.floor(x / 20), cj = Math.floor(z / 20);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const p of this.cells.get(i + ',' + j) || []) if (!p.st && Math.hypot(p.x - x, p.z - z) < r + .25) { p.st = 1; p.vx = vx * (p.t === 'lamp' ? .25 : .9) + rand(-2, 2); p.vz = vz * (p.t === 'lamp' ? .25 : .9) + rand(-2, 2); p.vy = p.t === 'lamp' ? 1 : 3 + Math.hypot(vx, vz) * .22; p.ax = vz * .12; p.az = -vx * .12; p.t0 = 0; this.moving.add(p); n = p; }
    return n;
  }
  setSignals(t) { // 0-9 青X, 9-11 黄X, 11-20 青Z, 20-22 黄Z
    this.sigT = t % 24; const s = this.sigT, x = s < 9 ? 'g' : s < 11 ? 'y' : 'r', z = s >= 12 && s < 21 ? 'g' : s >= 21 && s < 23 ? 'y' : 'r'; if (this.sx === x && this.sz === z) return; this.sx = x; this.sz = z;
    for (const [a, c] of [[0, x], [1, z]]) for (const k of 'gyr') { const m = this.mats['s' + k + a]; m.color.copy(k === c ? m.userData.on : m.userData.off); }
  }
  setNight(n) {
    this.mats.flood.emissiveIntensity = n * .3; this.mats.goldlit.emissiveIntensity = .1 + n * .24;
    for (const k of ['f0', 'f1', 'f2', 'f3', 'f4']) this.mats[k].emissiveIntensity = n * .85; this.mats.shop.emissiveIntensity = n * 1.1; this.mats.winlit.emissiveIntensity = n * 1.2; this.poolMat.opacity = n * .6; this.headMat.color.set('#ffdca0').multiplyScalar(.35 + n * 1.6); this.pools.visible = n > .03;
    for (const k of ['signH', 'signV', 'signB', 'signC', 'signD', 'led', 'news']) this.mats[k].color.setScalar(lerp(.72, 1.05, n)); this.mats.glow.color.setScalar(lerp(.9, 1.5, n));
  }
  setWet(w) { for (const m of this.wetMats) { m.roughness = lerp(.93, .28, w); m.color.setScalar(lerp(1, .55, w)); } this.mats.asphalt.roughness = lerp(.93, .28, w); this.mats.asphalt.color.setScalar(lerp(1, .55, w)); this.mats.pave.roughness = lerp(.9, .4, w); this.mats.pave.color.setScalar(lerp(1, .7, w)); }
  update(dt, p) {
    this.sky?.sync(Math.abs(p.x - this.sky.x) < 40 && Math.abs(p.z - this.sky.z) < 40 ? p.y : 0); this.waveTex.offset.x += dt * .012; this.waveTex.offset.y += dt * .008; this.sea.position.x = Math.round(p.x / 28.57) * 28.57; this.sea.position.z = Math.round(p.z / 28.57) * 28.57;
    this.setSignals(this.sigT + dt);
    for (const q of this.moving) {
      q.t0 += dt; if (q.t0 > 40 && Math.hypot(q.x0 - p.x, q.z0 - p.z) > 120) { Object.assign(q, { x: q.x0, z: q.z0, y: q.y0, rx: 0, rz: 0, ry: q.ry0, st: 0 }); this.moving.delete(q); this.placeProp(q); continue; }
      if (q.t0 > 4) continue; q.vy -= 14 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt; const g = this.ground(q.x, q.z) + (q.t === 'lamp' ? .1 : .2);
      if (q.t === 'lamp') { const k = Math.min(1, q.t0 * 1.7), a = 1.5 * k * k, l = Math.hypot(q.ax, q.az) || 1; q.rx = q.ax / l * a; q.rz = q.az / l * a; } else { q.rx += q.ax * dt * 4; q.rz += q.az * dt * 4; }
      if (q.y < g) { q.y = g; q.vy *= -.35; q.vx *= .7; q.vz *= .7; q.ax *= .6; q.az *= .6; } this.placeProp(q);
    }
  }
}
