import * as THREE from 'three'

export const sphere = (c, r) => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r

export const ell = (c, r) => (x, y, z) => {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]
  const k0 = Math.hypot(a, b, d), k1 = Math.hypot(a / r[0], b / r[1], d / r[2])
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1
}

// капсула с разными радиусами на концах
export const limb = (a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2]
    const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / L))
    return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h)
  }
}

export const smin = (a, b, k) => {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (b - a)) / k))
  return b + (a - b) * h - k * h * (1 - h)
}

export const blend = (k, ...fs) => (x, y, z) => {
  let d = fs[0](x, y, z)
  for (let i = 1; i < fs.length; i++) d = smin(d, fs[i](x, y, z), k)
  return d
}

export const grad = (f, x, y, z, e = 0.03) =>
  new THREE.Vector3(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize()

// surface nets: гладкая сетка по полю расстояний
export function surfaceNets(f, min, max, s) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / s) + 1)
  const [nx, ny, nz] = n
  const V = new Float32Array(nx * ny * nz)
  const id = (i, j, k) => i + nx * (j + ny * k)
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(min[0] + i * s, min[1] + j * s, min[2] + k * s)

  const cell = new Int32Array(nx * ny * nz).fill(-1)
  const pos = [], nor = [], tri = []
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  const v = new Float32Array(8)
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0
        for (let c = 0; c < 8; c++) {
          v[c] = V[id(i + C[c][0], j + C[c][1], k + C[c][2])]
          if (v[c] < 0) inside++
        }
        if (inside === 0 || inside === 8) continue
        let x = 0, y = 0, z = 0, m = 0
        for (const [a, b] of E) {
          if (v[a] < 0 === v[b] < 0) continue
          const t = v[a] / (v[a] - v[b])
          x += C[a][0] + (C[b][0] - C[a][0]) * t
          y += C[a][1] + (C[b][1] - C[a][1]) * t
          z += C[a][2] + (C[b][2] - C[a][2]) * t
          m++
        }
        const px = min[0] + (i + x / m) * s, py = min[1] + (j + y / m) * s, pz = min[2] + (k + z / m) * s
        cell[id(i, j, k)] = pos.length / 3
        pos.push(px, py, pz)
        const g = grad(f, px, py, pz)
        nor.push(g.x, g.y, g.z)
      }

  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) tri.push(a, c, b, a, d, c)
    else tri.push(a, b, c, a, c, d)
  }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = V[id(i, j, k)] < 0
        if (o !== V[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !o)
        if (o !== V[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !o)
        if (o !== V[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !o)
      }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  geo.setIndex(tri)
  return geo
}
