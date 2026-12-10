// Timak Orange's live layer, played on the GPU over the Copper Field scene.
// - A press sends out one thin copper ring that is gone within a second.
// - `pulse` flips at each tool call; while it eases to its new value the copper glow in the top right
//   swells once, then fades over a couple of seconds: one slow swell, never a flash.
import { abs, buffer, clamp, dt, exp, length, max, picture, pointers, shader, size, smoothstep, step, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const v = values({ pulse: [0, 1], dim: [0, 1] })

// One texel: r is the last pulse seen, g the swell's energy.
const state: Buffer = buffer({ size: [1, 1], float: 16 }, () => {
  const old = state.at(vec2(0, 0))
  const moved = step(0.002, abs(v.pulse - old.r))
  const energy = max(old.g * exp(-dt * 1.4), moved)

  return vec4(v.pulse, energy, 0, 1)
})

const COPPER = vec3(0.83, 0.48, 0.28)

export default shader({
  fps: 30,
  passes: [
    state,
    picture(p => {
      let a = 0
      for (const ptr of pointers) {
        const age = ptr.age
        const d = length(p.point - ptr.at)
        const radius = age * 420
        const band = 1 - smoothstep(0, 5, abs(d - radius))
        const fade = clamp(1 - age, 0, 1) * ptr.down
        a = max(a, band * fade * 0.55)
      }
      const e = state.at(vec2(0, 0)).g
      // y points up, so the top right is near size.y.
      const corner = length((p.point - vec2(size.x * 0.86, size.y * 0.84)) / size.y)
      const swell = e * (1 - smoothstep(0, 0.55, corner)) * 0.12 * (1 - v.dim * 0.5)
      const alpha = clamp(a + swell, 0, 1)

      return vec4(COPPER * alpha, alpha)
    }),
  ],
})
