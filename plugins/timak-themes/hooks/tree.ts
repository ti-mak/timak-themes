// Timak Tree: a tree drawn as a circuit board, in the portfolio's Data Tree colours, always fully grown,
// at the left, with faint traces over the whole window behind it.
// - This is a still picture. tree-shader.ts sways it, runs light along its traces, a slow glow through it,
//   drops the leaves and piles them up.
// - While Claude is working it dims.
import { TREE_BACK, TREE_BODY } from './tree-art.js'

const W = 1300
const H = 900
// Where the tree's 860 by 800 box sits in the scene (tree-shader.ts knows it too).
const BOX_X = 0
const BOX_Y = H - 800 + 40

// The overlay: how much of the ground colour lies over the whole scene, so words read well in the app's own
// see-through boxes. More while Claude works. tree-shader.ts dims its light and leaves to go with it.
const OVERLAY = 0.5
const OVERLAY_BUSY = 0.62

export function treeSvg(isBusy = false) {
  // No animation in here: the app then draws it at the screen's full sharpness, and tree-shader.ts moves it.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMax slice" stroke-linecap="round" stroke-linejoin="round" fill="none">` +
    `<defs><linearGradient id="foot" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#050E1D"/><stop offset="1" stop-color="#050E1D" stop-opacity="0"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="#050E1D"/>` +
    `<g transform="translate(${BOX_X} ${BOX_Y})">${TREE_BODY}</g>` +
    `<g transform="translate(${BOX_X} ${BOX_Y})">${TREE_BACK}</g>` +
    `<rect y="${BOX_Y + 640}" width="${W}" height="${H - BOX_Y - 640}" fill="url(#foot)"/>` +
    `<rect width="${W}" height="${H}" fill="#050E1D" opacity="${isBusy ? OVERLAY_BUSY : OVERLAY}"/>` +
    '</svg>'
  )
}
