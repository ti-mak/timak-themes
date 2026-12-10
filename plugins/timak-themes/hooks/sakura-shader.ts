// Timak Sakura's live layer, played on the GPU over the sky.
// - A press throws a burst of six petals out from where it landed; they tumble down and fade within
//   about a second and a half.
// - `pulse` flips at each tool call: a gust carries a line of petals across the window from the right.
// Petals are soft, slow and see-through (under half opacity), so words they cross stay readable.
import { abs, buffer, clamp, cos, dt, length, max, min, mix, picture, pointers, range, shader, sin, size, smoothstep, step, still, values, vec2, vec3, vec4, fract } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const v = values({ pulse: [0, 1], dim: [0, 1] })

// One texel: r the last pulse seen, g seconds since it last moved (held at 9 once the gust is over).
const gust: Buffer = buffer({ size: [1, 1], float: 16 }, () => {
  const old = gust.at(vec2(0, 0))
  const moved = step(0.002, abs(v.pulse - old.r))

  return vec4(v.pulse, mix(min(old.g + dt, 9), 0, moved), 0, 1)
})

function hash(n: number) {
  return fract(sin(n * 91.7) * 47453.13)
}

// How much of a petal covers the point `q` (in points, from the petal's center). It tumbles by
// narrowing and widening with `a`, which is cheaper than turning it.
function petal(q: vec2, a: number, s: number) {
  const d = length(vec2(q.x / (s * (0.5 + 1.1 * abs(sin(a)))), q.y / s))

  return 1 - smoothstep(0.6, 1, d)
}

const PINK = vec3(1, 0.72, 0.82)

export default shader({
  fps: 30,
  passes: [
    gust,
    picture(p => {
      let a = 0
      const moving = 1 - still

      // A burst from each press.
      for (const ptr of pointers) {
        const t = ptr.age
        const life = clamp(1 - t / 1.5, 0, 1) * ptr.down
        for (const i of range(6)) {
          const ang = i * 1.047 + hash(i) * 0.5
          const speed = 140 + hash(i + 7) * 120
          // y points up: petals fly out, then fall.
          const at = vec2(ptr.at + vec2(cos(ang), sin(ang)) * speed * t * moving - vec2(0, 90 * t * t * moving))
          a = max(a, petal(vec2(p.point - at), t * 4 + i, 7) * life)
        }
      }

      // A gust across the window after a tool call.
      const g = gust.at(vec2(0, 0)).g
      const on = clamp(1 - g / 3, 0, 1)
      for (const i of range(6)) {
        const x = size.x * (1.1 - g * (0.45 + hash(i + 3) * 0.25))
        const y = size.y * (0.35 + hash(i + 11) * 0.5) + sin(g * 3 + i) * 24
        a = max(a, petal(vec2(p.point - vec2(x, y)), g * 3 + i, 6) * on)
      }

      const alpha = clamp(a * 0.45 * (1 - v.dim * 0.3), 0, 1)

      return vec4(PINK * alpha, alpha)
    }),
  ],
})
