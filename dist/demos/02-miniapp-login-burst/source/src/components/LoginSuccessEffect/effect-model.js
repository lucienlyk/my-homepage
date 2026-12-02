/* Confirmed INT143 V2 visual model. Rendering only; no authentication or navigation. */
const DURATION = 2400
const PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const angle = -Math.PI + i * Math.PI * 2 / 22 + Math.sin(i * 13) * .12
  return {
    angle,
    squirrel: i % 3 !== 2,
    reach: .64 + ((i * 7) % 11) / 17,
    size: 11 + ((i * 13) % 16),
    spin: (i % 2 ? 1 : -1) * (1.8 + ((i * 5) % 9) / 4),
    initial: (i * 31 % 80 - 40) * Math.PI / 180,
    delay: (i % 4) * 18
  }
})
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3)
const easeIn = t => clamp(t) * clamp(t)
function scene(ms, width, height) {
  const t = clamp(ms, 0, DURATION), unit = width / 430
  const cx = width / 2, cy = height * .51
  const items = []
  if (t >= 40 && t < 2200) {
    let scale = 1, opacity = 1, angle = 0, dy = 0
    if (t < 500) {
      const p = easeOut((t - 40) / 460)
      scale = 2.5 - p * 1.52
      opacity = .12 + p * .88
      angle = -.36 * (1 - p)
    } else if (t < 700) scale = .98 + easeIn((t - 500) / 200) * .32
    else if (t < 1000) scale = 1.3 - easeOut((t - 700) / 300) * .3
    if (t >= 1600) {
      const fall = easeIn((t - 1600) / 600)
      dy = fall * height * .85
      angle += fall * .65
      opacity = 1 - clamp((t - 2060) / 140)
    }
    items.push({ x: cx, y: cy + dy, radius: 66 * unit * scale, angle, opacity, hero: true, trail: t >= 1700 ? 25 * unit * easeIn((t - 1700) / 500) : 0 })
  }
  if (t >= 680) PARTICLES.forEach(p => {
    const elapsed = t - 680 - p.delay
    if (elapsed < 0) return
    const burst = easeOut(elapsed / 720)
    const fall = easeIn((t - 1530) / 680)
    const radius = p.size * unit * 1.25 * (.35 + .65 * easeOut(elapsed / 180))
    items.push({
      squirrel: p.squirrel,
      x: cx + Math.cos(p.angle) * width * .46 * p.reach * burst,
      y: cy + Math.sin(p.angle) * height * .39 * p.reach * burst + fall * height * 1.1,
      radius,
      angle: p.initial + p.spin * elapsed / 1000,
      opacity: clamp(elapsed / 120) * (1 - clamp((t - 2150) / 200)),
      trail: t > 1580 ? 24 * unit * fall : (elapsed < 420 ? 9 * unit * (1 - elapsed / 420) : 0),
      trailAngle: t > 1580 ? Math.PI / 2 : p.angle,
      hero: false
    })
  })
  return { items: items.filter(p => p.opacity > 0 && p.y - p.radius < height + 80), status: t >= 650 && t < 2100, cx, cy }
}
function drawBadge(ctx, image, p) {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.angle)
  const r = p.radius
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2)
  const ring = ctx.createLinearGradient(-r, -r, r, r)
  ring.addColorStop(0, '#ffca7c'); ring.addColorStop(.42, '#ff9029'); ring.addColorStop(1, '#e95e00')
  ctx.fillStyle = ring; ctx.fill()
  ctx.beginPath(); ctx.arc(0, 0, r * .93, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill()
  // Actual A mark from the current login image. Canvas crop, no re-drawn logo.
  if (p.squirrel) {
    ctx.save()
    ctx.beginPath(); ctx.arc(0, 0, r * .82, 0, Math.PI * 2); ctx.clip()
    ctx.drawImage(image.squirrel, -r * .82, -r * .82, r * 1.64, r * 1.64)
    ctx.restore()
  } else ctx.drawImage(image.mark, 6, 121, 228, 228, -r * .82, -r * .82, r * 1.64, r * 1.64)
  ctx.restore()
}
function render(ctx, image, ms, width, height) {
  ctx.clearRect(0, 0, width, height)
  const state = scene(ms, width, height)
  const items = [...state.items.filter(p => !p.hero), ...state.items.filter(p => p.hero)]
  items.forEach(p => {
    if (p.trail > .5) for (let n = 3; n >= 1; n--) {
      const angle = p.trailAngle === undefined ? Math.PI / 2 : p.trailAngle
      ctx.globalAlpha = p.opacity * .05 * (4 - n)
      drawBadge(ctx, image, { ...p, x: p.x - Math.cos(angle) * p.trail * n / 3, y: p.y - Math.sin(angle) * p.trail * n / 3 })
    }
    ctx.globalAlpha = p.opacity
    drawBadge(ctx, image, p)
  })
  ctx.globalAlpha = 1
  return state
}
module.exports = { DURATION, PARTICLES, scene, render }
