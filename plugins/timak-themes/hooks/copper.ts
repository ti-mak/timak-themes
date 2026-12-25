// The Timak Orange backdrop, "Copper Field": a copper contour hill in the top right, an olive one in the
// bottom left, and embers drifting up between them over warm near-black.
// `fill` is how full the chat's context is, 0 to 1. As it rises more contour rings light up, the copper
// glow grows, more embers rise, and past 75% everything warms toward amber. While Claude is working the
// scene dims and slows, so nothing pulls the eye from the reply.
//
// The two hills sit in their own nested <svg>s pinned to their corners (`meet`), so each one always shows
// whole, whatever the window's shape. Only the glow and the embers stretch or crop.

const W = 1600
const H = 1000

function random(seed: number) {
  let a = seed >>> 0

  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hex(n: number) {
  return Math.round(Math.max(0, Math.min(255, n)))
    .toString(16)
    .padStart(2, '0')
}

function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16))

  return `#${pa.map((v, i) => hex(v + ((pb[i] ?? 0) - v) * t)).join('')}`
}

const r1 = (n: number) => Math.round(n * 10) / 10
const r2 = (n: number) => Math.round(n * 100) / 100

// One closed, gently wobbling ring around (cx, cy).
function ring(cx: number, cy: number, r: number, stretch: number, seed: number) {
  const pts: string[] = []
  for (let a = 0; a < 48; a += 1) {
    const t = (a / 48) * Math.PI * 2
    const w = 1 + 0.1 * Math.sin(t * 3 + seed) + 0.06 * Math.sin(t * 5 - seed * 0.7)
    pts.push(`${r1(cx + Math.cos(t) * r * w * stretch)} ${r1(cy + Math.sin(t) * r * w)}`)
  }

  return `M${pts.join('L')}Z`
}

// A hill of `rings` contour rings; the first `lit` of them show. Each ring has a quiet full line and a
// brighter dash of light that travels slowly around it.
function hill(cx: number, cy: number, step: number, rings: number, lit: number, color: string, opacity: number, pace: number, seed: number) {
  const rand = random(seed)
  const out: string[] = []
  for (let i = 0; i < rings; i += 1) {
    const d = ring(cx, cy, 34 + i * step, 1.22, seed + i * 0.12)
    const delay = r1(rand() * 30)
    const flow = r1((40 + rand() * 30) * pace)
    if (i >= lit) continue
    const o = r2(opacity * (1 - i / (rings * 1.6)))
    out.push(
      `<path d="${d}" stroke="${color}" stroke-width="1.1" opacity="${r2(o * 0.55)}" fill="none"/>` +
        `<path class="f" d="${d}" stroke="${color}" stroke-width="1.8" opacity="${o}" fill="none" stroke-linecap="round" stroke-dasharray="90 610" style="animation-duration:${flow}s;animation-delay:-${delay}s"/>`,
    )
  }

  return out.join('')
}

const cache = new Map<string, string>()

export function copperSvg(fill: number, isDim = false): string {
  const L = Math.max(0, Math.min(1, fill))
  const key = `${L}|${isDim}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit

  const warm = Math.max(0, (L - 0.75) / 0.25)
  const copper = mix(mix('#8a5432', '#d47b48', L), '#f0a868', warm * 0.7)
  const olive = mix('#6f7a3a', '#a3b862', L * 0.6)
  const dim = isDim ? 0.5 : 1
  const pace = (1 - L * 0.35) * (isDim ? 1.8 : 1)

  const top = hill(1255, 290, 20, 11, 5 + Math.round(L * 6), copper, (0.4 + L * 0.4) * dim, pace, 11)
  const low = hill(300, 760, 20, 9, 3 + Math.round(L * 6), olive, (0.3 + L * 0.3) * dim, pace, 29)

  // Embers rise from the foot and fade as they go. Each rests, for reduced motion, where it starts.
  const rand = random(5)
  const embers: string[] = []
  const count = 10 + Math.round(L * 40)
  for (let i = 0; i < 50; i += 1) {
    const x = rand() * W
    const y = 300 + rand() * (H - 300)
    const r = 1.2 + rand() * 2
    const rise = r1((18 + rand() * 14) * pace)
    const delay = r1(rand() * 30)
    const tint = i % 5 === 0 ? '#e0a458' : copper
    if (i >= count) continue
    embers.push(
      `<circle class="e" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${tint}" opacity="${r2((0.35 + L * 0.3) * dim)}" style="animation-duration:${rise}s;animation-delay:-${delay}s"/>`,
    )
  }

  const glow = r2((0.16 + L * 0.42) * dim)
  const moss = r2((0.1 + L * 0.14) * dim)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
<defs>
<radialGradient id="sun" cx="0.84" cy="0.16" r="0.62"><stop offset="0" stop-color="${copper}" stop-opacity="1"/><stop offset="1" stop-color="${copper}" stop-opacity="0"/></radialGradient>
<radialGradient id="moss" cx="0.12" cy="0.92" r="0.6"><stop offset="0" stop-color="#8d994b" stop-opacity="1"/><stop offset="1" stop-color="#8d994b" stop-opacity="0"/></radialGradient>
<linearGradient id="side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="0.3" stop-color="#5a5a5a"/><stop offset="0.5" stop-color="#3a3a3a"/><stop offset="0.7" stop-color="#5a5a5a"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="edges"><rect width="${W}" height="${H}" fill="url(#side)"/></mask>
</defs>
<style>
.f{animation-name:flow;animation-timing-function:linear;animation-iteration-count:infinite}
@keyframes flow{from{stroke-dashoffset:0}to{stroke-dashoffset:-700}}
.e{animation-name:rise;animation-timing-function:linear;animation-iteration-count:infinite}
@keyframes rise{0%{transform:translateY(0);opacity:0}15%{opacity:0.7}100%{transform:translateY(-700px);opacity:0}}
</style>
<rect width="100%" height="100%" fill="#0a0907"/>
<rect width="100%" height="100%" fill="url(#sun)" opacity="${glow}"/>
<rect width="100%" height="100%" fill="url(#moss)" opacity="${moss}"/>
<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><g mask="url(#edges)">${embers.join('')}</g></svg>
<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMin meet">${top}</svg>
<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMax meet">${low}</svg>
</svg>`
  // The context now moves a point at a time, so keep only the latest few scenes.
  if (cache.size >= 6) cache.delete(cache.keys().next().value as string)
  cache.set(key, svg)

  return svg
}
