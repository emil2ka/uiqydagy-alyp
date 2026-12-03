import * as THREE from 'three'
import { mesh, at, ball } from './toon.js'

const X0 = -40, Z0 = -30, W = 80, H = 60, NX = 400, NZ = 300

// карта расстояний до берега — по ней рисуется пена и мелководье
export function shoreMap(land) {
  const d = new Float32Array(NX * NZ)
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) d[j * NX + i] = land(X0 + ((i + 0.5) / NX) * W, Z0 + ((j + 0.5) / NZ) * H) ? 0 : 1e6
  const step = W / NX
  const relax = (i, j, di, dj, cost) => {
    const a = i + di, b = j + dj
    if (a < 0 || b < 0 || a >= NX || b >= NZ) return
    const v = d[b * NX + a] + cost
    if (v < d[j * NX + i]) d[j * NX + i] = v
  }
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      relax(i, j, -1, 0, step); relax(i, j, 0, -1, step); relax(i, j, -1, -1, step * 1.414); relax(i, j, 1, -1, step * 1.414)
    }
  for (let j = NZ - 1; j >= 0; j--)
    for (let i = NX - 1; i >= 0; i--) {
      relax(i, j, 1, 0, step); relax(i, j, 0, 1, step); relax(i, j, 1, 1, step * 1.414); relax(i, j, -1, 1, step * 1.414)
    }
  const px = Uint8Array.from(d, (v) => Math.min(255, (v / 6) * 255))
  const t = new THREE.DataTexture(px, NX, NZ, THREE.RedFormat)
  t.magFilter = t.minFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}

export function buildSea(scene) {
  const uniforms = {
    uDist: { value: null },
    uDist2: { value: null },
    uMix: { value: 0 },
    uNight: { value: 0 },
    uTime: { value: 0 },
    uShallow: { value: new THREE.Color('#A8F0E4') },
    uMid: { value: new THREE.Color('#47C3D0') },
    uDeep: { value: new THREE.Color('#2784B8') },
  }
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `
        uniform sampler2D uDist, uDist2; uniform float uTime, uMix, uNight; uniform vec3 uShallow, uMid, uDeep; varying vec2 vW;
        void main(){
          vec2 uv = (vW - vec2(${X0}.0, ${Z0}.0)) / vec2(${W}.0, ${H}.0);
          float d = (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? mix(texture2D(uDist, uv).r, texture2D(uDist2, uv).r, uMix) * 6.0 : 6.0;
          float r = length((vW - vec2(1.0, -1.0)) * vec2(0.75, 1.0));
          vec3 col = mix(uMid, uDeep, smoothstep(9.0, 40.0, r));
          col = mix(uShallow, col, smoothstep(0.3, 3.1, d));
          float wob = 0.07 * sin(uTime * 2.1 + vW.x * 2.3) + 0.06 * sin(uTime * 1.7 + vW.y * 2.9);
          col = mix(col, uShallow, 0.45 * (1.0 - smoothstep(1.7, 1.76, d + wob * 1.6)));
          float foam = 1.0 - smoothstep(0.34, 0.4, d + wob);
          float ph = fract(uTime * 0.2);
          float ring = (1.0 - smoothstep(0.05, 0.09, abs(d + wob * 0.8 - 0.5 - ph * 1.6))) * (1.0 - ph);
          vec2 g = vW / vec2(3.6, 2.3);
          g.x += floor(g.y) * 0.47 + uTime * 0.05 * (mod(floor(g.y), 2.0) * 2.0 - 1.0);
          vec2 id = floor(g);
          float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
          vec2 q = (fract(g) - 0.5) * vec2(3.6, 2.3) - vec2(h - 0.5, fract(h * 7.3) - 0.5) * vec2(1.4, 1.0);
          float arc = abs(q.y - 0.085 * sin(q.x * 7.5 + uTime * 1.5 + h * 6.0));
          float dash = step(0.5, h) * (1.0 - smoothstep(0.035, 0.06, arc)) * (1.0 - smoothstep(0.3, 0.55, abs(q.x))) * smoothstep(1.9, 2.6, d);
          col = mix(col, vec3(1.0), clamp(foam * 0.97 + ring * 0.8 + dash * 0.6, 0.0, 1.0));
          col = mix(col, col * vec3(0.2, 0.25, 0.55) + vec3(0.004, 0.006, 0.03), uNight);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  )
  scene.add(water)

  const shade = new THREE.Mesh(new THREE.PlaneGeometry(90, 70).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#13587A', opacity: 0.2, depthWrite: false }))
  shade.position.y = 0.015
  shade.receiveShadow = true
  scene.add(shade)

  const clouds = [[-31, 7, -6, 1.15], [13, 9, -20, 1.0], [-24, 6, 14, 0.8], [25, 7, 9, 0.9], [-1, 8, -22, 0.75]].map(([x, y, z, s]) => {
    const c = new THREE.Group()
    for (const [px, py, pz, r] of [[0, 0, 0, 1.25], [1.35, -0.2, 0.2, 0.9], [-1.35, -0.25, 0.1, 0.85], [0.55, 0.45, -0.3, 0.9], [-0.55, 0.2, 0.5, 0.75]]) {
      const b = at(mesh(ball(r, 20, 14), '#FFFFFF', { ol: 0.06, receive: false }), px, py, pz, c)
      b.scale.y = 0.72
    }
    c.scale.setScalar(s)
    at(c, x, y, z, scene)
    return { c, x, s }
  })

  return {
    update(t) {
      uniforms.uTime.value = t
      clouds.forEach((k, i) => (k.c.position.x = k.x + Math.sin(t * 0.07 + i * 2) * 2.2))
    },
    setMaps(a, b = a) {
      uniforms.uDist.value = a
      uniforms.uDist2.value = b
    },
    set mix(v) { uniforms.uMix.value = v },
    set night(v) { uniforms.uNight.value = v },
    set clouds(v) { for (const k of clouds) k.c.visible = v },
  }
}
