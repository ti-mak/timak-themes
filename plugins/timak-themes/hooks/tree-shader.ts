// Timak Tree in motion, played on the GPU: the tree itself (a still Svg) swaying, a slow glow through its
// branches, light climbing the limbs, and falling leaves.
// - The fuller the chat (`fill`, 0 to 1), the harder the tree sways and the more leaves are in the air: a few
//   at an empty chat, about a hundred when it is full, and the ones that join later fall faster.
// - Leaves are the portfolio's: a round head on a short stem, now and then a square "pixel", in its six
//   line colours. They drift down and to the left, swaying, and fade toward the chat.
// - `busy` dims them while Claude is working; under Reduce Motion everything holds still.
// Why the motion is here and not in the Svg: the app takes a picture of the Svg for the shader. A still one is
// taken once, at the screen's full sharpness. One with CSS animation is taken many times a second, and is
// held to about 1.4 million pixels, half of what a Retina window has, which left the tree soft up to v0.9.5.
// The shader must stay cheap too, as a dear one is drawn less sharp: keep `validate` at 2.00 weak.
import { abs, clamp, cos, dot, floor, fract, length, max, min, mix, picture, scene, shader, shapes, sin, size, smoothstep, step, still, table, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { vec2 as Vec2, vec3 as Vec3 } from 'claude-code/shader'

const v = values({ fill: [0, 1], busy: [0, 1] })

// The most leaves in the air, and half the side of the square each is drawn in, in points.
const LEAVES = 110
const HALF = 15

// The points light climbs, 16 for each of 12 limbs, in the tree's 860 by 800 box. Written by finish.py.
const PER = 16
// <limbs>
const LIMBS = table([
  [385.6, 608.9], [369.8, 594.7], [352.7, 582], [335.3, 569.7], [316.4, 560], [296.4, 552.8], [275.9, 547.2], [255, 543],
  [233.9, 540.6], [212.6, 540.6], [191.4, 542.6], [170.4, 546], [149.5, 549.8], [128.5, 553], [107.3, 554.9], [86, 555],
  [342.3, 492.5], [334, 479.7], [324.9, 467.6], [315, 455.9], [304.2, 445.3], [291.7, 436.6], [277.8, 430.6], [262.8, 427.9],
  [247.6, 427.2], [232.3, 427.3], [217.1, 426.8], [202, 425.2], [187.1, 422.2], [172.4, 418.2], [157.8, 413.8], [143.3, 409.1],
  [398.3, 461.5], [394.2, 450], [389.3, 438.9], [383.2, 428.4], [375.9, 418.7], [367.8, 409.7], [359.3, 401], [351.3, 391.9],
  [344.2, 382], [338, 371.6], [331.6, 361.2], [324.5, 351.3], [316.5, 342.2], [308, 333.5], [299.7, 324.6], [291.9, 315.3],
  [468.3, 432.3], [470.5, 422.1], [471.7, 411.7], [472, 401.2], [471.9, 390.8], [471.2, 380.3], [469.5, 370], [465.7, 360.3],
  [460.3, 351.4], [453.7, 343.2], [446.9, 335.2], [440.7, 326.8], [435.9, 317.5], [433.2, 307.5], [432.3, 297.1], [432.6, 286.6],
  [514.7, 490.2], [526.4, 480.5], [538.8, 471.7], [551.4, 463.4], [564.3, 455.2], [577, 446.9], [589.8, 438.7], [603, 431.2],
  [617, 425.5], [631.8, 422], [646.8, 420.1], [662, 418.9], [677, 416.8], [691.9, 413.7], [706.4, 409.2], [720.6, 403.9],
  [480.2, 603.3], [496.3, 589.5], [512, 575.2], [527.7, 561], [545.4, 549.4], [565.2, 542], [586.2, 539.4], [607.4, 540.2],
  [628.4, 542.6], [649.5, 545.2], [670.6, 547.1], [691.8, 548.2], [713, 549], [734.2, 549.8], [755.4, 550.6], [776.6, 551.1],
  [399.7, 740.1], [399.7, 713.7], [399.7, 687.3], [399.7, 660.9], [398.2, 634.6], [387.1, 611], [367.8, 593.1], [346.3, 577.8],
  [323.9, 563.8], [300.5, 551.6], [276.9, 539.7], [253.3, 527.8], [229.5, 516.5], [204.9, 506.9], [179.6, 499.4], [153.8, 493.8],
  [411.8, 740.1], [411.8, 712.7], [411.8, 685.2], [411.8, 657.8], [409.8, 630.5], [399.2, 605.4], [384.3, 582.4], [372.6, 557.6],
  [361.6, 532.4], [350.2, 507.5], [336.9, 483.5], [320.3, 461.7], [300.6, 442.6], [278.9, 425.8], [256.6, 409.7], [234.5, 393.5],
  [423.9, 740.1], [423.9, 712.4], [423.9, 684.8], [423.9, 657.1], [422.5, 629.5], [418, 602.2], [415.4, 574.7], [415.4, 547],
  [413.9, 519.4], [408.9, 492.2], [400.1, 466], [389.2, 440.5], [378.1, 415.2], [368.3, 389.3], [360.2, 362.8], [353.1, 336.1],
  [436.1, 740.1], [436.1, 712.3], [436.1, 684.5], [436.1, 656.7], [437.7, 629], [444.4, 602.1], [451.2, 575.2], [453.5, 547.5],
  [454.5, 519.7], [455.8, 491.9], [459.4, 464.4], [466.6, 437.5], [476.3, 411.5], [487, 385.9], [497, 359.9], [505.6, 333.5],
  [448.2, 740.1], [448.2, 712.4], [448.2, 684.8], [448.2, 657.1], [450.1, 629.6], [457.5, 602.9], [465.8, 576.6], [473.5, 550],
  [485.3, 525.1], [502, 503], [521.8, 483.7], [542.8, 465.8], [564, 447.9], [584.5, 429.4], [604.9, 410.6], [625.5, 392.2],
  [460.3, 740.1], [460.3, 713.7], [460.3, 687.3], [460.3, 660.9], [461.8, 634.6], [473, 611.1], [492.4, 593.3], [514.1, 578.3],
  [536.4, 564.2], [559.7, 551.8], [583.2, 539.7], [606.6, 527.6], [630.5, 516.2], [655, 506.6], [680.4, 499.2], [706.2, 493.8],
])
// </limbs>

// The scene is 1300 by 900 and fills the window from its bottom right corner: how many points one of its units is.
function unit() {
  return max(size.x / 1300, size.y / 900)
}

// How far the tree has moved at a place in the window (points, y up): nothing at the foot, most at the top.
// A slow lean of the whole tree, and a quicker flutter that reaches each branch at its own moment.
function sway(at: Vec2): Vec2 {
  const k = unit()
  const t = time * (1 - still)
  const h = clamp((at.y / k - 40) / 560, 0, 1.4)
  const lean = (5 + 13 * v.fill) * sin(t * 0.8) * h * h
  const wave = at.x / k * 0.013 + at.y / k * 0.008
  const flutter = (1.6 + 4 * v.fill) * h

  return vec2(vec2(lean + flutter * sin(t * 1.9 + wave), flutter * 0.6 * sin(t * 1.5 + wave * 1.7)) * k * (1 - still))
}

// A point `along` a limb, 0 to 1, in the window.
function onLimb(limb: number, along: number): Vec2 {
  const f = clamp(along, 0, 1) * (PER - 1)
  const i = min(floor(f), PER - 2)
  const box = vec2(mix(LIMBS.at(limb * PER + i), LIMBS.at(limb * PER + i + 1), f - i))
  const k = unit()

  return vec2(size.x - (770 - box.x) * k, (760 - box.y) * k)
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

      return vec4(clamp(c + (c - vec3(0.0196, 0.0549, 0.1137)) * glow, 0, 1), 1)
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
        const side = smoothstep(0.42, 0.72, at.x / size.x)

        return { at: vec2(at / size * 2 - 1), a: vec4(edge, back, side, 0), hide: still > 0.5 || head > 1.1 }
      },
      spot => {
        const alpha = (1 - smoothstep(0.35, 1, abs(spot.a.x))) * (1 - spot.a.y) * spot.a.z * 0.95 * (1 - v.busy * 0.4)

        return vec4(vec3(alpha), alpha)
      },
    ),
    shapes(
      { count: 4, instances: LEAVES, cover: 0.08, draw: 'strip' },
      (vertex, instance) => {
        const t = time * (1 - still)
        const shown = 4 + (LEAVES - 4) * v.fill * v.fill
        const h1 = hash(instance, 1.3)
        const h2 = hash(instance, 7.7)
        const h3 = hash(instance, 13.1)
        // How far down its fall it is, 0 to 1, and which fall this is, so each one starts somewhere new.
        const speed = (30 + h2 * 18) * (1 + instance / LEAVES)
        const tall = size.y + HALF * 2
        const run = h1 + (t * speed) / tall
        const fall = fract(run)
        const h4 = hash(instance, floor(run) + 23.9)
        const swing = sin(t * (0.7 + h3 * 0.9) + h1 * 40) * 14
        const x = h4 * size.x * 1.2 - fall * size.y * 0.35 + swing
        const y = size.y + HALF - fall * tall
        const corner = vec2(mix(-HALF, HALF, vertex % 2), mix(-HALF, HALF, step(2, vertex)))
        const at = vec2((vec2(x, y) + corner) / size * 2 - 1)
        const rot = t * (0.6 + h2) + h3 * 6.3
        // Faint over the chat on the left, full near the tree; dimmer while Claude works.
        const side = mix(0.4, 1, smoothstep(0.12, 0.55, x / size.x))
        const alpha = 0.85 * side * (1 - v.busy * 0.4)

        return { at, a: vec4(corner, cos(rot), sin(rot)), b: vec4(2.8 + h2 * 2.8, h3, fract(h2 * 7.13), alpha), hide: instance >= shown }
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
        const alpha = (1 - smoothstep(-spot.px * 0.6, spot.px * 0.6, d)) * spot.b.w

        return vec4(tone(spot.b.z) * alpha, alpha)
      },
    ),
  ],
})
