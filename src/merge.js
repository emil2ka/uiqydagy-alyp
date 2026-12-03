import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonB, basicB, outlineMat } from './toon.js'

// склеивает неподвижные постройки в несколько мешей: по одному на цвет.
// Дыхание груди работает в шейдере, поэтому двигать их по отдельности не нужно.
export function mergeStatic(group) {
  group.updateMatrixWorld(true)
  const inv = group.matrixWorld.clone().invert()
  const buckets = new Map()
  group.traverse((o) => {
    if (!o.isMesh) return
    const m = o.material
    const key = m.userData.line != null ? 'L' + m.userData.line : (m.isMeshToonMaterial ? 'T' : 'B') + m.color.getHexString() + m.side
    if (!buckets.has(key)) buckets.set(key, { m, geos: [] })
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name)
    geo.clearGroups()
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    buckets.get(key).geos.push(geo)
  })
  const out = new THREE.Group()
  for (const { m, geos } of buckets.values()) {
    const line = m.userData.line
    const mat =
      line != null ? outlineMat(line, true)
      : m.isMeshToonMaterial ? toonB({ color: m.color.clone(), side: m.side })
      : basicB({ color: m.color.clone(), side: m.side })
    const mesh = new THREE.Mesh(mergeGeometries(geos), mat)
    mesh.castShadow = mesh.receiveShadow = line == null
    out.add(mesh)
  }
  return out
}
