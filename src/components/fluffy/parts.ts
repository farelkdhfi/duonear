// The visible parts of a character and the floor. Everything is drawn with
// small shaders, so there are no textures or models to download.
import * as THREE from 'three'
import type { Palette } from './coats'
import { dirFrom, FLOOR, gauss, rng } from './math'

/** Values that all materials of one character read. */
export interface Shared {
  time: { value: number }
  blush: { value: number }
  sway: { value: THREE.Vector3 }
  blocks: Blocks
  partnerOnly: Blocks
}

/** The colours of a fur, and the ones that are on their way. */
export interface Dye {
  now: { value: THREE.Color[] }
  next: { value: THREE.Color[] }
  /** How far the new colours have come, from 0 at the floor to 1 past the top. */
  wave: { value: number }
}
export const furColors = ({ root, base, tip, rim, blush }: Palette) => [root, base, tip, rim, blush].map((color) => new THREE.Color(color))
export const makeDye = (palette: Palette): Dye => ({ now: { value: furColors(palette) }, next: { value: furColors(palette) }, wave: { value: 0 } })

/* ---------- light shared by all shaders ---------- */
export const LIGHT = /* glsl */ `
  const vec3 KEY = vec3(-0.50, 0.68, 0.54);
  const vec3 BACK = vec3(0.62, 0.52, -0.59);
  // open is 1 in the light and 0 where something blocks it. Shade is a deeper
  // tone of the same colour and never grey or black, which keeps it friendly.
  vec3 lit(vec3 base, vec3 n, vec3 v, float open, vec3 rim) {
    vec3 shade = pow(base, vec3(2.0)) * 0.50;
    float key = smoothstep(-0.38, 0.92, dot(n, KEY)) * open;
    float sky = 0.5 + 0.5 * n.y;
    vec3 col = mix(shade * (0.80 + 0.30 * sky), base * vec3(1.17, 1.12, 1.06), key);
    col += base * 0.07 * smoothstep(0.0, -0.9, n.y);
    float edge = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
    return col * mix(0.80, 1.0, open) + rim * edge * (0.25 + 2.6 * max(0.0, dot(n, BACK)));
  }
`
// Soft shadows from a few spheres that stand in for the hands, bow and partner.
const OCCLUSION = /* glsl */ `
  uniform vec4 uBlock[4];
  float openness(vec3 p, vec3 n) {
    const vec3 KEY_DIR = vec3(-0.50, 0.68, 0.54);
    float open = 1.0;
    for (int i = 0; i < 4; i++) {
      float radius = uBlock[i].w;
      if (radius <= 0.0) continue;
      vec3 to = uBlock[i].xyz - p;
      float along = dot(to, KEY_DIR), dist = length(to);
      float miss = sqrt(max(0.0, dist * dist - along * along)) - radius;
      open *= mix(1.0, smoothstep(-0.55 * radius, 0.45 * radius + 0.12, miss), 0.88 * smoothstep(0.0, 0.25, along));
      open *= 1.0 - 0.62 * clamp(dot(n, to / dist) + 0.15, 0.0, 1.0) * min(1.0, radius * radius / (dist * dist));
    }
    return open * mix(0.30, 1.0, smoothstep(0.0, 0.75, abs(p.y - (FLOOR_Y))));
  }
`.replace('FLOOR_Y', FLOOR.toFixed(2))
export type Blocks = { value: THREE.Vector4[] }
export const noBlocks = (): Blocks => ({ value: [0, 1, 2, 3].map(() => new THREE.Vector4()) })

/* ---------- fur ---------- */
const SEGMENTS = 3
function strandGeometry() {
  const pos: number[] = [], idx: number[] = []
  for (let i = 0; i <= SEGMENTS; i++) pos.push(-1, i / SEGMENTS, 0, 1, i / SEGMENTS, 0)
  for (let i = 0; i < SEGMENTS; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  return g
}

const FUR_VERTEX = /* glsl */ `
  attribute vec3 aRoot; attribute vec3 aPos; attribute vec3 aGrow; attribute vec4 aRnd;
  uniform float uTime, uWidth, uDroop; uniform vec3 uSway;
  uniform float uCheeks; varying float vOpen;
  ${OCCLUSION}
  uniform float uWave; varying float vNew, vCrest;
  varying float vT, vShade, vBlush; varying vec3 vN, vV, vTan;
  void main() {
    float t = position.y, len = aRnd.x;
    vec3 n = normalize(mat3(modelMatrix) * aRoot);
    vec3 grow = normalize(mat3(modelMatrix) * aGrow);
    vec3 root = (modelMatrix * vec4(aPos, 1.0)).xyz;
    // New colours rise from the floor, and the fur stands up where they pass.
    // The height counts both ways, because the reflection is a mirrored world.
    float height = abs(root.y - (FLOOR_Y)) + aRnd.z * 0.22, front = uWave * 3.6 - 0.4;
    vNew = smoothstep(height, height + 0.3, front);
    vCrest = exp(-pow((front - height - 0.15) / 0.26, 2.0)) * step(0.001, uWave);
    len *= 1.0 + 0.7 * vCrest;
    vec3 wind = 0.05 * vec3(sin(uTime * 1.3 + aRnd.z * 6.28 + root.y * 3.0), 0.0, cos(uTime * 1.1 + aRnd.z * 6.28));
    vec3 bend = vec3(0.0, -uDroop, 0.0) + wind + uSway;
    // Bending never pushes a strand deep into the body.
    bend -= n * min(dot(bend, n) + 0.25, 0.0);
    vec3 p = root + len * (grow * t + bend * t * t);
    vec3 tangent = normalize(grow + 2.0 * bend * t);
    vec3 view = normalize(cameraPosition - p);
    vec3 side = normalize(cross(tangent, view));
    p += side * position.x * uWidth * aRnd.w * pow(1.0 - t, 0.8);
    vec3 cheek = normalize(vec3(sign(aRoot.x) * 0.60, -0.17, 0.78));
    vBlush = uCheeks * smoothstep(0.29, 0.02, acos(clamp(dot(aRoot, cheek), -1.0, 1.0)));
    vOpen = openness(root, n);
    vT = t; vShade = aRnd.y; vN = normalize(n + grow * 0.35); vV = view; vTan = tangent;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`.replace('FLOOR_Y', FLOOR.toFixed(2))
const FUR_FRAGMENT = /* glsl */ `
  uniform vec3 uNow[5], uNext[5];
  varying float vOpen, vT, vShade, vBlush, vNew, vCrest; varying vec3 vN, vV, vTan;
  ${LIGHT}
  void main() {
    vec3 n = normalize(vN), v = normalize(vV);
    vec3 low = mix(uNow[0], uNext[0], vNew), base = mix(uNow[1], uNext[1], vNew), tip = mix(uNow[2], uNext[2], vNew);
    vec3 rim = mix(uNow[3], uNext[3], vNew), blush = mix(uNow[4], uNext[4], vNew);
    vec3 col = mix(low, base, smoothstep(0.0, 0.4, vT));
    col = mix(col, tip, smoothstep(0.45, 1.0, vT) * 0.85) * vShade;
    col = mix(col, blush, min(0.60, vBlush * 0.40));
    vec3 h = normalize(KEY + v);
    float along = dot(normalize(vTan), h);
    float shine = pow(max(0.0, sqrt(max(0.0, 1.0 - along * along))), 26.0) * vT * max(0.0, dot(n, KEY) + 0.25);
    // Light reaches the tips before the roots.
    float open = vOpen * mix(0.55, 1.0, smoothstep(0.0, 0.7, vT));
    gl_FragColor = vec4(lit(col, n, v, open, rim * vT) + tip * (shine * 0.10 * vOpen + vCrest * vT * 0.22), 1.0);
    #include <colorspace_fragment>
  }
`

export interface FurOptions {
  dye: Dye
  shared: Shared
  count: number
  radius: number
  length: number
  width: number
  /** Direction the hair is combed in, for a direction on the ball. */
  comb: (dir: THREE.Vector3) => THREE.Vector3
  combAmount?: number
  /** 0 keeps a spot bare, 1 gives it full length. */
  mask?: (dir: THREE.Vector3) => number
  shape?: (dir: THREE.Vector3, out: THREE.Vector3) => THREE.Vector3
  spread?: number
  droop?: number
  thicken?: number
  seed?: number
  hideBack?: boolean
  blocks?: Blocks
  cheeks?: { value: number }
}
export type Fur = THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>

/** Builds one patch of fur. It yields often, so the page stays responsive. */
export function* makeFur(opts: FurOptions): Generator<void, { group: THREE.Group; fur: Fur; skin: Skin }> {
  const r = rng(opts.seed ?? 1)
  const { count, radius } = opts
  const shape = opts.shape ?? ((d: THREE.Vector3, out: THREE.Vector3) => out.copy(d).multiplyScalar(radius))
  const root = new Float32Array(count * 3), pos = new Float32Array(count * 3), at = new THREE.Vector3(), grow = new Float32Array(count * 3), rnd = new Float32Array(count * 4)
  const c = new THREE.Vector3(), d = new THREE.Vector3(), g = new THREE.Vector3()
  const perTuft = 14
  let i = 0, guard = 0
  let shadeTuft = 1
  const wander = new THREE.Vector3()
  while (i < count && guard++ < count * 9) {
    if (guard % 5000 === 0) yield
    if (guard % perTuft === 1) {
      c.set(gauss(r), gauss(r), gauss(r)).normalize()
      shadeTuft = 0.94 + 0.10 * r()
      wander.set(gauss(r), gauss(r), gauss(r)).multiplyScalar(0.12)
    }
    const spread = opts.spread ?? 0.055
    d.copy(c).add(g.set(gauss(r), gauss(r), gauss(r)).multiplyScalar(spread)).normalize()
    if (opts.hideBack && (d.z < -0.82 || (d.z < -0.35 && r() < 0.6))) continue // Never faces the camera.
    const m = opts.mask ? opts.mask(d) : 1
    if (m <= 0.07) continue
    // Tips of one tuft lean towards its centre, which makes soft clumps.
    g.copy(c).sub(d).multiplyScalar(0.9)
    g.addScaledVector(opts.comb(d), opts.combAmount ?? 1.1).add(wander).addScaledVector(d, 0.85)
    g.x += gauss(r) * 0.2; g.y += gauss(r) * 0.2; g.z += gauss(r) * 0.2
    g.normalize()
    d.toArray(root, i * 3); shape(d, at).toArray(pos, i * 3); g.toArray(grow, i * 3)
    rnd[i * 4] = opts.length * m * (0.65 + 0.5 * r())
    rnd[i * 4 + 1] = shadeTuft * (0.96 + 0.08 * r())
    rnd[i * 4 + 2] = r()
    rnd[i * 4 + 3] = 0.7 + 0.6 * r()
    i++
  }
  const geo = strandGeometry()
  geo.setAttribute('aRoot', new THREE.InstancedBufferAttribute(root, 3))
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3))
  geo.setAttribute('aGrow', new THREE.InstancedBufferAttribute(grow, 3))
  geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 4))
  geo.instanceCount = i
  const mat = new THREE.ShaderMaterial({
    vertexShader: FUR_VERTEX, fragmentShader: FUR_FRAGMENT, side: THREE.DoubleSide,
    uniforms: {
      uBlock: opts.blocks ?? opts.shared.partnerOnly, uTime: opts.shared.time, uSway: opts.shared.sway, uWidth: { value: opts.width * (opts.thicken ?? 1) },
      uDroop: { value: opts.droop ?? 0.25 },
      uNow: opts.dye.now, uNext: opts.dye.next, uWave: opts.dye.wave, uCheeks: opts.cheeks ?? { value: 0 },
    },
  })
  const mesh: Fur = new THREE.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.userData.full = i
  yield
  const skinGeo = new THREE.SphereGeometry(1, 48, 32), sp = skinGeo.getAttribute('position')
  for (let k = 0; k < sp.count; k++) { shape(d.fromBufferAttribute(sp, k).normalize(), at); sp.setXYZ(k, at.x * 0.99, at.y * 0.99, at.z * 0.99) }
  const skin = new THREE.Mesh(skinGeo, skinMaterial(skinColor(opts.dye.now.value), opts.dye.now.value[3], opts.blocks ?? opts.shared.partnerOnly))
  const group = new THREE.Group()
  group.add(skin, mesh)
  return { group, fur: mesh, skin }
}

const PLAIN_VERTEX = /* glsl */ `
  varying vec3 vN, vV, vP; varying vec2 vUv; varying float vOpen;
  ${OCCLUSION}
  void main() {
    vP = position; vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vOpen = openness(w.xyz, vN);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`
// Draws a face part slightly nearer than it is, so stray hairs do not cross it.
const nearer = (by: number) => PLAIN_VERTEX.replace('* w;', `* w;
    vec4 near = projectionMatrix * viewMatrix * (w + vec4(vV * ${by.toFixed(3)}, 0.0)); gl_Position.z = near.z / near.w * gl_Position.w;`)
export type Skin = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
/** The skin under the fur, from the root and base colours. */
export const skinColor = ([root, base]: THREE.Color[]) => root.clone().lerp(base, 0.82)
function skinMaterial(color: THREE.ColorRepresentation, rim: THREE.ColorRepresentation, blocks: Blocks = noBlocks()) {
  return new THREE.ShaderMaterial({
    vertexShader: PLAIN_VERTEX,
    uniforms: { uBlock: blocks, uColor: { value: new THREE.Color(color) }, uRim: { value: new THREE.Color(rim) } },
    fragmentShader: /* glsl */ `
      uniform vec3 uColor, uRim; varying vec3 vN, vV, vP; varying vec2 vUv; varying float vOpen;
      ${LIGHT}
      void main() { gl_FragColor = vec4(lit(uColor, normalize(vN), normalize(vV), vOpen * 0.8, uRim * 0.3), 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

/* ---------- eyes: one sphere, everything drawn in the shader ---------- */
export const lidColor = ([, base, tip]: THREE.Color[]) => base.clone().lerp(tip, 0.3)
export function makeEye(colors: Palette, radius: number, blocks: Blocks) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: nearer(0.085),
    uniforms: {
      uBlock: blocks, uLook: { value: new THREE.Vector3(0, 0, 1) }, uLid: { value: 0 }, uSmile: { value: 0 }, uIris: { value: 1 },
      uR: { value: radius }, uSkin: { value: lidColor(furColors(colors)) }, uLidLine: { value: new THREE.Color(colors.line) },
    },
    fragmentShader: /* glsl */ `
      uniform vec3 uLook, uSkin, uLidLine; uniform float uLid, uSmile, uR, uIris;
      varying vec3 vN, vV, vP; varying vec2 vUv; varying float vOpen;
      ${LIGHT}
      void main() {
        vec3 p = normalize(vP), n = normalize(vN), v = normalize(vV);
        float a = acos(clamp(dot(p, normalize(uLook)), -1.0, 1.0)) / uIris;
        float aa = fwidth(a) + 0.004;
        vec3 q = p - uLook * dot(p, uLook);
        float ang = atan(q.y, q.x);
        vec3 white = vec3(0.93, 0.92, 0.93) * (0.80 + 0.22 * clamp(dot(n, KEY) + 0.35, 0.0, 1.0));
        // The brow and the fur above keep the top of the eyeball in shade.
        white *= mix(vec3(0.74, 0.70, 0.78), vec3(1.0), smoothstep(0.85, 0.15, p.y));
        // Dark and glossy with a warm glow at the bottom, like a plush toy.
        float down = clamp(0.5 - q.y / 1.5, 0.0, 1.0);
        vec3 iris = mix(vec3(0.016, 0.007, 0.009), vec3(0.20, 0.075, 0.055), pow(down, 2.2));
        vec3 col = mix(iris, white, smoothstep(1.10 - aa, 1.10 + aa, a));
        col = mix(vec3(0.008, 0.004, 0.006), col, smoothstep(0.45, 0.80, a));
        // Highlights stay with the light, not with the pupil.
        vec3 h1 = normalize(uLook + vec3(0.36, 0.44, 0.0)), h2 = normalize(uLook + vec3(-0.40, -0.40, 0.0)), h3 = normalize(uLook + vec3(0.52, -0.08, 0.0));
        col += vec3(1.0) * smoothstep(0.29, 0.255, acos(clamp(dot(p, h1), -1.0, 1.0)));
        col += vec3(0.75) * smoothstep(0.14, 0.11, acos(clamp(dot(p, h2), -1.0, 1.0)));
        col += vec3(0.6) * smoothstep(0.075, 0.05, acos(clamp(dot(p, h3), -1.0, 1.0)));
        // Lids: blink closes from above, a smile pushes up from below.
        // Both lids meet on one line: a "u" when asleep, an arch when laughing.
        float x2 = p.x * p.x;
        float shut = smoothstep(0.6, 1.0, uLid);
        float meet = mix(-0.32 + 0.85 * x2, 0.30 - 0.60 * x2, smoothstep(0.1, 0.8, uSmile));
        float top = mix(1.30 - 0.95 * x2, meet, uLid);
        float low = mix(mix(-1.30, -0.62, uSmile) - 0.25 * uSmile * x2, meet - 0.002, shut);
        float dTop = p.y - top, dLow = low - p.y, d = max(dTop, dLow), w = fwidth(p.y) + 0.004;
        vec3 deep = uSkin * vec3(0.90, 0.84, 0.90);
        float streak = sin(p.x * 70.0 + sin(p.y * 9.0) * 3.0) * 0.5 + sin(p.x * 131.0 + p.y * 17.0) * 0.5;
        vec3 lid = lit(mix(deep, uSkin, smoothstep(0.0, 0.35, d)) * (0.98 + 0.07 * streak), normalize(n + vec3(0.0, 0.25, 0.0)), v, vOpen * 0.85, vec3(0.0));
        // A lid casts a little shade on the eye below it.
        col *= mix(1.0, 0.72, smoothstep(-0.30, 0.0, dTop) * smoothstep(0.02, 0.2, uLid));
        col = mix(col, lid, smoothstep(-w, w, d));
        float thick = mix(0.045, 0.085, shut);
        float line = smoothstep(thick + 0.035, thick, abs(dTop)) * smoothstep(0.02, 0.12, uLid) * step(dLow, 0.06);
        col = mix(col, uLidLine, max(line, smoothstep(0.03, 0.0, abs(dLow)) * uSmile * 0.35));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  })
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat)
}

/* A flat patch wrapped onto the ball, used for the mouth. */
function wrappedPatch(yaw: number, pitch: number, w: number, h: number, radius: number) {
  const g = new THREE.PlaneGeometry(2, 2, 24, 16), p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) dirFrom(yaw + p.getX(i) * w, pitch + p.getY(i) * h).multiplyScalar(radius).toArray(p.array, i * 3)
  return g
}
export function makeMouth() {
  const mat = new THREE.ShaderMaterial({
    vertexShader: nearer(0.09), transparent: true, side: THREE.DoubleSide,
    uniforms: {
      uBlock: noBlocks(), uSmile: { value: 0.8 }, uOpen: { value: 0.2 }, uWidth: { value: 0.7 }, uRound: { value: 0 },
      uCat: { value: 0 }, uSkew: { value: 0 }, uTongue: { value: 0 },
    },
    fragmentShader: /* glsl */ `
      uniform float uSmile, uOpen, uWidth, uRound, uCat, uSkew, uTongue;
      varying vec2 vUv; varying vec3 vN, vV, vP;
      void main() {
        vec2 q = (vUv - 0.5) * 2.0;
        q.y -= 0.25;
        float x = q.x / uWidth, s = clamp(1.0 - x * x, 0.0, 1.0), body = pow(s, mix(0.75, 0.5, uRound));
        // One curved line, opened downwards for a smile or both ways for an "o".
        float line = uSmile * 0.42 * (x * x - 0.5) + uSkew * 0.22 * x - uCat * (0.26 * abs(sin(3.1416 * x)) - 0.12);
        float upper = line + 0.035 + uOpen * mix(0.02, 0.42, uRound) * body;
        float lower = line - (0.075 + uOpen * mix(0.95, 0.62, uRound)) * body;
        float d = max(q.y - upper, lower - q.y), w = fwidth(q.y) * 1.2 + 0.004;
        float inside = smoothstep(w, -w, d) * smoothstep(1.0, 0.97, abs(x));
        vec3 lip = vec3(0.34, 0.045, 0.09);
        vec3 col = mix(vec3(0.38, 0.055, 0.085), vec3(0.52, 0.09, 0.12), smoothstep(0.3, -0.7, q.y));
        float floorY = line - uOpen * mix(0.95, 0.62, uRound);
        float tongue = length((q - vec2(0.0, floorY)) / vec2(0.62 * uWidth, 0.42 * uOpen + 0.02));
        col = mix(vec3(1.0, 0.42, 0.47) * (0.85 + 0.3 * smoothstep(1.0, 0.2, tongue)), col, smoothstep(0.92, 1.0, tongue));
        col = mix(col, lip, smoothstep(-0.085, -0.01, d));
        // A small tongue that sticks out.
        vec2 t = (q - vec2(0.10, lower - 0.02 - 0.17 * uTongue)) / vec2(0.21, 0.25);
        float out1 = smoothstep(1.04, 0.96, length(t)) * step(0.02, uTongue) * step(q.y, lower + 0.05);
        vec3 pink = mix(vec3(1.0, 0.36, 0.43), vec3(0.80, 0.22, 0.30), smoothstep(0.10, 0.0, abs(t.x)) * 0.6 * smoothstep(-0.5, 0.6, t.y));
        col = mix(col, pink, out1);
        inside = max(inside, out1);
        if (inside < 0.02) discard;
        gl_FragColor = vec4(col, inside);
        #include <colorspace_fragment>
      }`,
  })
  const m = new THREE.Mesh(wrappedPatch(0, -0.165, 0.15, 0.15, 1.085), mat)
  m.renderOrder = 2
  return m
}

export function makeBrow(side: number, color: string) {
  const pts: THREE.Vector3[] = [], middle = dirFrom(side * BROW.yaw, BROW.pitch).multiplyScalar(BROW.radius)
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 - 0.5
    pts.push(dirFrom(side * (BROW.yaw + t * 0.15), BROW.pitch + 0.03 * (1 - 4 * t * t) - t * 0.02).multiplyScalar(BROW.radius).sub(middle))
  }
  const curve = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curve, 16, 0.0165, 6), p = g.getAttribute('position')
  for (let i = 0; i <= 16; i++) { // Taper both ends.
    const c = curve.getPointAt(i / 16), k = 0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, 0.1 + i / 18))
    for (let j = 0; j <= 6; j++) { const n = i * 7 + j; p.setXYZ(n, c.x + (p.getX(n) - c.x) * k, c.y + (p.getY(n) - c.y) * k, c.z + (p.getZ(n) - c.z) * k) }
  }
  return new THREE.Mesh(g, skinMaterial(color, '#000000'))
}
export const BROW = { yaw: 0.37, pitch: 0.31, radius: 1.125 }

export function makePhone() {
  const g = new THREE.Group()
  const s = new THREE.Shape(), w = 0.135, h = 0.185, r = 0.038
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h)
  s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h)
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 10 }), skinMaterial('#f6f4f8', '#55505e'))
  g.add(body)
  for (const y of [0.115, 0.045]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.016, 24), skinMaterial('#b9b7c0', '#444444'))
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 24), skinMaterial('#0b0b10', '#333344'))
    for (const m of [ring, lens]) { m.rotation.x = Math.PI / 2; m.position.set(-0.08, y, 0.036); g.add(m) }
  }
  return g
}

/* ---------- floor: glow, contact shadow and reflection ---------- */
export function makeGlow(color: string) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: PLAIN_VERTEX, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uBlock: noBlocks(), uColor: { value: new THREE.Color(color) }, uLift: { value: 0 } },
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uLift; varying vec2 vUv; varying vec3 vN, vV, vP;
      void main() {
        vec2 q = (vUv - 0.5) * 2.0;
        float glow = pow(max(0.0, 1.0 - length(q)), 1.8);
        float shadow = smoothstep(0.40 + uLift * 0.2, 0.05, length(q * vec2(1.0, 1.5))) * (0.95 - 0.6 * min(1.0, uLift * 1.6));
        float noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        gl_FragColor = vec4(max(vec3(0.0), uColor * glow * (1.0 - shadow) + noise / 255.0 * step(0.004, glow)), shadow * 0.85);
      }`,
  })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.6), mat)
  m.rotation.x = -Math.PI / 2
  m.position.y = FLOOR
  m.renderOrder = -1
  return m
}
export function makeReflection() {
  const target = new THREE.WebGLRenderTarget(8, 8, { samples: 2 })
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uMap: { value: target.texture }, uFloor: { value: 0 }, uPx: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uFloor; uniform vec2 uPx; varying vec2 vUv;
      void main() {
        float depth = max(0.0, uFloor - vUv.y);
        vec4 sum = vec4(0.0); float w = 0.0, r = 1.0 + depth * 26.0;
        for (int x = -3; x <= 3; x++) for (int y = -2; y <= 2; y++) {
          float g = exp(-float(x * x + y * y) * 0.16);
          sum += texture2D(uMap, vUv + vec2(float(x), float(y)) * uPx * r) * g; w += g;
        }
        sum /= w;
        float fade = 0.40 * exp(-depth * 13.0) * smoothstep(0.0, 0.1, vUv.y) * smoothstep(-0.01, 0.02, depth);
        gl_FragColor = vec4(sum.rgb / max(sum.a, 0.001), sum.a * fade);
        #include <colorspace_fragment>
      }`,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)
  quad.frustumCulled = false
  quad.renderOrder = -2
  return { target, quad, mat }
}
