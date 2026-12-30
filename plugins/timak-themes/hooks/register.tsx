import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionUsage, ThemeSetArgs } from 'claude-code'

import type { Usage } from '../types'

import { makeColors } from './make-colors.js'
import { copperSvg } from './copper.js'
import { sakuraSvg } from './sakura.js'
import { sceneSvg } from './scene.js'
import { treeSvg } from './tree.js'
import { VOLT_SVG } from './volt.js'

const SCENE = 'timak-blue-lights'
const COPPER = 'timak-orange-copper-field'
const VOLT = 'timak-volt-blobs'
const SAKURA = 'timak-sakura-sky'
const DATA_TREE = 'timak-tree-data'
const PANE = 'timak-themes-switcher'
// How full the context is, as a whole percent: the scenes follow it smoothly, a point at a time.
const fill = atom({ plugin: 'timak-themes', key: 'fill' } as const, 0)
// True while Claude is working on a turn: the lines dim.
const busy = atom({ plugin: 'timak-themes', key: 'busy' } as const, false)
// A percent set by `/theme-timak-blue <0-100>` to preview the scene; -1 for none.
const preview = atom({ plugin: 'timak-themes', key: 'preview' } as const, -1)
// How many tool calls this session: Timak Orange's corner glow swells once at each.
const tools = atom({ plugin: 'timak-themes', key: 'tools' } as const, 0)
// Which look is on, so the Sakura band and the switcher know.
const look = atom({ plugin: 'timak-themes', key: 'look' } as const, 'timak-blue')
// The look every chat uses unless it has its own (kept in the store under 'look'), as last read.
const standard = atom({ plugin: 'timak-themes', key: 'standard' } as const, 'timak-blue')
// The look picked for this chat alone; '' while it follows the default. Kept with the conversation.
const own = atom({ plugin: 'timak-themes', key: 'own' } as const, '')
// True while the switcher's row is open above the usage band.
const isPicking = atom({ plugin: 'timak-themes', key: 'isPicking' } as const, false)
// Context, limits and cost for the Sakura usage band.
const usage = atom({ plugin: 'timak-themes', key: 'usage' } as const, { context: 0 } as Usage)

// The person's messages that came with pictures, their latest forty: Timak Tree leaves the app to draw those.
const pictured = atom({ plugin: 'timak-themes', key: 'pictured' } as const, [] as string[])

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

// Timak Tree: the portfolio's Data Tree colours. Near-black navy, sky blue accent, the tree's coral,
// green and violet beside it.
const dataTree = makeColors({
  label: 'Timak Tree',
  only: 'dark',
  roles: { accent: '#7CC8F5', danger: '#FF8B76', success: '#3FDDC0', warning: '#FFC069', pro: '#A78BFF' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#050E1D',
        'surface-1': '#0A1628',
        'surface-2': '#0F1E34',
        'surface-3': '#152842',
        'text-primary': '#E6F2FA',
        'text-secondary': '#C4D7E6',
        'text-muted': '#A3BDD2',
      },
    },
  },
})

// Timak Sakura: an original anime-style sky. Indigo night grays, cherry-blossom pink accent.
const sakura = makeColors({
  label: 'Timak Sakura',
  only: 'dark',
  roles: { accent: '#ff8fb8', danger: '#ff7070', success: '#7fd99a', warning: '#ffc069', pro: '#b49cff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#140f26',
        'surface-1': '#1b1430',
        'surface-2': '#221a3a',
        'surface-3': '#231b3c',
        'text-primary': '#fbefff',
        'text-secondary': '#ece2f7',
        'text-muted': '#c8bce0',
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

const SAKURA_LOOK: ThemeSetArgs = {
  colors: sakura.theme,
  overrideColorScheme: 'dark',
  backdrop: { scene: SAKURA, glass: false },
  style: {
    Heading: { fontWeight: 'bold', color: '#ff9ec4' },
    UserMessage: {
      backgroundColor: '#ffe3ee',
      color: '#4a1030',
      fontWeight: 'medium',
      radius: 16,
      paddingX: 14,
      paddingY: 10,
      shadow: { y: 3, blur: 12, color: '#ff8fb844' },
    },
    AssistantMessage: {
      backgroundColor: '#1b1430',
      borderColor: '#ff9ec4',
      borderWidth: 1,
      radius: 16,
      paddingX: 16,
      paddingY: 12,
    },
    ToolUse: { color: '#c9b8ff', fontFamily: ['mono'], backgroundColor: '#140f26', radius: 8, paddingX: 8 },
  },
}

// The person's bubble, as the app's own message colours: these draw with no `style` at all.
const treeInputs = dataTree.theme.inputs
const TREE_COLORS: ThemeSetArgs['colors'] = {
  ...dataTree.theme,
  inputs: { ...treeInputs, dark: { ...treeInputs.dark, 'bg-user-message': '#16304E', 'text-user-message': '#E6F2FA' } as Record<string, `#${string}`> },
}

const DATA_TREE_LOOK: ThemeSetArgs = {
  colors: TREE_COLORS,
  overrideColorScheme: 'dark',
  // Keep glass off: any glass here, even with no tint or blur, left the whole backdrop blank in the app
  // (tried in v0.9.0 and v0.9.3). The strip under the message box stays solid because of it.
  backdrop: { scene: DATA_TREE, glass: false },
  style: {
    Heading: { fontWeight: 'bold', color: '#7CC8F5' },
    UserMessage: {
      backgroundColor: '#16304E',
      color: '#E6F2FA',
      radius: [16, 16, 4, 16],
      paddingX: 14,
      paddingY: 10,
    },
    // Claude's replies get their card from the AssistantMessage hook below: a rule here did not draw.
    ToolUse: { color: '#7FDDF0', fontFamily: ['mono'], backgroundColor: '#0B2236', borderColor: '#1F8FB0', borderWidth: 1, radius: 8, paddingX: 8 },
  },
}

const LOOKS = {
  'timak-blue': { name: 'Timak Blue', look: PSI, problems: psi.problems },
  'timak-orange': { name: 'Timak Orange', look: TREE, problems: tree.problems },
  'timak-volt': { name: 'Timak Volt', look: VOLT_LOOK, problems: volt.problems },
  'timak-sakura': { name: 'Timak Sakura', look: SAKURA_LOOK, problems: sakura.problems },
  'timak-tree': { name: 'Timak Tree', look: DATA_TREE_LOOK, problems: dataTree.problems },
} as const

type LookId = keyof typeof LOOKS

// The usage band's bars, from each look's own colours: the 5-hour limit, the weekly limit, the context, the
// track they run in, and the red a bar and its figure turn from 90% (set apart from the look's own warm tones).
const BARS: Record<LookId, { five: string; week: string; context: string; track: string; full: string }> = {
  'timak-blue': { five: '#4D8DFF', week: '#9B8CFF', context: '#9EC0FF', track: '#1B2B4D', full: '#FF7A6B' },
  'timak-orange': { five: '#D47B48', week: '#A3B862', context: '#E0A458', track: '#3A3026', full: '#FF5A4A' },
  'timak-volt': { five: '#FF2E88', week: '#C6FF3D', context: '#00E5FF', track: '#35235A', full: '#FF6A4D' },
  'timak-sakura': { five: '#FF8FB8', week: '#B49CFF', context: '#FFC069', track: '#3D2F5E', full: '#FF5C5C' },
  'timak-tree': { five: '#5B8CFF', week: '#A78BFF', context: '#22C3E6', track: '#1A2D45', full: '#FF7070' },
}

// 'Tree' for Timak Tree.
function short(id: LookId) {
  return LOOKS[id].name.replace('Timak ', '')
}

async function apply($: EngineInterface, id: LookId) {
  const { look: chosen, problems } = LOOKS[id]
  await update($, look, () => id)
  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

  if (unpainted !== undefined) {
    $.ui.toast(unpainted)
  }
  try {
    return await $.theme.set(chosen)
  } catch (error) {
    $.ui.log(String(error))
    const { style: _style, ...plain } = chosen

    return $.theme.set(plain)
  }
}

// The default look, from the store that every chat on this computer shares.
async function readStandard($: EngineInterface): Promise<LookId> {
  let saved: unknown
  try {
    saved = await $.store.get('look')
  } catch (error) {
    // The store is busy: go on with the default as last read.
    $.ui.log(String(error))
    saved = await read($, standard)
  }
  // 'portfolio' is what an earlier version stored for Timak Orange.
  const id: LookId = saved === 'portfolio' ? 'timak-orange' : typeof saved === 'string' && saved in LOOKS ? (saved as LookId) : 'timak-blue'
  await update($, standard, () => id)

  return id
}

// The look this chat should wear: its own, else the default.
async function wanted($: EngineInterface): Promise<LookId> {
  const id = await readStandard($)
  const mine = await read($, own)

  return mine in LOOKS ? (mine as LookId) : id
}

// Puts a look on in this chat alone. Picking the default itself goes back to following it.
async function pick($: EngineInterface, id: LookId) {
  const isStandard = id === (await readStandard($))
  await update($, own, () => (isStandard ? '' : id), { lasts: 'transcript' })

  return apply($, id)
}

// Makes this chat's look the default. Other chats take it at their next message, or when they open.
async function makeStandard($: EngineInterface) {
  const id = (await read($, look)) as LookId
  await $.store.set('look', id)
  await update($, standard, () => id)
  await update($, own, () => '', { lasts: 'transcript' })
  $.ui.toast(`${LOOKS[id].name} is now the default theme. Other open chats change at their next message.`)
}

// Sends the look again after a wait, for as long as no client draws it.
const WAITS = [1000, 3000, 8000, 20000, 60000]
function resend($: EngineInterface, turn: number) {
  const wait = WAITS[turn]
  if (wait === undefined) return
  $.clock.after(wait, async () => {
    const set = await apply($, (await read($, look)) as LookId)
    if (!set.isDrawn) resend($, turn + 1)
  })
}

// The highest warning given for this chat's context (80 or 90), so each shows once.
let warned = 0

// A scene is drawn again at each point the context fills, which would start its CSS animations over.
// Pushing every animation's start back by the time of day carries each one on from where it was: an
// animation's place is then the clock's time plus its own delay, the same before and after a redraw.
function keepPhase(svg: string, now: number) {
  const t = (now / 1000) % 86400
  const later = (delay: number) => (delay + t).toFixed(1)

  return svg
    .replace(/animation-delay:-([\d.]+)s/g, (_, d: string) => `animation-delay:-${later(Number(d))}s`)
    .replace(/style="([^"]*animation-duration:[^"]*)"/g, (all, css: string) => (css.includes('animation-delay') ? all : `style="${css};animation-delay:-${later(0)}s"`))
    .replace(/animation:([a-z]+) ([\d.]+)s([^;}]*)/g, (all, name: string, dur: string, rest: string) => (/\d(\.\d+)?s/.test(rest) ? all : `animation:${name} ${dur}s${rest} -${later(0)}s`))
}

type Limits = Pick<Usage, 'five' | 'fiveResetsAt' | 'week' | 'weekResetsAt'>

// The limits any chat on this computer last heard of. The app reports them only once a reply has come in, so a
// chat just opened or restarted has none of its own yet.
async function keptLimits($: EngineInterface): Promise<Limits> {
  try {
    const kept = await $.store.get('limits')

    return typeof kept === 'object' && kept !== null ? (kept as Limits) : {}
  } catch (error) {
    $.ui.log(String(error))

    return {}
  }
}

async function takeUsage($: EngineInterface, figures: Pick<SessionUsage, 'context' | 'rateLimits' | 'cost'>) {
  const { context, rateLimits, cost } = figures
  const percent = context.percent ?? (context.tokens !== undefined && context.window > 0 ? (context.tokens / context.window) * 100 : 0)
  const whole = Math.max(0, Math.min(100, Math.round(percent)))
  await update($, fill, old => (old === whole ? old : whole))
  const five = rateLimits.find(limit => limit.kind === 'five_hour')
  const week = rateLimits.find(limit => limit.kind === 'seven_day')
  // Not every reading carries the limits (some updates report none), so a reading without them
  // keeps the last known figures until that window resets, instead of blanking the meter.
  const now = await $.clock.now()
  const live = (resetsAt: string | undefined) => resetsAt === undefined || Date.parse(resetsAt) > now
  const had = await read($, usage)
  const isShort = (five === undefined && had.five === undefined) || (week === undefined && had.week === undefined)
  const kept = isShort ? await keptLimits($) : {}
  await update($, usage, mine => {
    const old: Usage = { ...kept, ...mine }
    const next: Usage = { context: Math.round(percent) }
    if (five !== undefined) {
      next.five = five.percentUsed
      if (five.resetsAt !== undefined) next.fiveResetsAt = five.resetsAt
    } else if (old.five !== undefined && live(old.fiveResetsAt)) {
      next.five = old.five
      if (old.fiveResetsAt !== undefined) next.fiveResetsAt = old.fiveResetsAt
    }
    if (week !== undefined) {
      next.week = week.percentUsed
      if (week.resetsAt !== undefined) next.weekResetsAt = week.resetsAt
    } else if (old.week !== undefined && live(old.weekResetsAt)) {
      next.week = old.week
      if (old.weekResetsAt !== undefined) next.weekResetsAt = old.weekResetsAt
    }
    if (cost !== undefined) next.usd = cost.usd
    else if (old.usd !== undefined) next.usd = old.usd

    return next
  })
  if (five !== undefined || week !== undefined) {
    const { five: a, fiveResetsAt: b, week: c, weekResetsAt: d } = await read($, usage)
    // Only what moved is written, as every chat shares the one file.
    if (a !== had.five || b !== had.fiveResetsAt || c !== had.week || d !== had.weekResetsAt) {
      try {
        await $.store.set('limits', { five: a, fiveResetsAt: b, week: c, weekResetsAt: d })
      } catch (error) {
        $.ui.log(String(error))
      }
    }
  }

  if (percent < 50) warned = 0
  if ((await read($, look)) !== 'timak-sakura') return
  if (percent >= 90 && warned < 90) {
    warned = 90
    $.ui.toast(`Context is ${Math.round(percent)}% full: night has fallen. Start a new chat soon.`)
  } else if (percent >= 80 && warned < 80) {
    warned = 80
    $.ui.toast(`Context is ${Math.round(percent)}% full: the sun is setting.`)
  }
}

async function refreshFill($: EngineInterface) {
  try {
    await takeUsage($, await $.session.usage())
  } catch (error) {
    $.ui.log(`timak-themes: could not read context usage: ${String(error)}`)
  }
}

// A 12-cell bar for the band.
function bar(percent: number) {
  const cells = Math.max(0, Math.min(12, Math.round((percent / 100) * 12)))

  return `${'█'.repeat(cells)}${'░'.repeat(12 - cells)}`
}

function untilReset(iso: string | undefined, now: number) {
  if (iso === undefined) return ''
  const ms = Date.parse(iso) - now
  if (!Number.isFinite(ms) || ms <= 0) return ''
  const minutes = Math.round(ms / 60000)

  return minutes >= 60 ? ` (resets in ${Math.floor(minutes / 60)}h ${minutes % 60}m)` : ` (resets in ${minutes}m)`
}

// A scene redrawn as a switcher thumbnail: wrapped in one wide, low frame so every card's preview has
// the same shape (two scenes have no shape of their own), and its ids prefixed so the previews in one
// pane can't borrow each other's gradients or masks.
function thumb(scene: string, prefix: string) {
  const inner = scene.replace(/id="([^"]+)"/g, `id="${prefix}-$1"`).replace(/url\(#([^)]+)\)/g, `url(#${prefix}-$1)`)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 760" preserveAspectRatio="xMidYMid slice">${inner}</svg>`
}

const thumbs = new Map<string, string>()

function thumbOf(card: (typeof CARDS)[number]) {
  let svg = thumbs.get(card.id)
  if (svg === undefined) {
    svg = thumb(card.scene(), card.id)
    thumbs.set(card.id, svg)
  }

  return svg
}

// The switcher's cards: each look's own scene, still at 40% context.
const CARDS = [
  { id: 'timak-blue', blurb: 'Navy gradient with strings of light', scene: () => sceneSvg(0.4) },
  { id: 'timak-orange', blurb: 'Copper contour hills and rising embers', scene: () => copperSvg(0.75) },
  { id: 'timak-volt', blurb: 'Neon blobs that chase your clicks', scene: () => VOLT_SVG },
  { id: 'timak-sakura', blurb: 'Anime sky that sets as the chat fills', scene: () => sakuraSvg(0.55) },
  { id: 'timak-tree', blurb: 'Circuit-board tree that sheds leaves', scene: () => treeSvg().replace('xMinYMax', 'xMidYMid') },
] as const

// The app makes a card only as wide as its words, up to the pane's width. This line, drawn with no height in
// every card, is wider than any pane, so all the cards fill it and come out the same size.
const WIDE = 'timak '.repeat(100).trim()

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'theme-timak-blue', description: 'Switch to the Timak Blue navy gradient theme' })
    await $.command.register({ name: 'theme-timak-orange', description: 'Switch to the Timak Orange copper and olive theme' })
    await $.command.register({ name: 'theme-timak-volt', description: 'Switch to the Timak Volt neon blob theme' })
    await $.command.register({ name: 'theme-timak-sakura', description: 'Switch to the Timak Sakura anime sky theme' })
    await $.command.register({ name: 'theme-timak-tree', description: 'Switch to the Timak Tree theme: a circuit-board tree with falling leaves' })
    await $.command.register({ name: 'timak-themes', description: 'Preview your Timak themes and switch between them' })
    await update($, busy, () => false)
    const id = await wanted($)
    await refreshFill($)
    const set = await apply($, id)

    $.ui.status(undefined)
    // Nothing draws it yet, as after /reload-plugins: send it again until the app takes it.
    if (!set.isDrawn) resend($, 0)

    return next(e)
  })

  // The app joining the session: send it the look again, so one changed by a reload draws at once.
  on('session.attach', async ($, e, next) => {
    const attached = await next(e)
    if (e.surface !== 'terminal') await apply($, await wanted($))

    return attached
  })

  for (const id of Object.keys(LOOKS) as LookId[]) {
    on('command.run', { command: `theme-${id}` }, async ($, e) => {
      const set = await pick($, id)
      if (!set.isDrawn) return { text: `${LOOKS[id].name} saved, but not drawn here: ${set.reason}` }
      const name = LOOKS[id].name

      // `/theme-timak-blue 80` previews the scene at 80% full; no number goes back to the real context.
      const arg = e.args.trim()
      const asked = arg === '' ? NaN : Number(arg.replace('%', ''))
      if (Number.isFinite(asked)) {
        const p = Math.max(0, Math.min(100, Math.round(asked)))
        await update($, preview, () => p)

        return { text: `${name} theme on, previewing the scene at ${p}% context. Run /theme-${id} alone to follow the real context again.` }
      }
      await update($, preview, () => -1)
      await refreshFill($)

      return { text: `${name} theme on in this chat. The scene follows this chat's context (${await read($, fill)}% now), changing a little with every point it fills.` }
    })
  }

  on('command.run', { command: 'timak-themes' }, async $ => {
    const { isPlaced } = await $.ui.open({ id: PANE, title: 'Themes' })

    return { text: isPlaced ? 'Themes pane opened: pick a look to switch.' : 'The themes pane shows in the desktop app. Switch here with /theme-timak-blue, /theme-timak-orange, /theme-timak-volt, /theme-timak-sakura or /theme-timak-tree.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const elements = $.ui.resolve(e)
    const { Box, Button, Text } = elements
    // The terminal has no Svg: there the cards are words alone.
    const Svg = 'Svg' in elements ? elements.Svg : undefined
    const current = await read($, look)
    const usual = await read($, standard)

    const card = (one: (typeof CARDS)[number]) => {
      const isOn = current === one.id
      const name = LOOKS[one.id].name

      return (
        <Button
          key={one.id}
          label={`${name}${isOn ? ' (on)' : ''}: ${one.blurb}`}
          plain
          onPress={async () => {
            await pick($, one.id)
          }}
        >
          <Box flexDirection="column" gap="sm" padding="sm" borderStyle="round" borderColor={isOn ? 'fill-accent' : 'border'}>
            {Svg !== undefined && (
              <Box>
                <Svg source={thumbOf(one)} alt={`A preview of ${name}`} />
              </Box>
            )}
            <Box flexDirection="column" gap={0}>
              <Text weight="semibold" wrap="truncate">
                {name}
                {isOn ? '  (on)' : ''}
                {usual === one.id ? '  · default' : ''}
              </Text>
              <Text dimColor size="footnote" wrap="truncate">
                {one.blurb}
              </Text>
              {Svg !== undefined && (
                <Box height={0} overflow="hidden">
                  <Text>{WIDE}</Text>
                </Box>
              )}
            </Box>
          </Box>
        </Button>
      )
    }

    // One card a row, as wide as the pane.
    return (
      <Box flexDirection="column" gap="sm">
        <Box flexDirection="row" gap="sm" alignItems="center" flexWrap="wrap">
          <Text dimColor>A press changes this chat only.</Text>
          {current !== usual && current in LOOKS && <Button key="make-default" label={`Make ${LOOKS[current as LookId].name} the default`} onPress={() => makeStandard($)} />}
        </Box>
        {CARDS.map(one => (
          <Box key={`cell-${one.id}`} width="100%">
            {card(one)}
          </Box>
        ))}
      </Box>
    )
  })

  // The usage band above the message box, in every theme: the 5-hour and weekly limits first, each
  // with the same 12-cell bar as context, then context, then cost.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    const u = await read($, usage)
    // In the app, a slim bar as in the Timak Tree mockup: a colored fill of whole-percent width in a
    // dark track a third of a line tall (red from 90%), in the look's own colours.
    // Short enough that all of it fits on one line in the app; narrower still in a narrow window.
    // The terminal gets the 12-cell text bar.
    const id = await read($, look)
    // Sakura's sky label needs the room that two cells of each bar take.
    const track = e.props.bodyColumns >= 80 && id !== 'timak-sakura' ? 6 : 4
    const colors = BARS[id in BARS ? (id as LookId) : 'timak-blue']
    const meter = (name: string, percent: number, own: string, after = '') => {
      const whole = Math.max(0, Math.min(100, Math.round(percent)))
      const isFull = whole >= 90
      const color = isFull ? colors.full : own
      const figure = isFull ? <Text weight="semibold" color={colors.full}>{whole}%</Text> : <Text weight="semibold">{whole}%</Text>

      return e.surface === 'terminal' ? (
        <Text>
          {name} <Text color={color}>{bar(whole)}</Text> {figure}
          <Text dimColor>{after}</Text>
        </Text>
      ) : (
        <Box flexDirection="row" gap={1} alignItems="center">
          <Text>{name}</Text>
          <Box width={track} height={0.3} backgroundColor={colors.track} overflow="hidden">
            <Box width={`${whole}%`} height={0.3} backgroundColor={color} />
          </Box>
          {figure}
          {after !== '' && <Text dimColor>{after.replace(/^ \(resets in (.+)\)$/, '$1 left')}</Text>}
        </Box>
      )
    }
    const now = await $.clock.now()
    const isSakura = id === 'timak-sakura'
    const isOpen = e.surface !== 'terminal' && (await read($, isPicking))
    const sky = u.context < 60 ? 'day' : u.context < 90 ? 'dusk' : 'night'

    const figures = (
      <Box flexDirection="row" gap={isSakura && e.surface !== 'terminal' ? 1.5 : 2} flexWrap="wrap" alignItems="center">
        {isSakura && <Text color="#ff9ec4">✿ {sky}</Text>}
        {u.five !== undefined && meter('5-hour', u.five, colors.five, untilReset(u.fiveResetsAt, now))}
        {u.week !== undefined && meter('Weekly', u.week, colors.week)}
        {meter('Context', u.context, colors.context)}
        {u.usd !== undefined && <Text dimColor>${u.usd.toFixed(2)}</Text>}
      </Box>
    )
    if (e.surface === 'terminal' || !(id in LOOKS)) return figures
    // The figures at the left and the switcher's button at the right edge, whether its row is open or not.
    const band = (
      <Box flexDirection="row" gap={2} width="100%" justifyContent="space-between" alignItems="center">
        {figures}
        <Button key="themes" label={`Themes: ${LOOKS[id as LookId].name} is on`} onPress={() => update($, isPicking, was => !was)}>
          <Text color={colors.five}>●</Text> {short(id as LookId)} {isOpen ? '▾' : '▴'}
        </Button>
      </Box>
    )
    if (!isOpen) return band

    // The switcher: a press changes this chat at once, with nothing sent, so a reply under way goes on.
    const usual = await read($, standard)

    return (
      <Box flexDirection="column" gap="sm" width="100%">
        <Box flexDirection="row" gap="sm" flexWrap="wrap" alignItems="center">
          {(Object.keys(LOOKS) as LookId[]).map(one => (
            <Button key={`pick-${one}`} label={`${LOOKS[one].name}${one === id ? ', on' : ''}${one === usual ? ', default' : ''}`} variant={one === id ? 'primary' : 'secondary'} onPress={async () => void (await pick($, one))}>
              <Text color={BARS[one].five}>●</Text> {short(one)}
            </Button>
          ))}
          {id === usual ? <Text dimColor>✓ Default</Text> : <Button key="make-default" label="Make default" onPress={() => makeStandard($)} />}
          <Button key="previews" label="Previews" onPress={async () => void (await $.ui.open({ id: PANE, title: 'Themes' }))} />
        </Box>
        {band}
      </Box>
    )
  })

  // Claude's replies and a slash command's printed reply sit on a solid card with a clear edge, so their
  // words never lie on the branches. (`style` has no rule for the second, and its rule for the first did
  // not draw in the app.)
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.surface === 'terminal' || (await read($, look)) !== 'timak-tree') return next(e)
    const { Box } = $.ui.resolve(e)

    return (
      <Box backgroundColor="#12243D" borderStyle="round" borderColor="#2E5477" paddingX={2} paddingY={1}>
        {await next(e)}
      </Box>
    )
  })

  // Notes which messages carry pictures, for the hook below: a drawing of ours would leave them out.
  on('prompt.submit', async ($, e, next) => {
    if ((e.attachments?.length ?? 0) > 0) await update($, pictured, list => [...list, e.text.trim()].slice(-40))

    return next(e)
  })

  // The person's messages, in a solid bubble of our own. The theme has colours for the app's bubble, but the
  // app leaves them out while macOS's Increase Contrast is on, and its own fill is see-through. (Wrapped
  // tightly in a Box, as in v0.10.0, the app's bubble narrows to a part of the Box and leaves a gap.)
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    const isMine = e.props.from === undefined && e.props.task === undefined
    if (e.surface === 'terminal' || !isMine || (await read($, look)) !== 'timak-tree') return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const text = e.props.text.trim()
    // With pictures, or nothing to write out: the app's bubble, on a card as wide as the chat.
    if (text === '' || text.includes('[Image') || (await read($, pictured)).includes(text)) {
      return (
        <Box backgroundColor="#16304E" borderStyle="round" borderColor="#3B73A6" paddingX={1} paddingY={1}>
          {await next(e)}
        </Box>
      )
    }
    const isCommand = /^\/[a-z][\w:-]*( [^\n]*)?$/i.test(text)

    return (
      <Box flexDirection="row" justifyContent="flex-end" paddingLeft={8}>
        <Box backgroundColor="#16304E" borderStyle="round" borderColor="#3B73A6" paddingX={2} paddingY={1} flexShrink={1}>
          <Text color={isCommand ? '#A9D8F8' : '#E6F2FA'}>{text}</Text>
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'CommandOutput' }, async ($, e, next) => {
    if (e.surface === 'terminal' || (await read($, look)) !== 'timak-tree') return next(e)
    const { Box } = $.ui.resolve(e)

    return (
      <Box backgroundColor="#12243D" borderStyle="round" borderColor="#2E5477" paddingX={2} paddingY={1}>
        {await next(e)}
      </Box>
    )
  })

  // Usage pushed by the engine: after each turn, and when a limit moves a point.
  on('session.measure', async ($, e, next) => {
    await takeUsage($, e)

    return next(e)
  })

  // Keep the fill current: after each tool call (so it grows mid-turn) and at the end of each turn.
  on('tool.call', async ($, e, next) => {
    const result = await next(e)
    await update($, tools, n => n + 1)
    await refreshFill($)

    return result
  })

  on('turn.start', async ($, e, next) => {
    await update($, busy, () => true)
    // A default picked in another chat since.
    const id = await wanted($)
    if (id !== (await read($, look))) await apply($, id)

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await update($, busy, () => false)
    await refreshFill($)

    return result
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || ![SCENE, COPPER, VOLT, SAKURA, DATA_TREE].includes(e.props.scene)) {
      return next(e)
    }
    const { Svg, Shader } = $.ui.resolve(e)
    const p = await read($, preview)
    const percent = p >= 0 ? p : await read($, fill)
    const isBusy = await read($, busy)
    // With no clock to read, animations simply start over at a redraw.
    const now = await $.clock.now().catch(() => 0)

    if (e.props.scene === SAKURA) {
      const pulse = (await read($, tools)) % 2

      return (
        <Shader module="./sakura-shader.ts" values={{ pulse, dim: isBusy ? 1 : 0 }}>
          <Svg source={keepPhase(sakuraSvg(percent / 100, isBusy), now)} alt={`An anime sky over a hillside city, ${percent < 60 ? 'in daylight' : percent < 90 ? 'at sunset' : 'at night'}: the chat's context is at ${percent}%`} isInteractive />
        </Shader>
      )
    }

    if (e.props.scene === DATA_TREE) {
      return (
        <Shader module="./tree-shader.ts" values={{ fill: percent / 100, busy: isBusy ? 1 : 0 }}>
          <Svg source={treeSvg(isBusy)} alt={`A circuit-board tree, swaying, with a pile of fallen leaves: the chat's context is at ${percent}%`} isInteractive />
        </Shader>
      )
    }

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
          <Svg source={keepPhase(copperSvg(percent / 100, isBusy), now)} alt={`Copper contour hills and rising embers, ${percent}% as warm as a full context`} isInteractive />
        </Shader>
      )
    }

    return <Svg source={keepPhase(sceneSvg(percent / 100, isBusy), now)} alt={`Strings of blue light, ${percent}% as intense as a full context`} />
  })
}
