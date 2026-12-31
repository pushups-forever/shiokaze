// 画の仕上げ: HDRI の空、やわらかい影、すみの影、色あい、屋根のある所には降らない雨
import * as THREE from 'three';
import { game } from './state.js';

// 色あい。フィルムのように、明るい所はなめらかに、影は少し青く、明るい所は少し暖かく
export const GRADE = `vec3 CustomToneMapping( vec3 color ) {
 vec3 c = ACESFilmicToneMapping( color * 1.06 ); float l = dot( c, vec3( .2126, .7152, .0722 ) );
 float sat = max( c.r, max( c.g, c.b ) ) - min( c.r, min( c.g, c.b ) );
 c = mix( vec3( l ), c, mix( 1.14, .84, smoothstep( .25, .8, sat ) ) );
 c = mix( c, c * c * ( 3. - 2. * c ), .12 );
 c *= mix( vec3( .955, .995, 1.05 ), vec3( 1.03, 1.004, .965 ), smoothstep( .03, .62, l ) );
 c = c * .985 + vec3( .006, .008, .011 );
 return clamp( c, 0., 1. ); }`;

// やわらかい影: さえぎる物が遠いほど、影のふちがぼける
const SOFT = `
 float zr = shadowCoord.z; vec2 tx = vec2( 1. ) / shadowMapSize; float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
 float far = 0.; for ( int i = 0; i < 4; i ++ ) { vec2 o = vogelDiskSample( i, 4, phi ) * tx * 5.; far += ( 1. - texture( shadowMap, vec3( shadowCoord.xy + o, zr - .0045 ) ) ) + ( 1. - texture( shadowMap, vec3( shadowCoord.xy + o * 1.6, zr - .022 ) ) ) * 1.4 + ( 1. - texture( shadowMap, vec3( shadowCoord.xy + o * 2., zr - .07 ) ) ) * 2.2; }
 far = far * .25; float rad = shadowRadius * ( 1.1 + far * 1.9 ); zr -= rad * .00004; shadow = 0.;
 for ( int i = 0; i < SOFT_TAPS; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, SOFT_TAPS, phi ) * tx * rad, zr ) );
 shadow /= float( SOFT_TAPS );`;
// すみの影: 壁が地面にぶつかる所と、ひさしの裏を少し暗く（どの画質でも出る）
const CONTACT = `
 { vec3 up3 = viewMatrix[ 1 ].xyz; float wy = cameraPosition.y - dot( up3, vViewPosition ), ny = dot( up3, normal ), hy = wy - .12;
 float ca = hy > -.4 && hy < 3. ? mix( .64, 1., smoothstep( -.05, 1.5, hy ) ) : 1.; ca = mix( ca, 1., smoothstep( .35, .8, abs( ny ) ) ); ca *= mix( 1., .8, smoothstep( .5, .95, -ny ) );
 reflectedLight.indirectDiffuse *= ca; reflectedLight.indirectSpecular *= mix( 1., ca, .7 ); reflectedLight.directDiffuse *= mix( 1., ca, .3 ); }`;
export function patchShaders(mobile) {
  const S = THREE.ShaderChunk; S.tonemapping_pars_fragment = S.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', GRADE);
  let s = S.shadowmap_pars_fragment; const a = s.indexOf('// Hardware PCF with LinearFilter'), b = s.indexOf(') * 0.2;', a); if (a > 0 && b > 0) S.shadowmap_pars_fragment = s.slice(0, a) + (mobile ? SOFT.replace(/SOFT_TAPS/g, '7') : SOFT.replace(/SOFT_TAPS/g, '14')) + s.slice(b + 8);
  S.aomap_fragment += '\n#ifdef STANDARD' + CONTACT + '\n#endif\n';
}

// HDRI の空。上半分だけを、明るさを戻せる形で画像にしてある（元の写真: Poly Haven、CC0）
const tex = () => { const t = new THREE.DataTexture(new Uint8Array([90, 110, 140, 255]), 1, 1); t.needsUpdate = true; return t; };
export function loadSky(sky, done) {
  const U = sky.material.uniforms; return Promise.all([['hd', 'sky-day.jpg'], ['hn', 'sky-night.webp']].map(([k, f]) => new Promise(r => new THREE.TextureLoader().load(new URL('../' + f, import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; U[k].value = t; U.on.value += .5; r(); }, undefined, () => r())))).then(done);
}
export function makeSky() {
  const C = () => ({ value: new THREE.Color('#fff') }), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: C(), hor: C(), sunc: C(), sd: { value: new THREE.Vector3() }, night: { value: 0 }, wet: { value: 0 }, dusk: { value: 0 }, az: { value: 0 }, on: { value: 0 }, t: { value: 0 }, hd: { value: tex() }, hn: { value: tex() } },
    vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 v;uniform vec3 top,hor,sunc,sd;uniform float night,wet,t,dusk,az,on;uniform sampler2D hd,hn;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 dec(vec3 c){return c/(1.004-min(c,.98));}
void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 g=mix(hor,top,pow(smoothstep(0.,.75,y),.62)),c=g;float s=max(dot(d,sd),0.);vec2 q=d.xz/(d.y+.12);
float fn=fb(q*3.1+t*.01),el=asin(clamp(d.y,0.,1.))/1.5708;vec2 uv=vec2((atan(d.z,d.x)-az)/6.28318+.0557+t*.00006+(fn-.5)*.004,.115+el*.885+(fn-.5)*.012*smoothstep(0.,.2,y));
// 昼と夕方: 写真の雲を、いまの時間の空の色になじませる
vec3 P=dec(texture2D(hd,uv).rgb);float L=dot(P,vec3(.3,.5,.2)),bl=P.b/max(P.r,.02),cl=(1.-smoothstep(1.05,1.42,bl+(fn-.5)*.3))*smoothstep(.2,.5,L+(fn-.5)*.25);
vec3 cc=mix(hor*.5+vec3(.07),mix(vec3(1.02),sunc*.9+hor*.3,dusk*.8),smoothstep(.18,.95,L+(fn-.5)*.3));cc+=sunc*pow(s,8.)*.35;vec3 day=mix(g*mix(.86,1.12,smoothstep(.15,.6,L)),cc,cl*.86);vec3 ph=P*mix(vec3(.9,1.,1.12),vec3(1.3,.92,.72),dusk);day=mix(day,min(ph,vec3(1.6)),.12+.2*dusk);day*=mix(1.,.6,dusk)*(1.-.55*night);
float up=smoothstep(.015,.2,d.y)*on;c=mix(c,day,up*(1.-night)*(1.-wet*.8));
// 夜: 写真の星空
vec3 N=dec(texture2D(hn,vec2(atan(d.z,d.x)/6.28318+t*.00004,.1+el*.9)).rgb);c+=N*vec3(.85,.95,1.2)*1.5*night*(1.-wet)*smoothstep(.06,.3,d.y)*on;c+=step(.9982,h(floor(d.xz/(d.y+.4)*230.)))*night*(1.-wet)*.7*smoothstep(.05,.3,d.y);
c+=sunc*(pow(s,6.)*mix(.16,.1,dusk)+pow(s,70.)*.35)*(1.-night)*(1.-wet);c+=sunc*smoothstep(.9993,.9997,s)*(night>.5?1.2:9.)*(1.-wet)*(1.-cl*.6*(1.-night)*up);
if(d.y>.015&&wet>.02){float k=fb(q*1.15+t*.006),cv=smoothstep(.13,.62,k);c=mix(c,vec3(.42,.46,.5)*(1.-night*.85)*mix(.7,1.1,fb(q*2.2+4.)),cv*smoothstep(.015,.2,d.y)*wet*.85);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const q = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m); q.frustumCulled = false; q.renderOrder = -1; return q;
}

// 雨。真上から見た「屋根の高さ」の地図を作り、屋根より下の雨つぶは消す
const R = 24, UP = 60, DN = 40;
export class Rain {
  constructor(scene) {
    const n = 2200, a = new Float32Array(n * 6), r = (l, h) => l + Math.random() * (h - l); for (let i = 0; i < n; i++) { const x = r(-22, 22), y = r(0, 22), z = r(-22, 22); a.set([x, y, z, x, y, z + 100], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.rt = new THREE.WebGLRenderTarget(192, 192, { depthTexture: new THREE.DepthTexture(192, 192), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.cam = new THREE.OrthographicCamera(-R, R, R, -R, 0, UP + DN); this.cam.rotation.x = -Math.PI / 2; this.over = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); this.c = new THREE.Vector3(0, -1e4, 0);
    this.m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: new THREE.Vector3() }, c: { value: this.c }, ry: { value: 0 }, op: { value: 0 }, roof: { value: this.rt.depthTexture } }, vertexShader: `uniform vec3 o,c;uniform float ry;uniform sampler2D roof;varying float k;
void main(){vec3 p=position;float e=step(50.,p.z);p.z-=e*100.;vec2 w=o.xz+mod(p.xz-o.xz+22.,44.)-22.;float y=o.y-8.+mod(p.y-ry-o.y,22.);
vec2 u=(w-c.xz)/${(R * 2).toFixed(1)};float d=texture2D(roof,vec2(u.x+.5,.5-u.y)).r,top=c.y+${UP.toFixed(1)}-d*${(UP + DN).toFixed(1)};k=y>top-.05&&max(abs(u.x),abs(u.y))<.5?1.:0.;
gl_Position=projectionMatrix*viewMatrix*vec4(w.x+e*.035,y+e*.75,w.y,1.);if(k<.5)gl_Position=vec4(2.,2.,2.,1.);}`, fragmentShader: 'uniform float op;varying float k;void main(){if(k<.99)discard;gl_FragColor=vec4(.77,.84,.88,op);\n#include <colorspace_fragment>\n}' })); this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m); this.t = 0; this.y = 0;
  }
  update(dt, cam) { const v = this.m.visible = game.wet > .25 && cam.position.y > -20 && !game.lifts?.in, U = this.m.material.uniforms; if (!v) return; this.t -= dt; this.y = (this.y + dt * 17) % 22; U.o.value.copy(cam.position); U.ry.value = this.y; U.op.value = .42 * game.wet; this.at = cam.position; }
  // 描く直前に、屋根の地図を作りなおす
  map(renderer, scene) {
    const p = this.at; if (!this.m.visible || !p || this.t > 0 && Math.hypot(p.x - this.c.x, p.z - this.c.z) < 1.2 && Math.abs(p.y - this.c.y) < 3) return; this.t = .25; this.c.copy(p); this.cam.position.set(p.x, p.y + UP, p.z); const o = scene.overrideMaterial, b = scene.background, sh = renderer.shadowMap.autoUpdate, off = []; for (const q of scene.children) if (q.visible && (q === this.m || q.isPoints || q.material?.isShaderMaterial || q.material?.transparent)) { off.push(q); q.visible = false; }
    const hu = game.player.hu.root, hv = hu.visible; hu.visible = false; scene.overrideMaterial = this.over; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, this.cam); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = sh; scene.overrideMaterial = o; scene.background = b; hu.visible = hv; for (const q of off) q.visible = true;
  }
}
