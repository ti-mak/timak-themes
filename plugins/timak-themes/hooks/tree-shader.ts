// Timak Tree's falling leaves, played on the GPU over the tree.
// - The fuller the chat (`fill`, 0 to 1), the more leaves are in the air and the faster they fall:
//   a few at an empty chat, about a hundred on a wide window when it is full.
// - Leaves are the portfolio's: a round head on a short stem, now and then a square "pixel", in its six
//   line colours. They drift down and to the left, swaying, and fade toward the chat.
// - `busy` dims them while Claude is working; under Reduce Motion they hold still.
// The space is cut into cells that slide down over time, and each pixel checks only its own cell in each
// of two layers, so the cost stays flat however many leaves there are.
import { abs, clamp, cos, dot, floor, fract, length, max, min, mix, picture, shader, sin, size, smoothstep, step, still, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { vec2 as Vec2, vec3 as Vec3 } from 'claude-code/shader'

const v = values({ fill: [0, 1], busy: [0, 1] })

// A cheap hash with no sine in it (Dave Hoskins' hash12).
function hash2(p: Vec2) {
  let p3 = vec3(fract(vec3(p.x, p.y, p.x) * 0.1031))
  p3 = vec3(p3 + dot(p3, vec3(p3.y + 33.33, p3.z + 33.33, p3.x + 33.33)))

  return fract((p3.x + p3.y) * p3.z)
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

// How much of one layer's leaf covers the point `at` (in points): x is coverage, then rgb.
function layer(at: Vec2, cellSize: number, fall: number, drift: number, seed: number, density: number, t: number) {
  // y points up: sliding the cells up over time carries the leaves down.
  const q = vec2(at + vec2(drift * t, fall * t))
  const cell = floor(q / cellSize)
  const h = hash2(vec2(cell + seed))
  // Most cells hold no leaf: stop there.
  if (h > density) return vec4(0)
  // Two more numbers for this leaf from the first, rather than hashing again.
  const h2 = fract(h * 13.7 + 0.31)
  const h3 = fract(h * 71.3 + 0.67)
  const r = 2.8 + h2 * 2.8
  // Its place in the cell, swaying side to side, kept clear of the cell's edges.
  const sway = sin(t * (0.7 + h3 * 0.9) + h * 40) * cellSize * 0.16
  const center = vec2((cell + vec2(0.3 + h2 * 0.4, 0.3 + h3 * 0.4)) * cellSize + vec2(sway, 0))
  const rot = t * (0.6 + h2) + h3 * 6.3
  const dir = vec2(cos(rot), sin(rot))
  const local = vec2(q - center)
  // A round head on a stem, or (one in four) a small square.
  const head = vec2(dir * r * 1.5)
  const dHead = length(vec2(local - head)) - r * 0.62
  const dStem = segment(local, head, vec2(dir * -r * 1.6)) - max(0.45, r * 0.13)
  const leaf = min(dHead, dStem)
  const rx = abs(dot(local, dir))
  const ry = abs(dot(local, vec2(-dir.y, dir.x)))
  const square = max(rx, ry) - r * 0.8
  const isSquare = step(0.75, h3)
  const d = mix(leaf, square, isSquare)
  const cover = 1 - smoothstep(-0.6, 0.6, d)

  return vec4(cover, tone(fract(h2 * 7.13)))
}

export default shader({
  fps: 30,
  passes: [
    picture(p => {
      const t = time * (1 - still)
      const f = v.fill
      // A few leaves at an empty chat, many when it is full.
      const density = 0.012 + 0.19 * f * f
      const speed = 1 + f

      const a = layer(p.point, 84, 34 * speed, 12 * speed, 1.7, density * 1.25, t)
      const b = layer(p.point, 110, 46 * speed, 18 * speed, 23.1, density * 1.25, t)

      let cover = a.x
      let rgb = vec3(a.yzw)
      rgb = mix(rgb, vec3(b.yzw), step(cover, b.x))
      cover = max(cover, b.x)

      // Faint over the chat on the left, full near the tree; dimmer while Claude works.
      const side = mix(0.4, 1, smoothstep(0.12, 0.55, p.point.x / size.x))
      const alpha = clamp(cover * 0.85 * side * (1 - v.busy * 0.4), 0, 1)

      return vec4(rgb * alpha, alpha)
    }),
  ],
})
