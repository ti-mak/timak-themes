// The Timak Blue backdrop: flowing strings of light over the navy gradient.
// `fill` is how full the chat's context is, 0 to 1. As it rises there are more strings, they grow
// thicker, brighter and a little faster, and past 75% they warm toward amber. The strings fade toward
// the middle of the window, where the conversation sits, and dim while Claude is working.

const W = 1600
const H = 1000

// A small seeded random, so the same fill always draws the same scene.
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

export function sceneSvg(fill: number, isDim = false): string {
  const L = Math.max(0, Math.min(1, fill))
  const rand = random(7)

  const warm = Math.max(0, (L - 0.75) / 0.25)
  const color = mix(mix('#3f7be8', '#7fa8ef', L), '#e09a48', warm * 0.7)

  // Motion speeds up a little with fill, but stays slow.
  // While Claude is working the lines dim and slow down, so nothing pulls the eye from the reply.
  const pace = (1 - L * 0.4) * (isDim ? 1.8 : 1)
  const dim = isDim ? 0.4 : 1
  const count = 4 + Math.round(L * 10)

  const strands: string[] = []
  for (let i = 0; i < 14; i += 1) {
    const y = 80 + rand() * (H - 160)
    const amp = 60 + rand() * 160
    const tilt = (rand() - 0.5) * 260
    const width = 0.8 + L * 2.2 + rand() * 0.6
    const delay = r1(rand() * 20)
    const flow = r1((16 + rand() * 10) * pace)
    if (i >= count) continue
    const d = `M-100 ${r1(y)} C${r1(W * 0.3)} ${r1(y - amp)} ${r1(W * 0.6)} ${r1(y + amp + tilt)} ${W + 100} ${r1(y + tilt)}`
    const opacity = r2((0.32 + L * 0.38) * dim)
    strands.push(
      `<path d="${d}" stroke="${color}" stroke-width="${r1(width * 4)}" opacity="${r2(opacity * 0.15)}" fill="none" stroke-linecap="round"/>` +
        `<path class="s" d="${d}" stroke="${color}" stroke-width="${r1(width)}" opacity="${opacity}" fill="none" stroke-linecap="round" stroke-dasharray="300 200" style="animation-duration:${flow}s;animation-delay:-${delay}s"/>`,
    )
  }

  const haze = r2((0.1 + L * 0.2) * dim)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="bg" x1="0.3" y1="0" x2="0.7" y2="1">
<stop offset="0" stop-color="#03050a"/><stop offset="0.45" stop-color="#07122b"/><stop offset="1" stop-color="#0b2a6b"/>
</linearGradient>
<radialGradient id="haze" cx="0.85" cy="0.95" r="0.7">
<stop offset="0" stop-color="#2f6bff" stop-opacity="1"/><stop offset="1" stop-color="#2f6bff" stop-opacity="0"/>
</radialGradient>
<linearGradient id="side" x1="0" y1="0" x2="1" y2="0">
<stop offset="0" stop-color="#fff"/><stop offset="0.28" stop-color="#555"/><stop offset="0.5" stop-color="#333"/><stop offset="0.72" stop-color="#555"/><stop offset="1" stop-color="#fff"/>
</linearGradient>
<mask id="edges"><rect width="${W}" height="${H}" fill="url(#side)"/></mask>
</defs>
<style>
.s{animation-name:flow;animation-timing-function:linear;animation-iteration-count:infinite}
@keyframes flow{from{stroke-dashoffset:0}to{stroke-dashoffset:-500}}
</style>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect width="${W}" height="${H}" fill="url(#haze)" opacity="${haze}"/>
<g mask="url(#edges)">
${strands.join('\n')}
</g>
</svg>`
}
