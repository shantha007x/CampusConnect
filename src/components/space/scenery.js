/**
 * Pre-rendered artwork for the space scene. Everything here is painted once (per size) onto
 * offscreen canvases, so the animation loop only has to copy bitmaps.
 */

const TAU = Math.PI * 2

/** Deterministic random numbers, so scenery looks identical after a resize or quality change. */
function seededRandom(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createLayer(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  return { canvas, ctx: canvas.getContext('2d') }
}

function radial(ctx, x, y, inner, outer, stops) {
  const gradient = ctx.createRadialGradient(x, y, inner, x, y, outer)
  for (const [offset, color] of stops) gradient.addColorStop(offset, color)
  return gradient
}

/** Soft star glow, optionally with diffraction spikes. */
export function createGlowSprite(rgb, spikes = false) {
  const size = 64
  const c = size / 2
  const { canvas, ctx } = createLayer(size, size)

  ctx.fillStyle = radial(ctx, c, c, 0, c, [
    [0, 'rgba(255, 255, 255, 1)'],
    [0.12, `rgba(${rgb}, 0.9)`],
    [0.32, `rgba(${rgb}, 0.2)`],
    [1, `rgba(${rgb}, 0)`],
  ])
  ctx.fillRect(0, 0, size, size)

  if (spikes) {
    ctx.fillStyle = radial(ctx, c, c, 0, c, [
      [0, 'rgba(255, 255, 255, 0.85)'],
      [1, `rgba(${rgb}, 0)`],
    ])
    ctx.fillRect(0, c - 0.6, size, 1.2)
    ctx.fillRect(c - 0.6, 0, 1.2, size)
  }
  return canvas
}

const NEBULA_CLOUDS = [
  { x: 0.12, y: 0.2, size: 0.5, rgb: '37, 99, 235' },
  { x: 0.87, y: 0.14, size: 0.44, rgb: '124, 58, 237' },
  { x: 0.84, y: 0.8, size: 0.5, rgb: '6, 182, 212' },
  { x: 0.1, y: 0.86, size: 0.42, rgb: '147, 51, 234' },
  { x: 0.52, y: 0.48, size: 0.5, rgb: '67, 56, 202' },
]

/**
 * Nebulae are soft, so the visible canvas is only 1/8 size. It is painted at twice that and
 * averaged down, which removes the gradient dithering that otherwise builds up into a visible grid.
 */
export function paintNebula(canvas, width, height) {
  canvas.width = Math.max(1, Math.round(width / 8))
  canvas.height = Math.max(1, Math.round(height / 8))
  const target = canvas.getContext('2d')
  if (!target) return

  const { canvas: draft, ctx } = createLayer(canvas.width * 2, canvas.height * 2)
  const random = seededRandom(2026)
  const span = Math.max(draft.width, draft.height)
  ctx.globalCompositeOperation = 'lighter'

  for (const cloud of NEBULA_CLOUDS) {
    const spread = cloud.size * span
    for (let i = 0; i < 26; i += 1) {
      const x = cloud.x * draft.width + (random() - 0.5) * spread * 1.1
      const y = cloud.y * draft.height + (random() - 0.5) * spread * 0.75
      const reach = spread * (0.07 + random() * 0.27)
      ctx.fillStyle = radial(ctx, x, y, 0, reach, [
        [0, `rgba(${cloud.rgb}, ${0.035 + random() * 0.05})`],
        [1, `rgba(${cloud.rgb}, 0)`],
      ])
      ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
  }

  // The vignette is baked in here: one less full-screen layer to composite every frame.
  ctx.globalCompositeOperation = 'source-over'
  ctx.translate(draft.width * 0.5, draft.height * 0.46)
  ctx.scale(draft.width * 0.7, draft.height * 0.62)
  ctx.fillStyle = radial(ctx, 0, 0, 0.42, 1, [
    [0, 'rgba(2, 3, 10, 0)'],
    [1, 'rgba(2, 3, 10, 0.62)'],
  ])
  ctx.fillRect(-2, -2, 4, 4)
  target.drawImage(draft, 0, 0, canvas.width, canvas.height)
}

/** Two-armed spiral galaxy, seen face-on (the engine tilts and rotates it). */
export function createGalaxy(radius, seed, rgb) {
  const { canvas, ctx } = createLayer(radius * 2, radius * 2)
  const random = seededRandom(seed)

  ctx.fillStyle = radial(ctx, radius, radius, 0, radius, [
    [0, 'rgba(255, 241, 224, 0.8)'],
    [0.09, `rgba(${rgb}, 0.42)`],
    [0.42, `rgba(${rgb}, 0.09)`],
    [1, `rgba(${rgb}, 0)`],
  ])
  ctx.fillRect(0, 0, radius * 2, radius * 2)

  const dots = Math.min(2400, Math.round(radius * 8))
  const dotScale = Math.max(1, radius / 170)
  for (let i = 0; i < dots; i += 1) {
    const t = Math.pow(random(), 0.75)
    const angle = (i % 2) * Math.PI + t * Math.PI * 3 + (random() - 0.5) * 0.75
    const distance = t * radius * 0.9 + (random() - 0.5) * radius * 0.09
    const size = (0.4 + random() * 1.3) * dotScale
    ctx.globalAlpha = Math.min(1, (1 - t) * 0.65 + random() * 0.25)
    ctx.fillStyle = random() > 0.72 ? '#ffffff' : `rgb(${rgb})`
    ctx.fillRect(radius + Math.cos(angle) * distance, radius + Math.sin(angle) * distance, size, size)
  }
  return canvas
}

export const HALO_SCALE = 1.5

const ATMOSPHERE = {
  gas: '129, 140, 248',
  ocean: '56, 189, 248',
  rock: '167, 139, 250',
}

function paintSurface(kind, r, seed) {
  const width = r * 4
  const height = r * 2
  const { canvas, ctx } = createLayer(width, height)
  const random = seededRandom(seed)

  // Ellipse repeated one texture-width to each side so the scroll loops without a seam.
  const blob = (x, y, rx, ry, color, alpha) => {
    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    for (const shift of [-width, 0, width]) {
      ctx.beginPath()
      ctx.ellipse(x + shift, y, rx, ry, 0, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  if (kind === 'gas') {
    const palette = ['#3730a3', '#4f46e5', '#6d28d9', '#7c3aed', '#312e81', '#818cf8', '#4c1d95']
    ctx.fillStyle = palette[0]
    ctx.fillRect(0, 0, width, height)

    let y = 0
    while (y < height) {
      const waves = 2 + Math.floor(random() * 4)
      const phase = random() * TAU
      ctx.fillStyle = palette[Math.floor(random() * palette.length)]
      ctx.beginPath()
      ctx.moveTo(0, height)
      for (let step = 0; step <= 64; step += 1) {
        const x = (step / 64) * width
        ctx.lineTo(x, y + Math.sin((step / 64) * TAU * waves + phase) * r * 0.025)
      }
      ctx.lineTo(width, height)
      ctx.fill()
      y += r * (0.08 + random() * 0.17)
    }

    for (let i = 0; i < 34; i += 1) {
      blob(random() * width, random() * height, r * (0.14 + random() * 0.45), r * (0.012 + random() * 0.03), '#c7d2fe', 0.1 + random() * 0.22)
    }
    blob(width * 0.3, height * 0.66, r * 0.24, r * 0.11, '#a5b4fc', 0.85)
    blob(width * 0.3, height * 0.66, r * 0.14, r * 0.058, '#4338ca', 0.9)
    blob(width * 0.78, height * 0.34, r * 0.11, r * 0.05, '#e0e7ff', 0.55)
  } else if (kind === 'ocean') {
    const sea = ctx.createLinearGradient(0, 0, 0, height)
    sea.addColorStop(0, '#0b3b8c')
    sea.addColorStop(0.5, '#0284c7')
    sea.addColorStop(1, '#0b3b8c')
    ctx.fillStyle = sea
    ctx.fillRect(0, 0, width, height)

    const land = ['#0f766e', '#0d9488', '#14b8a6', '#115e59']
    for (let continent = 0; continent < 9; continent += 1) {
      const cx = random() * width
      const cy = height * (0.18 + random() * 0.64)
      for (let part = 0; part < 16; part += 1) {
        blob(cx + (random() - 0.5) * r * 0.6, cy + (random() - 0.5) * r * 0.36, r * (0.04 + random() * 0.14), r * (0.03 + random() * 0.09), land[part % land.length], 0.82)
      }
    }
    blob(width * 0.5, 0, width * 0.6, r * 0.13, '#e0f2fe', 0.75)
    blob(width * 0.5, height, width * 0.6, r * 0.11, '#e0f2fe', 0.65)
    for (let i = 0; i < 46; i += 1) {
      blob(random() * width, random() * height, r * (0.1 + random() * 0.42), r * (0.012 + random() * 0.04), '#ffffff', 0.08 + random() * 0.26)
    }
  } else {
    ctx.fillStyle = '#6a6690'
    ctx.fillRect(0, 0, width, height)
    for (let i = 0; i < 46; i += 1) {
      blob(random() * width, random() * height, r * (0.1 + random() * 0.4), r * (0.08 + random() * 0.25), i % 2 ? '#57537c' : '#8682ab', 0.55)
    }
    for (let i = 0; i < 40; i += 1) {
      const x = random() * width
      const y = random() * height
      const size = r * (0.03 + random() * 0.11)
      blob(x + size * 0.18, y + size * 0.18, size, size * 0.9, '#c4c1e0', 0.45)
      blob(x, y, size, size * 0.9, '#3f3b60', 0.75)
    }
  }
  return canvas
}

export function createPlanet(kind, radius, seed) {
  const r = Math.max(4, Math.round(radius))
  const atmosphere = ATMOSPHERE[kind]

  const shade = createLayer(r * 2, r * 2)
  shade.ctx.beginPath()
  shade.ctx.arc(r, r, r, 0, TAU)
  shade.ctx.clip()
  const light = shade.ctx.createRadialGradient(r * 0.6, r * 0.52, r * 0.05, r * 0.76, r * 0.72, r * 1.62)
  light.addColorStop(0, 'rgba(255, 255, 255, 0.24)')
  light.addColorStop(0.28, 'rgba(255, 255, 255, 0)')
  light.addColorStop(0.6, 'rgba(3, 5, 22, 0.52)')
  light.addColorStop(1, 'rgba(3, 5, 22, 0.95)')
  shade.ctx.fillStyle = light
  shade.ctx.fillRect(0, 0, r * 2, r * 2)
  shade.ctx.fillStyle = radial(shade.ctx, r, r, r * 0.72, r, [
    [0, `rgba(${atmosphere}, 0)`],
    [1, `rgba(${atmosphere}, 0.5)`],
  ])
  shade.ctx.fillRect(0, 0, r * 2, r * 2)

  const reach = r * HALO_SCALE
  const halo = createLayer(reach * 2, reach * 2)
  halo.ctx.fillStyle = radial(halo.ctx, reach, reach, r * 0.9, reach, [
    [0, `rgba(${atmosphere}, 0.34)`],
    [0.35, `rgba(${atmosphere}, 0.1)`],
    [1, `rgba(${atmosphere}, 0)`],
  ])
  halo.ctx.fillRect(0, 0, reach * 2, reach * 2)

  return { surface: paintSurface(kind, r, seed), shade: shade.canvas, halo: halo.canvas }
}

export function createMoonSprite() {
  const r = 32
  const { canvas, ctx } = createLayer(r * 2, r * 2)
  ctx.beginPath()
  ctx.arc(r, r, r - 1, 0, TAU)
  ctx.clip()
  ctx.fillStyle = radial(ctx, r * 0.65, r * 0.6, 0, r * 1.5, [
    [0, '#eef2ff'],
    [0.42, '#a5b4fc'],
    [1, '#161a40'],
  ])
  ctx.fillRect(0, 0, r * 2, r * 2)
  ctx.fillStyle = 'rgba(49, 46, 129, 0.35)'
  for (const [x, y, size] of [
    [24, 28, 7],
    [40, 20, 4],
    [36, 42, 5],
  ]) {
    ctx.beginPath()
    ctx.arc(x, y, size, 0, TAU)
    ctx.fill()
  }
  return canvas
}
