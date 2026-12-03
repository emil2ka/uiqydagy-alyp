import * as THREE from 'three'
import { sphere, ell, limb, blend, grad, surfaceNets } from './sdf.js'
import { toon, toonB, mesh, outlineMat, at, ball, INK } from './toon.js'

// Великан лежит на спине вдоль оси X: ступни в -X, макушка в +X.
export const PIVOT = -2.2 // поясница: всё правее поднимается, когда он садится
export const SIT = 0.93
const V = (...a) => new THREE.Vector3(...a)
export const HEAD = { c: V(11.6, 2.15, 0), R: 3.15 }
const N = V(-0.08, 0.8, 0.6).normalize() // куда смотрит лицо
const UP = V(1, 0, 0).addScaledVector(N, -N.x).normalize() // к макушке
const RT = new THREE.Vector3().crossVectors(UP, N).normalize()
export const dirOnHead = (r, u, n = 1) => V().addScaledVector(N, n).addScaledVector(RT, r).addScaledVector(UP, u).normalize()
export const onHead = (r, u, lift = 0, n = 1) => HEAD.c.clone().addScaledVector(dirOnHead(r, u, n), HEAD.R + lift)

const arr = (v) => [v.x, v.y, v.z]
const c = arr(HEAD.c)
const nose = arr(onHead(0, -0.07, -0.12))
const ear = (s) => arr(HEAD.c.clone().addScaledVector(RT, s * (HEAD.R - 0.05)).addScaledVector(N, -0.25))

const sides = [1, -1]
const skin = blend(
  0.28,
  sphere(c, HEAD.R),
  sphere(nose, 0.48),
  sphere(ear(1), 0.62),
  sphere(ear(-1), 0.62),
  limb([9.4, 1.2, 0], [7.2, 0.9, 0], 1.2, 1.2),
)
const hands = sides.map((s) =>
  blend(
    0.22,
    ell([-2.45, 0.38, s * 5.3], [1.12, 0.78, 0.98]),
    limb([-2.9, 0.45, s * 4.85], [-3.85, 0.35, s * 4.72], 0.34, 0.27),
    limb([-3.0, 0.45, s * 5.35], [-4.1, 0.28, s * 5.38], 0.34, 0.26),
    limb([-2.9, 0.4, s * 5.85], [-3.8, 0.22, s * 5.98], 0.31, 0.24),
    limb([-1.9, 0.6, s * 4.55], [-2.55, 0.95, s * 4.15], 0.36, 0.29),
  ),
)
const hoodie = blend(
  0.75,
  ell([2.3, 0.35, 0], [5.4, 2.3, 3.8]),
  ell([4.7, 0.6, 0], [2.9, 2.15, 3.85]),
  ...sides.flatMap((s) => [
    limb([5.7, 0.55, s * 3.1], [1.7, 0.25, s * 5.5], 1.28, 1.02),
    limb([1.7, 0.25, s * 5.5], [-1.35, 0.3, s * 5.32], 1.02, 0.92),
  ]),
)
const pants = blend(
  0.55,
  ell([-3.35, 0.25, 0], [2.65, 1.92, 3.3]),
  ...sides.flatMap((s) => [
    limb([-3.6, 0.3, s * 1.7], [-8.4, 0.35, s * 2.2], 1.55, 1.3),
    limb([-8.4, 0.35, s * 2.2], [-12.5, 0.32, s * 2.38], 1.3, 1.02),
  ]),
)
const shoes = sides.map((s) => blend(0.5, ell([-13.35, 1.05, s * 2.38], [0.95, 1.72, 1.2]), ell([-13.0, 0.25, s * 2.38], [1.35, 0.95, 1.18])))
const soles = sides.map((s) => ell([-14.14, 1.08, s * 2.38], [0.33, 1.76, 1.24]))
const pillow = blend(0.8, ell([13.1, -0.15, 0], [4.2, 1.15, 5.2]), ...sides.map((s) => sphere([15.9, -0.1, s * 3.9], 1.25)))

const HK = V().addScaledVector(UP, 1).addScaledVector(N, -0.42).normalize()
const hairCap = (x, y, z) => {
  const d = Math.hypot(x - c[0], y - c[1], z - c[2]) - (HEAD.R + 0.3)
  const cut = HEAD.R * 0.4 - ((x - c[0]) * HK.x + (y - c[1]) * HK.y + (z - c[2]) * HK.z)
  return Math.max(d, cut * 0.9)
}
const tuft = (r, u, n, rad, lift = 0.1) => sphere(arr(onHead(r, u, lift, n)), rad)
const hair = blend(
  0.35,
  hairCap,
  tuft(0.02, 1, 0.62, 0.78), tuft(0.42, 0.95, 0.55, 0.62), tuft(-0.45, 0.92, 0.55, 0.66),
  tuft(0.85, 0.65, 0.25, 0.72), tuft(-0.85, 0.65, 0.25, 0.72), tuft(0.25, 1, 0.12, 0.85),
  tuft(-0.28, 1, 0.05, 0.9),
)

const parts = [
  { f: skin, up: true, color: '#FFC7A0', box: [[6, -1.2, -4.4], [15.6, 6, 4.4]], s: 0.13 },
  ...hands.map((f, i) => ({ f, up: true, color: '#FFC7A0', box: [[-4.8, -0.9, i ? -6.7 : 3.4], [-1, 1.7, i ? -3.4 : 6.7]], s: 0.11 })),
  { f: hoodie, up: true, name: 'hoodie', color: '#63CF8A', box: [[-3.8, -1.2, -7.2], [8.9, 3.4, 7.2]], s: 0.15 },
  { f: pants, color: '#8574E6', box: [[-14, -1.2, -4.6], [-0.2, 2.8, 4.6]], s: 0.14 },
  ...shoes.map((f, i) => ({ f, color: '#FF7A45', box: [[-15, -0.9, i ? -4 : 0.8], [-11.2, 3.2, i ? -0.8 : 4]], s: 0.12 })),
  ...soles.map((f, i) => ({ f, color: '#FFF6E8', box: [[-14.8, -0.9, i ? -4 : 0.8], [-13.5, 3.2, i ? -0.8 : 4]], s: 0.09, sand: false })),
  { f: hair, up: true, color: '#6B4486', box: [[9.6, -1.2, -4.8], [16.9, 7, 4.8]], s: 0.14, sand: false },
  { f: pillow, color: '#FFF3E4', box: [[8.4, -1.4, -5.8], [17.8, 1.7, 5.8]], s: 0.16, sand: false, stripes: '#FFB3CB' },
]

export const bodyAll = (x, y, z) => {
  let d = 1e9
  for (const p of parts) d = Math.min(d, p.f(x, y, z))
  return d
}
// только то, что остаётся лежать, когда великан садится
export const bodyLow = (x, y, z) => {
  let d = 1e9
  for (const p of parts) if (!p.up) d = Math.min(d, p.f(x, y, z))
  return d
}

// высота поверхности тела под точкой (x, z); null — там вода
export function surfaceY(x, z) {
  let y = 9
  for (let i = 0; i < 260; i++) {
    const d = bodyAll(x, y, z)
    if (d < 0.006) return y
    y -= Math.max(d * 0.7, 0.008)
    if (y < -0.2) return null
  }
  return y
}
export function recolor(geo, color) {
  const g = geo.clone()
  paint(g, { color })
  return g
}

// лежачая часть и часть, которая поднимается вокруг поясницы
export function makeRig(lowers, uppers) {
  const root = new THREE.Group()
  const pivot = new THREE.Group()
  const upper = new THREE.Group()
  pivot.position.x = PIVOT
  upper.position.x = -PIVOT
  pivot.add(upper)
  root.add(...lowers, pivot)
  upper.add(...uppers)
  return { root, upper, pivot, sit: (k) => (pivot.rotation.z = k * SIT) }
}

// лицо: спит, устал или проснулся
export function setFace(upper, eyes) {
  const f = (n) => upper.getObjectByName(n)
  f('closed').visible = eyes === 'closed'
  f('open').visible = eyes !== 'closed'
  f('open').scale.set(1, 1, 1)
  for (const e of f('open').children) e.scale.y = eyes === 'tired' ? 0.48 : 1
  f('mouthO').visible = eyes === 'closed'
  f('smile').visible = eyes === 'open'
  f('frown').visible = eyes === 'tired'
}

export const normalAt = (x, y, z) => grad(bodyAll, x, y, z)

const sand = new THREE.Color('#FFE2A1')
function paint(geo, p) {
  const pos = geo.attributes.position
  const col = new Float32Array(pos.count * 3)
  const base = new THREE.Color(p.color)
  const alt = p.stripes ? new THREE.Color(p.stripes) : null
  const t = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    t.copy(base)
    if (alt && Math.sin(pos.getZ(i) * 3.1) > 0.72) t.copy(alt)
    if (p.sand !== false && y < 0.3) t.lerp(sand, Math.min(1, (0.3 - y) / 0.08))
    t.toArray(col, i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
}

export function buildGiant() {
  const lower = new THREE.Group()
  const upper = new THREE.Group()
  const mat = toonB({ vertexColors: true })
  for (const p of parts) {
    const geo = surfaceNets(p.f, p.box[0], p.box[1], p.s)
    paint(geo, p)
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = m.receiveShadow = true
    if (p.name) m.name = p.name
    m.add(new THREE.Mesh(geo, outlineMat(0.075, true)))
    ;(p.up ? upper : lower).add(m)
  }

  const ink = new THREE.MeshBasicMaterial({ color: INK })
  const stroke = (parent, pts, r, material = ink) => {
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8), material))
    for (const e of [pts[0], pts.at(-1)]) at(new THREE.Mesh(ball(r, 8, 6), material), e.x, e.y, e.z, parent)
  }
  const named = (name) => {
    const g = new THREE.Group()
    g.name = name
    upper.add(g)
    return g
  }
  const facing = (m, r, u, lift) => {
    const d = dirOnHead(r, u)
    m.position.copy(HEAD.c).addScaledVector(d, HEAD.R + lift)
    m.lookAt(m.position.clone().add(d))
    return m
  }
  const closed = named('closed'), open = named('open'), smile = named('smile'), frown = named('frown')
  const hairInk = toon('#6B4486')
  const white = new THREE.MeshBasicMaterial({ color: '#ffffff' })
  for (const s of sides) {
    // спящие глаза дугой вниз и ресницы
    const eye = (u, lift = 0.05) => onHead(s * 0.36 + u * 0.17, 0.2 - 0.1 * (1 - u * u), lift)
    stroke(closed, [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => eye(u)), 0.095)
    for (const u of [-0.55, 0.05, 0.65]) stroke(closed, [eye(u), onHead(s * 0.36 + u * 0.23, 0.01 - 0.05 * (1 - u * u), 0.06)], 0.045)
    stroke(upper, [-1, -0.5, 0, 0.5, 1].map((u) => onHead(s * 0.38 + u * 0.15, 0.46 + 0.05 * (1 - u * u), 0.04)), 0.075, hairInk)

    // открытый глаз
    const e = facing(new THREE.Group(), s * 0.36, 0.16, -0.02)
    const rim = new THREE.Mesh(ball(0.55, 24, 18), ink)
    rim.scale.set(1.12, 1.2, 0.24)
    const ball1 = at(new THREE.Mesh(ball(0.55, 24, 18), white), 0, 0, 0.05)
    ball1.scale.set(0.99, 1.07, 0.28)
    const iris = at(new THREE.Mesh(ball(0.3, 18, 14), ink), 0, -0.04, 0.18)
    iris.scale.z = 0.3
    const glint = at(new THREE.Mesh(ball(0.1, 10, 8), white), 0.1, 0.1, 0.27)
    const glint2 = at(new THREE.Mesh(ball(0.045, 8, 6), white), -0.08, -0.14, 0.27)
    e.add(rim, ball1, iris, glint, glint2)
    open.add(e)

    const cheek = facing(new THREE.Mesh(ball(0.46, 20, 14), new THREE.MeshBasicMaterial({ color: '#FF8FA8' })), s * 0.63, -0.15, -0.02)
    cheek.scale.set(1, 0.66, 0.14)
    upper.add(cheek)
  }
  const mouth = facing(new THREE.Mesh(ball(0.32, 20, 14), new THREE.MeshBasicMaterial({ color: '#7A2E52' })), 0, -0.4, -0.03)
  mouth.name = 'mouthO'
  upper.add(mouth)
  stroke(smile, [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => onHead(u * 0.34, -0.34 - 0.14 * (1 - u * u), 0.07)), 0.11)
  stroke(frown, [-1, -0.5, 0, 0.5, 1].map((u) => onHead(u * 0.24, -0.48 + 0.08 * (1 - u * u), 0.07)), 0.09)

  // ворот и шнурки худи
  const collar = mesh(new THREE.TorusGeometry(1.42, 0.3, 12, 40), '#3FAE73', { ol: 0.05 })
  collar.rotation.y = Math.PI / 2
  collar.name = 'collar'
  at(collar, 7.55, 0.95, 0, upper)
  for (const s of sides) {
    const pts = [[7.35, 0.45], [6.75, 0.62], [6.1, 0.78], [5.55, 0.9]].map(([x, z]) => V(x, surfaceY(x, z * s) + 0.12, z * s))
    stroke(upper, pts, 0.085, toonB({ color: '#FFF8EE' }))
    at(mesh(ball(0.2), '#FFF8EE'), pts.at(-1).x - 0.1, pts.at(-1).y, pts.at(-1).z, upper)
  }
  // шнурки кроссовок
  for (const s of sides)
    for (const y of [1.0, 1.55, 2.1]) {
      const pts = [-0.55, 0, 0.55].map((z) => V(-12.55 + (y - 1) * -0.22 + (z ? -0.12 : 0.1), y + 0.15, s * 2.38 + z))
      stroke(lower, pts, 0.085, toon('#FFF8EE'))
    }

  setFace(upper, 'closed')
  return { lower, upper, mouth }
}
