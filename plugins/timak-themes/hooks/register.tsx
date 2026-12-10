import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { sceneSvg } from './scene.js'

const SCENE = 'timak-blue-lights'
// The scene changes at these context levels only, so it shifts now and then and each change means something.
const STAGES = [0, 25, 50, 75, 90]
const stageOf = (percent: number) => STAGES.filter(s => percent >= s).pop() ?? 0
// How full the context is, as the stage it has reached.
const fill = atom({ plugin: 'timak-themes', key: 'fill' } as const, 0)
// True while Claude is working on a turn: the lines dim.
const busy = atom({ plugin: 'timak-themes', key: 'busy' } as const, false)
// A percent set by `/theme-timak-blue <0-100>` to preview the scene; -1 for none.
const preview = atom({ plugin: 'timak-themes', key: 'preview' } as const, -1)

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
  backdrop: {
    gradient: {
      angle: 160,
      stops: [
        { at: 0, color: '#1a0f08' },
        { at: 0.45, color: '#0a0907' },
        { at: 1, color: '#14170b' },
      ],
    },
  },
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

const LOOKS = {
  'timak-blue': { name: 'Timak Blue', look: PSI, problems: psi.problems },
  'timak-orange': { name: 'Timak Orange', look: TREE, problems: tree.problems },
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
    await update($, busy, () => false)
    const saved = await $.store.get('look')
    // 'portfolio' is the id an earlier version stored.
    const id: LookId = saved === 'timak-orange' || saved === 'portfolio' ? 'timak-orange' : 'timak-blue'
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
      if (id !== 'timak-blue') return { text: `${LOOKS[id].name} theme on.` }

      // `/theme-timak-blue 80` previews the scene at 80% full; no number goes back to the real context.
      const arg = e.args.trim()
      const asked = arg === '' ? NaN : Number(arg.replace('%', ''))
      if (Number.isFinite(asked)) {
        const p = Math.max(0, Math.min(100, Math.round(asked)))
        await update($, preview, () => p)

        return { text: `Timak Blue theme on, previewing the scene at ${p}% context (the ${stageOf(p)}% stage). Run /theme-timak-blue alone to follow the real context again.` }
      }
      await update($, preview, () => -1)
      await refreshFill($)

      return { text: `Timak Blue theme on. The lights follow this chat's context (at the ${await read($, fill)}% stage now; they change at 25, 50, 75 and 90%).` }
    })
  }

  // Keep the fill current: after each tool call (so it grows mid-turn) and at the end of each turn.
  on('tool.call', async ($, e, next) => {
    const result = await next(e)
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
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== SCENE) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const p = await read($, preview)
    const percent = p >= 0 ? stageOf(p) : await read($, fill)
    const isBusy = await read($, busy)

    return <Svg source={sceneSvg(percent / 100, isBusy)} alt={`Strings of blue light, ${percent}% as intense as a full context`} />
  })
}
