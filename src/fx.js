import * as THREE from 'three'
import { surfaceY, HEAD, dirOnHead, setFace } from './giant.js'
import { YAW } from './city.js'
import { mesh, toon, at, ball, cyl, rbox, rng, clamp, lerp, ss } from './toon.js'

const V = (...a) => new THREE.Vector3(...a)
const FORT = V(-8.2, 1.35, 2.2)

// всё, что происходит на слайдах по клику. Значения плавно идут к целям.
export function createFx({ rig, city, extra }) {
  const R = rng(31)
  const names = ['beam0', 'beam1', 'beam2', 'run', 'smoke', 'wind', 'soda', 'plate', 'night', 'tired', 'calm', 'glare', 'twenty', 'attack', 'shield', 'wake']
  const speed = { run: 1.4, smoke: 1.3, wind: 1.5, night: 1.8, tired: 2, calm: 1.6, glare: 2.5, twenty: 2, soda: 40, plate: 40, attack: 40, shield: 2.2, wake: 40 }
  const goal = Object.fromEntries(names.map((n) => [n, 0]))
  const cur = { ...goal }
  const since = {} // когда включили
  const puff = new THREE.IcosahedronGeometry(1, 2)
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler()

  function swarm(parent, geo, material, n, make) {
    const m = new THREE.InstancedMesh(geo, material, n)
    m.frustumCulled = false
    m.visible = false
    parent.add(m)
    const seeds = Array.from({ length: n }, (_, i) => make(i))
    return {
      m,
      draw(on, fn) {
        m.visible = on
        if (!on) return
        seeds.forEach((s, i) => {
          const o = fn(s, i)
          Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0))
          M.compose(V(o.x, o.y, o.z), Q, V(1, 1, 1).multiplyScalar(Math.max(0.0001, o.k)))
          m.setMatrixAt(i, M)
        })
        m.instanceMatrix.needsUpdate = true
      },
    }
  }
  const lung = (s) => ({ x: 3.7 + R() * 2.9, z: s * (0.9 + R() * 2.9), p: R(), r: 0.42 + R() * 0.5 })

  // ---------- дым и лепестки над лёгкими ----------
  const smoke = swarm(rig.upper, puff, new THREE.MeshToonMaterial({ color: '#8C8598', transparent: true, opacity: 0.8, depthWrite: false }), 54, (i) => lung(i % 2 ? 1 : -1))
  const petals = swarm(rig.upper, rbox(0.3, 0.07, 0.2, 0.03), new THREE.MeshBasicMaterial({ color: '#FF9CC6' }), 90, () => ({ ...lung(R() > 0.5 ? 1 : -1), s: 0.5 + R() }))
  const lungMats = city.still.lungs.children.map((c) => c.material).filter((m) => m.userData.line == null)
  const lungColors = lungMats.map((m) => m.color.clone())
  const grey = new THREE.Color('#8E8894')

  // ---------- газировка, сахар, фрукты ----------
  const baseY = (x, z) => surfaceY(x, z) ?? 1
  const can = new THREE.Group()
  at(mesh(cyl(0.78, 0.78, 2.25, 32), '#FF4D5E', { ol: 0.06 }), 0, 1.15, 0, can)
  at(mesh(cyl(0.8, 0.8, 0.62, 32), '#FFF8EE', { ol: 0.03 }), 0, 1.15, 0, can)
  for (const y of [0.04, 2.3]) at(mesh(cyl(0.7, 0.7, 0.14, 32), '#D9E2EC', { ol: 0.035 }), 0, y, 0, can)
  at(mesh(rbox(0.5, 0.08, 0.24, 0.04), '#B8C4D4', { ol: 0.025 }), 0.12, 2.42, 0, can)
  const straw = at(mesh(cyl(0.085, 0.085, 1.5, 10), '#FFD43B', { ol: 0.03 }), -0.28, 2.9, 0, can)
  straw.rotation.z = 0.35
  rig.upper.add(can)
  const cubes = Array.from({ length: 12 }, (_, i) => {
    const c = mesh(rbox(0.56, 0.45, 0.56, 0.09), '#FFFFFF', { ol: 0.045 })
    rig.upper.add(c)
    return { c, x: -1.65 + (R() - 0.5) * 0.1, z: 0.55 + (R() - 0.5) * 0.1, ry: (R() - 0.5) * 0.7, i }
  })
  const fruit = ['#FF5660', '#FF9F1C', '#8BD450'].map((c) =>
    swarm(rig.upper, ball(0.3, 14, 11), toon(c), 14, () => ({ x: -1.9 + R() * 3.6, z: -2.6 + R() * 5.2, p: R(), r: 0.7 + R() * 0.6 })),
  )

  // ---------- грозовая туча и светлячки у головы ----------
  const storm = new THREE.Group()
  for (const [x, y, z, r] of [[0, 0, 0, 1.4], [1.4, -0.2, 0.3, 1.0], [-1.45, -0.25, 0, 0.95], [0.5, 0.6, -0.3, 1.0], [-0.6, 0.35, 0.5, 0.85]])
    at(mesh(ball(r, 20, 14), '#5D5680', { ol: 0.07, receive: false, cast: false }), x, y, z, storm).scale.y = 0.72
  const bolt = new THREE.Mesh(
    new THREE.ExtrudeGeometry(new THREE.Shape([[0.1, 0], [-0.55, -1.15], [-0.08, -1.1], [-0.42, -2.3], [0.62, -0.82], [0.12, -0.86], [0.55, 0]].map((p) => new THREE.Vector2(...p))), { depth: 0.18, bevelEnabled: false }),
    new THREE.MeshBasicMaterial({ color: '#FFE45C' }),
  )
  at(bolt, 0, -0.6, 0.4, storm)
  at(storm, 12.6, 9.2, -1.2, rig.upper)
  const flies = swarm(rig.upper, ball(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFF27A' }), 46, () => ({ a: R() * 7, r: 2.4 + R() * 4.2, y: 1.5 + R() * 6, s: 0.15 + R() * 0.45 }))

  // ---------- луч телефона в лицо ----------
  const eyeAt = HEAD.c.clone().addScaledVector(dirOnHead(0, 0.12), HEAD.R)
  const phoneAt = V(-2.45, 1.5, 5.2)
  const ray = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 0.45, 1, 32, 1, true),
    new THREE.MeshBasicMaterial({ color: '#6FD6FF', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
  )
  ray.position.copy(phoneAt).lerp(eyeAt, 0.5)
  ray.scale.y = phoneAt.distanceTo(eyeAt)
  ray.quaternion.setFromUnitVectors(V(0, 1, 0), eyeAt.clone().sub(phoneAt).normalize())
  rig.upper.add(ray)

  // ---------- атака микробов и щит крепости ----------
  const proto = city.refs.microbes[0].m
  const horde = Array.from({ length: 11 }, (_, i) => {
    const m = proto.clone(true)
    extra.add(m)
    const a = 0.2 + (i / 11) * 2.7 // со стороны моря
    return { m, from: V(FORT.x + Math.cos(a) * (6 + R() * 4), 0.1, FORT.z + 4.5 + R() * 5), to: V(FORT.x + Math.cos(a) * (1.7 + R() * 0.7), 1.2 + R() * 0.8, FORT.z + Math.sin(a) * (1.5 + R() * 0.8)), delay: R() * 1.1, s: 0.65 + R() * 0.35 }
  })
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#8FE3FF', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
  )
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 60).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
  dome.add(rim)
  dome.position.copy(FORT)
  extra.add(dome)
  const bubbles = swarm(extra, ball(0.3, 14, 11), new THREE.MeshBasicMaterial({ color: '#EFFFFF', transparent: true, opacity: 0.62, depthWrite: false }), 60, () => ({ a: R() * 7, r: 0.6 + R() * 3.6, p: R(), k: 0.4 + R() * 0.9 }))

  // ---------- пробуждение: брызги, сердечки, конфетти ----------
  const drops = swarm(extra, ball(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 130, () => {
    const x = -2 + R() * 17
    const side = R() > 0.5 ? 1 : -1
    return { x, z: side * (2.6 + R() * 3.4), vx: (R() - 0.5) * 2, vz: side * (1 + R() * 3), vy: 5 + R() * 7, d: R() * 1.6 }
  })
  const confetti = ['#FF4F9A', '#FFD43B', '#6FE08A', '#5AA9FF'].map((c) =>
    swarm(extra, rbox(0.34, 0.07, 0.22, 0.03), new THREE.MeshBasicMaterial({ color: c }), 45, () => ({ x: -13 + R() * 28, z: -9 + R() * 18, p: R(), s: 0.5 + R(), a: R() * 7 })),
  )

  const on = (n) => goal[n] > 0.5
  const age = (n, t) => (on(n) ? t - (since[n] ?? t) : -1)
  const out = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 // с пружинкой

  return {
    cur,
    set(values, t) {
      for (const n of names) {
        const v = values[n] ?? 0
        if (v > 0.5 && goal[n] <= 0.5) since[n] = t
        goal[n] = v
      }
    },
    age,
    update(t, dt) {
      for (const n of names) cur[n] = lerp(cur[n], goal[n], 1 - Math.exp(-dt * (speed[n] ?? 2.5)))

      city.refs.beacons.forEach((b, i) => (b.lit = cur['beam' + i]))

      const sm = cur.smoke * (1 - cur.wind)
      smoke.draw(sm > 0.01, (s) => {
        const p = (s.p + t * 0.13) % 1
        return { x: s.x + Math.sin(t + s.p * 9) * 0.3 - cur.wind * 9, y: 2.7 + p * 3.4, z: s.z + Math.cos(t * 0.8 + s.p * 7) * 0.3, k: s.r * sm * Math.sin(p * Math.PI) * 1.35, rx: p, ry: s.p * 6 }
      })
      lungMats.forEach((m, i) => m.color.copy(lungColors[i]).lerp(grey, sm * 0.92))
      petals.draw(cur.wind > 0.03, (s) => {
        const p = (s.p + t * 0.22 * s.s) % 1
        return { x: s.x + 3 - p * 11, y: 2.8 + p * 3 + Math.sin(p * 12 + s.p * 7) * 0.6, z: s.z + Math.sin(t + s.p * 9) * 0.5, k: cur.wind * Math.sin(p * Math.PI) * s.s, rx: t * 3 * s.s, ry: s.p * 6, rz: t * 2 }
      })

      // банка падает на базар, сахар складывается башней
      const sd = age('soda', t), pl = age('plate', t)
      const gone = pl < 0 ? 0 : ss(clamp(pl / 0.7, 0, 1))
      can.visible = sd >= 0 && gone < 0.99
      if (can.visible) {
        const k = clamp(sd / 0.75, 0, 1)
        const bounce = k < 1 ? (1 - k * k) * 10 : Math.abs(Math.sin((sd - 0.75) * 9)) * Math.exp(-(sd - 0.75) * 4) * 1.1
        can.position.set(0.15, baseY(0.15, -0.55) + bounce + gone * 9, -0.55)
        can.scale.setScalar(1 - gone)
        can.rotation.y = -YAW + gone * 6
      }
      const yb = baseY(-1.65, 0.55)
      for (const q of cubes) {
        const k = clamp((sd - 0.9 - q.i * 0.2) / 0.32, 0, 1)
        q.c.visible = sd >= 0 && k > 0 && gone < 0.99
        q.c.position.set(q.x - gone * (q.i % 3) * 1.3, yb + 0.2 + q.i * 0.46 + (1 - k * k) * 5, q.z + gone * ((q.i % 2) * 2 - 1) * 2)
        q.c.rotation.set(gone * q.i, q.ry, gone * 3)
        q.c.scale.setScalar(1 - gone)
      }
      fruit.forEach((f, j) =>
        f.draw(pl >= 0, (s) => {
          const p = clamp(pl * 0.75 - s.p * 1.1 - j * 0.1, 0, 1)
          const hop = p < 1 ? (1 - p * p) * 8 : Math.abs(Math.sin(t * 3 + s.p * 20)) * 0.22
          return { x: s.x, y: baseY(s.x, s.z) + 0.3 + hop, z: s.z, k: p > 0 ? s.r : 0 }
        }),
      )

      storm.visible = cur.tired > 0.02
      storm.scale.setScalar(cur.tired)
      storm.position.x = 12.6 + Math.sin(t * 1.4) * 0.35
      bolt.visible = Math.sin(t * 11) > 0.55 || Math.sin(t * 3.7) > 0.93
      flies.draw(cur.calm > 0.02, (s) => ({ x: HEAD.c.x + Math.cos(s.a + t * s.s) * s.r, y: s.y + Math.sin(t * 1.7 + s.a) * 0.5, z: Math.sin(s.a + t * s.s) * s.r, k: cur.calm * (0.7 + 0.5 * Math.sin(t * 4 + s.a * 5)) }))
      ray.visible = cur.glare > 0.02
      ray.material.opacity = cur.glare * (0.22 + 0.06 * Math.sin(t * 23) + 0.04 * Math.sin(t * 7))

      city.refs.lighthouses.forEach(({ beam }) => {
        beam.material.opacity = Math.max(0, 0.2 + cur.twenty * 0.3 - cur.glare * 0.17 + cur.night * 0.12)
        beam.scale.set(1 + cur.twenty * 1.4, 1 + cur.twenty * 0.5, 1 + cur.twenty * 0.5)
      })

      // микробы лезут на крепость, щит сбрасывает их обратно
      const at0 = age('attack', t), sh = age('shield', t)
      horde.forEach((h, i) => {
        h.m.visible = at0 >= 0
        if (at0 < 0) return
        let k = ss(clamp((at0 - h.delay) / 1.8, 0, 1))
        const push = sh < 0 ? 0 : clamp((sh - 0.25 - (i % 4) * 0.12) / 0.9, 0, 1)
        h.m.position.lerpVectors(h.from, h.to, k)
        h.m.position.y += Math.sin(k * Math.PI) * 3 + (k >= 1 ? Math.abs(Math.sin(t * 7 + i)) * 0.4 : 0)
        if (push > 0) {
          h.m.position.lerp(h.to.clone().sub(FORT).multiplyScalar(3.4).add(FORT), ss(push))
          h.m.position.y += Math.sin(push * Math.PI) * 4
        }
        h.m.scale.setScalar(h.s * (1 - ss(clamp((push - 0.55) / 0.45, 0, 1))))
        h.m.rotation.set(push * 9, -YAW - 0.15, Math.sin(t * 5 + i) * 0.25)
      })
      const grow = sh < 0 ? 0 : out(clamp(sh / 0.8, 0, 1))
      dome.visible = cur.shield > 0.02
      dome.scale.setScalar(3.05 * grow * (1 + Math.sin(t * 3) * 0.012) || 0.001)
      dome.material.opacity = 0.28 * cur.shield
      bubbles.draw(sh >= 0, (s) => {
        const p = (s.p + t * 0.28) % 1
        return { x: FORT.x + Math.cos(s.a + t * 0.2) * s.r, y: FORT.y + p * 5.5, z: FORT.z + Math.sin(s.a + t * 0.2) * s.r, k: s.k * Math.sin(p * Math.PI) * cur.shield }
      })

      // великан просыпается и садится
      const wk = age('wake', t)
      const sit = wk < 0 ? (rig.pivot.rotation.z > 0.002 ? -1 : 0) : ss(clamp((wk - 1.3) / 3.6, 0, 1))
      const now = sit < 0 ? Math.max(0, (rig.lastSit ?? 0) - dt * 0.8) : sit
      rig.lastSit = now
      rig.sit(now)
      setFace(rig.upper, wk > 0.8 ? 'open' : cur.glare > 0.5 ? 'tired' : 'closed')
      if (wk > 0.8 && wk < 2.2) rig.upper.getObjectByName('open').scale.y = 1
      drops.draw(wk > 1.4 && wk < 7, (s) => {
        const q = Math.max(0, wk - 1.5 - s.d)
        const y = s.vy * q - 6 * q * q
        return { x: s.x + s.vx * q, y: Math.max(0, y) + 0.1, z: s.z + s.vz * q, k: q > 0 && y > -0.1 ? 1 : 0 }
      })
      confetti.forEach((c) =>
        c.draw(wk > 3.4, (s) => {
          const p = (s.p + t * 0.11 * s.s) % 1
          return { x: s.x + Math.sin(t + s.a) * 0.6, y: 17 * (1 - p), z: s.z + Math.cos(t * 0.9 + s.a) * 0.6, k: clamp((wk - 3.4) * 1.5, 0, 1) * s.s, rx: t * 3 + s.a, ry: s.a, rz: t * 2.2 * s.s }
        }),
      )
    },
  }
}
