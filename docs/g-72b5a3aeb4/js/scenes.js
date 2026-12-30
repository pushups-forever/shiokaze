// 気絶と逮捕の演出。スローモーションとカメラ、大きな文字
import { clamp, damp, lerp, smooth, yen, rand } from './util.js';
import { game } from './state.js';
import { SEA } from './world.js';
import { Human, looks } from './people.js';
const $ = id => document.getElementById(id);
function open(kind, a, b) { const s = $('scene'); s.hidden = false; s.className = kind; $('sct').className = ''; $('sc1').textContent = a; $('sc2').textContent = b; document.body.classList.add('inscene'); game.ui.closeShop(); game.ui.cancelMini(); if (game.mapOpen) game.ui.bigMap(false); }
function shut() { $('scene').hidden = true; $('sct').className = ''; $('game').classList.remove('gray'); document.body.classList.remove('inscene'); }
const wall = (x, y, z, dx, dy, dz, d) => Math.max(.8, Math.min(d, game.world.col.ray(x, y, z, dx, dy, dz, d + .3) - .3));
function place(yaw, pitch, d, y, look) { const P = game.player, c = game.camera, cp = Math.cos(pitch), x = Math.sin(yaw) * cp, s = Math.sin(pitch), z = Math.cos(yaw) * cp, k = wall(P.x, P.y + y, P.z, x, s, z, d); c.position.set(P.x + x * k, Math.max(P.y + y + s * k, game.world.base(P.x + x * k, P.z + z * k, P.y + 1) + .25, P.y < -20 ? -99 : SEA + .3), P.z + z * k); c.lookAt(P.x, P.y + look, P.z); }
const fov = (f, dt) => { const c = game.camera; c.fov = damp(c.fov, f, 5, dt); c.updateProjectionMatrix(); };

// 気絶: 時間がゆっくりになり、くずれ落ちて、色が消える
export class KO {
  constructor(why, cost, done) { this.done = done; this.t = 0; this.slow = .22; const P = game.player, m = P.hu.root; P.leave?.(true); m.visible = true; P.hu.mesh.visible = true; P.hu.guard = P.hu.punching = P.hu.aim = null; this.yaw = P.yaw + 2.6; this.r0 = P.hu.root.rotation.x; this.down = P.st === 'lie'; open('ko', '気絶', `${why ? why + '　' : ''}治療費 ${yen(cost)}　自分の家へ`); $('game').classList.add('gray'); game.sfx.bad(); game.sfx.boom?.(.35); game.shake = .6; }
  update(dt) {
    const P = game.player, t = this.t += dt, h = P.hu, k = clamp(t / 1.5, 0, 1); P.y = damp(P.y, Math.max(game.world.ground(P.x, P.z, P.y + .4), SEA - .3), 3, dt); if (!this.down) { h.pose(k < .75 ? 'fall' : 'lie', 0, dt * .45); h.root.rotation.x = lerp(this.r0, -1.5, smooth(0, 1, k)); } else { h.pose('lie', 0, dt); h.root.rotation.x = -1.5; } h.root.position.set(P.x, P.y + lerp(.05, .12, k) + Math.sin(k * 3.14) * .35, P.z);
    place(this.yaw + t * .22, lerp(.12, 1.05, smooth(.6, 4.4, t)), lerp(2.6, 5.4, smooth(.3, 4.2, t)), .7, .3); fov(48, dt); if (t > 1.25 && !this.x) { this.x = 1; $('sct').className = 'on'; game.sfx.crash(.7); game.sfx.boom?.(.5); game.shake = .8; } if (t > 4.3) this.end();
  }
  end() { if (this.e) return; this.e = 1; game.ui.wipe(() => { shut(); game.film = null; this.done(); }); }
}
// 逮捕: 両手をあげた主人公を警官がかこみ、赤と青の光が回る
export class Arrest {
  constructor(cost, done) {
    this.done = done; this.t = 0; this.slow = .3; const P = game.player; P.leave(true); P.hu.root.visible = true; P.hu.mesh.visible = true; P.hu.root.rotation.x = 0; P.hu.guard = P.hu.punching = P.hu.aim = null; if (P.hu.gun) P.hu.gun.visible = false; this.yaw = P.h; this.cops = [-1, 1].map(s => { const h = new Human(looks().cop, 1.04), a = P.h + s * 2.15; h.root.position.set(P.x + Math.sin(a) * 1.25, P.y, P.z + Math.cos(a) * 1.25); h.root.rotation.y = a + Math.PI; game.scene.add(h.root); return h; });
    for (const f of game.police.foot) if (Math.hypot(f.x - P.x, f.z - P.z) < 2.6) f.h.root.visible = false; open('jail', '逮捕', `罰金 ${yen(cost)}　潮風警察署の牢屋へ`); game.sfx.alert(); game.sfx.siren?.(.8); game.shake = .4;
  }
  update(dt) {
    const P = game.player, t = this.t += dt, h = P.hu; h.pose('hands', 0, dt); h.root.position.set(P.x, P.y, P.z); this.cops.forEach((c, i) => { c.aim = t < 2.4 ? { p: 0, two: 1 } : null; c.pose(t < 2.4 ? 'move' : 'grab', 0, dt); }); const s = smooth(0, 1.1, t); place(this.yaw + lerp(-.9, .55, smooth(0, 4.6, t)), lerp(-.02, .2, smooth(1, 4.5, t)), lerp(5.2, 2.7, s) + Math.max(0, t - 1.4) * .35, 1.25, 1.2); fov(44, dt);
    if (t > 1.05 && !this.x) { this.x = 1; $('sct').className = 'on'; game.sfx.crash(.6); game.sfx.tick?.(); game.shake = .7; } if (t > 4.2) this.end();
  }
  end() { if (this.e) return; this.e = 1; game.ui.wipe(() => { shut(); for (const c of this.cops) game.scene.remove(c.root); game.sfx.siren?.(0); game.film = null; this.done(); }); }
}
