// 銀行と車屋さんの警備員。悪いことを見つけると追いかけてきて、つかまえる
import { clamp, damp, angDiff, rand, pick } from './util.js';
import { game } from './state.js';
import { SEA } from './world.js';
import { Human, looks } from './people.js';

const HEY = ['待てー！', 'どろぼうだ！ 止まれ！', '警備をなめるなよ！', 'そこの人、止まりなさい！'], HI = { jewel: ['いらっしゃいませ', 'ケースにはさわらないでくださいね', '店内のティアラは必見ですよ'], ship: ['ご乗船券を拝見します', '出航は、えーと…未定です', '関係者以外は立入禁止ですよ'], bank: ['いらっしゃいませ', '金庫には近づかないでくださいね', '本日も異常なし！'], cars: ['いい車でしょう？', 'さわる前に声をかけてくださいね', '試乗は…やってません'] };
export class Guards {
  constructor() {
    this.list = game.world.guards.map(p => ({ ...p, px: p.x, pz: p.z, ph: p.h, y: game.world.ground(p.x, p.z, 1), hd: p.h, st: 'post', t: 0, hp: 90, side: 0, sd: 1, v: rand(5.3, 5.7), h: null, chat: 0 }));
    this.free = Array.from({ length: 14 }, () => { const h = new Human(looks().guard, 1.05); h.root.visible = false; game.scene.add(h.root); return h; }); this.hold = false;
  }
  // 現場の近くにいる警備員が気づく。気づいた人数を返す
  alarm(x, z, label, r = 48) { let n = 0; for (const g of this.list) if (['post', 'back'].includes(g.st) && Math.hypot(g.px - x, g.pz - z) < r) { g.st = 'chase'; g.t = rand(.2, .7); n++; if (n === 1) game.ui.bubble(g, pick(HEY), 2.2); } if (n) game.police.min(1, label || '警備員に見つかった'); return n; }
  hurt(g, d, vx, vz) { if (['ko', 'fall', 'lie'].includes(g.st)) return; g.hp -= d; Object.assign(g, { st: 'fall', vx, vz, vy: 3 }); game.sfx.bonk(); this.alarm(g.x, g.z, '警備員をなぐった'); }
  update(dt) {
    const P = game.player, W = game.world, T = P.veh || P, L = game.police.level; this.hold = false;
    for (const g of this.list) {
      const d = Math.hypot(g.x - P.x, g.z - P.z); if (d > 105) { if (g.h) { g.h.root.visible = false; g.h.root.rotation.x = 0; this.free.push(g.h); g.h = null; } if (d > 160 && g.st !== 'post') Object.assign(g, { x: g.px, z: g.pz, hd: g.ph, st: 'post', hp: 90 }); continue; }
      if (!g.h) { if (!this.free.length) continue; g.h = this.free.pop(); g.h.root.visible = true; } const h = g.h; let sp = 0, pose = 'move'; if (!g.held) g.t -= dt; g.chat -= dt; const face = (a, k = 8) => { g.hd += clamp(angDiff(g.hd, a), -k * dt, k * dt); }, to = Math.atan2(P.x - g.x, P.z - g.z), same = Math.abs(P.y - g.y) < 2.2;
      if (g.held) pose = 'choked';
      else if (g.st === 'post') { face(d < 7 && same && (Math.cos(angDiff(g.hd, to)) > .1 || P.sp > 4.6) ? to : g.ph + Math.sin(game.clock * .4 + g.px) * .5, 3); if (d < 5 && same && !P.veh && g.chat < 0) { g.chat = 14; game.ui.bubble(g, game.weapons.cur !== 'fist' && P.combat > 0 ? '武器をしまってください！' : pick(HI[g.kind]), 2.4); } }
      else if (g.st === 'chase') {
        const away = Math.hypot(g.x - g.px, g.z - g.pz); if (!L || P.hidden || away > 85 || d > 60) g.st = 'back';
        else if (g.t < 0) { if (d < 1.75 && same && T.speed < (P.veh ? 2.5 : 6) && P.st !== 'chute') { this.hold = true; pose = 'grab'; face(to, 12); } else if (d > 1.2) { sp = g.v; const dz = g.dz ?? g.pz - 1.7, inn = P.z < dz && P.z > dz - 28 && Math.abs(P.x - g.cx) < 23, me = g.z < dz - .6 && g.z > dz - 28 && Math.abs(g.x - g.cx) < 23, goal = inn === me || !same ? to : Math.abs(g.x - g.cx) > 1 && !me && g.z > dz ? Math.atan2(g.cx - g.x, dz + 1.4 - g.z) : Math.atan2(g.cx - g.x, dz + (me ? 2 : -2) - g.z); face(goal + (g.side > 0 ? g.sd : 0), 9); g.side -= dt; } } else face(to);
      } else if (g.st === 'back') { const a = Math.hypot(g.px - g.x, g.pz - g.z); if (a < .6) { g.st = 'post'; g.hp = 90; } else { sp = 2.2; const dz = g.dz ?? g.pz - 1.7, me = g.z < dz - .3 && g.z > dz - 28 && Math.abs(g.x - g.cx) < 23; face((g.inn && !me && g.z > dz ? Math.atan2(g.cx - g.x, dz + (Math.abs(g.x - g.cx) > 1 ? 1.4 : -2) - g.z) : me && !g.inn ? Math.atan2(g.cx - g.x, Math.abs(g.x - g.cx) > 1.2 ? Math.min(dz - 1.5, g.z + 1) - g.z : dz + 1.5 - g.z) : Math.atan2(g.px - g.x, g.pz - g.z)) + (g.side > 0 ? g.sd : 0), 6); g.side -= dt; } }
      else if (g.st === 'fall') { pose = 'fall'; g.vy -= 15 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; h.root.rotation.x -= 6 * dt; W.col.push(g, .3, g.y + .1, g.y + 1); const q = W.ground(g.x, g.z, g.y + .5); if (g.y < q) { g.y = q; g.st = g.hp > 0 ? 'lie' : 'ko'; g.t = g.hp > 0 ? rand(2, 3.2) : 25; } }
      else { pose = 'lie'; h.root.rotation.x = damp(angDiff(0, h.root.rotation.x), -1.5, 12, dt); if (g.t < 0) { if (g.st === 'ko') { g.st = 'back'; g.hp = 90; } else { g.st = 'chase'; g.t = .3; } h.root.rotation.x = 0; } }
      if (sp) { const ox = g.x, oz = g.z; g.x += Math.sin(g.hd) * sp * dt; g.z += Math.cos(g.hd) * sp * dt; const c = W.col.push(g, .32, g.y + .56, g.y + 1.6); if (c && g.side <= 0 && Math.hypot(g.x - ox, g.z - oz) < sp * dt * .55) { g.side = rand(.5, 1.3); g.sd = pick([1.3, -1.3]); } }
      if (g.st !== 'fall' && !g.held) { g.y = damp(g.y, Math.max(W.ground(g.x, g.z, g.y), SEA - .9), 14, dt); if (g.st !== 'ko' && g.st !== 'lie') for (const v of game.vehicles.list) if (v.speed > 5 && v.mode !== 'police' && Math.hypot(v.x - g.x, v.z - g.z) < v.T.W / 2 + 1 && Math.abs(v.y - g.y) < 2) { this.hurt(g, 40, v.vx * .7, v.vz * .7); break; } }
      h.root.position.set(g.x, g.st === 'lie' || g.st === 'ko' ? g.y + .12 : g.y, g.z); h.root.rotation.y = g.hd; h.pose(pose, sp, dt);
    }
  }
}
