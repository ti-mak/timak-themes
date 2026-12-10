import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { copperSvg } from './copper.js'
import { sceneSvg } from './scene.js'
import { VOLT_SVG } from './volt.js'

const SCENE = 'timak-blue-lights'
const COPPER = 'timak-orange-copper-field'
const VOLT = 'timak-volt-blobs'
// The scene changes at these context levels only, so it shifts now and then and each change means something.
const STAGES = [0, 25, 50, 75, 90]
const stageOf = (percent: number) => STAGES.filter(s => percent >= s).pop() ?? 0
// How full the context is, as the stage it has reached.
const fill = atom({ plugin: 'timak-themes', key: 'fill' } as const, 0)
// True while Claude is working on a turn: the lines dim.
const busy = atom({ plugin: 'timak-themes', key: 'busy' } as const, false)
// A percent set by `/theme-timak-blue <0-100>` to preview the scene; -1 for none.
const preview = atom({ plugin: 'timak-themes', key: 'preview' } as const, -1)
// How many tool calls this session: Timak Orange's corner glow swells once at each.
const tools = atom({ plugin: 'timak-themes', key: 'tools' } as const, 0)

// Timak Blue: the PSI Median Runner look. Deep navy gradient, electric blue accent.
const psi = makeColors({
  label: 'Timak Blue',
  only: 'dark',
  roles: { accent: '#4d8dff', danger: '#ff7a6b', success: '#3fd27a', warning: '#ffad4d', pro: '#9b8cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#060b18',
        'surface-1': '#0b1427',
        'surface-2': '#0f1a32',
        'surface-3': '#131f3a',
        'text-primary': '#e8eefc',
        'text-secondary': '#c4d2f2',
        'text-muted': '#8fa0c4',
      },
    },
  },
})

// Timak Orange: the portfolio's dark mode. Warm near-black, copper accent, olive second.
const tree = makeColors({
  label: 'Timak Orange',
  only: 'dark',
  roles: { accent: '#d47b48', danger: '#ef7d62', success: '#a3b862', warning: '#e0a458', pro: '#c9a24a' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0907',
        'surface-1': '#12100d',
        'surface-2': '#191612',
        'surface-3': '#1f1b16',
        'text-primary': '#f5f5f4',
        'text-secondary': '#d6d3cc',
        'text-muted': '#b8b5ad',
      },
    },
  },
})

// Timak Volt: loud neon on deep violet. Hot pink accent, electric lime and cyan beside it.
const volt = makeColors({
  label: 'Timak Volt',
  only: 'dark',
  roles: { accent: '#ff2e88', danger: '#ff7070', success: '#9be22d', warning: '#ffb000', pro: '#9a6bff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d0618',
        'surface-1': '#140a24',
        'surface-2': '#1a0f2e',
        'surface-3': '#1f1336',
        'text-primary': '#f6f0ff',
        'text-secondary': '#d9cdf2',
        'text-muted': '#a898c8',
      },
    },
  },
})

const PSI: ThemeSetArgs = {
  colors: psi.theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: SCENE, glass: false },
  style: {
    Heading: { fontFamily: ['serif'], fontWeight: 'semibold', color: '#9ec0ff' },
    UserMessage: {
      backgroundColor: '#13245a',
      borderColor: '#2f6bff',
      borderWidth: 1,
      radius: 14,
      paddingX: 14,
      paddingY: 10,
    },
    AssistantMessage: {
      backgroundColor: '#0b1427',
      borderColor: '#1f2f55',
      borderWidth: 1,
      radius: 14,
      paddingX: 16,
      paddingY: 12,
    },
    ToolUse: { color: '#8fa0c4', fontFamily: ['mono'], backgroundColor: '#060b18', radius: 8, paddingX: 8 },
  },
}

const TREE: ThemeSetArgs = {
  colors: tree.theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: COPPER, glass: false },
  style: {
    Heading: { fontWeight: 'bold', color: '#d47b48' },
    UserMessage: {
      backgroundColor: '#2a1810',
      borderColor: '#a2532a',
      borderWidth: 1,
      radius: 14,
      paddingX: 14,
      paddingY: 10,
    },
    AssistantMessage: {
      backgroundColor: '#12100d',
      borderColor: '#262624',
      borderWidth: 1,
      radius: 14,
      paddingX: 16,
      paddingY: 12,
    },
    ToolUse: { color: '#b8b5ad', fontFamily: ['mono'], backgroundColor: '#0a0907', radius: 8, paddingX: 8 },
  },
}

const VOLT_LOOK: ThemeSetArgs = {
  colors: volt.theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: VOLT, glass: false },
  style: {
    Heading: { fontWeight: 'bold', color: '#c6ff3d', letterSpacing: 0.5 },
    UserMessage: {
      backgroundColor: '#ff2e88',
      color: '#1a0010',
      fontWeight: 'medium',
      radius: [18, 18, 4, 18],
      paddingX: 14,
      paddingY: 10,
      shadow: { y: 4, blur: 16, color: '#ff2e8855' },
    },
    AssistantMessage: {
      backgroundColor: '#160b26',
      borderColor: '#c6ff3d',
      borderWidth: 2,
      radius: [18, 18, 18, 4],
      paddingX: 16,
      paddingY: 12,
    },
    ToolUse: { color: '#00e5ff', fontFamily: ['mono'], backgroundColor: '#120820', borderColor: '#7a3cff', borderWidth: 1, radius: 10, paddingX: 8 },
  },
}

const LOOKS = {
  'timak-blue': { name: 'Timak Blue', look: PSI, problems: psi.problems },
  'timak-orange': { name: 'Timak Orange', look: TREE, problems: tree.problems },
  'timak-volt': { name: 'Timak Volt', look: VOLT_LOOK, problems: volt.problems },
} as const

type LookId = keyof typeof LOOKS

async function apply($: EngineInterface, id: LookId) {
  const { look, problems } = LOOKS[id]
  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

  if (unpainted !== undefined) {
    $.ui.toast(unpainted)
  }
  try {
    return await $.theme.set(look)
  } catch (error) {
    $.ui.log(String(error))
    const { style: _style, ...plain } = look

    return $.theme.set(plain)
  }
}

async function refreshFill($: EngineInterface) {
  try {
    const { context } = await $.session.usage()
    const percent = context.percent ?? (context.tokens !== undefined && context.window > 0 ? (context.tokens / context.window) * 100 : 0)
    const step = stageOf(percent)
    await update($, fill, old => (old === step ? old : step))
  } catch (error) {
    $.ui.log(`timak-themes: could not read context usage: ${String(error)}`)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'theme-timak-blue', description: 'Switch to the Timak Blue navy gradient theme' })
    await $.command.register({ name: 'theme-timak-orange', description: 'Switch to the Timak Orange copper and olive theme' })
    await $.command.register({ name: 'theme-timak-volt', description: 'Switch to the Timak Volt neon blob theme' })
    await update($, busy, () => false)
    const saved = await $.store.get('look')
    // 'portfolio' is the id an earlier version stored.
    const id: LookId = saved === 'timak-orange' || saved === 'portfolio' ? 'timak-orange' : saved === 'timak-volt' ? 'timak-volt' : 'timak-blue'
    await refreshFill($)
    const set = await apply($, id)

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    return next(e)
  })

  for (const id of Object.keys(LOOKS) as LookId[]) {
    on('command.run', { command: `theme-${id}` }, async ($, e) => {
      await $.store.set('look', id)
      const set = await apply($, id)
      if (!set.isDrawn) return { text: `${LOOKS[id].name} saved, but not drawn here: ${set.reason}` }
      const name = LOOKS[id].name

      // `/theme-timak-blue 80` previews the scene at 80% full; no number goes back to the real context.
      const arg = e.args.trim()
      const asked = arg === '' ? NaN : Number(arg.replace('%', ''))
      if (Number.isFinite(asked)) {
        const p = Math.max(0, Math.min(100, Math.round(asked)))
        await update($, preview, () => p)

        return { text: `${name} theme on, previewing the scene at ${p}% context (the ${stageOf(p)}% stage). Run /theme-${id} alone to follow the real context again.` }
      }
      await update($, preview, () => -1)
      await refreshFill($)

      return { text: `${name} theme on. The scene follows this chat's context (at the ${await read($, fill)}% stage now; it changes at 25, 50, 75 and 90%).` }
    })
  }

  // Keep the fill current: after each tool call (so it grows mid-turn) and at the end of each turn.
  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    await update($, tools, n => n + 1)
    await refreshFill($)

    return result
  })

  on('turn.start', async ($, e, next) => {
    await update($, busy, () => true)

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await update($, busy, () => false)
    await refreshFill($)

    return result
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || (e.props.scene !== SCENE && e.props.scene !== COPPER && e.props.scene !== VOLT)) {
      return next(e)
    }
    const { Svg, Shader } = $.ui.resolve(e)
    const p = await read($, preview)
    const percent = p >= 0 ? stageOf(p) : await read($, fill)
    const isBusy = await read($, busy)

    if (e.props.scene === VOLT) {
      const pulse = (await read($, tools)) % 2

      return (
        <Shader module="./volt-shader.ts" values={{ fill: percent / 100, busy: isBusy ? 1 : 0, pulse }}>
          <Svg source={VOLT_SVG} alt={`Neon blobs melting together on deep violet, ${percent}% as lively as a full context`} isInteractive />
        </Shader>
      )
    }

    if (e.props.scene === COPPER) {
      const pulse = (await read($, tools)) % 2

      return (
        <Shader module="./copper-shader.ts" values={{ pulse, dim: isBusy ? 1 : 0 }}>
          <Svg source={copperSvg(percent / 100, isBusy)} alt={`Copper contour hills and rising embers, ${percent}% as warm as a full context`} isInteractive />
        </Shader>
      )
    }

    return <Svg source={sceneSvg(percent / 100, isBusy)} alt={`Strings of blue light, ${percent}% as intense as a full context`} />
  })
}
