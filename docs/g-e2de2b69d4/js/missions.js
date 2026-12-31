// 物語: 家賃10か月分と、じいちゃんの宝の地図
import * as THREE from 'three';
import { rand, yen, dist2 } from './util.js';
import { game } from './state.js';
import { POI, ISLE } from './world.js';
import { JOB, far } from './jobs.js';
import { STATIONS } from './transit.js';
import { Human, looks } from './people.js';

const G = POI.garage, go = (x, z, r, text, o = {}) => ({ text, at: { x, z }, r, ...o }), P = () => game.player, N = () => game.police;
const spawn = (m, type, x, z, h, color) => { const v = game.vehicles.add(type, x, z, h, color); v.mission = 1; v.keep = 1; m.v = v; m.cars.push(v); return v; };
const lose = text => ({ text, done: () => !N().level }), front = { x: -200, z: -94 }, shopFront = { x: G.x, z: G.z + 13 };
const LIST = [
  { name: '家賃10か月分', at: null, pay: 100000, steps: [
    { text: '玄関から外に出よう', at: front, r: 3.5, say: [['ハル', '家賃は500万円。財布は3,000円。…とにかく外に出よう。']] },
    { text: '大家さんの軽トラに乗ろう', start: m => spawn(m, 'truck', -188, -88.5, Math.PI / 2, '#8fa9b5'), at: m => m.v, done: m => P().veh === m.v, say: [['ゲンさん', 'ハルか？ 金に困ってるって？ なら車を持ってきな。車ならなんでも買ってやる。'], ['ハル', '…あ、大家さんの軽トラ、鍵つけっぱなしだ。']] },
    { text: 'ゲンさんの車庫まで運転しよう', at: G, r: 9, done: m => P().veh === m.v && dist2(P(), G) < 9 && P().veh.speed < 4, end: m => { P().leave(true); m.v.remove(); P().x = G.x; P().z = G.z + 11; }, say: [['ハル', 'ちょっと借りるだけ。…返すとは言ってないけど。']] }], win: [['ゲンさん', 'ひどい軽トラだ。だが気に入った！ これからは盗んだ車、うちに持ってきな。']] },
  { name: 'お会計はゼロ円', at: shopFront, pay: 80000, steps: [
    { text: 'ナギマートのレジをこじあけよう', at: () => game.world.shops[2], r: 0, flag: 'register', say: [['ゲンさん', '肩慣らしだ。ナギマートの夜のレジ、狙い目だぞ。店員はやさしいから逃げ足だけ用意しとけ。']] },
    lose('警察をまこう。見えない所へ逃げれば手配が消える')], win: [['ハル', 'はぁ、はぁ…唐揚げも買っておけばよかった。']] },
  { name: '指先のレッスン', at: shopFront, pay: 60000, steps: [{ text: '通行人からサイフを3つスろう。うしろからが簡単', flag: 'wallet', n: 3, say: [['ミミ', 'やっほー、いとこのミミだよ。スリのコツ？ うしろから、そーっと。以上！']] }, lose('警察をまこう')], win: [['ミミ', '筋がいいね！ 次はもっと大きいの、行っちゃう？']] },
  { name: '赤い真鯛を釣りあげろ', at: shopFront, pay: 300000, steps: [
    { text: '真鯛モーターズの赤い「真鯛GT」を盗もう', at: { x: 211, z: -30 }, start: m => { for (const s of game.world.parking) if (s.dealer) { s.veh?.remove(); s.veh = null; s.empty = 1; } spawn(m, 'sports', 207, -32, 0, '#c3141f'); m.v.mission = 0; m.v.locked = 1; }, tick: m => { m.v.mission = 0; }, done: m => P().veh === m.v, say: [['ゲンさん', '港に来た客が、赤い真鯛GTを欲しがってる。船が出るまでに間に合わせろ。']] },
    { text: '時間内に港のクレーン下へ！', at: POI.harbor, r: 10, time: 95, start: m => { m.v.mission = 1; N().min(2, '高級車の盗難'); }, done: m => P().veh === m.v && dist2(P(), POI.harbor) < 11, end: m => { P().leave(true); m.v.remove(); } }], win: [['船乗り', 'いい真鯛だ。生きがよすぎてエンジンが跳ねてやがる。']] },
  { name: 'じいちゃんの地図', at: { x: -200, z: -92 }, pay: 50000, steps: [
    { text: '山頂の潮風神社へ行こう', at: { x: 0, z: -590 }, r: 9, say: [['ミミ', 'ねえ、じいちゃんの日記見つけた！「宝の地図は潮風神社の賽銭箱の下」だって。'], ['ハル', 'じいちゃん、海賊だったってうわさ本当だったの…？']] },
    { text: '賽銭箱の下を調べよう', at: { x: 0, z: -597.6 }, r: 2, act: '賽銭箱の下を調べる', end: () => { game.ui.say([['神主さん', 'こらーっ！ 賽銭どろぼう！ もしもし警察ですか！'], ['ハル', 'ちがっ、これは地図で…！']]); N().min(2, '賽銭どろぼう（誤解）'); } }, lose('警察をまこう'), go(-200, -92, 5, '家に戻ろう')], win: [['ミミ', '宝島は南西の沖、船じゃ無理。…飛行機がいるね。まず軍資金だ！']] },
  { name: '銀行は3時に閉まる', at: shopFront, pay: 500000, steps: [
    { text: '潮風銀行の中に入ろう', at: { x: 40, z: -26 }, r: 5, say: [['ミミ', '警備システムは私が止める。止まってる時間は…うーん、気持ち長め？'], ['ゲンさん', '逃げ道と車は先に用意しとけ。']] }, { text: '奥の大金庫を破ろう', at: POI.vault, r: 0, flag: 'vault' }, lose('逃げきれ！ 塗装屋で色を変えるか、見えない所へ')], win: [['ゲンさん', 'やりやがった！ 誰もケガさせてねえ、それが一番だ。']] },
  { name: 'マグロ航空、宝島ゆき', at: { x: 405, z: 20 }, pay: 300000, steps: [
    { text: '空港で飛行機をハイジャックしよう', at: { x: 545, z: 20 }, r: 0, done: () => P().veh?.T.plane, say: [['ミミ', '好きな飛行機を選んで。滑走路は東側、長いから大きいのでも飛べるよ。']] },
    { text: '滑走路から離陸しよう', at: POI.runway, r: 0, done: () => P().veh?.T.plane && P().y > 25, fail: () => P().st === 'foot' && !game.vehicles.list.some(v => v.T.plane && v.stolen) },
    { text: '光の輪をくぐって南西へ', rings: [[560, 90, 520], [260, 110, 700], [-120, 120, 850], [-520, 120, 1040], [-880, 95, 1300]], fail: () => !P().veh, say: [['機内放送', '本日はマグロ航空をハイジャックいただき、まことにありがとうございます。']] },
    { text: '宝島に降りよう。砂の滑走路でもパラシュートでもOK', at: POI.isleStrip, done: () => P().x < -1000 && P().z > 900 && P().y < game.world.ground(P().x, P().z) + 1.5 && (!P().veh || P().veh.speed < 6), say: [['ハル', '見えた！ 着陸はスピードを落として、ゆっくり下降…']] }], win: [['ハル', '本当にあった…じいちゃんの宝島！']] },
  { name: '黄金のたぬき', at: { x: ISLE.x - 20, z: ISLE.z + 40 }, auto: 1, pay: 30000000, steps: [
    { text: '丘の上の遺跡で宝箱を見つけよう', at: POI.chest, r: 2.6, act: '宝箱をあける', say: [['ミミ', '地図のしるしは丘のてっぺん、石柱の輪の中！']], end: () => { game.world.chest.visible = false; game.fx.cash(POI.chest.x, P().y + 1, POI.chest.z, 90); game.sfx.fanfare(); game.ui.say([['ハル', 'うわぁ…！ 金の、たぬき！'], ['じいちゃんの手紙', '「ハルへ。家賃はちゃんと払え。」'], ['ハル', '…はい。']]); } },
    { text: '飛行機で帰ろう。砂の滑走路に古い「かもめ号」がある', at: { x: ISLE.x - 140, z: ISLE.z + 60 }, start: () => { if (!game.vehicles.list.some(v => v.T.plane && v.x < -900 && v.z > 900)) { const v = game.vehicles.add('prop', ISLE.x - 140, ISLE.z + 60, Math.PI / 2); v.keep = 1; } for (const v of game.vehicles.list) if (v.T.plane && v.x < -900 && v.z > 900) v.stolen = 1; }, done: () => P().x > -700 && P().z < 900 },
    { text: '潮風市に帰ってきた！ 警察を振り切って家へ', at: front, r: 5, start: () => N().min(4, '伝説の大どろぼう'), done: () => dist2(P(), front) < 7 && P().y < 4 }], win: [['大家さん', 'おかえりなさい。…はい、500万円たしかに。'], ['大家さん', 'ところで、うちの軽トラ知りません？'], ['ハル', '……さあ？']], end: () => { N().reset(); game.money -= 5000000; game.ui.ending(); } },
  { name: '終電をつかまえろ', at: shopFront, pay: 400000, steps: [
    { text: '地下鉄の駅に入って、星浜中央までのきっぷを買おう', hint: '青い屋根の入口から階段をおりる。券売機は改札の手前', at: () => game.transit.on ? null : STATIONS[0], r: 0, done: () => game.transit.ticket?.to === STATIONS[4] || game.transit.st === STATIONS[4], say: [['ミミ', '幻の「金のたい焼き」、星浜の駅前で今夜だけ売るんだって！ 終電で行くよ！']] },
    { text: '改札を通って電車に乗り、星浜中央でおりよう', hint: '改札 → 階段をおりてホーム → ドアが開いたら乗る。発車は自動', at: () => game.transit.on ? null : STATIONS[4], done: () => dist2(P(), STATIONS[4]) < 16 && P().y > -1 },
    { text: '駅前でたい焼きを買おう', hint: '駅の出口のすぐ近く', at: () => ({ x: STATIONS[4].x + 6, z: STATIONS[4].z - 6 }), r: 3, act: '金のたい焼きを買う', start: m => m.who({ x: STATIONS[4].x + 6, z: STATIONS[4].z - 4.4 }, looks().clerk), end: () => { game.food = 100; P().hp = 100; } }], win: [['ハル', 'あんこが…しっぽまで…金箔…！'], ['ミミ', '3個食べた。後悔はない。']] },
  { name: '真珠はだれのもの', at: shopFront, pay: 1500000, steps: [
    { text: '宝石店のケースを4つ割ろう', hint: '警備が中に2人、外に2人。割ると警報が鳴る', at: () => game.world.jewels.slice().sort((a, b) => dist2(a, P()) - dist2(b, P()))[0], r: 0, flag: 'gem', n: 4, say: [['ゲンさん', '真珠堂の真珠、もとは島のばあさんの物だ。だまし取られたんだとよ。取り返してやってくれ。']] }, lose('逃げきれ！ 警備も警察も本気だぞ'),
    { text: '港で待つおばあさんに真珠を届けよう', hint: '港のクレーンの下', at: POI.harbor, r: 5, start: m => m.who(POI.harbor), done: () => dist2(P(), POI.harbor) < (P().veh ? 9 : 4) && (P().veh?.speed || 0) < 4 }], win: [['おばあさん', 'これは…嫁入りのときの真珠。ありがとうよ、どろぼうさん。']] },
  { name: '夜明けの大ジャンプ', at: shopFront, pay: 3000000, steps: [
    { text: 'スカイタワー星浜の屋上へのぼろう', hint: '入口からエレベーターで最上階、階段で屋上へ', at: () => game.world.sky, r: 0, done: () => dist2(P(), game.world.sky) < 30 && P().y > game.world.sky.top - 3, say: [['ミミ', '街でいちばん高い所から飛んだら、いちばん有名になれるよ！'], ['ハル', '…なる必要ある？']] },
    { text: '屋上から飛びおりて、パラシュートを開こう', hint: '空中で「ジャンプ」を押すと開く', done: () => P().st === 'chute' },
    { text: '無事に着地しよう', hint: '水の上でもOK', done: () => P().st === 'foot' && P().y < 12, fail: () => P().hp <= 0 }], win: [['ハル', '生きてる…！ 生きてるぞー！'], ['ミミ', '動画、100万回再生！ 次はもっと高い所ね。']] },
];
// ヒント。物語の各段階で、どうすればいいかを1行で出す
const HINT = [['矢印の方へ歩く。左のスティックか WASD で移動', '近づいて「やる」（Eキー）で乗る', '青い線が道。車庫の前でとめる'], ['レジの前で「やる」。色のところで止めるゲーム', ''], ['人のうしろに立つと「サイフをスる」が出る', ''], ['店の中にある赤い車。警備に気をつけて', '港まで一直線。ぶつけてこわすと失敗'], ['神社は山の上。車で道なりにのぼれる', '賽銭箱の前で「やる」', '', '家の前に戻る'], ['車を近くにとめておくと逃げやすい', '警備は4人。金庫の前で「やる」', ''], ['とまっている飛行機に近づいて乗る', 'まっすぐ加速して、上を向く', '輪の中心へまっすぐ飛ぶ', 'ゆっくり下げて砂の滑走路へ'], ['光の柱をめざして丘をのぼる', '砂浜のかもめ号に乗って北東へ', '★4。寄り道しないで家へ']];
HINT.forEach((L, i) => L.forEach((h, k) => { LIST[i].steps[k].hint ||= h; })); for (const d of LIST) for (const s of d.steps) if (/警察をまこう|逃げきれ/.test(s.text)) s.hint ||= '見えない所へ逃げて、星が消えるまで待つ。塗装屋で色を変えてもいい';
export class Missions {
  constructor(scene) {
    this.i = 0; this.cur = null; this.mark = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: .75, vertexColors: true, side: THREE.DoubleSide, depthWrite: false }); this.cyl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, .5, 0), m); { const g = this.cyl.geometry, n = g.attributes.position.count, c = new Float32Array(n * 4).fill(1); for (let i = 0; i < n; i++) c[i * 4 + 3] = g.attributes.position.getY(i) > .5 ? 0 : 1; g.setAttribute('color', new THREE.BufferAttribute(c, 4)); } // 上にいくほど消える光
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 160, 10, 1, true).translate(0, 80, 0), new THREE.MeshBasicMaterial({ color: '#ffb061', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, fog: false })); this.mark.add(this.cyl, this.beam); scene.add(this.mark); this.ring = new THREE.Mesh(new THREE.TorusGeometry(17, 1.2, 10, 40), new THREE.MeshBasicMaterial({ color: '#ffb23c', fog: false })); this.ring.visible = false; scene.add(this.ring);
    this.tanuki = []; const pts = [[-240, 8, 0], [0, 27, 0], [330, 680, 0], [-300, 675, 0], [40, 107, 0], [-385, 225, 0], [-20, -600, 0], [-95, -412, 0], [440, -50, 0], [620, 398, 0], [ISLE.x + 60, ISLE.z + 150, 0], [160, -200, 0], [280, -120, 0], [-120, -40, 0], [60, -128, 0], [1112, 852, 0], [1290 - 40, -420 - 12, 0], [-860, 956, 30], [-300, 2132, 0], [200 + 11.5, 1400 - 8, 0]], g = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, metalness: .85, roughness: .25, emissive: c, emissiveIntensity: .25 }), gold = M('#e8b53a'), dk = M('#7a5414'); const s = (r, x, y, z, m, a = 1, b = 1, c = 1) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); q.position.set(x, y, z); q.scale.set(a, b, c); g.add(q); }; s(.28, 0, .3, 0, gold, 1, 1.05, .95); s(.2, 0, .3, .12, M('#fff0c0'), 1, 1.05, .8); s(.2, 0, .72, 0, gold, 1.1, .95, 1); for (const k of [-1, 1]) { s(.07, k * .15, .9, 0, gold); s(.06, k * .09, .74, .16, dk, 1.2, 1, .6); s(.08, k * .27, .4, .06, gold, .7, 1.4, 1); s(.09, k * .13, .06, .12, gold, 1, .6, 1.4); } s(.035, 0, .68, .21, dk); s(.13, 0, .25, -.3, gold, .8, .8, 1.6); const hat = new THREE.Mesh(new THREE.ConeGeometry(.27, .14, 18), dk); hat.position.y = .96; g.add(hat);
    { const s = game.world.sky, w = game.world.beacon; Object.assign(pts[19], [s.x - 18, s.z - 3, s.top + 1]); Object.assign(pts[17], [w.x - 4, w.z - 8, w.y - 1]); } pts.forEach(([x, z, y], i) => { const q = g.clone(); scene.add(q); this.tanuki.push({ x, z, q, i, y: y ? game.world.ground(x, z, y) : 0 }); }); this.found = new Set(); this.flags = {};
  }
  wants(k) { return this.cur?.d.steps[this.cur.k]?.flag === k; }
  flag(k) { this.flags[k] = (this.flags[k] || 0) + 1; }
  get next() { return LIST[this.i]; } get count() { return LIST.length; }
  // いつでも選べるおしごと
  job(id) { const j = JOB(id), d = { ...j.make(), name: j.name, side: 1, id, icon: j.icon }; this.open(d); game.ui.title(`${j.icon} ${d.name}`, `ごほうび ${yen(d.pay)}`); this.stepOn(); }
  open(d) { const m = this.cur = { d, k: -1, cars: [], peeps: [], who(q, geo) { const h = new Human(geo || looks().peds[3], 1); h.root.position.set(q.x, game.world.ground(q.x, q.z, 3), q.z); h.root.rotation.y = Math.PI; game.scene.add(h.root); m.peeps.push({ h, x: q.x, z: q.z, on: 1, idle: 1 }); } }; return m; }
  begin() { const m = this.open(this.next); game.ui.title(m.d.name, `物語 ${this.i + 1} / ${LIST.length}　ごほうび ${yen(m.d.pay)}`); this.stepOn(); }
  stepOn() { const m = this.cur; m.k++; this.flags = {}; m.ri = 0; const s = m.d.steps[m.k]; if (!s) return this.win(); s.start?.(m); m.t = s.time; if (s.say) game.ui.say(s.say); game.sfx.okay(); }
  win() { const m = this.cur; this.clean(m); this.cur = null; this.ring.visible = false; if (m.d.side) { const S = game.stats.jobs ||= {}; S[m.d.id] = (S[m.d.id] || 0) + 1; } else this.i++; this.wait = 3; game.ui.say(m.d.win, true); game.ui.title('ミッション達成！', yen(m.d.pay)); game.earn(m.d.pay); game.sfx.fanfare(); m.d.end?.(); game.save(); }
  clean(m) { const L = m.peeps; setTimeout(() => { for (const o of L) if (o.on) { o.on = 0; game.scene.remove(o.h.root); } }, 5000); for (const v of m.cars) { v.mission = 0; v.keep = 0; } }
  fail(why) { const m = this.cur; if (!m) return; for (const v of m.cars) if (v !== P().veh) v.remove(); this.clean(m); this.cur = null; this.ring.visible = false; this.wait = 6; game.ui.title('ミッション失敗', why); game.sfx.bad(); }
  get target() { if (this.cur) { const s = this.cur.d.steps[this.cur.k]; if (!s) return null; if (s.rings) { const r = s.rings[this.cur.ri]; return r && { x: r[0], y: r[1], z: r[2] }; } return typeof s.at === 'function' ? s.at(this.cur) : s.at; } return this.next && !this.next.auto ? this.next.at || front : null; }
  interact() { const m = this.cur, s = m?.d.steps[m.k], t = this.target; if (s?.act && t && !P().veh && dist2(P(), t) < s.r) return { label: s.act, fn: () => { s.end?.(m); this.stepOn(); } }; if (!m && this.next && this.next.at && !this.next.auto && !N().level && dist2(P(), t) < 3.2 && P().y < 8 && !P().veh) return { label: `ミッション「${this.next.name}」をはじめる`, fn: () => this.begin() }; return null; }
  update(dt) {
    const p = P(), m = this.cur; this.wait = (this.wait || 0) - dt; if (!m && this.next && this.wait < 0 && (this.next.at === null || this.next.auto && p.x < -900 && p.z > 900)) this.begin(); let text = ''; const s = this.cur?.d.steps[this.cur.k];
    if (s) { const m = this.cur, t = this.target; s.tick?.(m, dt); for (const o of m.peeps) if (o.idle && o.on) o.h.pose('move', 0, dt); text = s.text; if (s.n) text += `（${Math.min(this.flags[s.flag] || 0, s.n)} / ${s.n}）`; let ok = false; if (s.rings) { const r = s.rings[m.ri]; text += `（${m.ri} / ${s.rings.length}）`; this.ring.visible = true; this.ring.position.set(...r); this.ring.scale.setScalar(s.size || 1); const q = s.rings[m.ri - 1] || [640, 60, 200]; this.ring.rotation.y = Math.atan2(r[0] - q[0], r[2] - q[2]); if (Math.hypot(p.x - r[0], p.y - r[1], p.z - r[2]) < (s.rad || 24)) { m.ri++; game.sfx.okay(); if (m.ri >= s.rings.length) { ok = true; this.ring.visible = false; } } } else if (s.done) ok = s.done(m); else if (s.flag) ok = (this.flags[s.flag] || 0) >= (s.n || 1); else if (s.act) ok = false; else if (t) ok = dist2(p, t) < s.r && Math.abs(p.y - game.world.ground(t.x, t.z)) < 6;
      if (m.t !== undefined) { m.t -= dt; if (m.t < 0) return this.fail('時間切れ'); } if (m.v && !ok && (m.v.hp <= 0 || m.v.dead)) return this.fail('車がこわれた'); { const w = s.fail?.(m); if (w) return this.fail(w === true ? '飛行機を失った' : w); } if (ok) { s.end?.(m); this.stepOn(); }
    } else if (this.next && !this.next.auto) text = N().level ? '' : `つぎの物語「${this.next.name}」はオレンジの光から${game.input.touch ? '。「仕事」で一覧' : '。Jキーで一覧'}`; else if (this.next) text = '宝島へ向かおう'; else text = game.input.touch ? '「仕事」でミッションをえらべる' : 'Jキーでミッションをえらべる'; { const t = this.target, m = this.cur, d = t && dist2(p, t); game.ui.objective(text, m && s ? { name: `${m.d.icon || '📖'} ${m.d.name}`, step: m.d.steps.length > 1 ? `${m.k + 1} / ${m.d.steps.length}` : '', hint: s.hint || '', far: t && d > 6 ? far(d) : '', time: m.t, meter: s.meter?.(m), t } : text ? { name: '', step: '', hint: '', far: t && d > 6 ? far(d) : '', t } : null); }
    const t = this.target; this.mark.visible = !!t && !(s && s.rings); if (this.mark.visible) { const y = game.world.ground(t.x, t.z), r = this.cur ? Math.max(1.4, Math.min(s?.r || 1.6, 9)) : 2.4, d = dist2(p, t); this.mark.position.set(t.x, y, t.z); this.cyl.scale.set(r, 1.1 + Math.sin(game.clock * 3) * .15, r); this.beam.visible = d > 14; this.beam.scale.set(1 + d / 160, 1, 1 + d / 160); }
    for (const q of this.tanuki) { const on = !this.found.has(q.i), d = Math.hypot(q.x - p.x, q.z - p.z); q.q.visible = on && d < 160; if (!q.q.visible) continue; q.q.position.set(q.x, (q.y || game.world.ground(q.x, q.z)) + .15 + Math.sin(game.clock * 2 + q.i) * .08, q.z); q.q.rotation.y += dt * 1.4; if (d < 1.7 && Math.abs(p.y - q.q.position.y) < 3) { this.found.add(q.i); game.fx.cash(q.x, q.q.position.y + .6, q.z, 24); game.sfx.good(); game.earn(100000, `金のたぬき ${this.found.size} / ${this.tanuki.length}`); game.save(); } }
  }
}
