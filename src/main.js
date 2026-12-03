import * as THREE from 'three'
import '@fontsource-variable/nunito'
import './style.css'
import { buildGiant, makeRig, bodyAll, bodyLow } from './giant.js'
import { buildCity, YAW, ISLETS } from './city.js'
import { buildSea, shoreMap } from './sea.js'
import { createFx } from './fx.js'
import { createGame } from './game.js'
import { SLIDES } from './slides.js'
import { uBreath, faceCamera, clamp, lerp, ss } from './toon.js'

const $ = (id) => document.getElementById(id)
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap

const scene = new THREE.Scene()
scene.background = new THREE.Color('#5FC3CC')
const hemi = new THREE.HemisphereLight('#ffffff', '#ffd0dd', 1.5)
const sun = new THREE.DirectionalLight('#fff1dc', 1.85)
sun.position.set(-13, 27, 15)
sun.castShadow = true
sun.shadow.mapSize.set(3072, 3072)
sun.shadow.bias = -0.0004
sun.shadow.normalBias = 0.045
scene.add(hemi, sun)
function shadowArea(r) {
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 4, far: 90 })
  sun.shadow.camera.updateProjectionMatrix()
}
shadowArea(25)

const world = new THREE.Group()
world.rotation.y = YAW
scene.add(world)
const giant = buildGiant()
const city = buildCity()
const rig = makeRig([giant.lower, city.low], [giant.upper, city.up])
const extra = new THREE.Group()
world.add(rig.root, city.sea, extra)
const sea = buildSea(scene)
const c = Math.cos(YAW), sn = Math.sin(YAW)
const landOf = (sdf) => (wx, wz) => {
  const x = c * wx - sn * wz, z = sn * wx + c * wz
  return (Math.abs(x) < 19 && Math.abs(z) < 8 && sdf(x, 0.05, z) < 0) || ISLETS.some((o) => Math.hypot(x - o.x, z - o.z) < o.r)
}
const shores = [shoreMap(landOf(bodyAll)), shoreMap(landOf(bodyLow))]
sea.setMaps(...shores)
const fx = createFx({ rig, city, extra })
const heart = city.refs.plaza.getObjectByName('heart')

// ---------- камера ----------
const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400)
const UPV = new THREE.Vector3(0, 1, 0)
const shot = (s) => {
  const p = new THREE.Vector3(...s.at).applyAxisAngle(UPV, YAW)
  return { x: p.x, y: p.y, z: p.z, d: s.d, el: s.el, az: s.az, fx: s.fx ?? 0.56, fy: s.fy ?? 0.45, wide: s.d > 40 ? 1.62 : 1.25 }
}
const cam = { cur: null, from: null, to: null, k: 1, bump: 0, dur: 1.7 }
function fly(s, instant = false) {
  const to = shot(s)
  if (!cam.cur || instant) {
    cam.cur = { ...to }
    cam.to = to
    cam.k = 1
    return
  }
  if (cam.to && Object.keys(to).every((key) => cam.to[key] === to[key])) return
  cam.from = { ...cam.cur }
  cam.to = to
  cam.k = 0
  cam.bump = Math.hypot(to.x - cam.from.x, to.y - cam.from.y, to.z - cam.from.z) * 0.36
  cam.dur = Math.abs(to.el - cam.from.el) > 20 || Math.abs(to.az - cam.from.az) > 40 ? 3.4 : 1.7
}
const mouse = { x: 0, y: 0, sx: 0, sy: 0 }
addEventListener('pointermove', (e) => {
  mouse.x = e.clientX / innerWidth - 0.5
  mouse.y = e.clientY / innerHeight - 0.5
})
function aim(v, t, extraD = 0) {
  const W = innerWidth, H = innerHeight
  mouse.sx = lerp(mouse.sx, mouse.x, 0.05)
  mouse.sy = lerp(mouse.sy, mouse.y, 0.05)
  const d = v.d * Math.max(1, v.wide / camera.aspect) + extraD
  const az = THREE.MathUtils.degToRad(v.az + Math.sin(t * 0.21) * 0.8 + mouse.sx * 4)
  const el = THREE.MathUtils.degToRad(v.el + mouse.sy * 2.5)
  camera.position.set(v.x + d * Math.sin(az) * Math.cos(el), v.y + d * Math.sin(el), v.z + d * Math.cos(az) * Math.cos(el))
  camera.lookAt(v.x, v.y, v.z)
  camera.setViewOffset(W, H, (0.5 - (camera.aspect < 1 ? 0.5 : v.fx)) * W, (0.5 - v.fy) * H, W, H)
}

// ---------- слайды ----------
const clock = { t: 0, last: performance.now() }
let index = 0, step = 0
let game = null
const dots = $('dots')
SLIDES.forEach((_, i) => {
  const b = document.createElement('button')
  b.setAttribute('aria-label', i ? `${i}-бет` : 'Басы')
  b.onclick = () => go(i)
  dots.append(b)
})

function restart(el) {
  el.style.animation = 'none'
  void el.offsetWidth
  el.style.animation = ''
}

function show(instant = false) {
  const s = SLIDES[index]
  const done = step > 0 ? s.steps[step - 1] : null
  fx.set(done ? done.fx : {}, clock.t)
  fly(done?.cam ?? s.cam, instant)
  const home = index === 0
  $('hero').classList.toggle('gone', !home)
  $('start').classList.toggle('gone', !home)
  $('stop').classList.toggle('gone', home)
  $('nav').classList.toggle('gone', home)
  $('act').classList.toggle('gone', home)
  const card = $('card')
  card.classList.toggle('gone', !done)
  if (done) {
    card.style.setProperty('--c', done.card.color || '#FF4F9A')
    $('big').textContent = done.card.big || ''
    $('unit').textContent = done.card.unit || ''
    $('text').textContent = done.card.text
    $('src').textContent = done.card.src || ''
    card.dataset.counter = done.card.counter || ''
    restart(card)
  }
  if (!home) {
    $('stag').textContent = s.tag
    $('stitle').textContent = s.title
    $('snum').textContent = `${index} / ${SLIDES.length - 1}`
    const next = s.steps[step]
    $('actlabel').textContent = next ? next.btn : index === SLIDES.length - 1 ? 'Ойынды бастау' : 'Келесі аял'
    $('act').classList.toggle('soft', !next && index < SLIDES.length - 1)
  }
  ;[...dots.children].forEach((b, i) => b.classList.toggle('on', i === index))
  history.replaceState(null, '', index ? `#${index}${step ? '.' + step : ''}` : location.pathname + location.search)
}

function go(i, steps = 0, instant = false) {
  i = clamp(i, 0, SLIDES.length - 1)
  const changed = i !== index
  index = i
  step = clamp(steps, 0, SLIDES[i].steps.length)
  show(instant)
  if (changed && i) restart($('stop'))
}
function next() {
  if (step < SLIDES[index].steps.length) {
    step++
    show()
  } else if (index === SLIDES.length - 1) startGame()
  else go(index + 1)
}
function prev() {
  if (step > 0) {
    step--
    show()
  } else go(index - 1)
}

function startGame() {
  fx.set({}, clock.t)
  fx.update(clock.t, 10) // убрать дым, банку и ночь прежде, чем копировать великана
  document.body.classList.add('playing')
  world.visible = false
  sea.clouds = false
  shadowArea(40)
  game ??= createGame({ scene, camera, sea, giant, city, onExit: stopGame })
  game.enter()
  history.replaceState(null, '', '#game')
}
function stopGame() {
  game.leave()
  document.body.classList.remove('playing')
  world.visible = true
  sea.clouds = true
  sea.setMaps(...shores)
  shadowArea(25)
  go(index, 0, true)
}
const playing = () => document.body.classList.contains('playing')

$('go-start').onclick = () => go(1)
$('togame').onclick = startGame
$('act').onclick = next
$('next').onclick = next
$('prev').onclick = prev

addEventListener('keydown', (e) => {
  if (e.code === 'KeyF') return void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
  if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) e.target.blur()
  if (playing()) {
    if (game.key(e)) e.preventDefault()
    return
  }
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next() }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev() }
  else if (e.key === 'Escape' || e.key === 'Home') go(0)
  else if (e.code === 'KeyG') startGame()
})

function resize() {
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
}
addEventListener('resize', resize)
resize()

// ---------- свет ----------
const mix = (a, b) => [new THREE.Color(a), new THREE.Color(b)]
const L = { bg: mix('#5FC3CC', '#14224F'), sky: mix('#ffffff', '#8DA0FF'), ground: mix('#ffd0dd', '#3A2C6E'), sun: mix('#fff1dc', '#AFC0FF'), dawn: new THREE.Color('#FFC987') }
function light(night, dawn) {
  scene.background.lerpColors(...L.bg, night)
  hemi.color.lerpColors(...L.sky, night)
  hemi.groundColor.lerpColors(...L.ground, night)
  hemi.intensity = lerp(1.5, 0.78, night)
  sun.color.lerpColors(...L.sun, night).lerp(L.dawn, dawn)
  sun.intensity = lerp(1.85, 0.8, night) + dawn * 0.25
  sea.night = night * 0.86
}

// удары сердца: «тук-тук»
const beatShape = (p) => {
  const g = (c0, w) => Math.exp(-(((p - c0) / w) ** 2))
  return g(0.1, 0.045) + 0.65 * g(0.32, 0.05)
}
let pulse = 0

function loop(now) {
  const dt = clamp((now - clock.last) / 1000, 0, 0.05) // первый кадр может прийти «раньше» запуска
  clock.last = now
  clock.t += dt
  const t = clock.t
  const p = (t % 5.4) / 5.4
  const breath = p < 0.42 ? ss(p / 0.42) : 1 - ss((p - 0.42) / 0.58)
  uBreath.value = breath * 0.4
  pulse = (pulse + dt / lerp(1.1, 0.46, fx.cur.run)) % 1
  const beat = beatShape(pulse)

  if (playing()) {
    light(game.night, game.dawn)
    game.update(t, dt, beat, aim)
  } else {
    const awake = clamp(fx.age('wake', t) / 1.2, 0, 1)
    fx.update(t, dt)
    city.update(t, dt, { beat, run: fx.cur.run, sleep: 1 - awake })
    giant.upper.getObjectByName('mouthO').scale.set(0.95 - breath * 0.25, 0.9 - breath * 0.45, 0.3)
    sea.mix = rig.lastSit || 0
    light(fx.cur.night, ss(clamp((fx.age('wake', t) - 0.5) / 3, 0, 1)))
    if (cam.k < 1) {
      cam.k = Math.min(1, cam.k + dt / cam.dur)
      const e = ss(cam.k)
      for (const key in cam.to) cam.cur[key] = lerp(cam.from[key], cam.to[key], e)
    }
    aim(cam.cur, t, cam.k < 1 ? Math.sin(Math.PI * cam.k) * cam.bump : 0)
    faceCamera(heart, camera)

    if ($('card').dataset.counter === 'bpm') $('big').textContent = `70 → ${Math.round(70 + 70 * fx.cur.run)}`
    else if ($('card').dataset.counter === 'spoons') $('big').textContent = String(clamp(Math.floor((fx.age('soda', t) - 0.9) / 0.2) + 1, 0, 12))
  }
  sea.update(t)
  renderer.render(scene, camera)
  document.body.classList.add('ready')
}

// ссылка вида #3.2 открывает третий слайд после двух кликов, #game — игру
const [hs, hk] = location.hash.slice(1).split('.')
go(Number(hs) || 0, Number(hk) || 0, true)
if (hs === 'game') startGame()
addEventListener('hashchange', () => {
  const [a, b] = location.hash.slice(1).split('.')
  if (a === 'game') startGame()
  else if (!playing()) go(Number(a) || 0, Number(b) || 0)
})
renderer.setAnimationLoop(loop)
window.__alyp = { go, next, startGame, get game() { return game } }
