import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { surfaceY, normalAt, bodyAll, HEAD, dirOnHead, PIVOT } from './giant.js'
import { mergeStatic } from './merge.js'
import { toon, toonB, mesh, at, ball, cyl, cone, rbox, rng, breatheW, uBreath, INK } from './toon.js'

export const YAW = 0.43 // поворот великана на экране; постройки с фасадом доворачиваются обратно
const Y = new THREE.Vector3(0, 1, 0)
const V = (...a) => new THREE.Vector3(...a)

// островки в море: три маяка «тән, жан, қоғам»
export const BEACONS = [
  { x: -6.2, z: 8.3, color: '#FF5C93', name: 'тән' },
  { x: 1.4, z: -9.4, color: '#FFC93C', name: 'жан' },
  { x: -15.6, z: -5.6, color: '#5AA9FF', name: 'қоғам' },
]
export const ISLETS = BEACONS.map((b) => ({ x: b.x, z: b.z, r: 1.25 }))

const black = new THREE.MeshBasicMaterial({ color: INK })
const white = new THREE.MeshBasicMaterial({ color: '#ffffff' })
const pink = new THREE.MeshBasicMaterial({ color: '#FF9DB4' })

function face(parent, r, y, z, spread = 0.34) {
  for (const s of [-1, 1]) {
    const e = at(new THREE.Mesh(ball(r * 0.17, 10, 8), black), s * r * spread, y, z, parent)
    at(new THREE.Mesh(ball(r * 0.062, 6, 5), white), e.position.x + r * 0.06, y + r * 0.07, z + r * 0.13, parent)
    const c = at(new THREE.Mesh(ball(r * 0.13, 8, 6), pink), s * r * (spread + 0.27), y - r * 0.22, z - r * 0.04, parent)
    c.scale.set(1, 0.6, 0.35)
  }
  const smile = at(new THREE.Mesh(new THREE.TorusGeometry(r * 0.13, r * 0.04, 6, 14, Math.PI), black), 0, y - r * 0.2, z + r * 0.02, parent)
  smile.rotation.z = Math.PI
}

export function buildCity() {
  const R = rng(7)
  const riders = [] // всё живое, что поднимается вместе с грудью
  const ticks = []
  const group = () => new THREE.Group()
  const st = { low: group(), up: group(), lungs: group() } // неподвижное — потом склеивается
  const dyn = { low: group(), up: group(), sea: group() } // то, что шевелится
  const refs = { beacons: [], microbes: [], lighthouses: [] }
  const partOf = (x) => (x > PIVOT ? 'up' : 'low')

  function place(obj, x, z, { tilt = 0.55, sink = 0.07, yaw = 0, part = partOf(x), bucket, live = false } = {}) {
    const y = surfaceY(x, z) ?? 0
    const up = Y.clone().lerp(normalAt(x, y, z), tilt).normalize()
    const holder = new THREE.Group()
    holder.quaternion.setFromUnitVectors(Y, up)
    obj.rotation.y += yaw
    holder.add(obj)
    holder.position.set(x, y - sink, z)
    if (!live) st[bucket || part].add(holder)
    else {
      dyn[part].add(holder)
      if (part === 'up' && breatheW(x, z) > 0.015) riders.push({ o: holder, y: y - sink, w: breatheW(x, z) })
    }
    return holder
  }

  function tree(color, s = 1, kind = 0) {
    const t = new THREE.Group()
    at(mesh(cyl(0.065, 0.095, 0.34, 8), '#9A6B55', { ol: 0.025 }), 0, 0.17, 0, t)
    if (kind === 1) {
      at(mesh(cone(0.32, 0.5, 10), color, { ol: 0.035 }), 0, 0.5, 0, t)
      at(mesh(cone(0.24, 0.42, 10), color, { ol: 0.035 }), 0, 0.76, 0, t)
    } else {
      at(mesh(ball(0.31, 14, 11), color, { ol: 0.035 }), 0, 0.54, 0, t)
      at(mesh(ball(0.2, 12, 9), color, { ol: 0.03 }), 0.2, 0.43, 0.08, t)
    }
    t.scale.setScalar(s)
    return t
  }

  function house(wall, roof, s = 1) {
    const h = new THREE.Group()
    at(mesh(rbox(0.66, 0.5, 0.56, 0.07), wall, { ol: 0.035 }), 0, 0.25, 0, h)
    const r = at(mesh(cone(0.56, 0.42, 4), roof, { ol: 0.035 }), 0, 0.7, 0, h)
    r.rotation.y = Math.PI / 4
    at(mesh(rbox(0.16, 0.25, 0.05, 0.03), '#8A5A7A', { ol: 0 }), -0.12, 0.13, 0.29, h)
    at(mesh(rbox(0.15, 0.15, 0.05, 0.03), '#BDF0FF', { ol: 0.015 }), 0.17, 0.29, 0.285, h)
    h.scale.setScalar(s)
    return h
  }

  // ---------- дороги-сосуды ----------
  const roadPts = [
    [[3.2, 0.9], [4.6, 0.35], [6.2, 0.15], [7.1, 0.1]],
    [[3.1, -0.5], [3.7, -1.35], [4.6, -2.0], [5.4, -2.2]],
    [[3.2, 1.1], [3.8, 1.7], [4.6, 2.05], [5.5, 2.25]],
    [[2.0, 0.55], [0.9, 0.4], [-0.3, 0.05], [-1.4, -0.05], [-2.1, 0.0]],
    [[2.7, 1.4], [3.9, 2.4], [5.1, 3.2], [4.2, 4.15], [2.9, 4.8], [1.4, 5.45], [0.1, 5.45], [-1.2, 5.35]],
    [[2.5, -1.2], [4.0, -2.9], [5.0, -3.35], [3.6, -4.45], [2.0, -5.35], [0.2, -5.45], [-1.2, -5.35]],
    [[-4.6, 1.0], [-5.6, 1.75], [-6.7, 2.1]],
    [[-9.7, 2.3], [-10.8, 2.15], [-12.0, 2.38]],
    [[-4.6, -1.0], [-5.8, -1.85], [-7.4, -2.2], [-9.4, -2.2], [-10.6, -2.45], [-12.0, -2.38]],
  ]
  const roadMat = toonB({ color: '#FF5D78' })
  const roads = roadPts.map((way) => {
    const c2 = new THREE.CatmullRomCurve3(way.map(([x, z]) => V(x, 0, z)))
    const n = Math.ceil(c2.getLength() / 0.22)
    const pts = c2.getSpacedPoints(n)
    const base = pts.map((p) => (surfaceY(p.x, p.z) ?? 0.05) + 0.07)
    const ys = base.slice()
    for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) ys[i] = Math.max(base[i] - 0.02, (ys[i - 1] + ys[i] * 2 + ys[i + 1]) / 4)
    pts.forEach((p, i) => (p.y = ys[i]))
    const curve = new THREE.CatmullRomCurve3(pts)
    const geo = new THREE.TubeGeometry(curve, n * 2, 0.16, 8)
    const part = partOf(way[way.length - 1][0])
    st[part].add(mesh(geo, null, { mat: roadMat, ol: 0.035, breathe: true, cast: false }))
    for (const p of [pts[0], pts[n]]) st[part].add(mesh(ball(0.16, 10, 8).translate(p.x, p.y, p.z), null, { mat: roadMat, ol: 0.035, breathe: true, cast: false }))
    return { curve, len: curve.getLength(), pts, part }
  })
  const nearRoad = (x, z, d) => roads.some((r) => r.pts.some((p) => Math.hypot(p.x - x, p.z - z) < d))

  // бусины пульса бегут от сердца
  let flow = 0
  const M = new THREE.Matrix4()
  const beadSets = ['up', 'low'].map((part) => {
    const beads = []
    for (const r of roads.filter((o) => o.part === part)) {
      const n = Math.max(2, Math.round(r.len / 1.15))
      for (let i = 0; i < n; i++) beads.push({ r, s: i / n })
    }
    const m = new THREE.InstancedMesh(ball(0.095, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFF1F4' }), beads.length)
    m.frustumCulled = false
    dyn[part].add(m)
    return { beads, m }
  })
  ticks.push((t, dt, o) => {
    flow += dt * (0.45 + o.beat * 3.2 + o.run * 2.6)
    for (const { beads, m } of beadSets) {
      beads.forEach((b, i) => {
        const s = (b.s + flow / b.r.len) % 1
        const p = b.r.curve.getPointAt(s)
        const k = Math.min(1, Math.min(s, 1 - s) * 9) * (1 + o.beat * 0.35 + o.run * 0.45)
        M.makeScale(k, k, k).setPosition(p.x, p.y + 0.13 + uBreath.value * breatheW(p.x, p.z), p.z)
        m.setMatrixAt(i, M)
      })
      m.instanceMatrix.needsUpdate = true
    }
  })

  // ---------- жүрек алаңы ----------
  {
    const s = new THREE.Shape()
    s.moveTo(0, -1)
    s.bezierCurveTo(-0.25, -0.72, -1.22, -0.15, -1.22, 0.45)
    s.bezierCurveTo(-1.22, 0.98, -0.82, 1.18, -0.52, 1.18)
    s.bezierCurveTo(-0.26, 1.18, -0.06, 1.02, 0, 0.78)
    s.bezierCurveTo(0.06, 1.02, 0.26, 1.18, 0.52, 1.18)
    s.bezierCurveTo(0.82, 1.18, 1.22, 0.98, 1.22, 0.45)
    s.bezierCurveTo(1.22, -0.15, 0.25, -0.72, 0, -1)
    let geo = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelThickness: 0.34, bevelSize: 0.2, bevelSegments: 6, curveSegments: 22 })
    geo.deleteAttribute('uv')
    geo.deleteAttribute('normal')
    geo = mergeVertices(geo, 1e-3)
    geo.computeVertexNormals()
    geo.center()

    const plaza = new THREE.Group()
    at(mesh(cyl(1.5, 1.7, 0.5, 40), '#FFF1DC', { ol: 0.05 }), 0, 0.02, 0, plaza)
    at(mesh(cyl(0.34, 0.46, 0.36, 18), '#FFB1C3', { ol: 0.04 }), 0, 0.42, 0, plaza)
    const heart = new THREE.Group()
    heart.name = 'heart'
    heart.add(mesh(geo, '#FF4568', { ol: 0.065 }))
    face(heart, 1.55, 0.28, 0.58, 0.28)
    heart.scale.setScalar(0.94)
    at(heart, 0, 1.55, 0, plaza)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      at(mesh(ball(0.11, 8, 6), i % 2 ? '#FFD43B' : '#FF8FB4', { ol: 0.022 }), Math.cos(a) * 1.32, 0.33, Math.sin(a) * 1.32, plaza)
    }
    const rings = [0, 0.5].map((o) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 60), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }))
      m.rotation.x = Math.PI / 2
      m.userData.o = o
      return at(m, 0, 0.35, 0, plaza)
    })
    refs.plaza = place(plaza, 2.65, 0.2, { tilt: 0.1, sink: 0.12, yaw: -YAW, live: true })
    ticks.push((t, dt, o) => {
      heart.scale.setScalar(0.94 * (1 + o.beat * (0.13 + o.run * 0.1)))
      for (const r of rings) {
        const p = (t / 2.1 + r.userData.o) % 1
        r.scale.setScalar(1.3 + p * 1.5)
        r.material.opacity = (1 - p) * 0.8
      }
    })
  }

  // ---------- өкпе орманы: две розовые рощи ----------
  for (const s of [-1, 1]) {
    const put = []
    for (let i = 0; i < 400 && put.length < 15; i++) {
      const a = R() * Math.PI * 2, q = Math.sqrt(R())
      const x = 5.1 + Math.cos(a) * q * 1.5, z = s * 2.35 + Math.sin(a) * q * 1.15
      if (put.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.5) || nearRoad(x, z, 0.36)) continue
      put.push([x, z])
      place(tree(['#FF8DBB', '#FFA9CE', '#FF74A8'][put.length % 3], 0.85 + R() * 0.4), x, z, { bucket: 'lungs' })
    }
  }

  // ---------- асқазан базары ----------
  function stall(color) {
    const b = new THREE.Group()
    at(mesh(rbox(1.05, 0.42, 0.62, 0.08), '#E8A36A', { ol: 0.035 }), 0, 0.21, 0, b)
    for (const x of [-0.46, 0.46]) at(mesh(cyl(0.04, 0.04, 0.78, 8), '#FFF8EE', { ol: 0.02 }), x, 0.66, -0.24, b)
    for (let i = 0; i < 5; i++) {
      const sl = at(mesh(rbox(0.235, 0.09, 0.78, 0.03), i % 2 ? '#FFF8EE' : color, { ol: 0.026 }), -0.47 + i * 0.235, 1.07, 0.03, b)
      sl.rotation.x = 0.3
    }
    const fruit = ['#FF5A5F', '#FF9F1C', '#8BD450', '#FFD43B']
    for (let i = 0; i < 6; i++) at(mesh(ball(0.105, 10, 8), fruit[(i + color.length) % 4], { ol: 0.02 }), -0.36 + i * 0.145, 0.51, 0.12 - (i % 2) * 0.18, b)
    return b
  }
  ;[[0.45, -1.35, '#FF6B8A'], [-1.05, -1.25, '#4FA8FF'], [0.55, 1.45, '#FFB020'], [-1.0, 1.55, '#FF6B3D']].forEach(([x, z, c]) => place(stall(c), x, z, { yaw: -YAW, tilt: 0.45 }))
  {
    const apple = new THREE.Group()
    const a = at(mesh(ball(0.56, 24, 18), '#FF5660', { ol: 0.05 }), 0, 0.55, 0, apple)
    a.scale.set(1.04, 0.95, 1)
    at(mesh(cyl(0.045, 0.06, 0.32, 8), '#7A5240', { ol: 0.022 }), 0, 1.17, 0, apple)
    const leaf = at(mesh(ball(0.2, 12, 8), '#59C96B', { ol: 0.025 }), 0.22, 1.22, 0, apple)
    leaf.scale.set(1.2, 0.32, 0.65)
    leaf.rotation.z = 0.4
    place(apple, -0.25, -2.45, { tilt: 0.3 })
    const melon = new THREE.Group()
    const w = at(mesh(ball(0.46, 22, 16), '#43B86A', { ol: 0.045 }), 0, 0.38, 0, melon)
    w.scale.set(1.35, 0.95, 1)
    place(melon, -0.2, 2.6, { tilt: 0.35 })
  }

  // ---------- стадион на поясе ----------
  {
    const field = new THREE.Group()
    const disc = (r, h, color, sx, sz, y, ol = 0.04) => {
      const m = at(mesh(cyl(r, r, h, 48), color, { ol }), 0, y, 0, field)
      m.geometry.scale(sx, 1, sz)
    }
    disc(1, 0.85, '#FF8D63', 1.42, 1.92, -0.12)
    disc(1, 0.07, '#86DE8E', 0.9, 1.34, 0.33, 0.02)
    for (const k of [1.06, 1.24]) {
      const l = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 5, 72), white)
      l.geometry.rotateX(Math.PI / 2).scale(k, 1, k * 1.38)
      at(l, 0, 0.32, 0, field)
    }
    for (const s of [-1, 1]) {
      at(mesh(rbox(0.7, 0.06, 0.06, 0.02), '#ffffff', { ol: 0.018 }), 0, 0.66, s * 1.05, field)
      for (const x of [-0.34, 0.34]) at(mesh(rbox(0.06, 0.34, 0.06, 0.02), '#ffffff', { ol: 0.018 }), x, 0.52, s * 1.05, field)
    }
    const ballM = at(mesh(ball(0.14, 12, 10), '#ffffff', { ol: 0.026 }), 0, 0.5, 0, field)
    const run = ['#FFD43B', '#4FA8FF', '#FF4F9A', '#8BD450'].map((c, i) => {
      const p = new THREE.Group()
      at(mesh(ball(0.19, 14, 11), c, { ol: 0.03 }), 0, 0.2, 0, p)
      face(p, 0.19, 0.23, 0.175)
      field.add(p)
      return { p, o: i / 4 }
    })
    refs.stadium = place(field, -3.45, 0, { tilt: 0.12, sink: 0.22, live: true })
    let lap = 0
    ticks.push((t, dt, s) => {
      lap += dt * (0.16 + s.run * 0.42)
      for (const { p, o } of run) {
        const a = (lap + o) * Math.PI * 2
        p.position.set(Math.cos(a) * 1.15, 0.32 + Math.abs(Math.sin(t * 9 + o * 20)) * 0.13, Math.sin(a) * 1.6)
        p.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a))
      }
      ballM.position.set(Math.sin(t * 1.3) * 0.45, 0.5 + Math.abs(Math.sin(t * 3.4)) * 0.4, Math.sin(t * 0.8) * 0.8)
    })
  }

  // ---------- иммунитет қамалы на колене ----------
  function leuko(s = 1) {
    const p = new THREE.Group()
    const body = at(mesh(ball(0.27, 16, 12), '#FDFBFF', { ol: 0.032 }), 0, 0.27, 0, p)
    body.scale.set(1, 1.04, 0.95)
    face(p, 0.27, 0.31, 0.255)
    const sh = at(mesh(cyl(0.17, 0.17, 0.06, 18), '#5B86F5', { ol: 0.025 }), 0.27, 0.2, 0.14, p)
    sh.rotation.x = Math.PI / 2
    at(mesh(ball(0.055, 8, 6), '#FFD43B', { ol: 0 }), 0.27, 0.2, 0.19, p)
    p.scale.setScalar(s)
    return p
  }
  {
    const f = new THREE.Group()
    const stone = '#ECE6FA'
    at(mesh(cyl(1.14, 1.22, 0.95, 32), '#CFC6EE', { ol: 0.045 }), 0, 0.0, 0, f)
    at(mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.46, 32, 1, true), null, { mat: toon(stone, { side: THREE.DoubleSide }), ol: 0 }), 0, 0.68, 0, f)
    const lip = at(mesh(new THREE.TorusGeometry(1.12, 0.075, 8, 40), stone, { ol: 0.028 }), 0, 0.9, 0, f)
    lip.rotation.x = Math.PI / 2
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      const m = at(mesh(rbox(0.2, 0.2, 0.17, 0.035), stone, { ol: 0.026 }), Math.cos(a) * 1.12, 1.04, Math.sin(a) * 1.12, f)
      m.rotation.y = -a + Math.PI / 2
    }
    const tower = (x, z, h, r) => {
      at(mesh(cyl(r * 0.92, r, h, 16), stone, { ol: 0.035 }), x, 0.3 + h / 2, z, f)
      at(mesh(cone(r * 1.35, r * 1.9, 16), '#5B86F5', { ol: 0.038 }), x, 0.3 + h + r * 0.95, z, f)
      at(mesh(rbox(0.1, 0.18, 0.05, 0.02), '#4A3A6E', { ol: 0 }), x, 0.3 + h * 0.68, z + r * 0.96, f)
    }
    for (const a of [0.25, 0.75, 1.25, 1.75]) tower(Math.cos(a * Math.PI) * 1.14, Math.sin(a * Math.PI) * 1.14, 1.0, 0.27)
    tower(0, -0.12, 1.55, 0.42)
    at(mesh(rbox(0.46, 0.56, 0.14, 0.2), '#8A5A7A', { ol: 0.03 }), 0, 0.55, 1.15, f)
    at(mesh(cyl(0.025, 0.025, 0.7, 6), INK, { ol: 0 }), 0, 3.0, -0.12, f)
    const flag = at(mesh(rbox(0.52, 0.3, 0.04, 0.015), '#FFD43B', { ol: 0.022 }), 0.28, 3.17, -0.12, f)
    const guards = [[-0.62, 0.9, 0.55], [0.66, 0.9, 0.5], [0, 0.45, 0.45]].map(([x, y, z]) => {
      const p = leuko(0.9)
      at(p, x, y, z, f)
      p.userData.y = y
      return p
    })
    refs.fortress = place(f, -8.2, 2.2, { tilt: 0.14, sink: 0.3, yaw: -YAW * 0.6, live: true })
    ticks.push((t) => {
      flag.rotation.y = Math.sin(t * 3.2) * 0.35
      guards.forEach((p, i) => (p.position.y = p.userData.y + Math.max(0, Math.sin(t * 3 + i * 2.1)) * 0.12))
    })
    place(leuko(1.05), -7.0, 3.1, { yaw: -YAW, tilt: 0.4 })
    place(leuko(0.95), -9.7, 3.05, { yaw: -YAW - 0.5, tilt: 0.4 })
  }

  // микробы в воде под стенами
  ;[[-9.9, 6.1, 1], [-7.9, 6.0, 0.72], [-12.4, 5.6, 0.82], [8.6, 7.4, 0.62]].forEach(([x, z, s], i) => {
    const m = new THREE.Group()
    m.add(mesh(ball(0.55, 20, 16), '#9BD63F', { ol: 0.045 }))
    const dirs = new THREE.IcosahedronGeometry(1, 0).attributes.position
    const seen = new Set()
    for (let k = 0; k < dirs.count; k++) {
      const d = V().fromBufferAttribute(dirs, k)
      const key = d.toArray().map((n) => n.toFixed(2)).join()
      if (seen.has(key) || d.z > 0.6) continue
      seen.add(key)
      const sp = mesh(cone(0.11, 0.34, 8), '#7FBF2A', { ol: 0.028 })
      sp.position.copy(d).multiplyScalar(0.66)
      sp.quaternion.setFromUnitVectors(Y, d)
      m.add(sp)
    }
    for (const e of [-1, 1]) {
      at(new THREE.Mesh(ball(0.15, 12, 10), white), e * 0.2, 0.1, 0.48, m)
      at(new THREE.Mesh(ball(0.07, 8, 6), black), e * 0.17, 0.08, 0.61, m)
      const brow = at(new THREE.Mesh(rbox(0.27, 0.07, 0.07, 0.03), black), e * 0.2, 0.29, 0.55, m)
      brow.rotation.z = e * 0.42
    }
    const mouth = at(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 12, Math.PI), black), 0, -0.24, 0.5, m)
    mouth.scale.y = 0.7
    m.scale.setScalar(s)
    at(m, x, 0.25, z, dyn.sea)
    m.rotation.y = -YAW - 0.15
    refs.microbes.push({ m, x, z, s })
    ticks.push((t) => {
      m.position.y = 0.2 + Math.sin(t * 1.8 + i * 1.7) * 0.14
      m.rotation.z = Math.sin(t * 1.3 + i) * 0.16
    })
  })

  // ---------- ми обсерваториясы на макушке ----------
  const headPoint = (dir) => {
    for (let r = HEAD.R + 2.6; r > HEAD.R - 0.2; r -= 0.02) {
      const p = HEAD.c.clone().addScaledVector(dir, r)
      if (bodyAll(p.x, p.y, p.z) < 0.01) return p
    }
    return HEAD.c.clone().addScaledVector(dir, HEAD.R)
  }
  const onHair = (obj, r, u, n, tilt = 0.6, sink = 0.08, live = false) => {
    const d = dirOnHead(r, u, n)
    const up = Y.clone().lerp(d, tilt).normalize()
    const h = new THREE.Group()
    h.quaternion.setFromUnitVectors(Y, up)
    h.add(obj)
    h.position.copy(headPoint(d)).addScaledVector(up, -sink)
    ;(live ? dyn.up : st.up).add(h)
    return h
  }
  {
    const o = new THREE.Group()
    at(mesh(cyl(0.88, 0.98, 0.74, 28), '#FFF8EE', { ol: 0.045 }), 0, 0.32, 0, o)
    const ring = at(mesh(new THREE.TorusGeometry(0.92, 0.075, 8, 36), '#FFC93C', { ol: 0.028 }), 0, 0.7, 0, o)
    ring.rotation.x = Math.PI / 2
    at(mesh(new THREE.SphereGeometry(0.86, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), '#9FB8FF', { ol: 0.045 }), 0, 0.71, 0, o)
    const tube = at(mesh(cyl(0.15, 0.2, 1.35, 16), '#4A3A7E', { ol: 0.035 }), 0.42, 1.55, 0.26, o)
    tube.rotation.set(0.35, 0, -0.62)
    for (const x of [-0.35, 0.1]) at(mesh(rbox(0.2, 0.26, 0.06, 0.08), '#FFE680', { ol: 0.02 }), x, 0.3, 0.93, o)
    const stars = [0, 1, 2].map((i) => at(mesh(new THREE.OctahedronGeometry(0.17), '#FFE15A', { ol: 0.028 }), 0, 2, 0, o))
    refs.observatory = onHair(o, 0.05, 0.86, 0.66, 0.42, 0.14, true)
    ticks.push((t) =>
      stars.forEach((s, i) => {
        const a = t * 0.7 + (i * Math.PI * 2) / 3
        s.position.set(Math.cos(a) * 1.45, 1.35 + Math.sin(t * 2 + i) * 0.25, Math.sin(a) * 1.45)
        s.rotation.y = t * 2
      }),
    )
  }
  for (const [r, u, n] of [[0.66, 0.78, 0.48], [0.92, 0.5, 0.3], [-0.66, 0.78, 0.5], [-0.95, 0.48, 0.3], [0.45, 1, 0.2], [-0.5, 1, 0.22], [0.8, 0.82, 0.05], [-0.78, 0.84, 0.08], [0, 1, -0.08], [-0.24, 0.9, 0.7], [0.4, 0.78, 0.74]])
    onHair(tree(R() > 0.5 ? '#52C98A' : '#3DB6A0', 0.72 + R() * 0.3, R() > 0.45 ? 1 : 0), r, u, n)

  // ---------- көз шамшырақтары на подушке ----------
  function lighthouse() {
    const l = new THREE.Group()
    const bands = ['#FF5D78', '#FFF8EE', '#FF5D78', '#FFF8EE']
    bands.forEach((c, i) => at(mesh(cyl(0.34 - i * 0.04, 0.38 - i * 0.04, 0.42, 18), c, { ol: 0.032 }), 0, 0.21 + i * 0.42, 0, l))
    at(mesh(cyl(0.34, 0.34, 0.09, 18), '#4A3A6E', { ol: 0.025 }), 0, 1.73, 0, l)
    at(new THREE.Mesh(ball(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: '#FFEC70' })), 0, 1.95, 0, l)
    at(mesh(cone(0.33, 0.34, 18), '#FF5D78', { ol: 0.032 }), 0, 2.28, 0, l)
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 3.2, 20, 1, true).translate(0, -1.6, 0).rotateZ(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#FFF3A0', transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    )
    at(beam, 0, 1.95, 0, l)
    return { l, beam }
  }
  ;[[13.2, 4.55], [13.2, -4.55]].forEach(([x, z], i) => {
    const { l, beam } = lighthouse()
    refs.lighthouses.push({ holder: place(l, x, z, { tilt: 0.15, sink: 0.12, part: 'low', live: true }), beam })
    ticks.push((t) => (beam.rotation.y = t * 0.8 + i * Math.PI))
  })

  // ---------- три маяка в море ----------
  BEACONS.forEach((b, i) => {
    const n = new THREE.Group()
    const isle = at(mesh(ball(1.28, 28, 14), '#FFE2A1', { ol: 0.05 }), 0, -0.04, 0, n)
    isle.scale.y = 0.34
    const grass = at(mesh(ball(0.92, 24, 12), '#7FD98F', { ol: 0.035 }), 0, 0.15, 0, n)
    grass.scale.y = 0.34
    at(mesh(cyl(0.27, 0.42, 1.65, 18), '#FFF8EE', { ol: 0.04 }), 0, 1.2, 0, n)
    at(mesh(cyl(0.34, 0.37, 0.27, 18), b.color, { ol: 0.03 }), 0, 1.05, 0, n)
    at(mesh(cyl(0.46, 0.46, 0.11, 22), '#4A3A6E', { ol: 0.028 }), 0, 2.07, 0, n)
    const lamp = at(mesh(ball(0.39, 22, 16), b.color, { ol: 0.04, mat: new THREE.MeshBasicMaterial({ color: b.color }) }), 0, 2.46, 0, n)
    at(new THREE.Mesh(ball(0.1, 8, 6), white), -0.14, 2.6, 0.31, n)
    at(mesh(cone(0.46, 0.36, 22), '#4A3A6E', { ol: 0.032 }), 0, 2.98, 0, n)
    const halo = new THREE.Mesh(ball(0.75, 20, 14), new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }))
    at(halo, 0, 2.46, 0, n)
    at(tree('#52C98A', 0.9), 0.68, 0.34, 0.2, n)
    at(tree('#3DB6A0', 0.65, 1), -0.62, 0.35, 0.35, n)
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.3, 11, 24, 1, true).translate(0, 5.5, 0),
      new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    )
    at(column, 0, 2.5, 0, n)
    at(n, b.x, 0, b.z, dyn.sea)
    const state = { lit: 0 }
    refs.beacons.push(state)
    ticks.push((t) => {
      const k = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 2.1)
      halo.scale.setScalar(0.9 + k * 0.45 + state.lit * 1.1)
      halo.material.opacity = 0.2 + state.lit * 0.3
      lamp.scale.setScalar(1 + k * 0.05 + state.lit * 0.22)
      column.visible = state.lit > 0.01
      column.material.opacity = state.lit * (0.36 + k * 0.1)
      column.scale.set(0.5 + state.lit * 0.5, state.lit, 0.5 + state.lit * 0.5)
    })
  })

  // ---------- домики и деревья на руках и ногах ----------
  const houses = [[2.7, 5.35], [0.7, 4.95], [4.45, 4.2], [-0.7, 5.95], [2.6, -4.65], [0.9, -5.95], [4.4, -4.0], [-5.25, 2.55], [-6.4, 1.2], [-10.65, 2.9], [-11.35, 1.75], [-5.55, -2.75], [-7.3, -1.5], [-8.55, -2.85], [-11.0, -1.9], [1.45, 2.85], [-1.7, 2.2], [1.5, -2.9], [-1.85, -2.3], [6.75, 2.65]]
  const walls = ['#FFF1DC', '#FFE06B', '#FFC2D6', '#BDEBFF']
  const roofs = ['#FF5D78', '#5B86F5', '#FF8A3D', '#8A63D2']
  const taken = []
  houses.forEach(([x, z], i) => {
    const y = surfaceY(x, z)
    if (y === null || y < 0.45) return
    taken.push([x, z])
    place(house(walls[i % 4], roofs[(i * 3 + 1) % 4], 0.86 + R() * 0.22), x, z, { yaw: -YAW + (R() - 0.5) * 0.7 })
  })
  const keep = [[2.65, 0.2, 2.0], [5.1, 2.35, 1.6], [5.1, -2.35, 1.6], [0.45, -1.35, 0.9], [-1.05, -1.25, 0.9], [0.55, 1.45, 0.9], [-1.0, 1.55, 0.9], [-0.25, -2.45, 0.9], [-0.2, 2.6, 0.9], [-3.45, 0, 2.15], [-8.2, 2.2, 1.9], [-12.7, 2.38, 0.5], [-12.7, -2.38, 0.5]]
  for (let i = 0, n = 0; i < 2600 && n < 85; i++) {
    const x = -12.3 + R() * 19.2, z = -6.3 + R() * 12.6
    const y = surfaceY(x, z)
    if (y === null || y < 0.55 || nearRoad(x, z, 0.45) || Math.hypot(x + 2.45, Math.abs(z) - 5.3) < 1.6) continue
    if (keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || taken.some(([a, b]) => Math.hypot(x - a, z - b) < 0.72)) continue
    taken.push([x, z])
    n++
    const kind = R() > 0.7 ? 1 : 0
    place(tree(['#3DBB78', '#2FA98F', '#9ADF62', '#58CC8A'][(R() * 4) | 0], 0.62 + R() * 0.5, kind), x, z)
  }

  // телефон в руке великана светится
  {
    const ph = new THREE.Group()
    ph.add(mesh(rbox(1.15, 0.2, 2.05, 0.09), '#3B2F5E', { ol: 0.045 }))
    const scr = at(new THREE.Mesh(rbox(0.95, 0.05, 1.8, 0.02), new THREE.MeshBasicMaterial({ color: '#9FE8FF' })), 0, 0.1, 0, ph)
    for (let i = 0; i < 4; i++) at(new THREE.Mesh(rbox(0.62 - (i % 2) * 0.2, 0.02, 0.14, 0.008), white), -(i % 2) * 0.1, 0.13, -0.55 + i * 0.34, ph)
    ph.rotation.set(0, 0.25, 0.08)
    at(ph, -2.45, 1.28, 5.2, dyn.low)
    refs.phone = ph
    ticks.push((t) => scr.material.color.setHSL(0.54, 1, 0.78 + Math.sin(t * 2.4) * 0.07))
  }

  // ---------- жители: эритроциты ходят по дорогам ----------
  const folk = Array.from({ length: 17 }, (_, i) => {
    const p = new THREE.Group()
    const body = new THREE.Group()
    const d = mesh(ball(0.25, 18, 14), '#FF4D66', { ol: 0.034 })
    d.scale.set(1, 1, 0.62)
    body.add(d)
    face(body, 0.25, 0.04, 0.165)
    if (i % 3 === 0) at(mesh(ball(0.12, 12, 10), '#9FE3FF', { ol: 0.024 }), 0, 0.37, 0, body)
    at(body, 0, 0.34, 0, p)
    for (const s of [-1, 1]) at(mesh(ball(0.07, 8, 6), '#C9304C', { ol: 0.018 }), s * 0.1, 0.07, 0.03, p)
    const r = roads[i % roads.length]
    dyn[r.part].add(p)
    return { p, body, r, s: R(), v: 0.35 + R() * 0.3, u: 0 }
  })
  ticks.push((t, dt, o) => {
    for (const f of folk) {
      f.u += (dt * f.v * (1 + o.run * 2.4)) / f.r.len
      const u = (f.s + f.u) % 2
      const s = u < 1 ? u : 2 - u
      const q = f.r.curve.getPointAt(s)
      f.p.position.set(q.x, q.y + 0.1 + uBreath.value * breatheW(q.x, q.z), q.z)
      f.p.rotation.y = -YAW + Math.sin(t * 0.9 + f.s * 9) * 0.45
      f.body.position.y = 0.34 + Math.abs(Math.sin(t * 7 + f.s * 30)) * 0.1
      f.body.rotation.z = Math.sin(t * 7 + f.s * 30) * 0.13
    }
  })

  // ---------- Z z z ----------
  {
    const s = new THREE.Shape([[-0.5, 0.5], [0.5, 0.5], [0.5, 0.26], [-0.12, -0.26], [0.5, -0.26], [0.5, -0.5], [-0.5, -0.5], [-0.5, -0.26], [0.12, 0.26], [-0.5, 0.26]].map(([x, y]) => new THREE.Vector2(x, y)))
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }).center()
    const from = HEAD.c.clone().add(V(-2.2, 2.6, -2.4)) // над плечом, чтобы буквы не закрывали лицо
    const zs = [0, 1, 2].map((i) => {
      const z = new THREE.Group()
      z.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#FFF8EE' })))
      const back = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: INK }))
      back.scale.set(1.24, 1.24, 0.8)
      back.position.z = -0.1
      z.add(back)
      dyn.up.add(z)
      return { z, o: i / 3 }
    })
    ticks.push((t, dt, st) => {
      for (const { z, o } of zs) {
        const p = (t / 5.4 + o) % 1
        z.position.set(from.x + p * 2.2 + Math.sin(p * 9) * 0.35, from.y + p * 3.6, from.z - p * 1.6)
        z.scale.setScalar(Math.sin(Math.min(1, p * 1.15) * Math.PI) * (0.55 + p * 0.85) * st.sleep)
        z.rotation.set(-0.45, -YAW, Math.sin(p * 7) * 0.22)
      }
    })
  }

  const still = { low: mergeStatic(st.low), up: mergeStatic(st.up), lungs: mergeStatic(st.lungs) }
  const low = group(), up = group()
  low.add(still.low, dyn.low)
  up.add(still.up, still.lungs, dyn.up)
  const update = (t, dt, o) => {
    for (const r of riders) r.o.position.y = r.y + uBreath.value * r.w
    for (const f of ticks) f(t, dt, o)
  }
  return { low, up, sea: dyn.sea, still, refs, update }
}
