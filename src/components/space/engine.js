import {
  createGalaxy,
  createGlowSprite,
  createMoonSprite,
  createPlanet,
  HALO_SCALE,
  paintNebula,
} from './scenery'

/** Dispatch this window event to play the short "warp" streak effect (used after sign-in). */
export const WARP_EVENT = 'campusconnect:warp'

const QUALITY = {
  high: { maxDpr: 2, areaPerStar: 800, minStars: 1400, maxStars: 2600, maxSparks: 140 },
  medium: { maxDpr: 1.75, areaPerStar: 420, minStars: 750, maxStars: 1500, maxSparks: 80 },
  low: { maxDpr: 1.25, areaPerStar: 520, minStars: 450, maxStars: 800, maxSparks: 40 },
}

const STAR_RGB = ['255, 255, 255', '191, 219, 254', '125, 211, 252', '196, 181, 253', '254, 230, 180']
const SPARK_COLORS = ['#7dd3fc', '#a78bfa', '#fde68a']
const FLARES = [
  [0.07, 0.13],
  [0.94, 0.47],
  [0.27, 0.92],
  [0.7, 0.06],
]
const RING_BANDS = [
  { scale: 1.45, width: 0.11, color: 'rgba(165, 180, 252, 0.42)' },
  { scale: 1.64, width: 0.18, color: 'rgba(125, 211, 252, 0.24)' },
  { scale: 1.88, width: 0.05, color: 'rgba(196, 181, 253, 0.5)' },
]
const RING_TILT = -0.32
const TAU = Math.PI * 2

const wrap = (value, size) => ((value % size) + size) % size
const between = (min, max) => min + Math.random() * (max - min)
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

function prune(items, alive) {
  let kept = 0
  for (const item of items) if (alive(item)) items[kept++] = item
  items.length = kept
}

function detectQuality() {
  const cores = navigator.hardwareConcurrency || 8
  const memory = navigator.deviceMemory || 8
  if (cores <= 2 || memory <= 2 || navigator.connection?.saveData) return 'low'
  const handheld = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 720
  return handheld || cores <= 4 || memory <= 4 ? 'medium' : 'high'
}

function createStar() {
  const layer = Math.random()
  const depth = layer < 0.7 ? between(0.12, 0.3) : layer < 0.95 ? between(0.4, 0.65) : between(0.8, 1)
  const near = depth > 0.75
  const mid = !near && depth > 0.35
  const tone = Math.random()
  return {
    x: Math.random(),
    y: Math.random(),
    depth,
    radius: near ? between(1.1, 1.9) : mid ? between(0.65, 1.15) : between(0.35, 0.75),
    alpha: near ? between(0.75, 1) : mid ? between(0.45, 0.9) : between(0.25, 0.7),
    twinkle: between(0.5, 2.4),
    phase: Math.random() * TAU,
    color: tone < 0.55 ? 0 : tone < 0.73 ? 1 : tone < 0.85 ? 2 : tone < 0.95 ? 3 : 4,
    glow: near && Math.random() < 0.7,
  }
}

/**
 * Starts the scene and returns a cleanup function that stops the loop and removes every listener.
 * `root` is the fixed full-viewport container, `nebula` and `sky` are the canvases inside it.
 */
export function createSpaceScene(root, nebula, sky) {
  let ctx = null
  try {
    ctx = sky.getContext('2d')
  } catch {
    return () => {}
  }
  if (!ctx) return () => {}

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const nebulaFrame = nebula.parentElement
  let reduced = motion.matches
  let quality = detectQuality()
  let width = 0
  let height = 0
  let dpr = 1
  let time = 0
  let last = 0
  let frame = 0
  let resizeTimer = 0

  const pool = []
  let stars = []
  let planets = []
  let galaxies = []
  const streaks = []
  const meteors = []
  const sparks = []
  const ripples = []
  let nextStreak = 1.4
  let nextMeteor = 4
  let warpAge = -1
  let warp = 0

  const pointer = { x: 0, y: 0, active: false }
  const cursor = { x: 0, y: 0, strength: 0 }
  const drift = { x: 0, y: 0 }

  const glows = STAR_RGB.map((rgb) => createGlowSprite(rgb))
  const flare = createGlowSprite('191, 219, 254', true)
  const moon = createMoonSprite()

  function seedStars() {
    const settings = QUALITY[quality]
    const count = Math.round(clamp((width * height) / settings.areaPerStar, settings.minStars, settings.maxStars))
    while (pool.length < count) pool.push(createStar())
    stars = pool.slice(0, count).sort((a, b) => a.color - b.color)
  }

  function buildScenery() {
    const short = Math.min(width, height)
    const compact = width < 720
    const art = (kind, radius, seed) => createPlanet(kind, radius * dpr, seed)

    const giant = compact ? clamp(width * 0.15, 46, 84) : clamp(short * 0.115, 72, 170)
    const ocean = compact ? clamp(width * 0.1, 32, 60) : clamp(short * 0.068, 48, 110)
    const rock = compact ? clamp(width * 0.032, 10, 18) : clamp(short * 0.028, 18, 40)

    planets = [
      {
        art: art('gas', giant, 11),
        fx: compact ? 0.05 : 0.13,
        fy: compact ? 0.89 : 0.73,
        radius: giant,
        depth: 0.75,
        spin: giant * 0.075,
        ring: true,
        orbits: [{ kind: 'moon', rx: 2.35, ry: 0.72, tilt: RING_TILT, speed: 0.24, phase: 1, size: 0.11 }],
      },
      {
        art: art('ocean', ocean, 23),
        fx: compact ? 0.92 : 0.85,
        fy: compact ? 0.065 : 0.21,
        radius: ocean,
        depth: 0.5,
        spin: ocean * 0.12,
        ring: false,
        orbits: [
          { kind: 'moon', rx: 1.8, ry: 0.55, tilt: 0.38, speed: 0.36, phase: 3.6, size: 0.15 },
          { kind: 'satellite', rx: 1.5, ry: 1.2, tilt: -0.55, speed: -0.2, phase: 0.4, size: clamp(ocean / 70, 0.55, 1.2) },
        ],
      },
      {
        art: art('rock', rock, 37),
        fx: compact ? 0.06 : 0.9,
        fy: compact ? 0.27 : 0.77,
        radius: rock,
        depth: 0.35,
        spin: rock * 0.16,
        ring: false,
        orbits: [],
      },
    ]

    const large = compact ? width * 0.36 : short * 0.21
    const small = compact ? width * 0.22 : short * 0.11
    galaxies = [
      { sprite: createGalaxy(large * dpr, 5, '129, 140, 248'), radius: large, fx: compact ? 0.9 : 0.77, fy: compact ? 0.74 : 0.7, tilt: -0.5, spin: 0.02, alpha: 0.85 },
      { sprite: createGalaxy(small * dpr, 9, '103, 232, 249'), radius: small, fx: compact ? 0.12 : 0.21, fy: compact ? 0.11 : 0.18, tilt: 0.6, spin: -0.028, alpha: 0.7 },
    ]
  }

  function resize(force = false) {
    const nextWidth = root.clientWidth
    const nextHeight = root.clientHeight
    if (!nextWidth || !nextHeight) return
    if (!force && nextWidth === width && nextHeight === height) return
    width = nextWidth
    height = nextHeight
    const budget = Math.max(1, Math.sqrt(5_500_000 / (width * height)))
    dpr = Math.min(window.devicePixelRatio || 1, QUALITY[quality].maxDpr, budget)
    sky.width = Math.round(width * dpr)
    sky.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    seedStars()
    paintNebula(nebula, width, height)
    buildScenery()
    render()
  }

  function update(dt) {
    const follow = 1 - Math.exp(-dt * 8)
    cursor.x += (pointer.x - cursor.x) * follow
    cursor.y += (pointer.y - cursor.y) * follow
    cursor.strength += ((pointer.active ? 1 : 0) - cursor.strength) * (1 - Math.exp(-dt * 4))

    const targetX = pointer.active ? (pointer.x / width - 0.5) * 48 : Math.sin(time * 0.13) * 9
    const targetY = pointer.active ? (pointer.y / height - 0.5) * 34 : Math.cos(time * 0.1) * 6
    const settle = 1 - Math.exp(-dt * 2.5)
    drift.x += (targetX - drift.x) * settle
    drift.y += (targetY - drift.y) * settle
    if (nebulaFrame) {
      nebulaFrame.style.transform = `translate3d(${(-drift.x * 0.3).toFixed(2)}px, ${(-drift.y * 0.3).toFixed(2)}px, 0)`
    }

    if (warpAge >= 0) {
      warpAge += dt
      const progress = warpAge / 1.2
      warp = progress < 1 ? Math.sin(Math.PI * progress) : 0
      if (progress >= 1) warpAge = -1
    }

    nextStreak -= dt
    if (nextStreak <= 0) {
      const angle = between(0.79, 0.89) * Math.PI
      const speed = between(620, 950)
      streaks.push({
        x: between(width * 0.2, width * 1.1),
        y: between(-20, height * 0.42),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: between(0.8, 1.25),
        length: between(110, 220),
      })
      nextStreak = between(2.4, 6)
    }

    nextMeteor -= dt
    if (nextMeteor <= 0) {
      const fromLeft = Math.random() < 0.5
      const angle = (fromLeft ? between(0.09, 0.2) : between(0.8, 0.91)) * Math.PI
      const speed = between(170, 260)
      meteors.push({
        x: fromLeft ? -30 : width + 30,
        y: between(height * 0.04, height * 0.5),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: between(3.4, 4.8),
        size: between(2.1, 3.2),
      })
      nextMeteor = between(9, 15)
    }

    for (const streak of streaks) {
      streak.age += dt
      streak.x += streak.vx * dt
      streak.y += streak.vy * dt
    }
    for (const meteor of meteors) {
      meteor.age += dt
      meteor.x += meteor.vx * dt
      meteor.y += meteor.vy * dt
      if (sparks.length < QUALITY[quality].maxSparks && Math.random() < dt * 55) {
        sparks.push({
          x: meteor.x,
          y: meteor.y,
          vx: -meteor.vx * 0.12 + between(-24, 24),
          vy: -meteor.vy * 0.12 + between(-24, 24),
          age: 0,
          life: between(0.5, 1.3),
          size: between(0.8, 2.2),
          color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        })
      }
    }
    for (const spark of sparks) {
      spark.age += dt
      spark.x += spark.vx * dt
      spark.y += spark.vy * dt
    }
    for (const ripple of ripples) ripple.age += dt

    prune(streaks, (item) => item.age < item.life)
    prune(meteors, (item) => item.age < item.life)
    prune(sparks, (item) => item.age < item.life)
    prune(ripples, (item) => item.age < 0.75)
  }

  function drawGalaxies() {
    for (const galaxy of galaxies) {
      ctx.save()
      ctx.translate(galaxy.fx * width - drift.x * 0.2, galaxy.fy * height - drift.y * 0.2)
      ctx.rotate(galaxy.tilt)
      ctx.scale(1, 0.46)
      ctx.rotate(time * galaxy.spin)
      ctx.globalAlpha = galaxy.alpha
      ctx.drawImage(galaxy.sprite, -galaxy.radius, -galaxy.radius, galaxy.radius * 2, galaxy.radius * 2)
      ctx.restore()
    }
  }

  function drawStars() {
    const margin = 32
    const spanX = width + margin * 2
    const spanY = height + margin * 2
    const reach = 150
    const reacting = cursor.strength > 0.02
    const warping = warp > 0.03
    let color = -1

    for (const star of stars) {
      const speed = 1.3 + star.depth * star.depth * 10
      let x = wrap(star.x * spanX - time * speed - drift.x * star.depth, spanX) - margin
      let y = wrap(star.y * spanY + time * speed * 0.22 - drift.y * star.depth, spanY) - margin
      let alpha = star.alpha * (0.66 + 0.34 * Math.sin(time * star.twinkle + star.phase))
      let radius = star.radius

      if (reacting) {
        const dx = x - cursor.x
        const dy = y - cursor.y
        const squared = dx * dx + dy * dy
        if (squared < reach * reach) {
          const distance = Math.sqrt(squared) || 1
          const force = (1 - distance / reach) ** 2 * cursor.strength
          const push = (force * (12 + star.depth * 28)) / distance
          x += dx * push
          y += dy * push
          alpha = Math.min(1, alpha + force)
          radius *= 1 + force
        }
      }

      if (star.color !== color) {
        color = star.color
        ctx.fillStyle = ctx.strokeStyle = `rgb(${STAR_RGB[color]})`
      }
      ctx.globalAlpha = alpha

      if (warping) {
        const dx = x - width / 2
        const dy = y - height / 2
        const stretch = warp * (0.025 + star.depth * 0.1)
        ctx.lineWidth = radius
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + dx * stretch, y + dy * stretch)
        ctx.stroke()
      } else if (star.glow) {
        const size = radius * 9
        ctx.drawImage(glows[color], x - size / 2, y - size / 2, size, size)
      } else {
        const size = radius * 1.5
        ctx.fillRect(x - size / 2, y - size / 2, size, size)
      }
    }

    FLARES.forEach(([fx, fy], index) => {
      const size = 30 + index * 5
      ctx.globalAlpha = 0.5 + 0.35 * Math.sin(time * (0.55 + index * 0.17) + index * 2)
      ctx.drawImage(flare, fx * width - drift.x * 0.6 - size / 2, fy * height - drift.y * 0.6 - size / 2, size, size)
    })
    ctx.globalAlpha = 1
  }

  function drawRing(x, y, radius, front) {
    const start = front ? 0 : Math.PI
    for (const band of RING_BANDS) {
      ctx.beginPath()
      ctx.ellipse(x, y, radius * band.scale, radius * band.scale * 0.28, RING_TILT, start, start + Math.PI)
      ctx.lineWidth = radius * band.width
      ctx.strokeStyle = band.color
      ctx.stroke()
    }
  }

  function drawOrbiters(planet, x, y, front) {
    for (const orbit of planet.orbits) {
      const angle = orbit.phase + time * orbit.speed
      if ((Math.sin(angle) >= 0) !== front) continue
      const ex = Math.cos(angle) * orbit.rx * planet.radius
      const ey = Math.sin(angle) * orbit.ry * planet.radius
      const px = x + ex * Math.cos(orbit.tilt) - ey * Math.sin(orbit.tilt)
      const py = y + ex * Math.sin(orbit.tilt) + ey * Math.cos(orbit.tilt)

      if (orbit.kind === 'moon') {
        const size = Math.max(3, planet.radius * orbit.size)
        ctx.drawImage(moon, px - size, py - size, size * 2, size * 2)
        continue
      }
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(0.45 + Math.sin(time * 0.4) * 0.15)
      ctx.scale(orbit.size, orbit.size)
      ctx.fillStyle = '#1d4ed8'
      ctx.fillRect(-14, -3, 9, 6)
      ctx.fillRect(5, -3, 9, 6)
      ctx.fillStyle = 'rgba(191, 219, 254, 0.75)'
      for (const panel of [-14, 5]) {
        ctx.fillRect(panel + 3, -3, 0.7, 6)
        ctx.fillRect(panel + 6, -3, 0.7, 6)
      }
      ctx.fillRect(-5, -0.6, 10, 1.2)
      ctx.fillStyle = '#e2e8f0'
      ctx.fillRect(-3, -4, 6, 8)
      ctx.restore()
    }
  }

  function drawPlanets() {
    for (const planet of planets) {
      const r = planet.radius
      const x = planet.fx * width - drift.x * planet.depth
      const y = planet.fy * height - drift.y * planet.depth

      ctx.drawImage(planet.art.halo, x - r * HALO_SCALE, y - r * HALO_SCALE, r * 2 * HALO_SCALE, r * 2 * HALO_SCALE)

      for (const orbit of planet.orbits) {
        ctx.beginPath()
        ctx.ellipse(x, y, orbit.rx * r, orbit.ry * r, orbit.tilt, 0, TAU)
        ctx.lineWidth = 1
        ctx.strokeStyle = 'rgba(148, 163, 255, 0.1)'
        ctx.stroke()
      }

      if (planet.ring) drawRing(x, y, r, false)
      drawOrbiters(planet, x, y, false)

      ctx.save()
      ctx.beginPath()
      ctx.arc(x, y, r, 0, TAU)
      ctx.clip()
      const offset = (time * planet.spin) % (r * 4)
      ctx.drawImage(planet.art.surface, x - r - offset, y - r, r * 4, r * 2)
      ctx.drawImage(planet.art.surface, x + r * 3 - offset, y - r, r * 4, r * 2)
      ctx.restore()
      ctx.drawImage(planet.art.shade, x - r, y - r, r * 2, r * 2)

      if (planet.ring) drawRing(x, y, r, true)
      drawOrbiters(planet, x, y, true)
    }
  }

  function drawTrail(x, y, vx, vy, length, alpha, lineWidth) {
    const speed = Math.hypot(vx, vy)
    const tailX = x - (vx / speed) * length
    const tailY = y - (vy / speed) * length
    const gradient = ctx.createLinearGradient(tailX, tailY, x, y)
    gradient.addColorStop(0, 'rgba(125, 211, 252, 0)')
    gradient.addColorStop(0.7, `rgba(165, 180, 252, ${alpha * 0.45})`)
    gradient.addColorStop(1, `rgba(240, 249, 255, ${alpha})`)
    ctx.save()
    ctx.strokeStyle = gradient
    ctx.lineWidth = lineWidth
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(tailX, tailY)
    ctx.lineTo(x, y)
    ctx.stroke()
    ctx.restore()
  }

  function drawTransients() {
    for (const streak of streaks) {
      const progress = streak.age / streak.life
      const alpha = Math.sin(Math.PI * Math.min(1, progress))
      drawTrail(streak.x, streak.y, streak.vx, streak.vy, streak.length * Math.min(1, progress * 3), alpha, 1.6)
      ctx.globalAlpha = alpha
      ctx.drawImage(glows[1], streak.x - 8, streak.y - 8, 16, 16)
      ctx.globalAlpha = 1
    }
    for (const spark of sparks) {
      ctx.globalAlpha = 1 - spark.age / spark.life
      ctx.fillStyle = spark.color
      ctx.fillRect(spark.x, spark.y, spark.size, spark.size)
    }
    ctx.globalAlpha = 1
    for (const meteor of meteors) {
      const alpha = Math.min(1, meteor.age * 2, (meteor.life - meteor.age) * 1.5)
      drawTrail(meteor.x, meteor.y, meteor.vx, meteor.vy, 90, alpha * 0.85, meteor.size)
      const size = meteor.size * 9
      ctx.globalAlpha = alpha
      ctx.drawImage(glows[2], meteor.x - size / 2, meteor.y - size / 2, size, size)
      ctx.globalAlpha = 1
    }
    for (const ripple of ripples) {
      const progress = ripple.age / 0.75
      ctx.globalAlpha = (1 - progress) * 0.5
      ctx.strokeStyle = '#7dd3fc'
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.arc(ripple.x, ripple.y, 6 + progress * 64, 0, TAU)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  function render() {
    ctx.clearRect(0, 0, width, height)
    drawGalaxies()
    drawStars()
    drawPlanets()
    drawTransients()
  }

  let sampleTime = 0
  let sampleFrames = 0
  let slowSamples = 0
  let warmup = 0
  let engaged = false

  function measure(elapsed) {
    if (!engaged && window.self !== window.top) return
    warmup += elapsed
    if (warmup < 2500 || elapsed > 1000) return
    sampleTime += elapsed
    sampleFrames += 1
    if (sampleTime < 2000) return
    const average = sampleTime / sampleFrames
    sampleTime = 0
    sampleFrames = 0
    slowSamples = average > 24 ? slowSamples + 1 : 0
    if (!slowSamples || (slowSamples < 2 && average < 50)) return
    slowSamples = 0

    const page = document.documentElement.dataset
    if (page.perf !== 'lite') {
      page.perf = 'lite'
    } else if (quality !== 'low') {
      quality = quality === 'high' ? 'medium' : 'low'
      resize(true)
    }
  }

  function tick(now) {
    frame = requestAnimationFrame(tick)
    const elapsed = last ? now - last : 16.7
    if (elapsed < 10) return
    last = now
    const dt = Math.min(elapsed, 50) / 1000
    time += dt
    update(dt)
    render()
    measure(elapsed)
  }

  function start() {
    if (frame || reduced || document.hidden) return
    last = 0
    warmup = 0
    frame = requestAnimationFrame(tick)
  }

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
  }

  function point(x, y) {
    if (!pointer.active && cursor.strength < 0.05) {
      cursor.x = x
      cursor.y = y
    }
    pointer.x = x
    pointer.y = y
    pointer.active = true
  }

  const onPointerMove = (event) => {
    if (event.pointerType !== 'touch') point(event.clientX, event.clientY)
  }
  const onTouch = (event) => {
    const touch = event.touches[0]
    if (touch) point(touch.clientX, touch.clientY)
  }
  const onPointerDown = (event) => {
    engaged = true
    if (!reduced && ripples.length < 6) ripples.push({ x: event.clientX, y: event.clientY, age: 0 })
  }
  const release = () => {
    pointer.active = false
  }
  const onWarp = () => {
    if (!reduced) warpAge = 0
  }
  const onVisibility = () => (document.hidden ? stop() : start())
  const onMotionChange = () => {
    reduced = motion.matches
    if (!reduced) return start()
    stop()
    streaks.length = meteors.length = sparks.length = ripples.length = 0
    warp = 0
    warpAge = -1
    cursor.strength = 0
    render()
  }

  const passive = { passive: true }
  window.addEventListener('pointermove', onPointerMove, passive)
  window.addEventListener('pointerdown', onPointerDown, passive)
  window.addEventListener('touchstart', onTouch, passive)
  window.addEventListener('touchmove', onTouch, passive)
  window.addEventListener('touchend', release, passive)
  window.addEventListener('touchcancel', release, passive)
  window.addEventListener('blur', release)
  window.addEventListener(WARP_EVENT, onWarp)
  document.documentElement.addEventListener('mouseleave', release)
  document.addEventListener('visibilitychange', onVisibility)
  motion.addEventListener('change', onMotionChange)

  const observer = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => {
        window.clearTimeout(resizeTimer)
        resizeTimer = window.setTimeout(() => resize(), 150)
      })
    : null
  resize()
  observer?.observe(root)
  root.dataset.ready = 'true'
  start()

  return () => {
    stop()
    observer?.disconnect()
    window.clearTimeout(resizeTimer)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('touchstart', onTouch)
    window.removeEventListener('touchmove', onTouch)
    window.removeEventListener('touchend', release)
    window.removeEventListener('touchcancel', release)
    window.removeEventListener('blur', release)
    window.removeEventListener(WARP_EVENT, onWarp)
    document.documentElement.removeEventListener('mouseleave', release)
    document.removeEventListener('visibilitychange', onVisibility)
    motion.removeEventListener('change', onMotionChange)
  }
}
