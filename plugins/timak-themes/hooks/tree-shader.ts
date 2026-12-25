// Timak Tree's falling leaves, played on the GPU over the tree.
// - The fuller the chat (`fill`, 0 to 1), the more leaves are in the air: a few at an empty chat, about a
//   hundred when it is full, and the ones that join later fall faster.
// - Leaves are the portfolio's: a round head on a short stem, now and then a square "pixel", in its six
//   line colours. They drift down and to the left, swaying, and fade toward the chat.
// - `busy` dims them while Claude is working; under Reduce Motion they hold still.
// Each leaf is its own small square of pixels. The app draws the tree under this shader at the shader's own
// sharpness, and lowers both when the shader is dear, so checking every pixel of the window for leaves (as
// this file did up to v0.9.4) left the whole tree soft on a Retina screen. Keep `validate` at 2.00 weak.
import { abs, clamp, cos, dot, floor, fract, length, max, min, mix, picture, shader, shapes, sin, size, smoothstep, step, still, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { vec2 as Vec2, vec3 as Vec3 } from 'claude-code/shader'

const v = values({ fill: [0, 1], busy: [0, 1] })

// The most leaves in the air, and half the side of the square each is drawn in, in points.
const LEAVES = 110
const HALF = 15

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
    // The leaves are all there is to draw: nothing over the rest of the tree.
    picture(() => vec4(0)),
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
        const sway = sin(t * (0.7 + h3 * 0.9) + h1 * 40) * 14
        const x = h4 * size.x * 1.2 - fall * size.y * 0.35 + sway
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
