// Timak Volt's live layer: neon blobs that melt together, played on the GPU over the still scene.
// - `fill` (0 to 1, how full the chat's context is): more blobs, a little bigger and faster.
// - `busy` (1 while Claude works): the blobs churn faster and dim, so the reply stays easiest to read.
// - `pulse` flips at each tool call: the blobs get a kick and glow brighter for a moment.
// - A press pulls every blob toward it for about a second and a half, with one thin ring; then they
//   drift home on their own wandering paths.
// - Under Reduce Motion the blobs hold still.
import { abs, buffer, clamp, dt, exp, first, fract, fresh, length, max, min, mix, picture, pointers, range, shader, sin, cos, size, smoothstep, step, still, table, time, values, vec2, vec3, vec4, dot } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const v = values({ fill: [0, 1], busy: [0, 1], pulse: [0, 1] })

const N = 8
const COLORS = table([
  [1, 0.18, 0.53],
  [0.78, 1, 0.24],
  [0, 0.9, 1],
  [0.48, 0.24, 1],
  [1, 0.69, 0],
  [1, 0.18, 0.53],
  [0, 0.9, 1],
  [0.78, 1, 0.24],
])

function hash(n: number) {
  return fract(sin(n * 127.1) * 43758.5453)
}

// One texel: r the last pulse seen, g the kick's energy (1 while the pulse moves, then fading).
const kick: Buffer = buffer({ size: [1, 1], float: 16 }, () => {
  const old = kick.at(vec2(0, 0))
  const moved = step(0.002, abs(v.pulse - old.r))

  return vec4(v.pulse, max(old.g * exp(-dt * 1.6), moved), 0, 1)
})

// One texel a blob: x, y in 0 to 1 across the window, and its velocity in windows a second.
const blobs: Buffer = buffer({ size: [N, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const seed = vec4(0.1 + hash(i + 1) * 0.8, 0.1 + hash(i + 11) * 0.8, (hash(i + 21) - 0.5) * 0.08, (hash(i + 31) - 0.5) * 0.08)
  const old = blobs.at(p.cell)
  const b = first || fresh ? seed : old

  let pos = vec2(b.x, b.y)
  let vel = vec2(b.z, b.w)

  // Wander on a slow swirl of its own.
  let acc = vec2(sin(time * 0.31 + i * 1.7), cos(time * 0.27 + i * 2.3)) * 0.05

  // Rush toward a fresh press.
  for (const ptr of pointers) {
    const pull = (1 - smoothstep(0.6, 1.6, ptr.age)) * ptr.down
    acc = vec2(acc + (vec2(ptr.where.x, ptr.where.y) - pos) * 3.2 * pull)
  }

  const k = kick.at(vec2(0, 0)).g
  const pace = (0.6 + v.fill * 0.8) * (1 + v.busy * 0.6) * (1 + k * 1.5) * (1 - still)
  vel = vec2((vel + acc * dt) * exp(-dt * 0.7))
  const speed = length(vel)
  vel = vec2(vel * min(1, 0.3 / max(speed, 0.0001)))

  // Bounce off the edges, always back inward.
  vel.x = mix(vel.x, abs(vel.x), step(pos.x, 0.03))
  vel.x = mix(vel.x, -abs(vel.x), step(0.97, pos.x))
  vel.y = mix(vel.y, abs(vel.y), step(pos.y, 0.03))
  vel.y = mix(vel.y, -abs(vel.y), step(0.97, pos.y))

  pos = vec2(clamp(pos + vel * dt * pace, 0, 1))

  return vec4(pos.x, pos.y, vel.x, vel.y)
})

export default shader({
  fps: 60,
  passes: [
    kick,
    blobs,
    picture(p => {
      const aspect = vec2(size.x / size.y, 1)
      const count = 3 + v.fill * 5
      const r = 0.085 * (1 + v.fill * 0.4)
      let s = 0
      let color = vec3(0)
      for (const i of range(N)) {
        const b = blobs.at(vec2(i, 0))
        const q = (p.uv - vec2(b.x, b.y)) * aspect
        const w = clamp(count - i, 0, 1) * (r * r) / (dot(q, q) + 0.0004)
        s = s + w
        color = vec3(color + COLORS.at(i) * w)
      }
      color = vec3(color / max(s, 0.0001))

      // A solid body, a bright rim where blobs meet the dark, and a dark middle for the conversation.
      const body = smoothstep(0.85, 1.25, s)
      const rim = (1 - smoothstep(0, 0.14, abs(s - 1))) * 0.55
      const middle = mix(0.22, 1, smoothstep(0.12, 0.5, length((p.uv - vec2(0.5, 0.55)) * vec2(1.5, 1))))
      const k = kick.at(vec2(0, 0)).g
      let a = clamp((body * 0.8 + rim + k * 0.12 * body) * middle * (1 - v.busy * 0.4), 0, 1)

      // One thin ring a press.
      for (const ptr of pointers) {
        const d = length(p.point - ptr.at)
        const ring = (1 - smoothstep(0, 4, abs(d - ptr.age * 380))) * clamp(1 - ptr.age, 0, 1) * ptr.down
        a = max(a, ring * 0.5)
        color = mix(color, vec3(1, 0.18, 0.53), ring * (1 - body))
      }

      return vec4(color * a, a)
    }),
  ],
})
