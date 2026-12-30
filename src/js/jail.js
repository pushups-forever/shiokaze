// 警察署の牢屋。道具をさがす、鍵をあける、ほる、だます…抜け出し方は自由
import * as THREE from 'three';
import { Builder, clamp, damp, angDiff, rand, pick } from './util.js';
import { game } from './state.js';
import { Human, looks } from './people.js';
import { mini } from './player.js';

const O = { x: -1500, y: -40, z: -1400 }, ME = -2.7, Y = O.y;
export class Jail {
  constructor(scene) {
    this.in = false; this.list = []; this.has = {}; this.scene = scene; const g = this.g = new THREE.Group(), W = game.world, B = new Builder(W.mats, 0), col = W.col; g.position.set(O.x, O.y, O.z); g.visible = false; g.userData.skip = 1; scene.add(g);
    const C = (x, z, w, d, y0, y1) => col.box(O.x + x, O.z + z, w, d, Y + y0, Y + y1), P = (m, x, y, z, w, h, d, c, o) => B.box(m, x, y, z, w, h, d, { color: c, u: .4, v: .4, ...o }), S = (m, x, y, z, w, h, d, c, o) => { P(m, x, y, z, w, h, d, c, o); return C(x, z, w, d, y, y + h); };
    // 床と天井
    P('concrete', 4, -.3, -.7, 33, .3, 8.4, '#b9b7ae'); C(4, -.7, 33, 8.4, -.4, 0); P('concrete', 4, 3.1, -.7, 33, .3, 8.4, '#8f918c'); P('plain', 4, .01, 1.6, 32, .02, .16, '#e0b52a');
    const wall = '#aeb8b4', lo = '#5f7d78'; const Wl = (x, z, w, d) => { S('plain', x, 0, z, w, 3.1, d, wall); P('plain', x, 0, z, w + .03, 1.15, d + .03, lo); };
    Wl(4, 3.35, 33, .3); Wl(-12.3, -.7, .3, 8.4); Wl(20.3, -.7, .3, 8.4); Wl(-10.95, -2.4, .3, 4.8); for (const x of [-5.4, 0, 5.4]) Wl(x, -2.4, .3, 4.8); Wl(10.95, -2.4, .3, 4.8); Wl(15.6, -4.75, 9.4, .3); Wl(5.4 + 2.7 - 1.35, -4.75, 13.8 - .1, .3); Wl(-6.9, -4.75, 7, .3); Wl(-1.05, -4.75, 1.9, .3); P('plain', ME, 1.75, -4.75, 1.4, 1.35, .3, wall); C(ME, -4.75, 1.4, .3, 1.8, 3.1);
    // 牢屋の格子とベッド、トイレ
    const bars = (x0, x1) => { for (let x = x0; x <= x1 + .01; x += .19) P('metal', x, 0, 0, .05, 3.1, .05, '#4d565b'); for (const y of [.35, 1.5, 2.7]) P('metal', (x0 + x1) / 2, y, 0, x1 - x0, .08, .08, '#4d565b'); if (x1 - x0 > .3) C((x0 + x1) / 2, 0, x1 - x0, .2, 0, 3.1); };
    for (const c of [-8.1, ME, 2.7, 8.1]) { bars(c - 2.55, c + .75); bars(c + 2.05, c + 2.55); S('metal', c - 1.75, .38, -3.4, 1.2, .1, 2.3, '#6d7678'); P('plain', c - 1.75, .48, -3.4, 1.1, .14, 2.2, '#d8d5c8'); P('plain', c - 1.75, .6, -4.25, .8, .12, .4, '#f3f1ea'); P('plain', c - 1.75, .6, -3, 1.12, .06, 1.3, '#7d8f86'); for (const k of [-.5, .5]) P('metal', c - 1.75 + k, 0, -2.4, .06, .4, .06, '#4d565b'); S('plain', c + 1.9, 0, -4.1, .5, .42, .6, '#eef0ee'); P('plain', c + 1.9, .42, -4.4, .5, .4, .2, '#eef0ee'); P('metal', c + 2.35, .85, -2.6, .4, .16, .5, '#c9d0d2'); P('glow', c, 3.04, -2.2, 1, .06, .3, '#fff3d6'); }
    for (const c of [-8.1, 2.7, 8.1]) bars(c + .75, c + 2.05); for (const x of [-9, -3, 3, 9, 16]) P('glow', x, 3.04, 1.6, 1.4, .06, .3, '#eaf4ff');
    // 当直室: 机、ロッカー、モニター、階段
    S('wood', 16.6, 0, -2.6, 2.4, .78, 1, '#7a5236'); P('dark', 16.2, .8, -2.9, .7, .5, .08, '#15181a'); P('glow', 16.2, .84, -2.85, .62, .4, .02, '#7ad0c0'); P('plain', 17.2, .8, -2.5, .2, .18, .2, '#f6efdc'); for (let k = 0; k < 3; k++) { P('dark', 12.6 + k * 1.1, 1.8, -4.5, 1, .7, .1, '#15181a'); P('glow', 12.6 + k * 1.1, 1.85, -4.44, .9, .6, .02, ['#5a8f9a', '#6a7f8a', '#4d7f7a'][k]); }
    S('metal', 19.7, 0, -1.4, .7, 2, 2.4, '#4d6a7a'); for (const k of [-.7, 0, .7]) P('metal', 19.32, .2, -1.4 + k, .04, 1.6, .6, '#5f8090'); P('plain', 19.3, 1.5, -1.4, .03, .3, .9, '#f0c419'); P('dark', 17.8, 0, 3.18, 2, 2.4, .1, '#0c1014'); for (let k = 0; k < 6; k++) P('concrete', 17.8, k * .3, 3.1 - k * .02, 1.9, .3, .3 - k * .02, '#c9cccd'); P('glow', 17.8, 2.5, 3.1, 1.7, .4, .08, '#35c46a'); C(17.8, 3.1, 1.9, .4, 0, 3);
    // 抜け穴と下水道
    P('concrete', ME, -.3, -7.6, 2, .3, 5.6, '#6b5f52'); C(ME, -7.6, 2, 5.6, -.4, 0); for (const s of [-1, 1]) S('concrete', ME + s * .9, 0, -7.55, .4, 1.9, 5.3, '#6b5f52'); P('concrete', ME, 1.75, -7.55, 2.2, .3, 5.3, '#5b5046'); C(ME, -7.55, 2.2, 5.3, 1.8, 2.1); for (const k of [-6, -8.2]) { P('wood', ME, 1.62, k, 1.5, .14, .2, '#7a5236'); for (const s of [-1, 1]) P('wood', ME + s * .66, 0, k, .14, 1.7, .2, '#7a5236'); }
    P('concrete', -4, -.3, -13.3, 16, .3, 6.4, '#5f6a66'); C(-4, -13.3, 16, 6.4, -.4, 0); P('water2', -4, -.02, -13.6, 15.6, .05, 2.2, '#5fae9a'); P('concrete', -4, 3.4, -13.3, 16, .3, 6.4, '#4b5450'); S('concrete', -4, 0, -16.6, 16, 3.4, .3, '#75807a'); S('concrete', -12, 0, -13.3, .3, 3.4, 6.6, '#75807a'); S('concrete', 4, 0, -13.3, .3, 3.4, 6.6, '#75807a'); S('concrete', -7.7, 0, -10.05, 8.4, 3.4, .3, '#75807a'); S('concrete', 1.1, 0, -10.05, 5.9, 3.4, .3, '#75807a'); P('concrete', ME, 1.9, -10.05, 1.7, 1.5, .3, '#75807a'); for (const k of [-9, -4, 1]) P('glow', k, 3.2, -13.3, .3, .1, .3, '#ffcf8a'); for (const s of [-.28, .28]) P('metal', -10.6 + s, 0, -15.9, .06, 3.4, .06, '#c9a227'); for (let k = 0; k < 9; k++) P('metal', -10.6, .3 + k * .36, -15.9, .56, .05, .06, '#c9a227'); P('glow', -10.6, 3.3, -15.9, .9, .06, .9, '#dff1ff');
    B.build(g, ['glow', 'plain', 'concrete', 'metal', 'dark', 'wood', 'water2']); for (const c of g.children) c.receiveShadow = false;
    // 動くもの: 自分の部屋のドア、ポスター、穴のふた
    const part = f => { const b = new Builder(W.mats, 0), q = new THREE.Group(); f((m, x, y, z, w, h, d, c) => b.box(m, x, y, z, w, h, d, { color: c })); b.build(q, ['plain', 'metal', 'wood', 'glow', 'dark']); g.add(q); return q; };
    this.door = part(b => { for (let x = 0; x <= 1.31; x += .19) b('metal', x, .05, 0, .05, 2.95, .05, '#7d8a90'); for (const y of [.35, 1.5, 2.7]) b('metal', .65, y, 0, 1.3, .08, .07, '#7d8a90'); b('metal', 1.12, 1.2, 0, .22, .3, .14, '#d8b45a'); }); this.door.position.set(ME + .75, 0, 0); this.dc = C(ME + 1.4, 0, 1.3, .2, 0, 3.1);
    this.plug = part(b => { b('plain', 0, 0, 0, 1.4, 1.78, .3, wall); b('plain', 0, 0, .01, 1.42, 1.15, .32, lo); }); this.plug.position.set(ME, 0, -4.75); this.pc = C(ME, -4.75, 1.4, .3, 0, 1.8);
    this.poster = part(b => { b('plain', 0, 0, 0, 1.25, 1.7, .02, '#f3e3b8'); b('plain', 0, .1, .012, 1.1, .32, .01, '#c3141f'); b('plain', 0, .55, .012, .9, .95, .01, '#3aa6a0'); b('glow', .15, 1.05, .02, .3, .3, .01, '#ffd34a'); b('plain', 0, .6, .02, .5, .24, .01, '#1f5f8a'); }); this.poster.position.set(ME, .12, -4.56);
    game.rooms.push([O.x + ME, O.z - 1, Y + 2.7, 15], [O.x + 7, O.z + 1.4, Y + 2.7, 18], [O.x + 16, O.z - 1, Y + 2.7, 18], [O.x - 5, O.z - 13, Y + 2.8, 12]);
    const mk = (geo, x, z, h, o) => { const u = new Human(geo, o.big ? 1.06 : 1); u.root.visible = false; scene.add(u.root); return { h: u, x: O.x + x, z: O.z + z, y: Y, hd: h, hx: x, hz: z, hh: h, hp: 80, st: 'walk', t: 0, kind: 'jail', jail: 1, sp: 0, ...o, hit: (s, c, K) => this.hit(this.list.find(q => q.h === u), s, c, K) }; };
    this.list = [mk(looks().cop, -9, 1.6, Math.PI / 2, { role: 'patrol', dir: 1 }), mk(looks().cop, 16.6, -1.5, -Math.PI / 2, { role: 'desk', big: 1 })]; this.mate = mk(looks().peds[3], 1.4, -1.6, -1.6, { role: 'mate' });
  }
  start() {
    const P = game.player; this.in = true; this.has = {}; this.torn = this.inn = this.bye = 0; this.open = 0; this.dug = 0; this.call = 0; this.t = 0; this.found = 0; this.locker = 0; this.g.visible = true; this.poster.visible = this.plug.visible = true; this.pc.off = this.dc.off = false; this.door.rotation.y = 0; this.gun = game.weapons.cur; game.weapons.select('fist'); game.weapons.locked = 1; for (const q of [...this.list, this.mate]) { Object.assign(q, { x: O.x + q.hx, z: O.z + q.hz, y: Y, hd: q.hh, st: 'walk', t: rand(1, 3), hp: 80, held: 0, seen: 0 }); q.h.root.visible = true; q.h.root.rotation.x = 0; }
    this.put(ME - .3, -2, 0); game.police.reset(); game.ui.title('牢屋', '自分の力で外へ出よう'); game.ui.tip('決まった答えはない。部屋を調べる、となりの人に聞く、見張りをよく見る…'); game.food = Math.max(game.food, 35); P.hp = 100;
  }
  put(x, z, h) { const P = game.player; P.teleport(O.x + x, O.z + z, h); P.y = P.cy = Y; P.pitch = -.12; P.camD = 2; }
  back(q) { if (this.busy) return; this.busy = 1; game.sfx.bad(); game.ui.bubble(q, 'こら！ 部屋にもどれ！', 2); game.ui.fade('つかまった', '部屋にもどされた。もう一度チャンスをまとう', () => { this.busy = 0; this.open = 0; this.dc.off = false; this.call = 0; this.put(ME - .3, -2, 0); for (const u of this.list) if (u.st !== 'ko') Object.assign(u, { x: O.x + u.hx, z: O.z + u.hz, st: 'walk', t: 2, seen: 0 }); }); }
  out(how) {
    const P = game.player; game.ui.blink(() => { this.in = false; this.g.visible = false; for (const q of [...this.list, this.mate]) q.h.root.visible = false; game.weapons.locked = 0; game.weapons.select(this.gun); game.ui.weapon(); if (how === 'hole') P.teleport(-74, 34, 0); else P.teleport(-40, 86, 0); P.cy = P.y; game.stats.escape = (game.stats.escape || 0) + 1; game.ui.title('脱獄成功！', how === 'hole' ? '下水道から、だれにも気づかれずに外へ' : '正面から堂々と外へ'); game.sfx.fanfare(); if (how !== 'hole' && !this.locker) game.ui.toast('荷物は受付が返してくれた。…いいの？', 'good'); if (how === 'run') game.police.min(1, '脱獄'); game.save(); });
  }
  hit(q, s, c, K) { if (!q || q.st === 'ko') return; q.hp -= K ? 45 : 22; q.x += s * .25; q.z += c * .25; game.sfx.bonk(); if (q.hp <= 0) { q.st = 'ko'; q.t = 40; game.ui.toast('見張りを気絶させた。鍵を持っている！', 'good'); this.has.key = 1; } else { q.st = 'chase'; q.t = 6; game.ui.bubble(q, pick(['いてっ！ やったな！', '暴力反対！']), 1.5); } }
  // 部屋の外にいるか
  get free() { const P = game.player, x = P.x - O.x, z = P.z - O.z; return z > .15 || x > 11 ? 1 : 0; }
  act() {
    const P = game.player, x = P.x - O.x, z = P.z - O.z, d = (a, b, r) => Math.hypot(x - a, z - b) < r, H = this.has; if (this.busy) return null; const cell = !this.free && z > -4.6 && Math.abs(x - ME) < 2.7;
    if (d(-10.6, -15.4, 1.8)) return { label: 'はしごをのぼって外へ', fn: () => this.out('hole') }; if (d(17.8, 2.3, 1.7)) return { label: '階段で外へ出る', fn: () => this.out(this.list.some(q => q.st === 'chase') ? 'run' : 'walk') };
    if (d(18.7, -1.4, 1.7)) return this.locker ? null : { label: 'ロッカーから自分の荷物を取り返す', fn: () => { this.locker = 1; game.weapons.locked = 0; game.weapons.arm(); game.ui.weapon(); game.earn(Math.round(rand(80, 240)) * 1000, '押収品の現金'); } };
    if (d(16.6, -1.3, 1.7) && !H.key && this.list[1].st !== 'ko') return { label: 'そーっと鍵束をぬすむ', fn: () => mini({ title: 'そーっと、鍵束を…', n: 1, w: .26, sp: 1.1 }, ok => { if (ok) { H.key = 1; game.ui.toast('鍵束を手に入れた！', 'good'); } else this.list[1].st = 'chase', this.list[1].t = 8; }) };
    if (!cell) return null;
    if (d(ME, -4.2, 1.25)) { if (this.dug) return null; if (!this.torn) return { label: 'あやしいポスターをめくる', fn: () => { this.torn = 1; this.poster.visible = false; game.sfx.swing(); game.ui.toast('かべにヒビが入っている。何かでほれそうだ'); } }; if (!H.spoon) return { label: 'ヒビの入ったかべ', fn: () => game.ui.toast('素手ではムリ。ほれる道具がいる', 'bad') }; return { label: 'スプーンでかべをほる', fn: () => mini({ title: '音をたてずにほる', n: 3, w: .24, sp: 1 }, ok => { if (!ok) { const q = this.list[0]; if (q.st === 'walk') { game.ui.bubble(q, '…ん？ なんの音だ？', 2); q.t = 0; } return game.ui.toast('ガリッ！ 音をたててしまった', 'bad'); } this.dug = 1; this.plug.visible = false; this.pc.off = true; game.sfx.crash(.5); game.fx.puff(P.x, P.y + 1, P.z - .8, 20, '#b9ab98', 1); game.ui.toast('抜け穴が開いた！ 下水道につながっている', 'good'); }) }; }
    if (d(ME - 1.3, -3.2, 1.35) && !H.spoon) return { label: 'ベッドの下をさがす', fn: () => { H.spoon = H.pin = 1; game.sfx.good(); game.ui.toast('曲がったスプーンとヘアピンを見つけた！', 'good'); } };
    if (d(ME + 1.4, -.5, 1.15) && !this.open) return H.key ? { label: '鍵でドアをあける', fn: () => this.unlock() } : H.pin ? { label: 'ヘアピンで鍵をあける', fn: () => mini({ title: 'カチャ…カチャ…', n: 3, w: .2, sp: 1.15 }, ok => ok ? this.unlock() : game.ui.toast('うまく回らない。もう一度', 'bad')) } : { label: '「具合が悪い」と見張りをよぶ', fn: () => this.sick() };
    if (d(ME + 1.75, -3.5, 1.05)) return { label: 'じゃ口の水を飲む', fn: () => { game.food = Math.min(100, game.food + 3); game.sfx.splash(); game.ui.toast('ぬるい…けど、少しおなかに入った'); } };
    if (x > ME + 1.2) return { label: 'となりの人に話しかける', fn: () => { const L = ['ベッドの下は見たか？ 前の住人が何か残していったらしい', '海のポスター、ちょっとおかしいと思わないか？ すきま風がくるんだ', '当直のおっさん、机でよく寝てるぜ。いびきが合図だ', '「おなかが痛い」って言うと、見張りがドアをあけてくれるらしい', '見張りが後ろを向いてる時が勝負だ。首じめって知ってるか？']; game.ui.bubble(this.mate, L[this.found++ % L.length], 4.5); } };
    if (d(ME - .3, -.5, 1.1)) return { label: '「具合が悪い」と見張りをよぶ', fn: () => this.sick() }; return null;
  }
  unlock() { this.open = 1; this.dc.off = true; game.sfx.door(); game.sfx.good(); game.ui.toast('ガチャン。ドアが開いた！ 見つからないように進もう', 'good'); }
  sick() { const q = this.list[0]; game.ui.bubble({ x: game.player.x, y: Y, z: game.player.z }, 'うぅ…おなかが…！', 2); if (q.st === 'ko') return game.ui.toast('…返事がない'); if (this.call > 0) return; this.call = 14; q.st = 'come'; game.ui.bubble(q, 'どうした！ 今いく！', 2); }
  update(dt) {
    if (!this.in) return; const P = game.player, W = game.world; game.police.heat = 0; this.t += dt; this.door.rotation.y = damp(this.door.rotation.y, this.open ? 1.5 : 0, 7, dt); const px = P.x - O.x, pz = P.z - O.z, free = this.free; game.ui.objective(free ? '見つからずに外へ出よう（緑の光が出口）' : this.dug ? '抜け穴に入ろう' : '牢屋から出る方法をさがそう'); if (px > 13 && P.y < Y - 3) this.put(ME, -2, 0);
    for (const q of this.list) {
      let sp = 0, pose = 'move'; const dx = P.x - q.x, dz = P.z - q.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz); q.t -= dt; const face = (a, k = 6) => { q.hd += clamp(angDiff(q.hd, a), -k * dt, k * dt); };
      if (q.held) pose = 'choked'; else if (q.st === 'ko') { pose = 'lie'; q.h.root.rotation.x = damp(angDiff(0, q.h.root.rotation.x), -1.5, 7, dt); this.has.key = 1; if (q.t < 0) { q.st = 'walk'; q.hp = 80; q.h.root.rotation.x = 0; q.t = 2; } }
      else if (q.st === 'chase') { face(to, 9); if (d < 1.15) { if (free) this.back(q); } else sp = 4.5; if (q.t < 0 && (!free || d > 9)) { q.st = 'home'; } }
      else if (q.st === 'come') { this.call -= dt; const gx = O.x + ME + 1.4, gz = O.z + (this.inn ? -1.5 : 1), l = Math.hypot(gx - q.x, gz - q.z); if (l > .35) { face(Math.atan2(gx - q.x, gz - q.z), 8); sp = 2.6; } else if (!this.inn) { this.inn = 1; if (!this.open) { this.open = 1; this.dc.off = true; game.sfx.door(); } game.ui.bubble(q, 'どこが痛いんだ？ 見せてみろ', 2.5); } else face(to); if (this.call < 3 && free === 0 && this.inn && !this.bye) { this.bye = 1; game.ui.bubble(q, 'なんだ、元気じゃないか', 2); } if (this.call < 0) { this.inn = this.bye = 0; q.st = 'home'; } }
      else if (q.st === 'home') { const gx = O.x + q.hx, gz = O.z + q.hz; if (q.z < O.z + .4 && q.role === 'patrol') { face(Math.atan2(O.x + ME + 1.4 - q.x, O.z + 1.4 - q.z), 8); sp = 2.4; if (q.z > O.z + .3) this.shutd = 1; } else { if (q.role === 'patrol' && this.open && !this.has.key && !this.has.pin && !free) { this.open = 0; this.dc.off = false; game.sfx.door(); } const l = Math.hypot(gx - q.x, gz - q.z); if (l < .5) { q.st = 'walk'; q.t = 2; } else { face(Math.atan2(gx - q.x, gz - q.z), 7); sp = 2.2; } } }
      else if (q.role === 'patrol') { const ex = O.x + (q.dir > 0 ? 9.6 : -10.6); if (q.t > 0) face(q.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 4); else { sp = 1.35; face(q.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 4); q.z = damp(q.z, O.z + 1.6, 2, dt); if ((ex - q.x) * q.dir < 0) { q.dir *= -1; q.t = 2.5; } } }
      else { const c = this.t % 17; q.nap = c > 6; pose = 'sit'; if (q.nap && Math.random() < dt * .5) game.ui.bubble(q, pick(['ぐぅ…', 'むにゃ…もう食べられない…', 'Zzz…']), 1.4); face(q.hh, 4); }
      // 見張りの目
      if (free && !this.busy && ['walk', 'home'].includes(q.st) && !q.nap && d < 9 && Math.cos(angDiff(q.hd, to)) > .55 && W.col.ray(q.x, Y + 1.5, q.z, dx / d, 0, dz / d, d) > d - .4) { q.seen += dt; if (q.seen > .45) { q.st = 'chase'; q.t = 7; q.seen = 0; game.sfx.alert(); game.ui.bubble(q, pick(['あっ！ 脱走だ！', 'こらー！ 止まれー！']), 2); } } else q.seen = Math.max(0, q.seen - dt);
      if (sp) { q.x += Math.sin(q.hd) * sp * dt; q.z += Math.cos(q.hd) * sp * dt; W.col.push(q, .3, Y + .5, Y + 1.6); } const r = q.h.root; r.position.set(q.x, Y + (q.st === 'ko' ? .12 : 0), q.z); r.rotation.y = q.hd; q.h.pose(pose, sp, dt);
    }
    const m = this.mate; m.h.root.position.set(m.x, Y, m.z); m.h.root.rotation.y = m.hd; m.h.pose('move', 0, dt);
  }
}
