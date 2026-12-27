// 始まり: タイトルの映像、はじめのムービー、最初の操作の案内
import * as THREE from 'three';
import { clamp, lerp, angDiff } from './util.js';
import { game } from './state.js';
import { looks } from './people.js';
import { G } from './world.js';

const $ = id => document.getElementById(id), at = new THREE.Vector3(), ease = t => t * t * (3 - 2 * t);
const aim = (x, y, z, tx, ty, tz, fov = 50) => { const c = game.camera; c.position.set(x, y, z); c.lookAt(at.set(tx, ty, tz)); if (Math.abs(c.fov - fov) > .05) { c.fov = fov; c.updateProjectionMatrix(); } };
const dip = on => $('dip').classList.toggle('on', on);

/* ---------- タイトル: 夕方の橋で追いかけっこ ---------- */
const SPEED = 25;
// t は秒。c は逃げる車。ロゴが左にあるので、車は右寄りに写す。[長さ, 車の出発点, カメラ, 遠くを見せる]
const SHOTS = [
  [7.5, 690, (t, c) => aim(c.x - 4.6 + t * .2, Math.max(c.y, game.world.ground(c.x - 4.6, c.z + 9.5 - t * .35, 20)) + 1.25 + t * .05, c.z + 9.5 - t * .35, c.x + 1.4, c.y + 1.2, c.z - 8, 50)],
  [7, 735, (t, c) => aim(17 - t * .3, c.y + 2.6 + t * .35, c.z + 6 - t * .8, 0, c.y + 1.6, c.z + 8.5 - t * .8, 52)],
  [7.5, 770, (t, c) => aim(c.x + 1.5, c.y + 2.6 + t * .9, c.z - 34 + t * 1.2, c.x + 5, c.y + 2.4 + t * .5, c.z + 10, 44)],
  [10, 850, t => { const T = game.world.sky; aim(T.x - 150 + t * 7, 16 + t * 1.5, 1850 - t * 2, T.x - 95 + t * 3, 46, T.z, 44); }, 1],
];
export class Title {
  constructor() { this.k = 0; this.t = 0; this.run = 0; this.cars = []; game.time = 17.3; }
  spawn() { const V = game.vehicles, L = [['super', '#d8232a'], ['police'], ['police']]; this.cars = L.map(([k, col], i) => { const v = V.add(k, 0, 655 - i * 14, 0, col); v.mode = 'show'; v.keep = 1; v.setDriver(i ? looks().cop : looks().hero); return v; }); }
  update(dt) {
    if (!this.cars.length) this.spawn(); this.t += dt; this.run += dt; let s = SHOTS[this.k]; dip(this.t > s[0] - .45);
    if (this.t > s[0]) { this.k = (this.k + 1) % SHOTS.length; this.t = 0; s = SHOTS[this.k]; dip(false); }
    const W = game.world, P = game.player, V = game.vehicles;
    this.cars.forEach((v, i) => { const u = this.t * SPEED - i * (10 - Math.sin(this.run * .5) * 1.5), w = this.run * .9 - i * .7, x = Math.sin(w) * 2.4 + (i === 1 ? 2.2 : i ? -1.8 : 0), z = s[1] + u, dx = Math.cos(w) * 2.16; v.x = x; v.z = z; v.y = W.ground(x, z, 20); v.h = dx / SPEED * 1.7; v.vx = dx; v.vz = SPEED; if (i) v.siren(true, this.run + i * .2); });
    for (const v of V.list) if (v.mode === 'traffic' && Math.abs(v.x) < 14 && v.z > 560 && v.z < 1180) v.remove();
    const c = this.cars[0]; s[2](this.t, c); const far = s[3], q = game.camera.position; P.x = far ? q.x * .6 + W.sky.x * .4 : c.x; P.z = far ? q.z * .6 + W.sky.z * .4 : c.z; P.y = far ? 60 : c.y; P.hu.root.visible = false;
  }
  end() { for (const v of this.cars) v.remove(); this.cars = []; dip(false); }
}

/* ---------- はじめのムービー ---------- */
const BED = { x: -205.1, y: G + .42, z: -108.6 };
const FILM = [
  { t: 4.6, cap: [[.5, '', '海辺の街、潮風市。']], cam: t => { const k = ease(clamp(t / 4.6, 0, 1)); aim(lerp(-330, -214, k), lerp(74, 11, k), lerp(70, -66, k), lerp(-150, -200, k), lerp(20, 4, k), lerp(-60, -106, k), 52); }, who: 0 },
  { t: 3.6, cap: [[0, '', 'プルルル…　プルルル…'], [1.5, '大家さん', 'もしもし！ 家賃、10か月たまってますよ！']], ring: 1, cam: t => aim(-193.5 - t * .5, 1.9 + t * .12, -88 - t * .7, -200, 3.4, -103, 48), who: 0 },
  { t: 3.4, cap: [[0, '大家さん', 'しめて500万円！ 払えなかったら、出ていってもらいますからね！']], cam: t => aim(-202.6 + t * .1, 1.75, -106.2, BED.x, .75, BED.z - .7, 44), who: 1 },
  { t: 4.2, cap: [[.2, 'ハル', '（まずい…財布には3,000円しかない）'], [2.4, 'ハル', '（…よし。盗むか）']], cam: t => aim(-201.4 + t * .1, 1.5, -105.6 + t * .06, -203.4, 1.45, -108.3, 40), who: 2 },
];
export class Intro {
  constructor(done) { this.k = 0; this.t = 0; this.done = done; this.txt = null; document.body.classList.add('cine'); $('skip').onclick = () => this.end(); game.time = 16.4; }
  update(dt) {
    this.t += dt; let f = FILM[this.k]; dip(this.t > f.t - .35 && this.k !== 2 || !this.k && this.t < .15); if (this.t > f.t) { this.t = 0; f = FILM[++this.k]; if (!f) return this.end(); }
    const t = this.t, P = game.player, hu = P.hu, r = hu.root; if (f.ring && Math.floor((t - dt) / 1.1) !== Math.floor(t / 1.1) && t < 2) game.sfx.phone();
    f.cam(t); const q = game.camera.position; P.x = q.x; P.z = q.z; P.y = q.y > 40 ? 60 : .2; r.visible = f.who > 0; hu.mesh.visible = true;
    if (f.who === 1) { r.position.set(BED.x, BED.y, BED.z); r.rotation.set(-Math.PI / 2, 0, 0); hu.pose('move', 0, dt); } // ふとんで寝たまま電話をうける
    else if (f.who === 2) { r.position.set(-203.4, G, -108.3); r.rotation.set(0, .95, 0); hu.pose('move', 0, dt); }
    const c = f.cap.filter(c => c[0] <= t).pop(), s = c ? c[1] + '|' + c[2] : ''; if (s !== this.txt) { this.txt = s; $('capw').textContent = c?.[1] || ''; $('capt').textContent = c?.[2] || ''; $('cap').classList.remove('in'); void $('cap').offsetWidth; if (c) $('cap').classList.add('in'); }
  }
  end() { if (this.over) return; this.over = 1; dip(false); document.body.classList.remove('cine'); game.player.hu.root.rotation.set(0, 0, 0); game.player.hu.root.visible = true; game.camera.fov = 62; game.camera.updateProjectionMatrix(); this.done(); }
}
/* ---------- 操作の案内: 1つずつ、できたら次へ ---------- */
const STEPS = [
  { k: 'move', touch: '左がわをなぞって歩こう', key: ['WASD', 'で歩こう'], on: s => { s.x = game.player.x; s.z = game.player.z; }, done: (s, P) => Math.hypot(P.x - s.x, P.z - s.z) > 2 },
  { k: 'look', touch: '右がわをなぞって見まわそう', key: ['マウス', 'で見まわそう（画面をクリックすると固定）'], on: s => { s.yaw = game.player.yaw; s.a = 0; }, done: (s, P) => { s.a += Math.abs(angDiff(s.yaw, P.yaw)); s.yaw = P.yaw; return s.a > .9; } },
  { k: 'run', wait: P => !game.indoor && P.st === 'foot' && P.z > -100, touch: '「走る」を押すとダッシュ', key: ['Shift', 'を押しながらダッシュ'], glow: 'bRun', done: (s, P) => P.sp > 4.4 },
  { k: 'act', wait: P => { const v = game.missions.cur?.v; return P.st === 'foot' && v && Math.hypot(v.x - P.x, v.z - P.z) < 7; }, touch: '車のそばで「やる」を押すと乗れる', key: ['E', '車に乗る・ドアや店でも使う'], glow: 'bAct', done: (s, P) => !!P.veh },
  { k: 'gas', wait: P => P.veh, touch: '「加速」で走る・左がわでハンドル', key: ['W A D', 'で加速とハンドル。S でブレーキ'], glow: 'bGas', done: (s, P) => P.veh && P.veh.speed > 9 },
  { k: 'goal', wait: P => P.veh, touch: 'オレンジの光をめざそう。左上の地図は押すと大きくなる', key: ['M', 'で地図。オレンジの光をめざそう'], done: s => s.t > 7 },
];
export class Teach {
  constructor() { this.i = -1; this.s = {}; this.show = null; game.tipD = 1; this.next(); }
  next() { this.i++; this.s = { t: 0 }; this.live = 0; this.ok = 0; }
  hide() { $('teach').hidden = true; $('ghost').className = ''; if (this.g) $(this.g).classList.remove('glow'); this.g = null; }
  update(dt) {
    const q = STEPS[this.i], P = game.player; if (!q) { this.hide(); game.tipD = 0; return false; } if (this.ok) { if ((this.ok -= dt) <= 0) { this.hide(); this.next(); } return true; }
    if (!this.live) { if (q.wait && !q.wait(P)) return true; this.live = 1; q.on?.(this.s); const touch = game.input.touch, e = $('teach'); $('teachk').textContent = touch ? '' : q.key[0]; $('teacht').textContent = touch ? q.touch : q.key[1]; e.className = ''; e.hidden = false; $('ghost').className = touch ? q.k : ''; if (touch && q.glow) $(this.g = q.glow).classList.add('glow'); return true; }
    this.s.t += dt; if (q.done(this.s, P)) { this.ok = .9; $('teach').className = 'ok'; $('ghost').className = ''; game.sfx.okay(); } else if (this.s.t > 25) { this.hide(); this.next(); } return true;
  }
}
