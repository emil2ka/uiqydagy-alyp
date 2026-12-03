import * as THREE from 'three'
import '@fontsource-variable/nunito'
import './style.css'
import { buildGiant } from './giant.js'
import { buildCity, YAW, ISLETS } from './city.js'
import { buildSea } from './sea.js'
import { uBreath, clamp, lerp, ss } from './toon.js'

const canvas = document.getElementById('c')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap

const scene = new THREE.Scene()
scene.background = new THREE.Color('#5FC3CC')
scene.add(new THREE.HemisphereLight('#ffffff', '#ffd0dd', 1.5))
const sun = new THREE.DirectionalLight('#fff1dc', 1.85)
sun.position.set(-13, 27, 15)
sun.castShadow = true
sun.shadow.mapSize.set(3072, 3072)
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 4, far: 70 })
sun.shadow.bias = -0.0004
sun.shadow.normalBias = 0.045
scene.add(sun)

const world = new THREE.Group()
world.rotation.y = YAW
scene.add(world)
const giant = buildGiant()
world.add(giant.group)
const updateCity = buildCity(world)
const updateSea = buildSea(scene, YAW, ISLETS)

// ---------- маршрут: точки в координатах великана ----------
const HERO = { at: [0.9, 1.4, -0.2], d: 45, el: 43, az: 0, fx: 0.57, fy: 0.57 }
const STOPS = [
  HERO,
  { tag: 'Бүкіл арал', title: 'Денсаулық: тән, жан, қоғам', at: [-1.5, 1, 0], d: 52, el: 56, az: -6 },
  { tag: 'Жүрек алаңы', title: 'Жүрек қозғалысты сүйеді', at: [1.2, 3, 0.2], d: 19, el: 37, az: 8 },
  { tag: 'Өкпе орманы', title: 'Өкпеге таза ауа керек', at: [5.0, 2.8, 0], d: 19, el: 52, az: -26 },
  { tag: 'Асқазан базары', title: 'Табақта не бар?', at: [-0.4, 2.6, 0], d: 17, el: 40, az: -12 },
  { tag: 'Ми обсерваториясы', title: 'Миға да демалыс керек', at: [13.6, 4.6, 0], d: 18, el: 33, az: 34 },
  { tag: 'Көз шамшырақтары', title: 'Көз де шаршайды', at: [11.8, 3.4, 0], d: 27, el: 60, az: 4 },
  { tag: 'Иммунитет қамалы', title: 'Қорғаныс мықты болсын', at: [-8.6, 2.3, 3.0], d: 18, el: 34, az: 8 },
  { tag: 'Алыпты ояту', title: 'Оны біздің әдеттеріміз оятады', at: [0.4, 1.8, 0], d: 45, el: 32, az: 15 },
].map((s) => ({ fx: 0.56, fy: 0.44, ...s, target: new THREE.Vector3(...s.at).applyAxisAngle(new THREE.Vector3(0, 1, 0), YAW) }))

const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300)
const shot = (s) => ({ x: s.target.x, y: s.target.y, z: s.target.z, d: s.d, el: s.el, az: s.az, fx: s.fx, fy: s.fy, wide: s.d > 40 ? 1.62 : 1.25 })

let index = clamp(Number(location.hash.slice(1)) || 0, 0, STOPS.length - 1)
let cur = shot(STOPS[index]), from = cur, to = cur, k = 1, bump = 0

const $ = (id) => document.getElementById(id)
const dots = $('dots')
STOPS.forEach((_, i) => {
  const b = document.createElement('button')
  b.setAttribute('aria-label', i ? `${i}-бет` : 'Басы')
  b.onclick = () => go(i)
  dots.append(b)
})

function ui() {
  const s = STOPS[index]
  $('hero').classList.toggle('gone', index !== 0)
  $('go').classList.toggle('gone', index !== 0)
  $('stop').classList.toggle('gone', index === 0)
  $('nav').classList.toggle('gone', index === 0)
  if (index) {
    $('stag').textContent = s.tag
    $('stitle').textContent = s.title
    $('snum').textContent = `${index} / ${STOPS.length - 1}`
    const card = $('stop')
    card.style.animation = 'none'
    void card.offsetWidth
    card.style.animation = ''
  }
  ;[...dots.children].forEach((b, i) => b.classList.toggle('on', i === index))
}

function go(i) {
  i = clamp(i, 0, STOPS.length - 1)
  if (i === index) return
  index = i
  from = { ...cur }
  to = shot(STOPS[i])
  bump = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) * 0.38
  k = 0
  history.replaceState(null, '', '#' + i)
  ui()
}

addEventListener('hashchange', () => go(Number(location.hash.slice(1)) || 0))
$('go').onclick = () => go(1)
$('next').onclick = () => go(index + 1)
$('prev').onclick = () => go(index - 1)
addEventListener('keydown', (e) => {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(index + 1) }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(index - 1) }
  else if (e.key === 'Escape' || e.key === 'Home') go(0)
  else if (e.code === 'KeyF') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
})

const mouse = { x: 0, y: 0, sx: 0, sy: 0 }
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX / innerWidth - 0.5
  mouse.y = e.clientY / innerHeight - 0.5
})

function resize() {
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
}
addEventListener('resize', resize)
resize()

function frame() {
  const W = innerWidth, H = innerHeight
  if (k < 1) {
    const e = ss(k)
    for (const key in to) cur[key] = lerp(from[key], to[key], e)
  } else cur = { ...to }
  mouse.sx = lerp(mouse.sx, mouse.x, 0.05)
  mouse.sy = lerp(mouse.sy, mouse.y, 0.05)
  const d = cur.d * Math.max(1, cur.wide / camera.aspect) + Math.sin(Math.PI * k) * (k < 1 ? bump : 0)
  const t = clock.elapsed
  const az = THREE.MathUtils.degToRad(cur.az + Math.sin(t * 0.21) * 0.9 + mouse.sx * 5)
  const el = THREE.MathUtils.degToRad(cur.el + mouse.sy * 3)
  camera.position.set(cur.x + d * Math.sin(az) * Math.cos(el), cur.y + d * Math.sin(el), cur.z + d * Math.cos(az) * Math.cos(el))
  camera.lookAt(cur.x, cur.y, cur.z)
  const fx = camera.aspect < 1 ? 0.5 : cur.fx
  camera.setViewOffset(W, H, (0.5 - fx) * W, (0.5 - cur.fy) * H, W, H)
}

// удары сердца: «тук-тук»
const beatAt = (t) => {
  const p = (t % 1.1) / 1.1
  const g = (c, w) => Math.exp(-(((p - c) / w) ** 2))
  return g(0.1, 0.045) + 0.65 * g(0.32, 0.05)
}

const clock = { elapsed: 0, last: performance.now() }
function loop(now) {
  const dt = Math.min(0.05, (now - clock.last) / 1000)
  clock.last = now
  clock.elapsed += dt
  const t = clock.elapsed
  if (k < 1) k = Math.min(1, k + dt / 1.7)
  const p = (t % 5.4) / 5.4
  const breath = p < 0.42 ? ss(p / 0.42) : 1 - ss((p - 0.42) / 0.58)
  uBreath.value = breath * 0.4
  giant.mouth.scale.set(0.95 - breath * 0.25, 0.9 - breath * 0.45, 0.3)
  updateCity(t, dt, beatAt(t))
  updateSea(t)
  frame()
  renderer.render(scene, camera)
  document.body.classList.add('ready')
}
ui()
renderer.setAnimationLoop(loop)
