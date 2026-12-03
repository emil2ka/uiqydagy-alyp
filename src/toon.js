import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const INK = '#2E2346'

// мультяшный свет: 4 ступени вместо плавного перехода
export const GRAD = new THREE.DataTexture(new Uint8Array([112, 172, 228, 255]), 4, 1, THREE.RedFormat)
GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter
GRAD.generateMipmaps = false
GRAD.needsUpdate = true

// вдох великана: общий для кожи, одежды, дорог и всего, что стоит на груди
export const uBreath = { value: 0 }
export const breatheW = (x, z) => Math.exp(-(((x - 3) / 4.2) ** 2 + (z / 3.8) ** 2))
const BREATH = '\nfloat bx = (transformed.x - 3.0) / 4.2; float bz = transformed.z / 3.8;\ntransformed.y += uBreath * exp(-(bx * bx + bz * bz)) * smoothstep(-0.2, 0.7, transformed.y);'

function patch(m, { line = 0, breathe = false }) {
  m.onBeforeCompile = (s) => {
    let code = '#include <begin_vertex>'
    if (line) code += '\ntransformed += normalize(normal) * ' + line.toFixed(4) + ';'
    if (breathe) {
      s.uniforms.uBreath = uBreath
      code += BREATH
      s.vertexShader = 'uniform float uBreath;\n' + s.vertexShader
    }
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', code)
  }
  m.customProgramCacheKey = () => 'p' + line.toFixed(4) + (breathe ? 'b' : '')
  return m
}

const mats = new Map()
export function toon(color, extra) {
  const key = color + (extra ? JSON.stringify(extra) : '')
  if (!mats.has(key)) mats.set(key, new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra }))
  return mats.get(key)
}
export const toonB = (opts) => patch(new THREE.MeshToonMaterial({ gradientMap: GRAD, ...opts }), { breathe: true })
export const basicB = (opts) => patch(new THREE.MeshBasicMaterial(opts), { breathe: true })

const lines = new Map()
export function outlineMat(w = 0.04, breathe = false) {
  const k = w.toFixed(4) + breathe
  if (!lines.has(k)) {
    const m = patch(new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), { line: w, breathe })
    m.userData.line = w
    lines.set(k, m)
  }
  return lines.get(k)
}

// меш с контуром: контур — дочерний меш с той же геометрией, раздутой по нормалям
export function mesh(geo, color, { ol = 0.04, cast = true, receive = true, mat, breathe = false } = {}) {
  const m = new THREE.Mesh(geo, mat || toon(color))
  m.castShadow = cast
  m.receiveShadow = receive
  if (ol > 0) m.add(new THREE.Mesh(geo, outlineMat(ol, breathe)))
  return m
}

export function at(m, x, y, z, parent) {
  m.position.set(x, y, z)
  if (parent) parent.add(m)
  return m
}

export const rbox = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001))
export const ball = (r, a = 18, b = 14) => new THREE.SphereGeometry(r, a, b)
export const cyl = (rt, rb, h, n = 18) => new THREE.CylinderGeometry(rt, rb, h, n)
export const cone = (r, h, n = 18) => new THREE.ConeGeometry(r, h, n)

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const lerp = (a, b, k) => a + (b - a) * k
export const ss = (k) => k * k * (3 - 2 * k)

const Qf = new THREE.Quaternion(), Pf = new THREE.Vector3()
// персонаж на склоне поворачивается лицом к камере, как бы ни лежал великан
export function faceCamera(obj, camera) {
  obj.parent.updateWorldMatrix(true, false)
  Pf.setFromMatrixPosition(obj.matrixWorld)
  Pf.subVectors(camera.position, Pf).applyQuaternion(obj.parent.getWorldQuaternion(Qf).invert())
  obj.rotation.order = 'YXZ'
  obj.rotation.set(-0.55 * Math.atan2(Pf.y, Math.hypot(Pf.x, Pf.z)), Math.atan2(Pf.x, Pf.z), 0)
}

export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
