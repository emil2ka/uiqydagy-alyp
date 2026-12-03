import * as THREE from 'three'
import { makeRig, setFace, recolor, bodyAll, bodyLow } from './giant.js'
import { shoreMap } from './sea.js'
import { buildIcon, renderIcons, stormCloud, sodaCan, phoneObj, zed } from './icons.js'
import { mesh, toon, at, ball, rbox, rng, faceCamera, clamp, lerp, ss, INK } from './toon.js'
import { TEAMS, TURNS, START, THINK } from './turns.js'

// три острова рядом: великаны лежат ногами к зрителю
const XS = [-19.5, 0, 19.5]
const ZI = 1.2
const VIEWS = {
  rules: { x: 0, y: 1, z: 0, d: 72, el: 56, az: 0, fx: 0.5, fy: 0.52, wide: 1.62 },
  think: { x: 0, y: 1, z: 0, d: 70, el: 58, az: 0, fx: 0.5, fy: 0.55, wide: 1.62 },
  pick: { x: 0, y: 1, z: 0, d: 70, el: 58, az: 0, fx: 0.5, fy: 0.55, wide: 1.62 },
  battle: { x: 0, y: 3, z: 0, d: 74, el: 47, az: 0, fx: 0.5, fy: 0.54, wide: 1.62 },
  explain: { x: 0, y: 1, z: 0, d: 80, el: 54, az: 0, fx: 0.5, fy: 0.52, wide: 1.62 },
  final: { x: 0, y: 5, z: -2, d: 80, el: 31, az: 0, fx: 0.5, fy: 0.56, wide: 1.62 },
}
const BATTLE = 6.2
const sign = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0')
const total = (t, picks) => picks.reduce((s, i) => s + t.cards[i].pts, 0) * t.mult
const BEST = TURNS.map((t) => {
  const v = t.cards.map((c) => c.pts + (c.later || 0)).sort((a, b) => b - a)
  return (v[0] + v[1]) * t.mult
})
const TOP = START + BEST.reduce((a, b) => a + b, 0) // самый большой возможный счёт

export function createGame({ scene, camera, sea, giant, city, onExit }) {
  const R = rng(91)
  const root = new THREE.Group()
  scene.add(root)
  const pictures = renderIcons(TURNS.flatMap((t) => t.cards.map((c) => c.icon)))

  // ---------- острова ----------
  const zGeo = zed('#FFF8EE')
  const islands = TEAMS.map((team, i) => {
    const copy = (o) => o.clone(true)
    const lower = copy(giant.lower), upper = copy(giant.upper)
    const hoodie = upper.getObjectByName('hoodie')
    hoodie.geometry = recolor(hoodie.geometry, team.color)
    upper.getObjectByName('collar').material = toon('#' + new THREE.Color(team.color).multiplyScalar(0.62).getHexString())
    const plaza = copy(city.refs.plaza)
    const rig = makeRig(
      [lower, copy(city.still.low), copy(city.refs.stadium), copy(city.refs.fortress), ...city.refs.lighthouses.map((l) => copy(l.holder))],
      [upper, copy(city.still.up), copy(city.still.lungs), copy(city.refs.observatory), plaza],
    )
    rig.root.position.set(XS[i], 0, ZI)
    rig.root.rotation.y = Math.PI / 2
    root.add(rig.root)
    const zs = [0, 1, 2].map((k) => {
      const z = zGeo.clone(true)
      root.add(z)
      return { z, o: k / 3 + i * 0.13 }
    })
    return { rig, upper: rig.upper, heart: plaza.getObjectByName('heart'), zs, face: '' }
  })
  const face = (k, f) => {
    if (islands[k].face === f) return
    islands[k].face = f
    setFace(islands[k].upper, f)
  }

  const shore = (winners) =>
    shoreMap((wx, wz) =>
      XS.some((x, i) => {
        const lx = ZI - wz, lz = wx - x
        return Math.abs(lx) < 19 && Math.abs(lz) < 8 && (winners?.[i] ? bodyLow : bodyAll)(lx, 0.05, lz) < 0
      }),
    )
  const lying = shore()
  let maps = [lying, lying]

  // ---------- конфетти ----------
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3()
  const confetti = ['#FF4F9A', '#FFD43B', '#6FE08A', '#5AA9FF'].map((color) => {
    const m = new THREE.InstancedMesh(rbox(0.5, 0.1, 0.32, 0.04), new THREE.MeshBasicMaterial({ color }), 60)
    m.frustumCulled = false
    m.visible = false
    root.add(m)
    return { m, seeds: Array.from({ length: 60 }, () => ({ x: (R() - 0.5) * 16, z: (R() - 0.5) * 30, p: R(), s: 0.5 + R(), a: R() * 7, w: R() })) }
  })

  // ---------- интерфейс ----------
  const ui = document.getElementById('game')
  ui.innerHTML = `
    <header class="g-banner"><span class="tag"></span><div><h2></h2><p></p></div></header>
    <button class="g-exit">✕ <span>Сайтқа</span></button>
    <div class="g-pills">${TEAMS.map((t) => `<div class="g-pill" style="--c:${t.color}"><span>${t.name}</span><b></b><u><i></i></u></div>`).join('')}</div>
    <div class="g-pops"></div>
    <div class="g-bottom">
      <div class="g-bar">
        <p class="g-info"></p>
        <div class="g-timer"><b></b></div>
        <button class="cta soft g-back">← Артқа</button>
        <button class="cta g-go"><span></span> <i>→</i></button>
      </div>
      <div class="g-cards"></div>
    </div>
    <div class="g-sheet"><div class="g-panel"></div></div>`
  const el = (s) => ui.querySelector(s)
  const banner = el('.g-banner'), bannerTag = banner.querySelector('.tag'), bannerTitle = banner.querySelector('h2'), bannerText = banner.querySelector('p')
  const pills = [...ui.querySelectorAll('.g-pill')]
  const cardsBox = el('.g-cards'), info = el('.g-info'), timer = el('.g-timer'), goBtn = el('.g-go'), backBtn = el('.g-back'), panel = el('.g-panel')
  const click = (node, fn) => node.addEventListener('click', (e) => { e.currentTarget.blur(); fn() })
  click(goBtn, () => primary())
  click(backBtn, () => back())
  click(el('.g-exit'), () => onExit())

  // ---------- состояние ----------
  let phase = 'rules', turn = 0, team = 0, phaseT = 0, left = THINK, battle = null, finalT = 0, winners = null
  let state = []
  let pops = []
  const cam = { ...VIEWS.rules }
  const light = { night: 0, dawn: 0 }
  const shown = [START, START, START]

  function setPhase(p) {
    phase = p
    phaseT = 0
    ui.dataset.phase = p
  }

  function pop(i, text, good, delay = 0, note = '') {
    const node = document.createElement('div')
    node.className = 'g-pop ' + (good ? 'good' : 'bad')
    node.textContent = text
    if (note) node.appendChild(document.createElement('small')).textContent = note
    node.style.visibility = 'hidden'
    el('.g-pops').append(node)
    pops.push({ node, i, t: -delay })
  }

  function heading(tag, title, text) {
    bannerTag.textContent = tag
    bannerTitle.textContent = title
    bannerText.textContent = text
    banner.style.animation = 'none'
    void banner.offsetWidth
    banner.style.animation = ''
  }

  function paintPick() {
    const picks = state[team].picks
    ;[...cardsBox.children].forEach((c, i) => c.classList.toggle('on', phase === 'pick' && picks.includes(i)))
    cardsBox.classList.toggle('full', phase === 'pick' && picks.length === 2)
    goBtn.disabled = phase === 'pick' && picks.length < 2
  }

  function bar() {
    const T = TURNS[turn]
    ui.style.setProperty('--team', phase === 'pick' ? TEAMS[team].color : INK)
    if (phase === 'think') {
      info.textContent = left > 0 ? 'Топпен ақылдасыңдар да, 2 нөмірді қағазға жазыңдар' : 'Уақыт бітті! Қағаздарды көтеріңдер'
      goBtn.firstElementChild.textContent = 'Жауап енгізу'
    } else if (phase === 'pick') {
      info.innerHTML = `<b>${TEAMS[team].name}</b> — 2 картаны белгілеңіз`
      goBtn.firstElementChild.textContent = team < 2 ? 'Келесі топ' : 'Шайқас!'
    }
    pills.forEach((p, i) => p.classList.toggle('turn', phase === 'pick' && i === team))
    cardsBox.dataset.turn = T.day
    paintPick()
  }

  function buildCards() {
    cardsBox.innerHTML = ''
    TURNS[turn].cards.forEach((c, i) => {
      const b = document.createElement('button')
      b.className = 'g-card'
      b.style.setProperty('--d', `${i * 0.07}s`)
      b.innerHTML = `<em>${i + 1}</em><img src="${pictures[c.icon]}" alt=""><span>${c.name}</span>`
      click(b, () => toggle(i))
      cardsBox.append(b)
    })
  }

  function rules() {
    setPhase('rules')
    heading('Ойын', 'Алыпты оят!', 'Үш топ, үш алып. Кімнің алыбы бірінші оянады?')
    panel.className = 'g-panel rules'
    panel.innerHTML = `
      <h3>Ойын ережесі</h3>
      <ol>
        <li><em>1</em><p>Әр топ өз түсті алыбына қамқор болады.</p></li>
        <li><em>2</em><p>4 күн. Әр күні <b>6 картадан 2-еуін</b> таңдаңдар.</p></li>
        <li><em>3</em><p>Екі нөмірді қағазға жазып, бәрің бірге көрсетіңдер.</p></li>
      </ol>
      <p class="warn">Абайлаңдар: кейбір карта — тұзақ!</p>
      <button class="cta g-main">Бастау <i>→</i></button>`
    click(panel.querySelector('.g-main'), () => primary())
    pills.forEach((p) => p.classList.remove('turn', 'win'))
  }

  function think() {
    const T = TURNS[turn]
    setPhase('think')
    left = THINK
    team = 0
    state.forEach((s) => (s.picks = []))
    heading(`${T.day} / ${TURNS.length}`, T.title, T.text)
    buildCards()
    bar()
    state.forEach((s, i) => {
      face(i, 'closed')
      if (!s.pending) return
      s.score = Math.max(0, s.score + s.pending)
      pop(i, sign(s.pending), false, 0.9, 'кешегі энергетик')
      s.pending = 0
    })
  }

  function toggle(i) {
    if (phase === 'think') primary()
    if (phase !== 'pick') return
    const picks = state[team].picks
    const k = picks.indexOf(i)
    if (k >= 0) picks.splice(k, 1)
    else {
      if (picks.length === 2) picks.shift()
      picks.push(i)
    }
    paintPick()
  }

  // ---------- бой ----------
  function threat(kind, k) {
    if (kind === 'flu') {
      const m = city.refs.microbes[0].m.clone(true)
      m.position.set(0, 0, 0)
      m.rotation.set(0, 0, 0)
      return [m, 1.7]
    }
    if (kind === 'exam') return k % 3 === 2 ? [buildIcon('books'), 1.05] : [stormCloud(), 1.45]
    if (kind === 'sweets') {
      if (k % 3 === 0) return [sodaCan(), 1.5]
      return [mesh(rbox(1.1, 0.95, 1.1, 0.2), '#FFFFFF', { ol: 0.06 }), 1.25]
    }
    if (k % 3 === 0) return [phoneObj(), 1.3]
    const g = new THREE.Group()
    for (const [x, y, z, r] of [[0, 0, 0, 0.8], [0.75, -0.1, 0, 0.55], [-0.75, -0.15, 0.1, 0.52], [0.2, 0.45, -0.1, 0.55]]) at(mesh(ball(r, 20, 14), '#A8A1BA', { ol: 0.05 }), x, y, z, g)
    const dark = new THREE.MeshBasicMaterial({ color: INK })
    for (const s of [-1, 1]) at(new THREE.Mesh(ball(0.11, 8, 6), dark), s * 0.26, 0.03, 0.8, g)
    return [g, 1.35]
  }

  const dome = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)
  const domeMat = () =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uA: { value: 0 } },
      vertexShader: 'varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform float uA; varying vec3 vN, vV;
        void main(){ float e = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          float a = 0.11 + 0.9 * pow(e, 2.2);
          gl_FragColor = vec4(mix(vec3(0.45, 0.85, 1.0), vec3(1.0), pow(e, 3.0)), a * uA);
          #include <colorspace_fragment>
        }`,
    })

  function medal(card) {
    const holder = new THREE.Group()
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.85, 48), new THREE.MeshBasicMaterial({ color: '#FFF8EE' }))
    disc.position.z = -2.5
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.34, 10, 56), new THREE.MeshBasicMaterial({ color: '#FFF8EE' }))
    ring.position.z = -2.45
    const edge = new THREE.Mesh(new THREE.CircleGeometry(3.38, 48), new THREE.MeshBasicMaterial({ color: INK }))
    edge.position.z = -2.65
    const icon = buildIcon(card.icon)
    icon.scale.setScalar(1.75)
    holder.add(edge, disc, ring, icon)
    return { holder, icon, ring, color: card.pts + (card.later || 0) > 0 ? '#4FD96F' : '#FF4568' }
  }

  function startBattle() {
    const T = TURNS[turn]
    setPhase('battle')
    pills.forEach((p) => p.classList.remove('turn'))
    const group = new THREE.Group()
    root.add(group)
    const per = state.map((s, i) => {
      const net = total(T, s.picks)
      const frac = clamp((net + 2 * T.mult) / (BEST[turn] + 2 * T.mult), 0, 1)
      const through = Math.round(9 * (1 - frac))
      const threats = Array.from({ length: 9 }, (_, k) => {
        const [o, base] = threat(T.threat, k)
        const size = base * 1.28
        group.add(o)
        const from = new THREE.Vector3(XS[i] + (R() - 0.5) * 12, 15 + R() * 13, ZI - 20 - R() * 16)
        const to = new THREE.Vector3(XS[i] + (R() - 0.5) * 9, 4 + R() * 3, ZI - 11 + ((k * 5) % 9) * 2.3 + R() * 1.5)
        return { o, size, from, to, delay: 0.15 + R() * 0.9, blocked: k >= through, spin: R() * 7 }
      })
      const medals = s.picks.map((c, j) => {
        const m = medal(T.cards[c])
        group.add(m.holder)
        return { ...m, x: XS[i] + (j ? 3.7 : -3.7), j }
      })
      let shield = null
      if (net > 0) {
        shield = new THREE.Mesh(dome, domeMat())
        shield.position.set(XS[i], 0, ZI)
        shield.visible = false
        group.add(shield)
      }
      const alarm = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 80).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#FF4568', transparent: true, depthWrite: false }))
      alarm.position.set(XS[i], 0.2, ZI)
      alarm.visible = false
      group.add(alarm)
      return { net, threats, medals, shield, alarm }
    })
    battle = { group, per, applied: false, night: T.threat === 'exam' ? 0.68 : 0 }
  }

  function applyScores() {
    if (!battle || battle.applied) return
    battle.applied = true
    const T = TURNS[turn]
    state.forEach((s, i) => {
      const net = battle.per[i].net
      s.score = Math.max(0, s.score + net)
      s.pending += s.picks.reduce((a, c) => a + (T.cards[c].later || 0), 0) * T.mult
      pop(i, sign(net), net > 0)
    })
  }

  const spring = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2
  function runBattle(t) {
    const q = phaseT
    const out = ss(clamp((q - 5.4) / 0.7, 0, 1))
    battle.per.forEach((b, i) => {
      for (const m of b.medals) {
        const k = clamp((q - 0.1 - m.j * 0.18) / 0.9, 0, 1)
        m.holder.visible = k > 0
        m.holder.position.set(m.x, 11 + (1 - ss(k)) * 22 + Math.sin(t * 2.4 + m.j * 2 + i) * 0.25, ZI + 8.5)
        m.holder.quaternion.copy(camera.quaternion)
        const judged = q > 2.5
        m.ring.material.color.set(judged ? m.color : '#FFF8EE')
        const punch = judged ? 1 + Math.max(0, 1 - (q - 2.5) * 3) * 0.22 : 1
        m.holder.scale.setScalar(Math.max(0.001, spring(k) * punch * (1 - out)))
        m.icon.rotation.set(0.28, Math.sin(t * 1.8 + m.j * 3) * 0.35, 0)
      }
      for (const th of b.threats) {
        const tt = q - th.delay
        th.o.visible = tt > 0
        if (tt <= 0) continue
        const k = clamp(tt / 2, 0, 1)
        const stop = th.blocked ? 0.74 : 1
        const w = Math.min(k, stop)
        th.o.position.lerpVectors(th.from, th.to, w)
        th.o.position.y += Math.sin(w * Math.PI) * 3
        let size = th.size * Math.min(1, tt * 3)
        let spin = Math.sin(t * 4 + th.spin) * 0.25
        const after = tt - 2 * stop
        if (after > 0 && th.blocked) {
          const p = clamp(after / 0.8, 0, 1)
          th.o.position.x += (th.o.position.x - XS[i] + (th.spin > 3.5 ? 1.5 : -1.5)) * p * 1.6
          th.o.position.y += Math.sin(p * Math.PI * 0.8) * 9
          th.o.position.z -= p * 10
          size *= 1 - ss(p)
          spin += p * 8
        } else if (after > 0) th.o.position.y += Math.abs(Math.sin(t * 6 + th.spin)) * 0.9
        th.o.scale.setScalar(Math.max(0.001, size * (1 - out)))
        th.o.rotation.set(-0.45, 0, spin)
      }
      if (b.shield) {
        const k = clamp((q - 1.05) / 0.7, 0, 1)
        b.shield.visible = k > 0
        const s = Math.max(0.001, spring(k))
        b.shield.scale.set(8.7 * s, 7.4 * s, 18.4 * s)
        b.shield.material.uniforms.uA.value = (1 - out) * Math.min(1, k * 2)
      }
      const hurt = b.net <= 0 && q > 2.4
      b.alarm.visible = hurt && q < 5.8
      if (hurt) {
        b.alarm.scale.set(8.6 + Math.sin(t * 9) * 0.4, 1, 18.2 + Math.sin(t * 9) * 0.5)
        b.alarm.material.opacity = (0.55 + Math.sin(t * 12) * 0.35) * (1 - out)
        face(i, 'tired')
      }
      const shake = hurt ? Math.max(0, 1 - (q - 2.4) / 1.4) : 0
      islands[i].rig.root.position.x = XS[i] + Math.sin(t * 43) * 0.32 * shake
    })
    if (q > 3.7) applyScores()
    if (q > BATTLE) explain()
  }

  function clearBattle() {
    if (!battle) return
    root.remove(battle.group)
    battle = null
    islands.forEach((s, i) => (s.rig.root.position.x = XS[i]))
  }

  function explain() {
    applyScores()
    clearBattle()
    const T = TURNS[turn]
    setPhase('explain')
    const last = turn === TURNS.length - 1
    panel.className = 'g-panel explain'
    panel.innerHTML = `
      <div class="g-phead"><h3>${T.title}: не пайдалы, не зиян?</h3>${T.mult > 1 ? '<span class="tag">ұпай ×2</span>' : ''}</div>
      <div class="g-grid">${T.cards
        .map((c, i) => {
          const good = c.pts + (c.later || 0) > 0
          const who = state.map((s, k) => (s.picks.includes(i) ? `<i style="--c:${TEAMS[k].color}">${TEAMS[k].name.split(' ')[0]}</i>` : '')).join('')
          return `<div class="g-ans ${good ? 'good' : 'bad'}" style="--d:${i * 0.08}s">
            <img src="${pictures[c.icon]}" alt="">
            <div><h4>${c.name}</h4><p>${c.why}</p><div class="who">${who}</div></div>
            <b>${sign(c.pts * T.mult)}${c.later ? `<small>ертең ${sign(c.later * T.mult)}</small>` : ''}</b>
          </div>`
        })
        .join('')}</div>
      <button class="cta g-main">${last ? 'Қорытынды' : 'Келесі күн'} <i>→</i></button>`
    click(panel.querySelector('.g-main'), () => primary())
  }

  function final() {
    setPhase('final')
    finalT = 0
    const max = Math.max(...state.map((s) => s.score))
    winners = state.map((s) => s.score === max)
    const names = TEAMS.filter((_, i) => winners[i]).map((x) => x.name)
    const title = names.length === 3 ? 'Үш алып та оянды!' : `${names.join(' және ')} жеңді!`
    heading('Қайырлы таң!', title, 'Алыпты ұйқы, қозғалыс, дұрыс тамақ, таза ауа және достар оятады.')
    maps = [lying, shore(winners)]
    sea.setMaps(...maps)
    pills.forEach((p, i) => p.classList.toggle('win', winners[i]))
    panel.className = 'g-panel end'
    panel.innerHTML = `<button class="cta soft g-again">Қайта ойнау <i>↺</i></button><button class="cta g-home">Сайтқа <i>→</i></button>`
    click(panel.querySelector('.g-again'), () => reset())
    click(panel.querySelector('.g-home'), () => onExit())
  }

  function reset() {
    clearBattle()
    turn = 0
    state = TEAMS.map(() => ({ score: START, picks: [], pending: 0 }))
    pops.forEach((p) => p.node.remove())
    pops = []
    winners = null
    maps = [lying, lying]
    sea.setMaps(...maps)
    islands.forEach((s, i) => {
      s.rig.sit(0)
      face(i, 'closed')
    })
    confetti.forEach((c) => (c.m.visible = false))
    rules()
  }

  function primary() {
    if (phaseT < 0.45) return // двойное нажатие не должно перескакивать шаг
    if (phase === 'rules') think()
    else if (phase === 'think') {
      setPhase('pick')
      bar()
    } else if (phase === 'pick') {
      if (state[team].picks.length < 2) return
      if (team < 2) {
        team++
        phaseT = 0
        bar()
      } else startBattle()
    } else if (phase === 'battle') explain()
    else if (phase === 'explain') {
      if (turn < TURNS.length - 1) {
        turn++
        think()
      } else final()
    }
  }
  function back() {
    if (phase !== 'pick') return
    if (team > 0) {
      team--
      bar()
    } else {
      setPhase('think')
      bar()
    }
  }

  const V = new THREE.Vector3()
  const place = (node, x, y, z, minY, maxY) => {
    V.set(x, y, z).project(camera)
    node.style.left = `${(V.x * 0.5 + 0.5) * innerWidth}px`
    node.style.top = `${clamp((-V.y * 0.5 + 0.5) * innerHeight, minY * innerHeight, maxY * innerHeight)}px`
  }

  reset()

  return {
    get night() { return light.night },
    get dawn() { return light.dawn },
    enter() {
      root.visible = true
      sea.setMaps(...maps)
      Object.assign(cam, VIEWS[phase], { d: VIEWS[phase].d * 1.45, el: 72 })
    },
    leave() {
      root.visible = false
    },
    key(e) {
      const k = e.key
      if (k === 'Escape') onExit()
      else if (/^[1-6]$/.test(k)) toggle(Number(k) - 1)
      else if (['Enter', ' ', 'ArrowRight', 'PageDown', 'ArrowDown'].includes(k)) { if (!e.repeat) primary() }
      else if (['Backspace', 'ArrowLeft', 'PageUp', 'ArrowUp'].includes(k)) back()
      else return false
      return true
    },
    update(t, dt, beat, aim) {
      phaseT += dt
      if (phase === 'think' && left > 0) {
        left = Math.max(0, left - dt)
        if (left === 0) bar()
      }
      timer.style.setProperty('--k', left / THINK)
      timer.firstElementChild.textContent = Math.ceil(left)
      timer.classList.toggle('over', left === 0)

      const goal = VIEWS[phase]
      const ease = 1 - Math.exp(-dt * 2.4)
      for (const key in goal) cam[key] = lerp(cam[key], goal[key], ease)
      aim(cam, t)
      camera.updateMatrixWorld()

      light.night = lerp(light.night, phase === 'battle' && battle && phaseT < 5.2 ? battle.night : 0, 1 - Math.exp(-dt * 2.2))
      light.dawn = lerp(light.dawn, phase === 'final' ? 1 : 0, 1 - Math.exp(-dt * 0.9))

      if (phase === 'battle' && battle) runBattle(t)

      let sit = 0
      if (phase === 'final') {
        finalT += dt
        sit = ss(clamp((finalT - 1) / 3.2, 0, 1))
        islands.forEach((s, i) => {
          if (winners[i]) {
            s.rig.sit(sit)
            face(i, finalT > 0.7 ? 'open' : 'closed')
          } else if (finalT > 1.6) face(i, 'tired')
        })
      }
      sea.mix = sit

      islands.forEach((s, i) => {
        s.heart.scale.setScalar(1.12 * (1 + beat * 0.13))
        faceCamera(s.heart, camera)
        const awake = phase === 'battle' || (phase === 'final' && finalT > 0.5)
        for (const { z, o } of s.zs) {
          const p = (t / 5.4 + o) % 1
          z.position.set(XS[i] + 2.6 + p * 2.2 + Math.sin(p * 9) * 0.3, 6 + p * 5, ZI - 11 - p * 2.5)
          z.quaternion.copy(camera.quaternion)
          z.scale.setScalar(awake ? 0.0001 : Math.sin(p * Math.PI) * (0.6 + p * 0.9))
        }
      })

      const k = clamp((finalT - 3.2) * 1.2, 0, 1)
      confetti.forEach((c) => {
        c.m.visible = phase === 'final' && finalT > 3.2
        if (!c.m.visible) return
        const wins = XS.filter((_, i) => winners[i])
        c.seeds.forEach((s, n) => {
          const p = (s.p + t * 0.12 * s.s) % 1
          P.set(wins[n % wins.length] + s.x + Math.sin(t + s.a) * 0.6, 24 * (1 - p), ZI + s.z)
          Q.setFromEuler(E.set(t * 3 + s.a, s.a, t * 2.2 * s.s))
          M.compose(P, Q, S.setScalar(k * s.s))
          c.m.setMatrixAt(n, M)
        })
        c.m.instanceMatrix.needsUpdate = true
      })

      pills.forEach((p, i) => {
        const s = state[i]
        shown[i] = lerp(shown[i], s.score, 1 - Math.exp(-dt * 6))
        const n = Math.round(shown[i])
        p.children[1].textContent = n
        p.children[2].firstElementChild.style.width = `${clamp((shown[i] / TOP) * 100, 0, 100)}%`
        const up = winners && phase === 'final' && winners[i] ? sit : 0
        place(p, XS[i], lerp(5, 20, up), lerp(ZI - 15.5, ZI - 4, up), 0.2, 0.62)
      })
      pops = pops.filter((p) => {
        p.t += dt
        if (p.t < 0) return true
        p.node.style.visibility = ''
        place(p.node, XS[p.i], 9 + p.t * 2.4, ZI - 3, 0.3, 0.6)
        p.node.style.opacity = clamp((2.8 - p.t) * 2, 0, 1)
        if (p.t < 2.8) return true
        p.node.remove()
        return false
      })
    },
  }
}
