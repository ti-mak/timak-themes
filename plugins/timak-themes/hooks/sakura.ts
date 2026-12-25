// Timak Sakura's scene: an original anime-style sky over a hillside city, with a cherry tree and
// falling petals. The time of day is the chat's context: a bright morning at 0%, a pink and gold
// afternoon around half, a magenta sunset with the city lights coming on past 75%, and a starry night
// from 90%. While Claude is working the scene dims a little and the petals slow.
//
// The cherry tree sits in its own nested <svg> pinned to the bottom-right corner, so it always shows
// whole (it can't sit inside a cropped `slice` box, or a narrow window would cut it off). The sky,
// hills and city are in a `slice` box wide enough to crop at the sides on any window.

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

// A color along keyframes [at, color].
function ramp(stops: [number, string][], t: number) {
  for (let i = 0; i < stops.length - 1; i += 1) {
    const [a, ca] = stops[i]!
    const [b, cb] = stops[i + 1]!
    if (t <= b) return mix(ca, cb, Math.max(0, (t - a) / (b - a)))
  }

  return stops[stops.length - 1]![1]
}

const r1 = (n: number) => Math.round(n * 10) / 10
const r2 = (n: number) => Math.round(n * 100) / 100

const SKY_TOP: [number, string][] = [[0, '#5fb6ff'], [0.45, '#7a8cff'], [0.75, '#3b2a7a'], [0.9, '#120f38'], [1, '#0b0a2a']]
const SKY_MID: [number, string][] = [[0, '#bfe6ff'], [0.45, '#ffb3c9'], [0.75, '#c2508a'], [0.9, '#2c1d5a'], [1, '#22184d']]
const SKY_LOW: [number, string][] = [[0, '#ffe9f2'], [0.45, '#ffd9a8'], [0.75, '#ff9a6a'], [0.9, '#5a3478'], [1, '#47306e']]

// The city's blocks and windows never change; only their colors do. Built once.
const CITY = (() => {
  const rand = random(17)
  const blocks: string[] = []
  const windows: string[] = []
  let x = -20
  while (x < W + 20) {
    const w = 34 + rand() * 46
    const h = 50 + rand() * 130
    blocks.push(`M${r1(x)} 900V${r1(800 - h)}h${r1(w)}V900Z`)
    for (let j = 0; j < 4; j += 1) {
      windows.push(`<rect x="${r1(x + 6 + rand() * (w - 14))}" y="${r1(800 - h + 10 + rand() * (h - 24))}" width="5" height="6"/>`)
    }
    x += w + 4 + rand() * 18
  }

  return { blocks: blocks.join(''), windows: windows.join('') }
})()

const STARS = (() => {
  const rand = random(3)
  const out: string[] = []
  for (let i = 0; i < 70; i += 1) {
    const d = r1(3 + rand() * 5)
    out.push(`<circle class="tw" cx="${r1(rand() * W)}" cy="${r1(rand() * 560)}" r="${r1(0.6 + rand() * 1.6)}" style="animation-duration:${d}s;animation-delay:-${r1(rand() * d)}s"/>`)
  }

  return out.join('')
})()

const CLOUD = 'q60 -70 140 -30 q50 -60 130 -10 q90 -20 110 50 q60 10 40 60 h-440 q-50 -40 20 -70z'

// A night veil over the whole scene, so the words of the chat (light on dark) stay readable wherever they
// sit: with it, the brightest part of the sky at any stage is dark enough for the theme's faint text to
// keep 4.5:1. The sky's colors still show through; measured by rendering the scene, not guessed.
export const VEIL = 0.8

const cache = new Map<string, string>()

export function sakuraSvg(fill: number, isDim = false): string {
  const L = Math.max(0, Math.min(1, fill))
  const key = `${L}|${isDim}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit

  const night = Math.max(0, (L - 0.6) / 0.4)
  const sunY = 170 + Math.min(L, 0.9) * 680
  const sunColor = ramp([[0, '#ffe9a8'], [0.6, '#ffa25e'], [0.9, '#ff5f6d']], L)
  const sunOpacity = L >= 0.9 ? 0 : 1
  const moonOpacity = r2(Math.max(0, (L - 0.82) / 0.18))
  const cloud = ramp([[0, '#ffffff'], [0.5, '#ffd0e0'], [0.8, '#e07aa8'], [1, '#3a2a66']], L)
  const far = ramp([[0, '#8fb8e8'], [0.5, '#a888c8'], [0.85, '#3a2a62'], [1, '#2a2050']], L)
  const city = ramp([[0, '#6a86b8'], [0.5, '#6a4f8e'], [0.85, '#231a40'], [1, '#17112e']], L)
  const near = ramp([[0, '#4a6a9a'], [0.5, '#45305e'], [0.85, '#160f2c'], [1, '#0e0a1e']], L)
  const blossom = ramp([[0, '#ffa9cb'], [0.6, '#ff8fb8'], [1, '#b0578a']], L)
  const pace = isDim ? 1.6 : 1

  // Petals drift down and to the left; each rests, for reduced motion, where it starts.
  const rand = random(9)
  const petals: string[] = []
  for (let i = 0; i < 28; i += 1) {
    const x = rand() * (W + 400)
    const y = -40 + rand() * H
    const fall = r1((16 + rand() * 12) * pace)
    const spin = r1(3 + rand() * 4)
    const tint = i % 3 === 0 ? '#ffd6e5' : '#ffb7d0'
    petals.push(
      `<g class="pf" style="animation-duration:${fall}s;animation-delay:-${r1(rand() * fall)}s"><ellipse class="ps" cx="${r1(x)}" cy="${r1(y)}" rx="${r1(5 + rand() * 4)}" ry="${r1(3 + rand() * 2)}" fill="${tint}" opacity="0.85" style="animation-duration:${spin}s"/></g>`,
    )
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ramp(SKY_TOP, L)}"/><stop offset="0.62" stop-color="${ramp(SKY_MID, L)}"/><stop offset="1" stop-color="${ramp(SKY_LOW, L)}"/></linearGradient>
<radialGradient id="sun"><stop offset="0" stop-color="#fff6e0"/><stop offset="0.3" stop-color="${sunColor}"/><stop offset="1" stop-color="${sunColor}" stop-opacity="0"/></radialGradient>
<radialGradient id="moon"><stop offset="0" stop-color="#fff8ec"/><stop offset="0.22" stop-color="#ffe9c9"/><stop offset="0.3" stop-color="#c9b8ff" stop-opacity="0.35"/><stop offset="1" stop-color="#c9b8ff" stop-opacity="0"/></radialGradient>
</defs>
<style>
.tw{animation-name:tw;animation-timing-function:ease-in-out;animation-iteration-count:infinite;animation-direction:alternate}
@keyframes tw{from{opacity:1}to{opacity:0.35}}
.cl{animation-name:cl;animation-timing-function:linear;animation-iteration-count:infinite;animation-direction:alternate}
@keyframes cl{from{transform:translateX(0)}to{transform:translateX(-120px)}}
.pf{animation-name:pf;animation-timing-function:linear;animation-iteration-count:infinite}
@keyframes pf{from{transform:translate(0,0)}to{transform:translate(-420px,1100px)}}
.ps{transform-box:fill-box;transform-origin:center;animation-name:ps;animation-timing-function:linear;animation-iteration-count:infinite}
@keyframes ps{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
</style>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<g fill="#ffffff" opacity="${r2(night)}">${STARS}</g>
<circle cx="1180" cy="${r1(sunY)}" r="260" fill="url(#sun)" opacity="${sunOpacity}"/>
<circle cx="1260" cy="190" r="230" fill="url(#moon)" opacity="${moonOpacity}"/>
<g fill="${cloud}" opacity="${r2(0.9 - night * 0.45)}">
<path class="cl" style="animation-duration:70s" d="M80 300 ${CLOUD}"/>
<path class="cl" style="animation-duration:90s;animation-delay:-30s" d="M1080 470 ${CLOUD}"/>
<path class="cl" style="animation-duration:110s;animation-delay:-60s" transform="scale(0.7)" d="M900 230 ${CLOUD}"/>
</g>
<path fill="${far}" d="M0 780 L120 720 L220 750 L340 670 L470 740 L600 700 L760 760 L900 680 L1040 740 L1180 660 L1320 730 L1460 690 L1600 740 V1000 H0z"/>
<path fill="${city}" d="${CITY.blocks}"/>
<g fill="#ffe08a" opacity="${r2(Math.max(0, (L - 0.5) / 0.5))}">${CITY.windows}</g>
<path fill="${near}" d="M0 880 Q200 820 420 870 T880 860 T1300 880 T1600 850 V1000 H0z"/>
</svg>
<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMax meet">
<path d="M1500 1000 L1508 830 Q1512 770 1474 728 M1506 860 Q1540 820 1572 812" stroke="#2a1420" stroke-width="14" fill="none" stroke-linecap="round"/>
<g fill="${blossom}"><circle cx="1452" cy="712" r="66"/><circle cx="1530" cy="700" r="70"/><circle cx="1490" cy="650" r="64"/><circle cx="1560" cy="770" r="38"/><circle cx="1410" cy="760" r="40"/></g>
<g fill="#ffd6e5" opacity="0.5"><circle cx="1470" cy="640" r="26"/><circle cx="1540" cy="684" r="22"/><circle cx="1440" cy="700" r="18"/></g>
</svg>
<rect width="100%" height="100%" fill="#0e0920" opacity="${VEIL + (isDim ? 0.06 : 0)}"/>
<svg width="100%" height="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><g opacity="0.55">${petals.join('')}</g></svg>
</svg>`
  // The context now moves a point at a time, so keep only the latest few scenes.
  if (cache.size >= 6) cache.delete(cache.keys().next().value as string)
  cache.set(key, svg)

  return svg
}
