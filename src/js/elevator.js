// エレベーター。呼ぶとドアが開き、自分で乗りこみ、階の数字が進んで目的の階でまた開く
import * as THREE from 'three';
import { Builder, clamp, smooth, rand } from './util.js';
import { game } from './state.js';
import { G } from './world.js';

export const DW = .95, DH = 2.4, DEEP = 2; // 開口部の半分の幅、高さ、かごの奥行
// 乗り場を1つ登録する。x, z は開口部の中心、ry は降りる向き
export function stop(W, x, z, y, ry) { const sw = Math.abs(Math.sin(ry)) > .5; return { x, z, y, ry, door: W.col.box(x - Math.sin(ry) * .06, z - Math.cos(ry) * .06, sw ? .2 : DW * 2 + .1, sw ? DW * 2 + .1 : .2, y, y + DH + .2) }; }
// 屋上に立つエレベーター小屋。f は建物の向き、b0 は開口部の位置
export function hut(W, f, top, b0) {
  const b = W.b, c = '#cfcfc9', S = (a, y, d, w, h, l, col = c) => f.solid(b, 'plain', a, top - G + y, d, w, h, l, { color: col }); for (const s of [-1, 1]) { S(s * 1.12, 0, b0 - 1.05, .24, 2.9, 2.5); S(s * 1.0, 0, b0 - .02, .12, 2.9, .24); }
  S(0, 0, b0 - 2.18, 2.4, 2.9, .24); S(0, DH + .06, b0 - 1.05, 2.4, .5, 2.5, c); f.box(b, 'plain', 0, top - G + 2.9, b0 - 1, 2.9, .14, 3, { color: '#4a5a62' }); f.box(b, 'concrete', 0, top - G + .01, b0 + .9, 2.2, .02, 1.8, { color: '#8f9294', faces: 'Y' }); for (const s of [-1, 1]) f.box(b, 'glow', s * 1.12, top - G + 2.1, b0 + .24, .12, .3, .06, { color: '#ffe2ad' });
}
class Cab {
  constructor(scene) {
    const B = new Builder(game.world.mats, 0), b = (m, x, y, z, w, h, d, color, o) => B.box(m, x, y, z, w, h, d, { color, ...o }), g = this.g = new THREE.Group();
    b('concrete', 0, .012, -1, 1.94, .02, 2, '#5b5048', { u: 1.5, v: 1.5 }); b('metal', 0, .012, -.05, 1.9, .03, .12, '#b9bfc2'); b('metal', 0, DH + .02, -1, 1.94, .06, 2, '#e9ebec'); b('glow', 0, DH - .005, -1, 1.1, .03, 1.2, '#fff4dc');
    for (const s of [-1, 1]) { b('wood', s * .97, 0, -1.02, .05, 1.0, 1.9, '#7a4f34'); b('metal', s * .97, 1.0, -1.02, .04, 1.42, 1.9, '#c3cace'); b('metal', s * .97, .98, -1.02, .07, .05, 1.9, '#d8b45a'); b('metal', s * .9, .9, -1.05, .05, .05, 1.5, '#e4e8ea'); for (const z of [-.4, -1.7]) b('metal', s * .93, .9, z, .09, .04, .04, '#9aa1a5'); }
    b('wood', 0, 0, -1.97, 1.94, 1.0, .05, '#7a4f34'); b('dark', 0, 1.0, -1.97, 1.94, 1.42, .04, '#a9b8c0'); b('metal', 0, .9, -1.9, 1.6, .05, .05, '#e4e8ea');
    b('metal', .8, .95, -.13, .26, .95, .04, '#aeb6ba'); for (let k = 0; k < 10; k++) b('glow', .74 + (k % 2) * .12, 1.05 + (k >> 1) * .13, -.155, .07, .07, .02, k === 9 ? '#ffb347' : '#fff6df'); b('dark', .8, 1.72, -.155, .2, .12, .02, '#15181a'); b('dark', 0, 2.2, -1.93, .16, .1, .08, '#15181a');
    B.build(g, ['glow', 'metal', 'wood', 'dark', 'concrete']); this.leaf = [-1, 1].map(s => { const L = new Builder(game.world.mats, 0), q = new THREE.Group(); L.box('metal', 0, .015, 0, DW - .005, DH, .05, { color: '#c4cbcf' }); L.box('metal', 0, .3, 0, DW - .2, DH - .6, .056, { color: '#b4bcc1' }); L.box('dark', -s * (DW / 2 - .012), .015, 0, .02, DH, .058, { color: '#2a2e31' }); L.build(q, ['metal', 'dark']); q.userData.s = s; q.position.z = -.045; g.add(q); return q; });
    this.cv = document.createElement('canvas'); this.cv.width = 128; this.cv.height = 64; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: this.tex }), P = new THREE.PlaneGeometry(.5, .25); for (const [z, r] of [[.09, 0], [-.14, Math.PI]]) { const p = new THREE.Mesh(P, m); p.position.set(0, z > 0 ? DH + .25 : DH - .17, z); p.rotation.y = r; g.add(p); }
    for (const o of g.children) o.traverse(q => { q.matrixAutoUpdate = true; q.castShadow = false; }); g.visible = false; scene.add(g); this.L = null; this.k = 0; this.open = 0; this.st = 'idle'; this.t = 0;
  }
  get s() { return this.L.stops[this.k]; }
  label(n) { if (this.L.tag) return this.L.tag[clamp(n, 0, this.L.tag.length - 1)]; return n >= this.L.n ? 'R' : String(n + 1); }
  show(n, dir = 0) { const s = (dir > 0 ? '▲' : dir < 0 ? '▼' : '') + this.label(n); if (s === this.txt) return; this.txt = s; const c = this.cv.getContext('2d'); c.fillStyle = '#0c0f11'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#ffb347'; c.font = '800 46px "M PLUS Rounded 1c",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 64, 35); this.tex.needsUpdate = true; }
  put(L, k) { if (this.L) this.s.door.off = false; this.L = L; this.k = k; this.open = 0; this.st = 'idle'; this.place(); this.txt = ''; this.show(L.stops[k].f); }
  place() { const s = this.s; this.g.position.set(s.x, s.y, s.z); this.g.rotation.y = s.ry; this.g.visible = true; }
  // かごから見た位置。x は横、z は手前がプラス
  local(P) { const s = this.s, a = P.x - s.x, c = P.z - s.z, sn = Math.sin(s.ry), cs = Math.cos(s.ry); return { x: a * cs - c * sn, z: a * sn + c * cs, y: P.y - s.y }; }
}
export class Lifts {
  constructor(scene) { this.cabs = Array.from({ length: 4 }, () => new Cab(scene)); this.in = null; this.t = 0; }
  assign(P) { // 近くの乗り場にかごを割りあてる
    const near = []; for (const L of game.world.lifts) { if (Math.abs(L.stops[0].x - P.x) > 60 || Math.abs(L.stops[0].z - P.z) > 60) continue; L.stops.forEach((s, k) => { const d = Math.hypot(s.x - P.x, s.z - P.z) + Math.abs(s.y - P.y) * 3; if (d < 34) near.push([d, L, k]); }); } near.sort((a, b) => a[0] - b[0]);
    const seen = new Set(), want = near.filter(q => !seen.has(q[1]) && seen.add(q[1])).slice(0, 4), busy = c => c.st !== 'idle' || c === this.in; for (const [, L, k] of want) { const c = this.cabs.find(c => c.L === L); if (c) { if (c.k !== k && !busy(c)) c.put(L, k); continue; } const f = this.cabs.find(c => !busy(c) && !want.some(q => q[1] === c.L)); if (f) f.put(L, k); }
    for (const c of this.cabs) if (c.L && !busy(c) && Math.hypot(c.s.x - P.x, c.s.z - P.z) > 70) c.g.visible = false; else if (c.L) c.g.visible = true;
  }
  act() {
    const P = game.player, c = this.in; if (P.veh) return null; if (c) { if (c.to !== undefined) return { label: '', quiet: 1, fn: () => { } }; if (c.L.stops.length > 2) return { label: '行き先の階をえらぶ', fn: () => game.ui.lift(c.s.f, c.L) }; return { label: c.k ? '1階のボタンを押す' : '屋上のボタンを押す', fn: () => this.go(c.k ? 0 : 1) }; }
    for (const c of this.cabs) { if (!c.L || c.st !== 'idle') continue; const q = c.local(P); if (q.z > 0 && q.z < 2 && Math.abs(q.x) < 1.6 && Math.abs(q.y) < 1.2) return { label: 'エレベーターを呼ぶ', fn: () => { c.st = 'call'; c.t = rand(1.2, 2.2); c.T = c.t; c.from = Math.max(0, Math.min(c.L.n, c.s.f + (c.k ? -4 : 4))); game.sfx.okay(); } }; } return null;
  }
  go(k) { const c = this.in; if (!c || c.k === k) return; c.to = k; if (c.st === 'idle') c.st = 'closing'; game.sfx.click(); }
  update(dt) {
    const P = game.player, W = game.world; if ((this.t -= dt) < 0) { this.t = .3; this.assign(P); } this.in = null;
    for (const c of this.cabs) {
      if (!c.L) continue; const q = c.local(P), foot = !P.veh, inside = foot && Math.abs(q.x) < 1 && q.z < -.05 && q.z > -2.1 && Math.abs(q.y) < 1.4, way = foot && Math.abs(q.x) < 1.1 && Math.abs(q.z) < .7 && Math.abs(q.y) < 1.5; if (inside) this.in = c;
      if (c.st === 'call') { c.t -= dt; const p = 1 - c.t / c.T; c.show(Math.round(c.from + (c.s.f - c.from) * clamp(p, 0, 1)), Math.sign(c.s.f - c.from)); if (c.t < 0) { c.st = 'opening'; c.show(c.s.f); this.ding(c); if (!this.tip) { this.tip = 1; game.ui.toast('ドアが開いた。中に入ってボタンを押そう'); } } }
      else if (c.st === 'opening') { if (!c.open) game.sfx.noise?.(.5, 260, .16); c.open = Math.min(1, c.open + dt / .95); if (c.open >= 1) { c.st = 'open'; c.t = 6; } }
      else if (c.st === 'open') { if (inside || way) c.t = 3; if (c.to !== undefined) { if (inside && !way) c.st = 'closing'; else if (!inside && !way) c.to = undefined; } else if ((c.t -= dt) < 0) c.st = 'closing'; if (c.to !== undefined && inside && q.z > -.9) { P.x -= Math.sin(c.s.ry) * dt * 1.6; P.z -= Math.cos(c.s.ry) * dt * 1.6; } }
      else if (c.st === 'closing') { if (way && !(q.z < -.42)) { c.st = 'opening'; } else { if (c.open === 1) game.sfx.noise?.(.5, 220, .16); c.open = Math.max(0, c.open - dt / 1.0); if (!c.open) { if (c.to !== undefined && inside) { c.st = 'ride'; c.t = 0; c.a = c.k; c.n = Math.abs(c.L.stops[c.to].f - c.s.f); c.T = c.L.fast ? 7 : clamp(1.8 + c.n * .2, 3.2, 11); c.hum = 0; c.hop = 0; game.shake = Math.max(game.shake, .1); } else { c.st = inside ? 'opening' : 'idle'; c.to = undefined; } } } }
      else if (c.st === 'ride') {
        c.t += dt; const p = smooth(0, 1, c.t / c.T), a = c.L.stops[c.a], b = c.L.stops[c.to]; c.show(Math.round(a.f + (b.f - a.f) * p), Math.sign(b.f - a.f)); if ((c.hum -= dt) < 0) { c.hum = .22; const v = Math.sin(Math.min(1, c.t / c.T) * Math.PI); game.sfx.tone?.(46 + v * 26, .34, 'triangle', .07 + v * .06); game.sfx.noise?.(.3, 180 + v * 160, .05); } if (Math.random() < dt * 2) game.shake = Math.max(game.shake, .05);
        if (!c.hop && p >= .5) { c.hop = 1; c.k = c.to; P.x += b.x - a.x; P.z += b.z - a.z; P.y = P.cy = b.y + .03; P.vy = 0; c.place(); W.sky.sync(P.y); W.showInner(P.x, P.y, P.z, game.q, true); }
        if (c.t >= c.T) { c.st = 'opening'; c.to = undefined; c.show(b.f); this.ding(c); game.shake = Math.max(game.shake, .08); game.ui.toast(c.L.names ? c.L.names[b.f] : b.f >= c.L.n ? '屋上です' : `${b.f + 1}階です`); }
      }
      const e = c.open * c.open * (3 - 2 * c.open); for (const l of c.leaf) l.position.x = l.userData.s * (DW / 2 + e * (DW - .03)); c.s.door.off = c.open > .55;
    }
  }
  ding(c) { const d = Math.hypot(c.s.x - game.player.x, c.s.z - game.player.z); if (d > 14) return; game.sfx.tone(1175, .7, 'sine', .16); game.sfx.tone(880, .9, 'sine', .15, 0, .28); }
}
