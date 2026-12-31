// 服屋と塗装屋の画面。左に自分や車を見ながら、右の一覧から1つずつ選ぶ
import * as THREE from 'three';
import { clamp, damp, yen } from './util.js';
import { game } from './state.js';
import { WEAR, COLORS, HAIRC, SKINS, FIRST, priceOf, wear } from './wear.js';
import { FIN, WHEELS, TYRES, TINT } from './custom.js';
import { cockpit } from './player.js';
const $ = id => document.getElementById(id);

class Studio {
  open(title, tabs) {
    this.tabs = tabs; this.tab = 0; this.spin = 0; this.off = 0; this.t = 0; document.body.classList.add('instudio'); document.exitPointerLock?.(); $('studio').hidden = false; $('stt').textContent = title; $('stm').textContent = ''; game.sfx.click?.();
    $('stabs').innerHTML = tabs.map((t, i) => `<button data-i="${i}">${t.name}</button>`).join(''); for (const b of $('stabs').children) b.onclick = () => { this.tab = +b.dataset.i; $('slist').scrollTop = 0; this.draw(); };
    $('sok').onclick = () => this.ok(); $('sno').onclick = () => this.close(false); const pad = $('sview'); let x = null; pad.onpointerdown = e => { x = view.x(e); pad.setPointerCapture(e.pointerId); }; pad.onpointermove = e => { if (x === null) return; const n = view.x(e); this.spin -= (n - x) * .012; x = n; this.touched = 1; }; pad.onpointerup = pad.onpointercancel = () => { x = null; }; this.draw();
  }
  draw() {
    const t = this.tabs[this.tab]; for (const b of $('stabs').children) b.setAttribute('aria-pressed', +b.dataset.i === this.tab); const s = t.set.map((g, i) => (g.head ? `<h3>${g.head}</h3>` : '') + `<div class="${g.color ? 'sws' : 'cards'}">` + g.items.map((q, k) => g.color ? `<button class="sw" style="background:${q || 'repeating-linear-gradient(45deg,#333,#333 5px,#555 5px,#555 10px)'}" aria-label="${q ? '色 ' + q : 'なし'}" aria-pressed="${g.get() === q}" data-s="${i}" data-k="${k}"></button>` : `<button aria-pressed="${g.get() === q[0]}" data-s="${i}" data-k="${k}"><b>${q[1]}</b><span>${g.cost(q) ? yen(g.cost(q)) : g.own?.(q) || '無料'}</span></button>`).join('') + '</div>').join('');
    $('slist').innerHTML = s; for (const b of $('slist').querySelectorAll('button')) b.onclick = () => { const g = t.set[b.dataset.s], q = g.items[b.dataset.k]; g.put(g.color ? q : q[0]); game.sfx.click?.(); this.change(); const top = $('slist').scrollTop; this.draw(); $('slist').scrollTop = top; };
    const n = this.total(); $('sok').textContent = n ? `${yen(n)} で決める` : 'これで決める'; $('sok').classList.toggle('no', n > game.money); $('smoney').textContent = `所持金 ${yen(game.money)}`;
  }
  side() { const w = Math.round(view.w), h = Math.round(view.h), c = game.camera; if (c.view?.enabled && c.view.fullWidth === w && c.view.fullHeight === h) return; c.setViewOffset(w, h, w * .23, 0, w, h); }
  msg(s) { $('stm').textContent = s; }
  shut() { $('studio').hidden = true; document.body.classList.remove('instudio'); game.camera.clearViewOffset(); game.film = null; }
  // 被写体を画面の左半分に置く
  cam(x, y, z, yaw, d, h, dt) { const c = game.camera, P = this.p ||= { x, y, z, d, h, yaw }; for (const [k, v] of Object.entries({ x, y, z, d, h })) P[k] = damp(P[k], v, 6, dt); P.yaw = damp(P.yaw, yaw + this.spin, 9, dt); const s = Math.sin(P.yaw), k = Math.cos(P.yaw); let D = P.d; const q = game.world.col.ray(P.x, P.y + .2, P.z, s, .05, k, D + .3); D = Math.max(.7, Math.min(D, q - .25)); c.position.set(P.x + s * D, P.y + P.h, P.z + k * D); c.lookAt(P.x, P.y, P.z); this.side(); if (Math.abs(c.fov - 45) > .1) { c.fov = 45; c.updateProjectionMatrix(); } }
}

export class Dress extends Studio {
  constructor(home, q) {
    super(); const P = game.player; this.o = { ...game.look }; this.was = { ...game.look }; this.h0 = P.h; const o = this.o, own = k => q => game.wear.has(k + ':' + q[0]) && q[2] ? 'もっている' : '無料';
    const kind = (k, colors, ck, head) => ({ name: WEAR[k][0], k, set: [{ items: home ? WEAR[k][1].filter(q => !priceOf(k, q[0])) : WEAR[k][1], get: () => o[k], put: v => { o[k] = v; }, cost: q => priceOf(k, q[0]), own: own(k) }, ...(colors ? [{ head: head || '色', color: 1, items: colors, get: () => o[ck], put: v => { o[ck] = v; } }] : [])] });
    this.open(home ? 'クローゼット' : 'きせかえ', [kind('top', COLORS, 'topC'), kind('bot', COLORS, 'botC'), kind('shoe', COLORS, 'shoeC'), kind('hair', HAIRC, 'hairC', '髪の色'), kind('hat', COLORS, 'hatC'), kind('face', COLORS, 'faceC'), kind('acc', COLORS, 'accC'), kind('body', SKINS, 'skin', '肌の色')]); if (home) this.msg('服屋で買った服もここに入る');
    P.sp = 0; P.hu.root.visible = true; P.hu.mesh.visible = true; P.hu.aim = P.hu.guard = null; this.yaw = P.h; if (q?.keeper) { const a = this.yaw = Math.atan2(P.x - q.keeper.x, P.z - q.keeper.z), r = { x: P.x + Math.sin(a) * .5, z: P.z + Math.cos(a) * .5 }; game.world.col.push(r, .35, P.y + .3, P.y + 1.7); P.x = r.x; P.z = r.z; P.h = P.yaw = a; } else { let m = 0; for (let k = 0; k < 12; k++) { const a = k * .5236, d = game.world.col.ray(P.x, P.y + 1, P.z, Math.sin(a), 0, Math.cos(a), 4); if (d > m + .05) { m = d; this.yaw = a; } } } this.gun = game.weapons.cur; for (const c of P.hu.b.foreR.children) if (c !== P.hu.b.handR) { c.visible = false; }
  }
  total() { return Object.keys(WEAR).reduce((s, k) => s + (this.o[k] === this.was[k] ? 0 : priceOf(k, this.o[k])), 0); }
  change() { wear(this.o); this.pop = .25; }
  ok() { const n = this.total(); if (n > game.money) { game.sfx.bad(); return this.msg('お金が足りない'); } if (n) { game.money -= n; game.sfx.cash(); } else game.sfx.okay(); for (const k in WEAR) if (this.o[k]) game.wear.add(k + ':' + this.o[k]); this.close(true); }
  close(ok) { const same = Object.keys(this.o).every(k => this.o[k] === this.was[k]); if (!ok) wear(this.was); this.shut(); game.weapons.cur = this.gun; const N = game.police; if (ok && !same) { game.ui.toast('着替えた！', 'good'); if (N.level && N.level < 3 && N.unseen > 1.5) N.clear('変装成功！ 誰にも気づかれない'); } game.save(); }
  update(dt) { const P = game.player, k = this.tabs[this.tab].k, h = P.hu; if (!this.touched) this.spin = Math.sin(this.t * .5) * .5; this.t += dt; h.pose('move', 0, dt); h.root.position.set(P.x, P.y, P.z); h.root.rotation.set(0, this.yaw, 0); const [y, d, up] = { hair: [1.6, 1.15, .06], hat: [1.62, 1.25, .06], face: [1.6, .9, .02], shoe: [.22, 1.35, .35], bot: [.6, 2, .25], top: [1.2, 1.8, .1], acc: [1.2, 2.1, .15], body: [.95, 3, .2] }[k]; this.cam(P.x, P.y + y, P.z, this.yaw + (k === 'acc' && this.o.acc !== 'chain' && this.o.acc !== 'scarf' ? 2.6 : .35), d, up, dt); }
}

const PAINT = [...COLORS, '#101a3a', '#0c3b2e', '#6a0f1a', '#ff3b1f', '#ff7a00', '#c8ff2a', '#00d0a0', '#ff5fa8'];
export class Tune extends Studio {
  constructor(v, free) {
    super(); this.v = v; this.free = free; this.c0 = v.color; this.k0 = { ...v.cus }; const c = this.c = { fin: '', w: '', rc: '', tc: '', inn: '', tint: '', neon: '', ...v.cus, col: v.color }; this.b0 = { ...c }; const T = v.T, no = q => q[2], one = (items, k, head) => ({ head, items, get: () => c[k], put: x => { c[k] = x; }, cost: no }), col = (items, k, head) => ({ head, color: 1, items, get: () => c[k], put: x => { c[k] = x; } });
    const L = [{ name: 'ボディ', k: 'body', set: [col(PAINT, 'col', '色 ¥5,000'), one(FIN, 'fin', '仕上げ')] }]; if (!T.bike) { if (v.wh.length) L.push({ name: 'ホイール', k: 'wheel', set: [one(WHEELS, 'w', 'デザイン'), col(['', ...PAINT], 'rc', 'ホイールの色 ¥8,000')] }, { name: 'タイヤ', k: 'wheel', set: [one(TYRES, 'tc')] }); L.push({ name: '内装', k: 'inn', set: [col(['', ...PAINT], 'inn', 'シートと内張りの色 ¥30,000')] }); if (v.glassMesh) L.push({ name: '窓', k: 'body', set: [one(TINT, 'tint')] }); }
    L.push({ name: 'ネオン', k: 'low', set: [col(['', '#ff2a4a', '#ff7a1a', '#ffd34a', '#7dff3a', '#2affc0', '#2fc8ff', '#3a5aff', '#a04aff', '#ff4ad0', '#ffffff'], 'neon', '車の下の光 ¥40,000')] }); this.open('カスタム塗装', L); this.msg(v.T.name); const D = T.L * 1.15 + 1.5; let m = -1; this.base = .75; for (const a of [.75, -.75, .4, -.4, 1.2, -1.2, 2.3, -2.3, 2.8, -2.8, 1.8, -1.8]) { const d = Math.min(...[-.3, 0, .3].map(e => game.world.col.ray(v.x, v.y + 1, v.z, Math.sin(v.h + a + e), .15, Math.cos(v.h + a + e), D))); if (d > m + .2) { m = d; this.base = a; } }
  }
  total() { if (this.free) return 0; const c = this.c, b = this.b0, f = (L, k) => c[k] !== b[k] ? L.find(q => q[0] === c[k])?.[2] || 0 : 0; return (c.col !== b.col ? 5000 : 0) + f(FIN, 'fin') + f(WHEELS, 'w') + f(TYRES, 'tc') + f(TINT, 'tint') + (c.rc !== b.rc && c.rc ? 8000 : 0) + (c.inn !== b.inn && c.inn ? 30000 : 0) + (c.neon !== b.neon && c.neon ? 40000 : 0); }
  change() { const { col, ...k } = this.c; this.v.dress(k, col); const p = game.player.cock; if (p) { p.paint.color.set(col); p.seat.color.set(k.inn || '#3a3230'); } }
  ok() { const n = this.total(), v = this.v, N = game.police; if (n > game.money) { game.sfx.bad(); return this.msg('お金が足りない'); } game.money -= n; game.stats.tune = (game.stats.tune || 0) + 1; v.hp = 100; this.end(); game.fx.puff(v.x, v.y + 1, v.z, 30, v.color, 1.4); n ? game.sfx.cash() : 0; game.sfx.okay(); if (N.level && this.c.col !== this.b0.col) N.clear('ピカピカ！ もう誰もわからない'); else game.ui.toast('仕上がった！ ついでに修理もしておいた', 'good'); game.missions.flag('paint'); game.save(); }
  close() { this.v.dress(this.k0, this.c0); this.end(); }
  end() { const P = game.player, v = this.v; if (P.cock) P.cock.visible = false; v.body.visible = true; for (const w of v.wh) w.visible = true; P.cv = null; this.shut(); }
  update(dt) {
    const v = this.v, P = game.player, T = v.T, k = this.tabs[this.tab].k, inn = k === 'inn', c = game.camera; if (!this.touched) this.spin = Math.sin(this.t * .4) * .45; this.t += dt; v.sync(0); if (v.driver) v.driver.mesh.visible = !inn; const K = P.cock ||= cockpit(); K.visible = inn; v.body.visible = !inn; for (const w of v.wh) w.visible = !inn;
    if (inn) { K.paint.color.set(v.color); K.seat.color.set(v.inn || '#3a3230'); const s = Math.sin(v.h), q = Math.cos(v.h), l = -T.W * .2, f = -.12; K.position.set(v.x + s * f + q * l, v.y + Math.max(.92, T.H * .76), v.z + q * f - s * l); K.rotation.set(v.pitch, v.h, v.roll, 'YXZ'); K.wheel.rotation.z = Math.sin(this.t) * .5; c.position.copy(K.position); c.position.y += .1; c.position.x -= s * .25; c.position.z -= q * .25; const a = v.h - .42 + clamp(this.spin, -.8, .8) * .5; c.lookAt(c.position.x + Math.sin(a) * 3, c.position.y - .75, c.position.z + Math.cos(a) * 3); if (c.fov !== 62) { c.fov = 62; c.updateProjectionMatrix(); } this.side(); this.p = null; return; }
    const w = k === 'wheel', s = Math.sin(v.h), q = Math.cos(v.h), f = w ? T.wb / 2 : 0, l = w ? T.W / 2 : 0; this.cam(v.x + s * f + q * l, v.y + (w ? T.r : T.H * .45), v.z + q * f - s * l, v.h + (w ? Math.PI / 2 - .15 : this.base), w ? 2.1 : T.L * 1.15 + 1.2, w ? .25 : k === 'low' ? .9 : 1.3, dt);
  }
}
void THREE; void FIRST;
