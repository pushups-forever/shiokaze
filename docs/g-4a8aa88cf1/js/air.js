// 空の便: 空港の窓口で券を買って、飛行機で島や街へ飛ぶ。空にはいつも旅客機やヘリが行きかう
import { clamp, lerp, smooth, yen, angDiff } from './util.js';
import { game } from './state.js';
import { Vehicle } from './vehicles.js';
import { ISLE } from './world.js';
import { ISLES } from './south.js';
import { E } from './estate.js';
import { SITES } from './sites.js';

const V = (x, z, h) => ({ x, z, h });
// 発着できる場所。x,z: 止まる所  h: 走る向き  L: 滑走の長さ（0ならヘリ）  out: おりた人が立つ所
let PS; const ports = () => { const [CORAL, , , LOST] = ISLES; return PS ??= {
  main: { name: '潮風空港', sub: '潮風市', x: 640, z: -300, h: 0, L: 300, y: .06, out: V(604, 0, -1.6), desk: V(462, -62, 0) },
  taka: { name: '宝島', sub: '宝がねむる南西の島', x: ISLE.x - 170, z: ISLE.z + 60, h: Math.PI / 2, L: 250, out: V(ISLE.x + 60, ISLE.z + 78, 0), desk: V(ISLE.x + 64, ISLE.z + 80, Math.PI), price: 12000, jet: 'prop' },
  shiro: { name: '天空の城の島', sub: '超豪邸の島の滑走路', x: E.x - 178, z: E.z - 187, h: Math.PI / 2, L: 330, y: E.y + .06, out: V(E.x + 96, E.z - 150, 0), desk: V(E.x + 100, E.z - 146, Math.PI), price: 30000, jet: 'bizjet' },
  coral: { name: '椰子ノ島', sub: 'リゾートの島。ヘリの便', x: CORAL.x - 78, z: CORAL.z + 38, h: 0, L: 0, out: V(CORAL.x - 66, CORAL.z + 44, 0), desk: V(CORAL.x - 62, CORAL.z + 48, Math.PI), price: 18000, jet: 'bigheli' },
  lost: { name: '忘れ島', sub: '地図のはしっこ。ヘリの便', x: LOST.x, z: LOST.z - 30, h: 0, L: 0, out: V(LOST.x + 8, LOST.z - 40, 0), desk: V(LOST.x + 12, LOST.z - 42, Math.PI), price: 25000, jet: 'bigheli' },
  fire: { name: '火の島', sub: '黒い城と火山の島。ヘリの便', x: SITES.fire.x + 35, z: SITES.fire.z + 74, h: 0, L: 0, out: V(SITES.fire.x + 25, SITES.fire.z + 72, Math.PI), desk: V(SITES.fire.x + 16.5, SITES.fire.z + 72, Math.PI), price: 20000, jet: 'bigheli' },
  light: { name: '灯台島', sub: '灯台と船の宮殿の島。ヘリの便', x: SITES.light.x - 12, z: SITES.light.z + 74, h: 0, L: 0, out: V(SITES.light.x + 2, SITES.light.z + 72, Math.PI), desk: V(SITES.light.x + 14, SITES.light.z + 72, Math.PI), price: 15000, jet: 'bigheli' },
}; };
const dir = h => [Math.sin(h), Math.cos(h)];
// 2つの場所をつなぐ飛び方。0..1 を 位置・向き・かたむき に
export function track(a, b, top) {
  const [ax, az] = dir(a.h), [bx, bz] = dir(b.h), gy = p => p.y ?? game.world.base(p.x, p.z), ya = gy(a), yb = gy(b), A1 = { x: a.x + ax * a.L * .8, z: a.z + az * a.L * .8 }, B0 = { x: b.x + bx * b.L * .12, z: b.z + bz * b.L * .12 }, B1 = { x: b.x + bx * b.L * .82, z: b.z + bz * b.L * .82 }, D = Math.hypot(B0.x - A1.x, B0.z - A1.z), k = Math.max(260, D * .85) * (a.L ? 1 : .5), k2 = Math.max(260, D * .85) * (b.L ? 1 : .3), h0 = a.L ? .2 : .1, h1 = b.L ? .8 : .9;
  const pos = t => { if (t < h0) { const u = t / h0, s = a.L ? u * u : 0; return [lerp(a.x, A1.x, s), a.L ? ya : ya + u * u * 22, lerp(a.z, A1.z, s)]; } if (t > h1) { const u = (t - h1) / (1 - h1), s = b.L ? 1 - (1 - u) * (1 - u) : 1; return [lerp(B0.x, B1.x, s), b.L ? yb : yb + 22 * (1 - smooth(0, 1, u)), lerp(B0.z, B1.z, s)]; } const u = (t - h0) / (h1 - h0), u2 = u * u, u3 = u2 * u, c = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2], y0 = a.L ? ya : ya + 22, y1 = b.L ? yb : yb + 22; return [c[0] * A1.x + c[1] * ax * k + c[2] * B0.x + c[3] * bx * k2, lerp(y0, y1, u) + top * Math.min(smooth(0, .36, u), smooth(1, .62, u)), c[0] * A1.z + c[1] * az * k + c[2] * B0.z + c[3] * bz * k2]; };
  return t => { const e = .004, p = pos(clamp(t, 0, 1)), q = pos(clamp(t + e, 0, 1)), r = pos(clamp(t - e, 0, 1)), l = Math.hypot(q[0] - r[0], q[2] - r[2]), q2 = pos(clamp(t + .03, 0, 1)); return { x: p[0], y: p[1], z: p[2], h: l > .02 ? Math.atan2(q[0] - r[0], q[2] - r[2]) : null, up: l > .02 ? Math.atan2(q[1] - r[1], l) : 0, to: Math.hypot(q2[0] - p[0], q2[2] - p[2]) > 1 ? Math.atan2(q2[0] - p[0], q2[2] - p[2]) : null }; };
}
function pose(v, f, t, dt, heli) { const p = f(t); v.x = p.x; v.y = p.y; v.z = p.z; if (p.h !== null) { v.h += angDiff(v.h, p.h) * Math.min(1, dt * 9); v.roll = lerp(v.roll, clamp(p.to === null ? 0 : -angDiff(p.h, p.to) * 1.6, -.6, .6), Math.min(1, dt * 2)); } v.pitch = lerp(v.pitch, heli ? .12 : -p.up, Math.min(1, dt * 4)); v.thr = 1; }
const crew = v => { v.setDriver(game.player.hu.mesh.geometry); v.driver.root.visible = false; };
// 乗っているあいだの映像
class Flight {
  constructor(a, b, type, done) { this.a = a; this.b = b; this.t = 0; this.done = done; this.v = new Vehicle(type, a.x, a.z, a.h); crew(this.v); this.heli = !a.L || !b.L; this.f = track(this.heli ? { ...a, L: 0 } : a, this.heli ? { ...b, L: 0 } : b, 150); const d = Math.hypot(a.x - b.x, a.z - b.z); this.T = clamp(13 + d / 260, 15, 24); this.slow = 1; game.player.hu.root.visible = false; document.body.classList.add('fly'); this.tip = 0; if (a.y) this.v.y = a.y; }
  update(dt) {
    if (this.e) return; this.t += dt; const v = this.v, P = game.player, t = this.t / this.T, cam = game.camera, L = v.T.L; pose(v, this.f, t, dt, this.heli); v.sync(dt); v.g.visible = true; P.x = v.x; P.y = v.y; P.z = v.z; const k = t < .3 ? 0 : t < .52 ? 1 : t < .74 ? 2 : 0, s = Math.sin(v.h), c = Math.cos(v.h), at = (f, y, l) => cam.position.set(v.x + s * f + c * l, v.y + y, v.z + c * f - s * l);
    if (k === 0) { at(-L * 1.25, L * .42 + 2, L * .5 * Math.sin(this.t * .25 + (t > .5 ? 2 : 0))); cam.lookAt(v.x + s * L * .4, v.y + L * .1, v.z + c * L * .4); } else if (k === 1) { at(L * .15, L * .12 + .6, L * 1.05); cam.lookAt(v.x + s * L * .1, v.y + L * .08, v.z + c * L * .1); } else { at(L * 1.1, L * .3, L * .45); cam.lookAt(v.x - s * L * .3, v.y, v.z - c * L * .3); } if (cam.fov !== 58) { cam.fov = 58; cam.updateProjectionMatrix(); }
    if ((this.n = (this.n || 0) - dt) < 0) { this.n = .3; game.sfx.noise?.(.45, this.heli ? 160 : 420, .07); game.sfx.tone?.(this.heli ? 52 : 78 + 30 * Math.min(1, t * 6), .4, 'sawtooth', .03); }
    const S = [[.02, `${this.b.name}ゆき、出発します`], [.36, 'シートベルトのサインが消えました'], [.72, `まもなく${this.b.name}です`]]; if (S[this.tip] && t > S[this.tip][0]) { game.ui.toast(S[this.tip][1]); game.sfx.tone?.(880, .3, 'sine', .12); game.sfx.tone?.(660, .4, 'sine', .12, undefined, .25); this.tip++; } if (t >= 1) this.end();
  }
  end() { if (this.e) return; this.e = 1; game.ui.wipe(() => { this.v.remove(); game.film = null; document.body.classList.remove('fly'); this.done(); }); }
}
export const deskAt = P => Object.entries(ports()).find(([, q]) => Math.hypot(q.desk.x - P.x, q.desk.z - P.z) < 26);
function go(from, to) {
  const P = game.player, a = ports()[from], b = ports()[to], heli = !a.L || !b.L, type = heli ? 'bigheli' : a.jet === 'prop' || b.jet === 'prop' ? 'prop' : a.jet || b.jet; game.ui.closeShop(); game.police.reset(); const swap = p => heli && p.L ? { ...p, x: p.out.x, z: p.out.z + 12 } : p;
  game.film = new Flight(swap(a), swap(b), type, () => { P.hu.root.visible = true; P.teleport(b.out.x, b.out.z, b.out.h); P.y = game.world.ground(b.out.x, b.out.z, (b.y ?? game.world.base(b.out.x, b.out.z)) + 2); P.cy = P.y; game.world.showInner(P.x, P.y, P.z, game.q, true); game.ui.title(b.name, b.sub); game.sfx.good(); game.stats.flights = (game.stats.flights || 0) + 1; game.save(); });
}
export function tickets(q) { const from = q.port || 'main', N = game.police; game.ui.list('航空券うりば', Object.entries(ports()).filter(([k]) => k !== from).map(([k, p]) => { const n = k === 'main' ? ports()[from].price : from === 'main' ? p.price : Math.round((p.price + ports()[from].price) * .7 / 1000) * 1000; return { name: `${p.name}ゆき`, sub: p.sub, btn: yen(n), fn: () => { if (N.level) return game.ui.toast('手配中は乗せてもらえない！', 'bad'); if (game.money < n) return game.ui.toast('お金が足りない', 'bad'); game.money -= n; game.sfx.cash(); go(from, k); } }; })); }
export function airDesks(W) { for (const [k, p] of Object.entries(ports())) { if (k === 'main') { const q = W.places.find(q => q.kind === 'airport'); if (q) q.port = k; continue; } const { x, z } = p.desk, y = p.y ?? W.base(x, z); W.solid('wood', x, y, z, 2.6, 1.05, .8, { color: '#14507a' }); W.b.box('plain', x, y + 1.05, z, 2.8, .06, 1, { color: '#fff' }); for (const s of [-1, 1]) W.solid('metal', x + s * 1.8, y, z + .8, .14, 3, .14, { color: '#dfe5e8' }); W.b.box('plain', x, y + 3, z + .2, 4.4, .16, 3, { color: '#14507a' }); W.sign('signB', 7, x, y + 2.3, z - .5, 3.6, .5, Math.PI); W.places.push({ x, z: z - 1.5, y, kind: 'airport', name: `${p.name}の空の便`, port: k, cd: 0, keeper: { x, z: z + 1.2, h: Math.PI } }); } }
// 空のにぎわい
const SKY = [['jet', 'main', 'loopE', 74, 0], ['bizjet', 'main', 'loopW', 66, 34], ['heli', 'city', 'ring', 58, 0], ['heli', 'bay', 'ring', 70, 20], ['airship', 'south', 'ring', 260, 40]];
const RING = { city: [0, 120, 210, 95], bay: [1120, 1500, 230, 150], south: [-60, 1340, 330, 175] };
export class Air {
  constructor() { this.L = SKY.map(([type, at, way, T, o]) => ({ type, at, way, T, t: o, v: null })); for (const q of this.L) if (q.way !== 'ring') { const a = ports().main, s = q.way === 'loopE' ? 1 : -1; const mid = { x: s > 0 ? 1500 : -470, z: s > 0 ? 900 : 1100, h: s > 0 ? Math.PI : Math.PI, L: 200, y: 170 }; q.f = track(a, mid, 40); q.g = track({ ...mid, x: mid.x + dir(mid.h)[0] * 160, z: mid.z + dir(mid.h)[1] * 160 }, { ...a, x: 640, z: -330 }, 30); } }
  update(dt) {
    const P = game.player; if (P.y < -20 || game.title) return; for (const q of this.L) { q.t = (q.t + dt) % q.T; if (!q.v) { q.v = new Vehicle(q.type, 0, 0, 0); crew(q.v); } const v = q.v, t = q.t / q.T; if (q.way === 'ring') { const [x, z, r, y] = RING[q.at], a = t * Math.PI * 2; v.x = x + Math.cos(a) * r; v.z = z + Math.sin(a) * r * .8; v.y = y + Math.sin(a * 3) * 8; v.h = Math.atan2(-Math.sin(a), Math.cos(a) * .8); v.pitch = q.type === 'heli' ? .12 : 0; v.roll = q.type === 'heli' ? -.12 : 0; v.thr = 1; } else { const p = (t < .5 ? q.f : q.g)(t < .5 ? t * 2 * .83 : .17 * 0 + (t - .5) * 2), e = (t < .5 ? q.f : q.g)(Math.min(1, (t < .5 ? t * 2 * .83 : (t - .5) * 2) + .01)); v.x = p.x; v.y = p.y; v.z = p.z; if (p.h !== null) v.h = p.h; v.pitch = -p.up; v.roll = lerp(v.roll, p.h !== null && e.h !== null ? clamp(-angDiff(p.h, e.h) * 6, -.5, .5) : 0, Math.min(1, dt)); v.thr = 1; } const d = Math.hypot(v.x - P.x, v.z - P.z); v.g.visible = d < 2000; if (v.g.visible) v.sync(dt); }
  }
}
