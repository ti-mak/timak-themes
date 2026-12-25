// Timak Tree in motion, played on the GPU: the tree itself (a still Svg) swaying, a slow glow through its
// branches, light running along its traces, and falling leaves.
// - The fuller the chat (`fill`, 0 to 1), the harder the tree sways and the more leaves are in the air: two
//   dozen at an empty chat, 120 when it is full, and the ones that join later fall faster.
// - Leaves are the portfolio's: a round head on a short stem, now and then a square "pixel", in its six
//   line colours. They drift down and to the left, swaying, and gather in a heap on each side of the chat.
// - Behind the chat's column the scene hushes, as some of the app's own boxes there have no fill.
// - `busy` dims them while Claude is working; under Reduce Motion everything holds still.
// Why the motion is here and not in the Svg: the app takes a picture of the Svg for the shader. A still one is
// taken once, at the screen's full sharpness. One with CSS animation is taken many times a second, and is
// held to about 1.4 million pixels, half of what a Retina window has, which left the tree soft up to v0.9.5.
// The shader must stay cheap too, as a dear one is drawn less sharp: keep `validate` at 2.00 weak.
import { abs, clamp, composer, cos, dot, floor, fract, length, max, min, mix, picture, scene, shader, shapes, sin, size, smoothstep, step, still, table, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { vec2 as Vec2, vec3 as Vec3 } from 'claude-code/shader'

const v = values({ fill: [0, 1], busy: [0, 1] })

// The most leaves in the air, and half the side of the square each is drawn in, in points.
const LEAVES = 120
const HALF = 23
// The most leaves lying in the two heaps, one on each side of the chat.
const PILE = 130

// The points light climbs, 20 for each of 12 limbs, in the tree's 860 by 800 box. Written by tools/circuit.py.
const PER = 20
// <limbs>
const LIMBS = table([
  [360, 756], [360, 724], [360, 692], [360, 660], [360, 628], [360, 596], [360, 564], [336, 540], [312, 516], [288, 492],
  [264, 468], [240, 444], [216, 444], [192, 444], [168, 444], [148, 424], [128, 404], [108, 384], [84, 384], [60, 384],
  [372, 756], [372, 723.4], [372, 690.9], [372, 658.3], [372, 625.7], [372, 593.1], [372, 560.6], [372, 528], [348, 504], [324, 480],
  [300, 456], [276, 432], [252, 408], [228, 384], [192, 384], [168, 360], [144, 336], [120, 312], [96, 312], [72, 312],
  [384, 756], [384, 718.3], [384, 680.6], [384, 642.9], [384, 605.1], [384, 567.4], [384, 529.7], [384, 492], [360, 468], [336, 444],
  [312, 420], [288, 396], [264, 372], [264, 348], [264, 324], [236, 296], [208, 268], [180, 240], [156, 240], [132, 240],
  [396, 756], [396, 718.5], [396, 681], [396, 643.5], [396, 606], [396, 568.5], [396, 531], [396, 493.5], [396, 456], [372, 432],
  [348, 408], [324, 384], [300, 360], [300, 328], [300, 296], [300, 264], [276, 240], [252, 216], [228, 192], [228, 156],
  [408, 756], [408, 715.5], [408, 675], [408, 634.5], [408, 594], [408, 553.5], [408, 513], [408, 472.5], [408, 432], [388, 412],
  [368, 392], [348, 372], [348, 336], [348, 300], [348, 264], [348, 228], [324, 204], [300, 180], [300, 144], [300, 108],
  [420, 756], [420, 718.2], [420, 680.3], [420, 642.5], [420, 604.6], [420, 566.8], [420, 528.9], [420, 491.1], [420, 453.2], [420, 415.4],
  [420, 377.5], [420, 339.7], [420, 301.8], [420, 264], [402, 246], [384, 228], [384, 192], [384, 156], [384, 120], [384, 84],
  [432, 756], [432, 716.3], [432, 676.6], [432, 636.9], [432, 597.2], [432, 557.5], [432, 517.8], [432, 478.2], [432, 438.5], [432, 398.8],
  [432, 359.1], [432, 319.4], [432, 279.7], [432, 240], [450, 222], [468, 204], [468, 171], [468, 138], [468, 105], [468, 72],
  [444, 756], [444, 714], [444, 672], [444, 630], [444, 588], [444, 546], [444, 504], [444, 462], [444, 420], [464, 400],
  [484, 380], [504, 360], [504, 327], [504, 294], [504, 261], [504, 228], [528, 204], [552, 180], [552, 144], [552, 108],
  [456, 756], [456, 714.9], [456, 673.7], [456, 632.6], [456, 591.4], [456, 550.3], [456, 509.1], [456, 468], [480, 444], [504, 420],
  [528, 396], [552, 372], [552, 332], [552, 292], [552, 252], [572, 232], [592, 212], [612, 192], [612, 168], [612, 144],
  [468, 756], [468, 720], [468, 684], [468, 648], [468, 612], [468, 576], [468, 540], [468, 504], [490, 482], [512, 460],
  [534, 438], [556, 416], [578, 394], [600, 372], [600, 342], [600, 312], [624, 288], [648, 264], [672, 240], [708, 240],
  [480, 756], [480, 725.1], [480, 694.3], [480, 663.4], [480, 632.6], [480, 601.7], [480, 570.9], [480, 540], [504, 516], [528, 492],
  [552, 468], [576, 444], [600, 420], [624, 396], [642, 396], [660, 396], [684, 372], [708, 348], [732, 324], [744, 324],
  [492, 756], [492, 730.3], [492, 704.6], [492, 678.9], [492, 653.1], [492, 627.4], [492, 601.7], [492, 576], [512, 556], [532, 536],
  [552, 516], [572, 496], [592, 476], [612, 456], [640, 456], [668, 456], [696, 456], [714, 438], [732, 420], [756, 420],
])
// </limbs>

// The scene is 1300 by 900 and fills the window from its bottom left corner: how many points one of its units is.
function unit() {
  return max(size.x / 1300, size.y / 900)
}

// How far the tree has moved at a place in the window (points, y up): nothing at the foot, most at the top.
// The whole tree leans by one angle, so a circuit's straight traces stay straight.
function sway(at: Vec2): Vec2 {
  const k = unit()
  const h = clamp((at.y / k - 40) / 560, 0, 1.4)

  return vec2((4 + 12 * v.fill) * sin(time * 0.8) * h * k * (1 - still), 0)
}

// A point `along` a limb, 0 to 1, in the window.
function onLimb(limb: number, along: number): Vec2 {
  const f = clamp(along, 0, 1) * (PER - 1)
  const i = min(floor(f), PER - 2)
  const box = vec2(mix(LIMBS.at(limb * PER + i), LIMBS.at(limb * PER + i + 1), f - i))
  const k = unit()

  return vec2(box.x * k, (760 - box.y) * k)
}

// Where the chat's column lies: its left and right edge and the message box's top, in points. The app does not
// always say where the message box is (all noughts); then it is the app's usual column, in the middle.
function column() {
  const isTold = step(0.05, composer.z - composer.x)
  const middle = size.x / 2

  return vec3(
    mix(max(middle - 394, 0), composer.x * size.x, isTold),
    mix(min(middle + 394, size.x), composer.z * size.x, isTold),
    mix(108, composer.w * size.y, isTold),
  )
}

// How much the scene hushes at a place, 0 to 1: all down the chat's column, as the app puts boxes there with no
// fill of their own (changed files, its next step, its task list, its feedback question), so their words stay
// readable. An empty chat has none of those, and shows the whole tree.
function hush(at: Vec2) {
  const c = column()

  return 0.76 * smoothstep(c.x - 70, c.x, at.x) * (1 - smoothstep(c.y, c.y + 70, at.x)) * step(0.005, v.fill)
}

function hash(a: number, b: number) {
  return fract(sin(a * 127.1 + b * 311.7) * 43758.5453)
}

// The distance from `p` to the segment from `a` to `b`.
function segment(p: Vec2, a: Vec2, b: Vec2) {
  const pa = vec2(p - a)
  const ba = vec2(b - a)
  const h = clamp(dot(pa, ba) / dot(ba, ba), 0, 1)

  return length(vec2(pa - ba * h))
}

// One of the six line colours (teal, blue, indigo, coral, green, violet), picked by `h` from 0 to 1.
function tone(h: number): Vec3 {
  let c = vec3(0.247, 0.796, 0.902)
  c = mix(c, vec3(0.31, 0.659, 1), step(1 / 6, h))
  c = mix(c, vec3(0.424, 0.545, 1), step(2 / 6, h))
  c = mix(c, vec3(1, 0.545, 0.463), step(3 / 6, h))
  c = mix(c, vec3(0.247, 0.867, 0.753), step(4 / 6, h))
  c = mix(c, vec3(0.655, 0.545, 1), step(5 / 6, h))

  return vec3(c)
}

export default shader({
  fps: 30,
  passes: [
    // The tree, moved, with a slow glow drifting through it. The ground is one flat colour and stays put.
    picture(p => {
      const t = time * (1 - still)
      const c = vec3(scene.sample(vec2((p.point - sway(p.point)) / size)).rgb)
      const k = unit()
      const glow = 0.28 * sin(p.point.x / k * 0.017 + t * 1.2) * sin(p.point.y / k * 0.021 - t * 0.9) * (1 - still)

      const ground = vec3(0.0196, 0.0549, 0.1137)
      const lit = vec3(clamp(c + (c - ground) * glow, 0, 1))

      return vec4(mix(lit, ground, hush(p.point)), 1)
    }),
    // Light climbing the limbs: a short bright dash up each, at its own pace.
    shapes(
      { count: 12, instances: 12, cover: 0.03, draw: 'strip' },
      (vertex, instance) => {
        const h = hash(instance, 3.7)
        const head = fract((time * (1 - still)) / (3.2 + h * 3) + h) * 1.3 - 0.05
        const back = floor(vertex / 2) / 5
        const along = head - 0.1 * back
        const here = onLimb(instance, along)
        const ahead = vec2(onLimb(instance, along + 0.02) - onLimb(instance, along - 0.02))
        const dir = vec2(ahead / max(length(ahead), 0.001))
        const edge = mix(-1, 1, vertex % 2)
        const at = vec2(here + sway(here) + vec2(-dir.y, dir.x) * edge * 2.2 * unit())
        const side = 1 - hush(at)

        return { at: vec2(at / size * 2 - 1), a: vec4(edge, back, side, 0), hide: still > 0.5 || head > 1.1 }
      },
      spot => {
        const alpha = (1 - smoothstep(0.35, 1, abs(spot.a.x))) * (1 - spot.a.y) * spot.a.z * 0.6 * (1 - v.busy * 0.4)

        return vec4(vec3(alpha), alpha)
      },
    ),
    // The leaves: first those in the air, then those lying in the heaps.
    shapes(
      { count: 4, instances: LEAVES + PILE, cover: 0.24, draw: 'strip' },
      (vertex, instance) => {
        const t = time * (1 - still)
        const lies = step(LEAVES, instance)
        const n = instance - LEAVES * lies
        const shown = mix(24 + (LEAVES - 24) * v.fill, 26 + (PILE - 26) * v.fill, lies)
        const h1 = hash(instance, 1.3)
        const h2 = hash(instance, 7.7)
        const h3 = hash(instance, 13.1)
        // How far down its fall it is, 0 to 1, and which fall this is, so each one starts somewhere new.
        const speed = (30 + h2 * 18) * (1 + n / LEAVES)
        const tall = size.y + HALF * 2
        const run = h1 + (t * speed) / tall
        const fall = fract(run)
        const h4 = hash(instance, floor(run) + 23.9)
        const swing = sin(t * (0.7 + h3 * 0.9) + h1 * 40) * 14
        const air = vec2(h4 * size.x * 1.2 - fall * size.y * 0.35 + swing, size.y + HALF - fall * tall)
        // A heap lies on the strip around the message box, on both sides of the chat, highest at the window's edge.
        const isRight = step(0.5, fract(n * 0.5) * 2)
        const c = column()
        const room = mix(c.x, size.x - c.y, isRight)
        const out = h1 * h1 * room
        const slope = 1 - out / max(room, 1)
        const rest = vec2(mix(out, size.x - out, isRight), c.z + 38 + h3 * (12 + 62 * v.fill) * slope)
        const spot = vec2(mix(air, rest, lies))
        const corner = vec2(mix(-HALF, HALF, vertex % 2), mix(-HALF, HALF, step(2, vertex)))
        const at = vec2((spot + corner) / size * 2 - 1)
        const rot = mix(t * (0.6 + h2) + h3 * 6.3, h2 * 6.3, lies)
        // Quiet behind the app's own boxes; a little dimmer while Claude works.
        const alpha = 0.75 * (1 - hush(spot)) * (1 - v.busy * 0.2)

        return { at, a: vec4(corner, cos(rot), sin(rot)), b: vec4(4.4 + h2 * 3.8, h3, fract(h2 * 7.13), alpha), hide: n >= shown || lies * step(room, 40) > 0.5 }
      },
      spot => {
        const local = vec2(spot.a.xy)
        const dir = vec2(spot.a.zw)
        const r = spot.b.x
        // A round head on a stem, or (one in four) a small square.
        const head = vec2(dir * r * 1.5)
        const dHead = length(vec2(local - head)) - r * 0.62
        const dStem = segment(local, head, vec2(dir * -r * 1.6)) - max(0.45, r * 0.13)
        const rx = abs(dot(local, dir))
        const ry = abs(dot(local, vec2(-dir.y, dir.x)))
        const d = mix(min(dHead, dStem), max(rx, ry) - r * 0.8, step(0.75, spot.b.y))
        // Its shape, and a soft light around it.
        const shape = 1 - smoothstep(-spot.px * 0.6, spot.px * 0.6, d)
        const halo = 1 - smoothstep(0, r * 1.3, d)
        const alpha = max(shape, halo * halo * 0.3) * spot.b.w

        return vec4(tone(spot.b.z) * alpha, alpha)
      },
    ),
  ],
})
