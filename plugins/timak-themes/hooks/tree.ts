// Timak Tree: the portfolio's Data Tree, always fully grown, at the bottom right of the window.
// - The fuller the chat, the harder the tree sways (a skew from the trunk's foot, done with CSS).
// - A pile of fallen leaves along the bottom grows with the chat. The leaves in the air are the
//   shader's (tree-shader.ts).
// - Inside the tree, as on the portfolio: each burst turns slowly back and forth, the bits of data
//   twinkle, and light climbs the limbs.
// - The tree fades out toward the chat, and a dark wash over its foot keeps the usage band readable.
// - While Claude is working the tree and the pile dim.
import { TREE_BODY, TREE_PULSES, TREE_STYLE } from './tree-art.js'

const W = 1300
const H = 900
// Where the tree's 860 by 800 box sits in the scene, and its trunk foot within it.
const BOX_X = W - 860 + 90
const BOX_Y = H - 800 + 40
const FOOT_X = BOX_X + 430
const FOOT_Y = BOX_Y + 740

// The portfolio's line colours: [bright, deep, pale] for teal, blue, indigo, coral, green, violet.
export const LINES = [
  ['#3FCBE6', '#1F8FB0', '#A5F0FB'],
  ['#4FA8FF', '#2B74C9', '#B3DAFF'],
  ['#6C8BFF', '#4560D6', '#C3CFFF'],
  ['#FF8B76', '#C95A49', '#FFCBBF'],
  ['#3FDDC0', '#1F9C88', '#AEF7E6'],
  ['#A78BFF', '#7357D1', '#DACEFF'],
] as const

type Fallen = { x: number; h: number; r: number; rot: number; g: number; t: number }

// The pile: one fixed list, of which the fuller the chat, the more are shown, so it only ever grows.
const PILE: Fallen[] = (() => {
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

  return Array.from({ length: 260 }, () => ({ x: rnd(), h: rnd(), r: 3 + rnd() * 3.2, rot: (rnd() - 0.5) * 0.9, g: Math.floor(rnd() * 6), t: Math.floor(rnd() * 3) }))
})()

const n1 = (v: number) => Math.round(v * 10) / 10

// A leaf as the portfolio draws it: a round head on a short stem. Heads are dots of the leaf's colour,
// stems thin lines, each colour in one path.
function pileSvg(fill: number) {
  const shown = Math.round(PILE.length * fill)
  const heads = new Map<string, string>()
  const stems = new Map<string, string>()
  for (const q of PILE.slice(0, shown)) {
    const x = Math.pow(q.x, 0.6) * W
    const y = H - 3 - q.h * (6 + 26 * Math.pow(x / W, 2)) * (0.4 + 0.6 * fill)
    const color = LINES[q.g]?.[q.t] ?? LINES[0][0]
    const hx = x + Math.cos(q.rot) * q.r * 1.5
    const hy = y + Math.sin(q.rot) * q.r * 1.5
    const size = q.r < 4.6 ? 4.5 : 6.5
    heads.set(`${color} ${size}`, `${heads.get(`${color} ${size}`) ?? ''}M${n1(hx)} ${n1(hy)}h0`)
    stems.set(color, `${stems.get(color) ?? ''}M${n1(hx)} ${n1(hy)}L${n1(x - Math.cos(q.rot) * q.r * 1.6)} ${n1(y - Math.sin(q.rot) * q.r * 1.6)}`)
  }
  let out = ''
  for (const [color, d] of stems) out += `<path d="${d}" stroke="${color}" stroke-width="1.3" opacity=".85"/>`
  for (const [key, d] of heads) {
    const [color = '', size = ''] = key.split(' ')
    out += `<path d="${d}" stroke="${color}" stroke-width="${size}" opacity=".85"/>`
  }

  return out
}

const cache = new Map<string, string>()

// The whole scene at a context fill from 0 to 1 (a stage: 0, .25, .5, .75 or .9).
export function treeSvg(fill: number, isBusy = false) {
  const key = `${fill}|${isBusy}`
  const hit = cache.get(key)
  if (hit !== undefined) return hit

  // Sway: from a slow lean at an empty chat to a quick, wide one when it is full.
  const amp = (0.25 + fill * 100 * 0.022).toFixed(2)
  const dur = (9 - fill * 100 * 0.05).toFixed(2)
  const dim = isBusy ? 0.6 : 1
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMax slice" font-family="ui-monospace,Menlo,monospace" font-weight="600" text-anchor="middle" stroke-linecap="round" stroke-linejoin="round" fill="none">` +
    `<style>${TREE_STYLE}` +
    `.sw{transform-origin:${FOOT_X}px ${FOOT_Y}px;animation:sw ${dur}s ease-in-out infinite alternate}` +
    `.fl{transform-origin:${FOOT_X}px ${FOOT_Y}px;animation:fl ${(Number(dur) * 0.37).toFixed(2)}s ease-in-out infinite alternate}` +
    `@keyframes sw{from{transform:skewX(-${amp}deg)}to{transform:skewX(${amp}deg)}}` +
    `@keyframes fl{from{transform:skewX(-${(Number(amp) * 0.28).toFixed(2)}deg)}to{transform:skewX(${(Number(amp) * 0.28).toFixed(2)}deg)}}` +
    `.bu{transform-box:fill-box;transform-origin:50% 50%;animation:tu 9s ease-in-out infinite alternate}` +
    `@keyframes tu{from{transform:rotate(-6deg)}to{transform:rotate(6deg) scale(1.04)}}` +
    `.bits>*{animation:tw 2.6s ease-in-out infinite alternate}.bits>:nth-child(2n){animation-duration:3.4s}.bits>:nth-child(3n){animation-delay:-1.3s}.bits>:nth-child(5n){animation-duration:1.9s}` +
    `@keyframes tw{from{opacity:.95}to{opacity:.2}}` +
    `.pl{fill:none;stroke:#fff;stroke-width:2.6;opacity:.85;stroke-dasharray:9 191;animation:cl linear infinite}` +
    `@keyframes cl{from{stroke-dashoffset:9}to{stroke-dashoffset:-100}}` +
    `@media (prefers-reduced-motion:reduce){.sw,.fl,.bu,.bits>*{animation:none}.pl{display:none}}</style>` +
    `<defs><linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="${BOX_X + 69}" y1="0" x2="${BOX_X + 533}" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>` +
    `<mask id="toward-chat"><rect x="0" y="0" width="${W}" height="${H}" fill="url(#fade)"/></mask>` +
    `<linearGradient id="foot" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#050E1D"/><stop offset=".37" stop-color="#050E1D" stop-opacity=".9"/><stop offset="1" stop-color="#050E1D" stop-opacity="0"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="#050E1D"/>` +
    `<g mask="url(#toward-chat)" opacity="${dim}"><g class="sw"><g class="fl"><g transform="translate(${BOX_X} ${BOX_Y})">${TREE_BODY}${TREE_PULSES}</g></g></g>` +
    `<rect x="${BOX_X}" y="${BOX_Y + 560}" width="860" height="${H - BOX_Y - 560}" fill="url(#foot)"/></g>` +
    `<g opacity="${dim}">${pileSvg(fill)}</g></svg>`
  // The context now moves a point at a time, so keep only the latest few scenes.
  if (cache.size >= 6) cache.delete(cache.keys().next().value as string)
  cache.set(key, svg)

  return svg
}
