import * as THREE from 'three'
import { mesh, toon, at, ball, cyl, cone, rbox, INK } from './toon.js'

// значки карт собраны из простых фигур; одни и те же объекты рисуются на картах и падают с неба в бою
const G = () => new THREE.Group()
const flat = (color, extra) => new THREE.MeshBasicMaterial({ color, ...extra })
const ink = flat(INK)
const white = flat('#ffffff')
const O = { ol: 0.045 }
const o = { ol: 0.03 }

const box = (g, w, h, d, color, x, y, z, r = 0.1, opt = O) => at(mesh(rbox(w, h, d, r), color, opt), x, y, z, g)
const orb = (g, r, color, x, y, z, opt = o) => at(mesh(ball(r, 20, 14), color, opt), x, y, z, g)
const tube = (g, rt, rb, h, color, x, y, z, opt = O) => at(mesh(cyl(rt, rb, h, 24), color, opt), x, y, z, g)
const arc = (g, r, thick, angle, color, x, y, z, rz = 0) => {
  const m = at(new THREE.Mesh(new THREE.TorusGeometry(r, thick, 8, 24, angle), flat(color)), x, y, z, g)
  m.rotation.z = rz
  return m
}
function eyes(g, y, z, spread, r, closed = false) {
  for (const s of [-1, 1]) {
    if (closed) arc(g, r * 1.2, r * 0.42, Math.PI, INK, s * spread, y, z, Math.PI)
    else {
      at(new THREE.Mesh(ball(r, 10, 8), ink), s * spread, y, z, g)
      at(new THREE.Mesh(ball(r * 0.35, 6, 5), white), s * spread + r * 0.35, y + r * 0.35, z + r * 0.8, g)
    }
  }
}
const extrude = (pts, depth, color, ol = 0.03) => {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 })
  geo.translate(0, 0, -depth / 2)
  return mesh(geo, color, { ol })
}
export const zed = (color) => extrude([[-0.5, 0.5], [0.5, 0.5], [0.5, 0.27], [-0.12, -0.27], [0.5, -0.27], [0.5, -0.5], [-0.5, -0.5], [-0.5, -0.27], [0.12, 0.27], [-0.5, 0.27]], 0.18, color)
export const bolt = (color) => extrude([[0.12, 0.8], [-0.45, -0.1], [-0.05, -0.06], [-0.22, -0.8], [0.5, 0.18], [0.08, 0.14], [0.4, 0.8]], 0.16, color)

export function sodaCan(body = '#FF4D5E') {
  const g = G()
  tube(g, 0.55, 0.55, 1.55, body, 0, 0, 0)
  tube(g, 0.57, 0.57, 0.45, '#FFF8EE', 0, -0.02, 0, o)
  for (const y of [-0.8, 0.8]) tube(g, 0.48, 0.48, 0.11, '#D9E2EC', 0, y, 0, o)
  const s = tube(g, 0.06, 0.06, 1.0, '#FFD43B', -0.2, 1.2, 0, o)
  s.rotation.z = 0.35
  return g
}

export function stormCloud() {
  const g = G()
  for (const [x, y, z, r] of [[0, 0, 0, 0.62], [0.62, -0.1, 0.1, 0.45], [-0.64, -0.12, 0, 0.43], [0.22, 0.3, -0.15, 0.45], [-0.28, 0.18, 0.2, 0.38]])
    orb(g, r, '#6A628F', x, y, z, O).scale.y = 0.75
  const b = bolt('#FFE45C')
  b.scale.setScalar(0.62)
  at(b, 0.05, -0.75, 0.3, g)
  eyes(g, 0.02, 0.62, 0.2, 0.07)
  for (const s of [-1, 1]) at(new THREE.Mesh(rbox(0.24, 0.06, 0.06, 0.02), ink), s * 0.2, 0.17, 0.63, g).rotation.z = s * 0.4
  return g
}

export function phoneObj() {
  const g = G()
  box(g, 1.05, 1.85, 0.22, '#3B2F5E', 0, 0, 0, 0.16)
  at(new THREE.Mesh(rbox(0.85, 1.55, 0.05, 0.02), flat('#8FE3FF')), 0, 0, 0.13, g)
  for (let i = 0; i < 3; i++) at(new THREE.Mesh(rbox(0.6, 0.22, 0.03, 0.01), white), -0.03, 0.42 - i * 0.38, 0.17, g)
  orb(g, 0.24, '#FF4568', 0.52, 0.86, 0.15)
  return g
}

const ICONS = {
  soap() {
    const g = G()
    box(g, 1.7, 0.75, 1.0, '#FF8FC0', 0, -0.4, 0, 0.34).rotation.z = 0.12
    for (const [x, y, z, r] of [[-0.55, 0.35, 0.2, 0.36], [0.15, 0.62, 0, 0.46], [0.72, 0.25, 0.3, 0.26], [-0.05, 0.15, 0.5, 0.2], [0.8, 0.9, -0.1, 0.17]]) {
      orb(g, r, '#E6FBFF', x, y, z)
      at(new THREE.Mesh(ball(r * 0.17, 8, 6), white), x - r * 0.35, y + r * 0.38, z + r * 0.88, g)
    }
    return g
  },
  pill() {
    const g = G(), p = G()
    for (const [s, c] of [[1, '#FF5D78'], [-1, '#FFF8EE']]) {
      tube(p, 0.44, 0.44, 0.7, c, 0, s * 0.35, 0)
      orb(p, 0.44, c, 0, s * 0.7, 0, O)
    }
    p.rotation.z = -0.75
    g.add(p)
    tube(g, 0.38, 0.38, 0.22, '#FFD43B', 0.68, -0.68, 0.35).rotation.x = Math.PI / 2 - 0.3
    return g
  },
  window() {
    const g = G()
    box(g, 1.7, 1.9, 0.16, '#FFF8EE', 0, 0, -0.1, 0.1)
    box(g, 1.42, 1.62, 0.08, '#8FDCFF', 0, 0, 0.0, 0.05, o)
    const leaf = G()
    box(leaf, 0.72, 1.62, 0.08, '#C8F0FF', 0.36, 0, 0, 0.05, o)
    box(leaf, 0.72, 0.09, 0.12, '#FFF8EE', 0.36, 0, 0.02, 0.03, o)
    leaf.position.set(-0.72, 0, 0.1)
    leaf.rotation.y = -0.85
    g.add(leaf)
    box(g, 0.1, 1.62, 0.12, '#FFF8EE', 0, 0, 0.05, 0.03, o)
    for (const [x, y, r] of [[0.2, 0.42, 0.3], [0.45, -0.05, 0.38], [0.15, -0.55, 0.26]]) {
      arc(g, r, 0.065, Math.PI * 1.35, '#2FB5C9', x + 0.15, y, 0.5, -0.4)
    }
    return g
  },
  school() {
    const g = G()
    box(g, 1.35, 1.55, 0.7, '#5B86F5', -0.2, -0.1, 0, 0.42)
    box(g, 0.95, 0.65, 0.2, '#FFD43B', -0.2, -0.43, 0.4, 0.18)
    arc(g, 0.34, 0.09, Math.PI, '#3D5FC4', -0.2, 0.66, 0)
    const th = G()
    tube(th, 0.16, 0.16, 1.45, '#FFFFFF', 0, 0.18, 0)
    orb(th, 0.31, '#FF4568', 0, -0.62, 0, O)
    at(new THREE.Mesh(cyl(0.075, 0.075, 1.0, 12), flat('#FF4568')), 0, -0.08, 0.15, th)
    th.position.set(0.62, 0, 0.62)
    th.rotation.z = -0.45
    g.add(th)
    return g
  },
  syringe() {
    const g = G(), s = G()
    tube(s, 0.33, 0.33, 1.15, '#BFF0FF', 0, 0, 0)
    at(new THREE.Mesh(cyl(0.345, 0.345, 0.48, 24), flat('#4FD08A')), 0, -0.25, 0, s)
    for (let i = 0; i < 4; i++) at(new THREE.Mesh(rbox(0.22, 0.035, 0.03, 0.01), ink), -0.08, -0.3 + i * 0.22, 0.345, s)
    tube(s, 0.46, 0.46, 0.11, '#5B86F5', 0, 0.62, 0, o)
    tube(s, 0.08, 0.08, 0.5, '#FFF8EE', 0, 0.9, 0, o)
    tube(s, 0.32, 0.32, 0.12, '#5B86F5', 0, 1.16, 0, o)
    tube(s, 0.13, 0.17, 0.2, '#FF8A3D', 0, -0.68, 0, o)
    tube(s, 0.025, 0.025, 0.55, '#8A93AD', 0, -1.03, 0, { ol: 0.018 })
    s.rotation.z = -0.8
    g.add(s)
    return g
  },
  bed() {
    const g = G()
    box(g, 1.95, 0.34, 1.15, '#B97A56', 0, -0.62, 0)
    box(g, 0.24, 1.15, 1.2, '#B97A56', -1.0, -0.25, 0)
    box(g, 0.2, 0.7, 1.2, '#B97A56', 1.0, -0.48, 0)
    box(g, 1.8, 0.3, 1.05, '#FFF8EE', 0.02, -0.33, 0)
    box(g, 0.55, 0.28, 0.8, '#FFFFFF', -0.58, -0.08, 0, 0.14)
    box(g, 1.12, 0.36, 1.12, '#8A74F0', 0.36, -0.18, 0, 0.17)
    for (const [x, y, k] of [[-0.2, 0.42, 0.34], [0.27, 0.7, 0.44], [0.82, 1.02, 0.55]]) at(zed('#FFD43B'), x, y, 0.1, g).scale.setScalar(k)
    return g
  },
  energy() {
    const g = G()
    tube(g, 0.48, 0.48, 1.85, '#3B2F5E', 0, 0, 0)
    for (const y of [-0.96, 0.96]) tube(g, 0.4, 0.4, 0.11, '#D9E2EC', 0, y, 0, o)
    tube(g, 0.5, 0.5, 0.14, '#7CE84F', 0, 0.6, 0, o)
    tube(g, 0.5, 0.5, 0.14, '#7CE84F', 0, -0.6, 0, o)
    at(bolt('#FFE45C'), 0, 0, 0.55, g).scale.setScalar(0.65)
    for (const [x, y, k] of [[-0.85, 0.5, 0.35], [0.88, -0.35, 0.42]]) at(bolt('#FF8A3D'), x, y, 0, g).scale.setScalar(k)
    return g
  },
  lamp() {
    const g = G()
    for (const s of [-1, 1]) box(g, 0.82, 0.12, 0.95, '#FFF8EE', s * 0.42 - 0.2, -0.72, 0.15, 0.05).rotation.z = s * 0.13
    box(g, 1.75, 0.1, 1.05, '#FF6B8A', -0.2, -0.86, 0.15, 0.04, o)
    tube(g, 0.28, 0.34, 0.14, '#4A3A7E', 0.78, -0.76, -0.3)
    tube(g, 0.055, 0.055, 1.05, '#4A3A7E', 0.78, -0.22, -0.3, o)
    const head = at(mesh(cone(0.46, 0.55, 22), '#FF8A3D', O), 0.52, 0.33, -0.2, g)
    head.rotation.z = -0.7
    orb(g, 0.19, '#FFF27A', 0.36, 0.1, -0.12)
    const moon = new THREE.Shape()
    moon.absarc(0, 0, 0.5, Math.PI * 0.42, Math.PI * 1.58, false)
    moon.absarc(0.26, 0, 0.4, Math.PI * 1.42, Math.PI * 0.58, true)
    at(mesh(new THREE.ExtrudeGeometry(moon, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }), '#FFE15A', o), -0.52, 0.55, -0.3, g).rotation.z = -0.3
    return g
  },
  books() {
    const g = G()
    ;[['#5B86F5', 0.1], ['#FF6B8A', -0.14], ['#4FD08A', 0.07]].forEach(([c, r], i) => {
      const b = G()
      box(b, 1.6, 0.36, 1.05, c, 0, 0, 0, 0.08)
      box(b, 1.45, 0.22, 0.1, '#FFF8EE', 0.04, 0, 0.5, 0.04, o)
      b.position.y = -0.72 + i * 0.4
      b.rotation.y = r
      g.add(b)
    })
    const clock = G()
    tube(clock, 0.48, 0.48, 0.2, '#FFD43B', 0, 0, 0).rotation.x = Math.PI / 2
    tube(clock, 0.37, 0.37, 0.05, '#FFF8EE', 0, 0, 0.11, { ol: 0 }).rotation.x = Math.PI / 2
    at(new THREE.Mesh(rbox(0.07, 0.28, 0.04, 0.02), ink), 0, 0.1, 0.16, clock)
    at(new THREE.Mesh(rbox(0.22, 0.07, 0.04, 0.02), ink), 0.08, 0, 0.16, clock)
    at(clock, 0.2, 0.72, 0.1, g)
    return g
  },
  breath() {
    const g = G()
    orb(g, 0.72, '#FFC7A0', -0.42, 0, 0, O)
    const cap = at(mesh(new THREE.SphereGeometry(0.76, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.4), '#6B4486', o), -0.42, 0.03, -0.02, g)
    cap.rotation.z = 0.25
    const f = G()
    eyes(f, 0.08, 0.7, 0.24, 0.085, true)
    for (const s of [-1, 1]) at(new THREE.Mesh(ball(0.12, 10, 8), flat('#FF8FA8')), s * 0.4, -0.15, 0.58, f).scale.set(1, 0.65, 0.4)
    at(new THREE.Mesh(ball(0.09, 10, 8), flat('#7A2E52')), 0.05, -0.28, 0.68, f)
    f.position.x = -0.42
    g.add(f)
    for (const [x, y, r] of [[0.48, -0.32, 0.16], [0.78, -0.12, 0.25], [1.05, 0.28, 0.34]]) orb(g, r, '#CDF3FF', x, y, 0.25)
    return g
  },
  talk() {
    const g = G()
    const bubble = (color, w, h, x, y, z, dir) => {
      const b = G()
      box(b, w, h, 0.34, color, 0, 0, 0, 0.3)
      const tail = at(mesh(cone(0.2, 0.42, 4), color, o), dir * w * 0.22, -h / 2 - 0.1, 0, b)
      tail.rotation.z = Math.PI + dir * 0.45
      for (let i = -1; i <= 1; i++) at(new THREE.Mesh(ball(0.095, 10, 8), color === '#FFF8EE' ? ink : white), i * 0.3, 0, 0.2, b)
      at(b, x, y, z, g)
    }
    bubble('#FF8A3D', 1.35, 0.85, -0.3, 0.45, -0.2, -1)
    bubble('#FFF8EE', 1.35, 0.85, 0.32, -0.35, 0.3, 1)
    return g
  },
  juice() {
    const g = G()
    box(g, 1.1, 1.5, 0.8, '#FF9F1C', 0, -0.18, 0, 0.09)
    const roof = at(mesh(new THREE.CylinderGeometry(0.47, 0.47, 1.1, 3), '#FFF8EE', O), 0, 0.77, 0, g)
    roof.rotation.z = Math.PI / 2
    roof.scale.set(1, 1, 0.98)
    tube(g, 0.36, 0.36, 0.08, '#FFD43B', 0, -0.2, 0.42, o).rotation.x = Math.PI / 2
    const leaf = orb(g, 0.18, '#59C96B', 0.24, 0.2, 0.46)
    leaf.scale.set(1.3, 0.6, 0.3)
    leaf.rotation.z = 0.6
    tube(g, 0.065, 0.065, 0.75, '#5B86F5', 0.3, 1.25, 0, o).rotation.z = -0.35
    return g
  },
  water() {
    const g = G()
    tube(g, 0.62, 0.46, 1.2, '#4FB8FF', 0, -0.28, 0)
    const glass = at(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.5, 1.75, 28, 1, true), flat('#E8FAFF', { transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false })), 0, -0.02, 0, g)
    glass.renderOrder = 2
    at(mesh(new THREE.TorusGeometry(0.72, 0.045, 8, 36), '#FFFFFF', o), 0, 0.86, 0, g).rotation.x = Math.PI / 2
    box(g, 0.34, 0.34, 0.34, '#D8F6FF', -0.15, 0.38, 0.1, 0.08, o).rotation.set(0.5, 0.6, 0.3)
    for (const [x, y, r] of [[0.82, 0.55, 0.14], [0.95, 0.12, 0.09]]) orb(g, r, '#4FB8FF', x, y, 0.2)
    return g
  },
  soda() {
    const g = G()
    at(sodaCan(), -0.2, -0.12, 0, g)
    for (const [x, y, z, r] of [[0.68, -0.72, 0.3, 0.2], [0.78, -0.28, 0.2, 0.6], [0.5, -0.74, 0.75, 1.1]]) box(g, 0.38, 0.38, 0.38, '#FFFFFF', x, y, z, 0.07, o).rotation.set(r, r * 2, 0.1)
    return g
  },
  bowl() {
    const g = G()
    const b = at(mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#5B86F5', O), 0, 0.12, 0, g)
    b.scale.y = 0.85
    tube(g, 0.99, 0.99, 0.12, '#FFE9B8', 0, 0.12, 0, o)
    at(mesh(new THREE.TorusGeometry(1.0, 0.07, 8, 40), '#FFF8EE', o), 0, 0.16, 0, g).rotation.x = Math.PI / 2
    for (const [x, z, c] of [[-0.35, 0.25, '#FF4568'], [0.12, 0.45, '#8A63D2'], [0.35, -0.05, '#FF4568'], [-0.05, -0.25, '#8A63D2'], [-0.5, -0.2, '#FF9F1C']]) orb(g, 0.17, c, x, 0.28, z)
    const sp = tube(g, 0.065, 0.065, 1.25, '#D9E2EC', 0.78, 0.68, 0, o)
    sp.rotation.z = -0.8
    return g
  },
  diet() {
    const g = G(), p = G()
    tube(p, 1.0, 0.85, 0.14, '#FFF8EE', 0, 0, 0)
    at(mesh(new THREE.TorusGeometry(0.62, 0.035, 8, 40), '#D9E2EC', { ol: 0 }), 0, 0.09, 0, p).rotation.x = Math.PI / 2
    p.rotation.x = 1.15
    g.add(p)
    for (const s of [-1, 1]) box(g, 1.9, 0.28, 0.22, '#FF4568', 0, 0, 0.55, 0.1).rotation.z = s * 0.78
    return g
  },
  veg() {
    const g = G()
    orb(g, 0.55, '#FF5660', -0.38, -0.35, 0.2, O).scale.set(1.05, 0.95, 1)
    tube(g, 0.045, 0.045, 0.28, '#7A5240', -0.38, 0.24, 0.2, o)
    const l = orb(g, 0.18, '#59C96B', -0.18, 0.29, 0.2)
    l.scale.set(1.2, 0.35, 0.65)
    l.rotation.z = 0.4
    const car = at(mesh(cone(0.32, 1.45, 20), '#FF9F1C', O), 0.48, -0.28, 0.3, g)
    car.rotation.z = Math.PI + 0.55
    for (const r of [-0.35, 0.05, 0.45]) {
      const leaf = orb(g, 0.12, '#4FBF5E', 0.86 + r * 0.25, 0.43 + (r === 0.05 ? 0.14 : 0), 0.3)
      leaf.scale.set(0.75, 2, 0.75)
      leaf.rotation.z = -0.55 - r
    }
    tube(g, 0.17, 0.22, 0.55, '#A9DE72', 0.02, 0.38, -0.4, o)
    for (const [x, y, r] of [[0.02, 0.88, 0.36], [-0.34, 0.68, 0.26], [0.38, 0.7, 0.26]]) orb(g, r, '#2FA862', x, y, -0.4)
    return g
  },
  vape() {
    const g = G(), v = G()
    box(v, 0.52, 1.55, 0.36, '#4A3A6E', 0, 0, 0, 0.18)
    box(v, 0.28, 0.34, 0.24, '#D9E2EC', 0, 0.92, 0, 0.08, o)
    at(new THREE.Mesh(ball(0.12, 10, 8), flat('#7CF0FF')), 0, -0.4, 0.2, v)
    v.rotation.z = 0.5
    v.position.set(0.38, -0.35, 0)
    g.add(v)
    for (const [x, y, r] of [[-0.18, 0.55, 0.27], [-0.58, 0.72, 0.4], [-0.62, 0.22, 0.28], [-0.14, 0.92, 0.25]]) orb(g, r, '#B9B3C6', x, y, 0)
    const f = G()
    eyes(f, 0.74, 0.4, 0.13, 0.065)
    arc(f, 0.1, 0.032, Math.PI, INK, 0, 0.52, 0.4)
    f.position.x = -0.55
    g.add(f)
    return g
  },
  sneaker() {
    const g = G(), s = G()
    box(s, 1.85, 0.26, 0.82, '#FFF8EE', 0, -0.48, 0, 0.12)
    box(s, 1.75, 0.46, 0.76, '#FF6B3D', 0.01, -0.17, 0, 0.23)
    box(s, 0.85, 0.75, 0.76, '#FF6B3D', -0.45, 0.14, 0, 0.3)
    orb(s, 0.4, '#FFD43B', 0.58, -0.15, 0, o).scale.set(1, 0.65, 0.98)
    box(s, 0.55, 0.12, 0.8, '#4A3A6E', -0.47, 0.52, 0, 0.05, o)
    for (let i = 0; i < 3; i++) box(s, 0.1, 0.09, 0.8, '#FFFFFF', -0.05 + i * 0.22, 0.3 - i * 0.14, 0, 0.03, { ol: 0.018 }).rotation.z = 0.9
    s.rotation.z = 0.2
    s.position.x = 0.15
    g.add(s)
    for (let i = 0; i < 3; i++) box(g, 0.55 - i * 0.1, 0.09, 0.09, '#5AA9FF', -1.1 + i * 0.12, -0.05 - i * 0.28, 0, 0.04, o)
    return g
  },
  phone() {
    const g = phoneObj()
    g.rotation.z = -0.28
    const w = G()
    w.add(g)
    for (const [x, y, k] of [[0.8, 0.2, 0.28], [-0.82, -0.45, 0.34]]) at(zed('#8A74F0'), x, y, 0.2, w).scale.setScalar(k)
    return w
  },
  park() {
    const g = G()
    tube(g, 1.25, 1.35, 0.2, '#86DE8E', 0, -0.85, 0)
    tube(g, 0.1, 0.14, 0.75, '#9A6B55', -0.25, -0.4, -0.4, o)
    for (const [x, y, r] of [[-0.25, 0.35, 0.55], [0.12, 0.12, 0.36], [-0.62, 0.15, 0.32]]) orb(g, r, '#3DBB78', x, y, -0.4, O)
    for (const [x, c] of [[0.2, '#FF8FC0'], [0.82, '#FFD43B']]) {
      const p = G()
      orb(p, 0.31, c, 0, 0, 0, O)
      eyes(p, 0.07, 0.29, 0.11, 0.055)
      arc(p, 0.09, 0.028, Math.PI, INK, 0, -0.06, 0.3, Math.PI)
      at(p, x, -0.44, 0.45, g)
    }
    orb(g, 0.26, '#FFD43B', 0.85, 0.75, -0.5)
    return g
  },
  tv() {
    const g = G()
    box(g, 1.9, 1.38, 0.7, '#8A74F0', 0, -0.18, 0, 0.26)
    at(new THREE.Mesh(rbox(1.45, 1.0, 0.06, 0.12), flat('#2E2346')), -0.08, -0.18, 0.35, g)
    at(extrude([[-0.22, -0.28], [0.3, 0], [-0.22, 0.28]], 0.08, '#FF4568', 0), -0.1, -0.18, 0.43, g)
    for (const s of [-1, 1]) {
      tube(g, 0.035, 0.035, 0.7, '#4A3A6E', s * 0.25, 0.78, 0, o).rotation.z = -s * 0.65
      orb(g, 0.11, '#FFD43B', s * 0.46, 1.04, 0)
      box(g, 0.2, 0.22, 0.4, '#4A3A6E', s * 0.55, -0.95, 0, 0.06, o)
    }
    return g
  },
  eye() {
    const g = G()
    orb(g, 1.0, '#FFFFFF', 0, 0, 0, O).scale.set(1.15, 0.78, 0.45)
    orb(g, 0.47, '#3FA9E0', 0, 0, 0.36, o).scale.z = 0.35
    at(new THREE.Mesh(ball(0.24, 16, 12), ink), 0, 0, 0.5, g).scale.z = 0.4
    at(new THREE.Mesh(ball(0.1, 10, 8), white), 0.13, 0.14, 0.6, g)
    for (const a of [-0.7, -0.24, 0.24, 0.7]) box(g, 0.09, 0.36, 0.09, '#4A3A6E', Math.sin(a) * 1.2, Math.cos(a) * 0.86 + 0.12, 0, 0.04, o).rotation.z = -a
    for (const [x, y, r] of [[0.92, -0.72, 0.17], [-0.9, -0.74, 0.11]]) at(mesh(new THREE.OctahedronGeometry(r), '#FFE15A', o), x, y, 0.2, g)
    return g
  },
}

export function buildIcon(name) {
  return ICONS[name]()
}

// картинки для карт: каждый значок один раз рисуется во внеэкранном canvas
export function renderIcons(names, size = 280) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(size, size, false)
  const scene = new THREE.Scene()
  const sun = new THREE.DirectionalLight('#fff1dc', 1.85)
  sun.position.set(-3, 6, 5)
  scene.add(new THREE.HemisphereLight('#ffffff', '#ffd0dd', 1.5), sun)
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60)
  camera.position.set(1.6, 2.1, 7.2)
  camera.lookAt(0, 0, 0)
  const fit = new THREE.Box3(), mid = new THREE.Vector3(), dim = new THREE.Vector3()
  const out = {}
  for (const name of new Set(names)) {
    const icon = buildIcon(name)
    const holder = new THREE.Group()
    holder.add(icon)
    holder.rotation.y = 0.08
    holder.updateMatrixWorld(true)
    fit.setFromObject(holder)
    fit.getCenter(mid)
    fit.getSize(dim)
    const k = 2.45 / Math.max(dim.x, dim.y, 1.9)
    holder.scale.setScalar(k)
    holder.position.copy(mid).multiplyScalar(-k)
    scene.add(holder)
    renderer.render(scene, camera)
    out[name] = renderer.domElement.toDataURL('image/png')
    scene.remove(holder)
  }
  renderer.dispose()
  renderer.forceContextLoss()
  return out
}
