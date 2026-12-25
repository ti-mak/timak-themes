// Timak Tree: a tree drawn as a circuit board, in the portfolio's Data Tree colours, always fully grown,
// a little right of the middle, with faint traces over the whole window behind it.
// - This is a still picture. tree-shader.ts sways it, runs light along its traces, a slow glow through it, and drops
//   the leaves in the air.
// - A pile of fallen leaves along the bottom grows with the chat.
// - The tree dims a little on its left, and a dark wash over its foot keeps the usage band readable.
// - While Claude is working the tree and the pile dim.
import { TREE_BACK, TREE_BODY } from './tree-art.js'

const W = 1300
const H = 900
// Where the tree's 860 by 800 box sits in the scene (tree-shader.ts knows it too).
const BOX_X = W - 860 - 80
const BOX_Y = H - 800 + 40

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

  // No animation in here: the app then draws it at the screen's full sharpness, and tree-shader.ts moves it.
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMax slice" stroke-linecap="round" stroke-linejoin="round" fill="none">` +
    `<defs><linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="${BOX_X}" y1="0" x2="${BOX_X + 380}" y2="0"><stop offset="0" stop-color="#050E1D" stop-opacity=".5"/><stop offset="1" stop-color="#050E1D" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="foot" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#050E1D"/><stop offset="1" stop-color="#050E1D" stop-opacity="0"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="#050E1D"/>` +
    `<g transform="translate(${BOX_X} ${BOX_Y})">${TREE_BODY}</g>` +
    `<rect width="${BOX_X + 420}" height="${H}" fill="url(#fade)"/>` +
    `<g transform="translate(${BOX_X} ${BOX_Y})">${TREE_BACK}</g>` +
    `<rect y="${BOX_Y + 640}" width="${W}" height="${H - BOX_Y - 640}" fill="url(#foot)"/>` +
    pileSvg(fill) +
    (isBusy ? `<rect width="${W}" height="${H}" fill="#050E1D" opacity=".4"/>` : '') +
    '</svg>'
  // The context now moves a point at a time, so keep only the latest few scenes.
  if (cache.size >= 6) cache.delete(cache.keys().next().value as string)
  cache.set(key, svg)

  return svg
}
