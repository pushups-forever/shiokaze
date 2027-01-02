import * as THREE from 'three';
import { SITES, PF, RX, RE, GX } from './sites.js';

// 坂道のところの地面と、地下を通る海の水を、いちばん近い1軒ぶんだけくりぬく
const PIT = { value: new THREE.Vector3(1e6, 0, 0) };
export function nearPit(p) { let m = 1e9; for (const s of Object.values(SITES)) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < m) { m = d; PIT.value.set(s.x, s.z, 0); } } }
export function digPits(W) {
  for (const [m, q] of [[W.mats.terrain, `abs( p.x ) < ${(RX + .1).toFixed(2)} && p.y > ${(PF - .3).toFixed(2)} && p.y < ${RE.toFixed(2)}`], [W.waterMat, `abs( p.x ) < ${(GX + .8).toFixed(2)} && p.y > -24.3 && p.y < ${RE.toFixed(2)}`]]) { const old = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { old?.call(this, s, r); s.uniforms.uPit = PIT; s.vertexShader = 'varying vec2 vPit;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvPit = ( modelMatrix * vec4( transformed, 1. ) ).xz;'); s.fragmentShader = 'uniform vec3 uPit; varying vec2 vPit;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{ vec2 p = vPit - uPit.xy; if ( ${q} ) discard; }`); }; m.customProgramCacheKey = () => 'pit' + q; m.needsUpdate = true; }
}
