import { expect, test } from 'claude-code/testing'

test('the Timak Blue backdrop draws an Svg scene', async ($, on) => {
  const ui = await $.ui.mount({
    plugin: 'timak-themes',
    surface: 'desktop',
    component: 'Backdrop',
    props: { scene: 'timak-blue-lights', plugin: 'timak-themes', glass: { blur: 16, opacity: 0.45 }, overrideColorScheme: 'dark' },
  })
  const svg = await ui.find({ type: 'Svg' })
  expect(svg !== undefined).toBe(true)
  await ui.unmount()
})

test('the Timak Orange backdrop draws its Copper Field scene under a Shader', async ($, on) => {
  const ui = await $.ui.mount({
    plugin: 'timak-themes',
    surface: 'desktop',
    component: 'Backdrop',
    props: { scene: 'timak-orange-copper-field', plugin: 'timak-themes', glass: false, overrideColorScheme: 'dark' },
  })
  expect((await ui.find({ type: 'Shader' })) !== undefined).toBe(true)
  expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
  await ui.unmount()
})

test('the Timak Volt backdrop draws its blobs under a Shader', async ($, on) => {
  const ui = await $.ui.mount({
    plugin: 'timak-themes',
    surface: 'desktop',
    component: 'Backdrop',
    props: { scene: 'timak-volt-blobs', plugin: 'timak-themes', glass: false, overrideColorScheme: 'dark' },
  })
  expect((await ui.find({ type: 'Shader' })) !== undefined).toBe(true)
  expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
  await ui.unmount()
})

test('the Timak Tree backdrop draws the tree under the falling leaves shader, at every stage', async ($, on) => {
  let fill = 0
  on('state.get', (_, e) => (e.key === 'fill' ? { value: { value: fill, version: 1 } } : { value: { value: undefined, version: 0 } }))
  for (fill of [0, 25, 50, 75, 90]) {
    const ui = await $.ui.mount({
      plugin: 'timak-themes',
      surface: 'desktop',
      component: 'Backdrop',
      props: { scene: 'timak-tree-data', plugin: 'timak-themes', glass: false, overrideColorScheme: 'dark' },
    })
    expect((await ui.find({ type: 'Shader' })) !== undefined).toBe(true)
    expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
    await ui.unmount()
  }
})

test('the Timak Sakura backdrop draws its sky under a Shader', async ($, on) => {
  const ui = await $.ui.mount({
    plugin: 'timak-themes',
    surface: 'desktop',
    component: 'Backdrop',
    props: { scene: 'timak-sakura-sky', plugin: 'timak-themes', glass: false, overrideColorScheme: 'dark' },
  })
  expect((await ui.find({ type: 'Shader' })) !== undefined).toBe(true)
  await ui.unmount()
})

const PANE = {
  plugin: 'timak-themes',
  component: 'Pane',
  requestId: 'timak-themes-switcher',
  props: { title: 'Themes', isFocused: false, bodyColumns: 40, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} },
} as const

const BAND = {
  plugin: 'timak-themes',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 3, bodyColumns: 100, scroll: { offset: 0, bodyRows: 3 }, view: {} },
} as const

test('the themes pane shows a card for each look, with previews on desktop', async ($, on) => {
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  for (const name of ['Timak Blue', 'Timak Orange', 'Timak Volt', 'Timak Sakura', 'Timak Tree']) {
    expect((await ui.find({ type: 'Text', text: new RegExp(name) })) !== undefined).toBe(true)
  }
  expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
  await ui.unmount()
})

test('the themes pane gives every card a row of its own, all previews one shape', async ($, on) => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    for (const key of ['timak-blue', 'timak-orange', 'timak-volt', 'timak-sakura', 'timak-tree']) {
      expect((await ui.find({ key })) !== undefined).toBe(true)
    }
    const boxes = await ui.findAll({ type: 'Box' })
    expect(boxes.some(b => b.props.width === '50%')).toBe(false)
    // The same line of no height in each card holds them all at the pane's full width.
    const spacers = boxes.filter(b => b.props.height === 0 && b.props.overflow === 'hidden')
    expect(spacers.length).toBe(5)
    expect(new Set(spacers.map(b => b.text)).size).toBe(1)
    const previews = await ui.findAll({ type: 'Svg' })
    expect(previews.length).toBe(5)
    expect(previews.every(p => String((p.props as { source?: string }).source).includes('viewBox="0 0 1600 760"'))).toBe(true)
    await ui.unmount()
  }
})

// Stands for what the engine holds: the look and the latest figures.
type On = (event: string, hook: (engine: unknown, e: { key?: string }) => unknown) => unknown

function figures(on: On, lookId: string) {
  on('state.get', (_, e) => {
    if (e.key === 'look') return { value: { value: lookId, version: 1 } }
    if (e.key === 'usage') return { value: { value: { context: 42, five: 18, week: 9, usd: 1.24 }, version: 1 } }

    return { value: { value: undefined, version: 0 } }
  })
  on('clock.now', () => ({ value: 0 }))
}

test('the usage band shows context, limits and cost in every look, on every surface', async ($, on) => {
  figures(on, 'timak-blue')
  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /42%/ })) !== undefined).toBe(true)
    expect((await ui.find({ type: 'Text', text: /18%/ })) !== undefined).toBe(true)
    expect((await ui.find({ type: 'Text', text: /\$1\.24/ })) !== undefined).toBe(true)
    await ui.unmount()
  }
})

test('the band leads with bars for the 5-hour and weekly limits, then context', async ($, on) => {
  figures(on, 'timak-tree-data')
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const [row] = await ui.findAll({ type: 'Box' })
  const shown = row?.text ?? ''
  // 18% fills 2 of 12 cells, 9% fills 1, 42% fills 5.
  expect(shown.includes('5-hour ██░░░░░░░░░░ 18%')).toBe(true)
  expect(shown.includes('Weekly █░░░░░░░░░░░ 9%')).toBe(true)
  expect(shown.indexOf('5-hour') < shown.indexOf('Weekly') && shown.indexOf('Weekly') < shown.indexOf('Context')).toBe(true)
  await ui.unmount()
})

test('the app draws the band with slim bars, usage first', async ($, on) => {
  figures(on, 'timak-tree-data')
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const fills = (await ui.findAll({ type: 'Box' })).filter(b => typeof b.props.width === 'string' && b.props.backgroundColor !== undefined)
  expect(fills.map(b => b.props.width)).toEqual(['18%', '9%', '42%'])
  await ui.unmount()
})

test('the bars take the colours of the look, in the app and the terminal', async ($, on) => {
  let lookId = ''
  let context = 42
  on('state.get', (_, e) => {
    if (e.key === 'look') return { value: { value: lookId, version: 1 } }
    if (e.key === 'usage') return { value: { value: { context, five: 18, week: 9 }, version: 1 } }

    return { value: { value: undefined, version: 0 } }
  })
  on('clock.now', () => ({ value: 0 }))
  const own = {
    'timak-blue': ['#4D8DFF', '#9B8CFF', '#9EC0FF'],
    'timak-orange': ['#D47B48', '#A3B862', '#E0A458'],
    'timak-volt': ['#FF2E88', '#C6FF3D', '#00E5FF'],
    'timak-sakura': ['#FF8FB8', '#B49CFF', '#FFC069'],
    'timak-tree': ['#5B8CFF', '#A78BFF', '#22C3E6'],
  }
  const reds = new Set<unknown>()
  for (const [id, colors] of Object.entries(own)) {
    lookId = id
    context = 42
    const app = await $.ui.mount({ ...BAND, surface: 'desktop' })
    const fills = (await app.findAll({ type: 'Box' })).filter(b => typeof b.props.width === 'string' && b.props.backgroundColor !== undefined)
    expect(fills.map(b => b.props.backgroundColor)).toEqual(colors)
    await app.unmount()
    const terminal = await $.ui.mount({ ...BAND, surface: 'terminal' })
    const bars = (await terminal.findAll({ type: 'Text' })).filter(t => /^[█░]+$/.test(t.text))
    expect(bars.map(t => t.props.color)).toEqual(colors)
    await terminal.unmount()
    context = 93
    const full = await $.ui.mount({ ...BAND, surface: 'desktop' })
    const last = (await full.findAll({ type: 'Box' })).filter(b => typeof b.props.width === 'string' && b.props.backgroundColor !== undefined)[2]
    expect(colors.includes(String(last?.props.backgroundColor))).toBe(false)
    reds.add(last?.props.backgroundColor)
    await full.unmount()
  }
  expect(reds.size).toBe(5)
})

test('only Timak Sakura adds its sky label to the band', async ($, on) => {
  figures(on, 'timak-sakura')
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /dusk|day|night/ })) !== undefined).toBe(true)
  await ui.unmount()
})

test('a usage reading without limits keeps the last known 5-hour and weekly figures', async ($, on) => {
  let stored: unknown
  on('state.get', (_, e) => {
    if (e.key === 'usage') return { value: { value: { context: 30, five: 11, fiveResetsAt: '2999-01-01T00:00:00.000Z', week: 85, weekResetsAt: '2999-01-01T00:00:00.000Z', usd: 1 }, version: 1 } }

    return { value: { value: undefined, version: 0 } }
  })
  on('state.set', (_, e) => {
    if (e.key === 'usage') stored = e.value

    return { value: { isSet: true, version: 2 } }
  })
  on('clock.now', () => ({ value: 0 }))
  on('session.measure', () => ({ changed: [] }))

  await $.session.measure({ context: { tokens: 40000, window: 100000, percent: 40 }, rateLimits: [], cost: { usd: 2 }, changed: ['context', 'rateLimits', 'cost'] })
  expect(stored).toEqual({ context: 40, five: 11, fiveResetsAt: '2999-01-01T00:00:00.000Z', week: 85, weekResetsAt: '2999-01-01T00:00:00.000Z', usd: 2 })
})

test('a redraw carries every animation on from where it was, in each animated look', async ($, on) => {
  let now = 1_000_000
  let lookScene = 'timak-blue-lights'
  on('state.get', (_, e) => (e.key === 'fill' ? { value: { value: 37, version: 1 } } : { value: { value: undefined, version: 0 } }))
  on('clock.now', () => ({ value: now }))
  const delays = async () => {
    const ui = await $.ui.mount({ plugin: 'timak-themes', surface: 'desktop', component: 'Backdrop', props: { scene: lookScene, plugin: 'timak-themes', glass: false, overrideColorScheme: 'dark' } })
    const svg = await ui.find({ type: 'Svg' })
    await ui.unmount()
    const source = String((svg?.props as { source?: string } | undefined)?.source ?? '')

    return [...source.matchAll(/animation-delay:-([\d.]+)s|animation:[a-z]+ [\d.]+s[^;}]* -([\d.]+)s/g)].map(m => Number(m[1] ?? m[2]))
  }
  for (lookScene of ['timak-blue-lights', 'timak-orange-copper-field', 'timak-sakura-sky']) {
    now = 1_000_000
    const before = await delays()
    now = 1_030_000
    const after = await delays()
    expect(before.length > 0).toBe(true)
    expect(after.length).toBe(before.length)
    expect(after.every((d, i) => Math.abs(d - (before[i] ?? 0) - 30) < 0.15)).toBe(true)
  }
})

test('/theme-timak-tree never turns glass on, which blanks the backdrop in the app', async ($, on) => {
  const set: unknown[] = []
  on('theme.set', (_, e) => {
    set.push((e as { backdrop?: { glass?: unknown } }).backdrop?.glass)

    return { value: { isDrawn: true } as never }
  })
  on('store.get', () => ({ value: undefined }) as never)
  on('state.get', (_, e) => ({ value: { value: e.key === 'standard' ? 'timak-blue' : undefined, version: 1 } }))
  on('state.set', () => ({ value: { isSet: true, version: 1 } }) as never)
  on('session.usage', () => ({ value: { context: { window: 0 }, rateLimits: [], cost: { usd: 0 } } }) as never)
  on('clock.now', () => ({ value: 0 }))
  await $.command.run({ command: 'theme-timak-tree', args: '' } as never)
  expect(set).toEqual([false])
})

test('in Timak Tree replies and your own messages sit on a solid card, in the app only', async ($, on) => {
  let lookId = 'timak-tree'
  on('state.get', (_, e) => ({ value: { value: e.key === 'look' ? lookId : undefined, version: 1 } }))
  const command = { plugin: 'timak-themes', component: 'CommandOutput', props: { command: 'cost', args: '', text: 'All good', isErrored: false } }
  const reply = { plugin: 'timak-themes', component: 'AssistantMessage', props: { text: 'All good', isFirstOfReply: true } }
  const mine = { plugin: 'timak-themes', component: 'UserMessage', props: { text: '/reload-plugins', origin: { kind: 'composer' }, isExpanded: true } }
  for (const [row, color] of [[command, '#12243D'], [reply, '#12243D'], [mine, '#16304E']] as const) {
    for (const [id, surface, isCard] of [['timak-tree', 'desktop', true], ['timak-blue', 'desktop', false], ['timak-tree', 'terminal', false]] as const) {
      lookId = id
      const ui = await $.ui.mount({ ...row, surface } as never)
      const boxes = await ui.findAll({ type: 'Box' })
      expect(boxes.some(box => (box.props as { backgroundColor?: string }).backgroundColor === color)).toBe(isCard)
      await ui.unmount()
    }
  }
})

test('the Timak Tree drawing holds no animation, which would make the app draw it at half sharpness', async ($, on) => {
  on('state.get', () => ({ value: { value: undefined, version: 0 } }))
  const ui = await $.ui.mount({ plugin: 'timak-themes', surface: 'desktop', component: 'Backdrop', props: { scene: 'timak-tree-data', plugin: 'timak-themes', glass: false, overrideColorScheme: 'dark' } })
  const svg = await ui.find({ type: 'Svg' })
  expect(/animation|@keyframes|<animate/.test(String((svg?.props as { source?: string }).source))).toBe(false)
  await ui.unmount()
})

test('a message gets a bubble with its words, and one with pictures keeps the app\'s bubble', async ($, on) => {
  on('state.get', (_, e) => ({ value: { value: e.key === 'look' ? 'timak-tree' : e.key === 'pictured' ? ['current view'] : undefined, version: 1 } }))
  for (const [text, isOurs] of [['center the tree\n\nand the leaves', true], ['/timak-themes', true], ['current view', false]] as const) {
    const ui = await $.ui.mount({ plugin: 'timak-themes', component: 'UserMessage', surface: 'desktop', props: { text, origin: { kind: 'composer' }, isExpanded: true } } as never)
    const boxes = await ui.findAll({ type: 'Box' })
    const texts = await ui.findAll({ type: 'Text' })
    expect(boxes.some(box => (box.props as { backgroundColor?: string }).backgroundColor === '#16304E')).toBe(true)
    expect(texts.some(t => ['#E6F2FA', '#A9D8F8'].includes(String((t.props as { color?: string }).color)))).toBe(isOurs)
    await ui.unmount()
  }
})

test('the look is sent again when the app joins the session, but not for a terminal', async ($, on) => {
  const scenes: unknown[] = []
  on('state.get', (_, e) => ({ value: { value: e.key === 'look' ? 'timak-tree' : undefined, version: 1 } }))
  on('state.set', () => ({ value: { isSet: true, version: 1 } }))
  on('store.get', () => ({ value: 'timak-tree' }) as never)
  on('session.attach', (_, e) => ({ clientId: e.clientId }))
  on('theme.set', (_, e) => {
    scenes.push((e as { backdrop?: { scene?: unknown } }).backdrop?.scene)

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  await $.session.attach({ surface: 'terminal', clientId: 't' } as never)
  expect(scenes).toEqual([])
  await $.session.attach({ surface: 'desktop', clientId: 'd' } as never)
  expect(scenes).toEqual(['timak-tree-data'])
})

test('an overlay covers the whole Timak Tree scene, idle and busy', async ($, on) => {
  let isBusy = false
  on('state.get', (_, e) => ({ value: { value: e.key === 'busy' ? isBusy : undefined, version: 1 } }))
  for (const [state, opacity] of [[false, '0.5'], [true, '0.62']] as const) {
    isBusy = state
    const ui = await $.ui.mount({ plugin: 'timak-themes', surface: 'desktop', component: 'Backdrop', props: { scene: 'timak-tree-data', plugin: 'timak-themes', glass: false, overrideColorScheme: 'dark' } })
    const source = String(((await ui.find({ type: 'Svg' }))?.props as { source?: string }).source)
    expect(source.endsWith(`fill="#050E1D" opacity="${opacity}"/></svg>`)).toBe(true)
    await ui.unmount()
  }
})

test('/timak-themes opens the switcher', async ($, on) => {
  const opened: unknown[] = []
  on('ui.open', (_, e) => {
    opened.push((e as { id?: unknown }).id)

    return { value: { isPlaced: true } }
  })
  const ran = await $.command.run({ command: 'timak-themes', args: '' } as never)
  expect(JSON.stringify(ran).includes('Themes pane opened')).toBe(true)
  expect(opened).toEqual(['timak-themes-switcher'])
})

// A chat with a memory: what it keeps, what the computer keeps, and each look it puts on.
function chat(on: On, stored: string | undefined) {
  const state: Record<string, unknown> = {}
  const store: Record<string, unknown> = { look: stored }
  const worn: unknown[] = []
  const other: string[] = []
  on('state.get', (_, e) => ({ value: { value: state[String(e.key)], version: 1 } }))
  on('state.set', (_, e) => {
    state[String(e.key)] = (e as { value?: unknown }).value

    return { value: { isSet: true, version: 1 } }
  })
  on('store.get', (_, e) => ({ value: store[String(e.key)] }))
  on('store.set', (_, e) => {
    store[String(e.key)] = (e as { value?: unknown }).value

    return { value: undefined }
  })
  on('theme.set', (_, e) => {
    worn.push((e as { backdrop?: { scene?: unknown } }).backdrop?.scene)

    return { value: { isDrawn: true, requestId: 'backdrop' } }
  })
  on('clock.now', () => ({ value: 0 }))
  on('ui.toast', () => ({ value: undefined }))
  on('ui.open', () => {
    other.push('pane')

    return { value: { isPlaced: true } }
  })
  for (const event of ['prompt.submit', 'turn.abort', 'session.send']) {
    try {
      on(event, () => {
        other.push(event)

        return { value: undefined }
      })
    } catch {
      // Not an event of this build.
    }
  }

  return { state, store, worn, other }
}

const WORKING = { ...BAND, surface: 'desktop', props: { ...BAND.props, isWorking: true } } as const

test('the switcher in the band changes this chat mid-reply, and sends nothing', async ($, on) => {
  const c = chat(on as never, 'timak-tree')
  c.state.look = 'timak-tree'
  c.state.standard = 'timak-tree'
  const press = async (key: string) => {
    const ui = await $.ui.mount(WORKING)
    await ui.press({ key })
    await ui.unmount()
  }
  const shut = await $.ui.mount(WORKING)
  expect(await shut.find({ key: 'pick-timak-volt' })).toBe(undefined)
  await shut.unmount()
  await press('themes')
  expect(c.state.isPicking).toBe(true)
  await press('pick-timak-volt')
  expect(c.worn).toEqual(['timak-volt-blobs'])
  expect(c.state.own).toBe('timak-volt')
  // The default stands until it is asked to change.
  expect(c.store.look).toBe('timak-tree')
  await press('make-default')
  expect(c.store.look).toBe('timak-volt')
  expect(c.state.own).toBe('')
  const now = await $.ui.mount(WORKING)
  expect(await now.find({ key: 'make-default' })).toBe(undefined)
  await now.unmount()
  expect(c.other).toEqual([])
  await press('previews')
  expect(c.other).toEqual(['pane'])
  await press('themes')
  expect(c.state.isPicking).toBe(false)
})

test('the terminal keeps its band as it was, with no switcher', async ($, on) => {
  const c = chat(on as never, 'timak-tree')
  c.state.look = 'timak-tree'
  c.state.isPicking = true
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ key: 'themes' })).toBe(undefined)
  expect(await ui.find({ key: 'pick-timak-volt' })).toBe(undefined)
  await ui.unmount()
})

test('an open chat takes a new default, unless it has a look of its own', async ($, on) => {
  const c = chat(on as never, 'timak-tree')
  on('session.attach', (_, e) => ({ clientId: e.clientId }))
  c.state.look = 'timak-blue'
  await $.session.attach({ surface: 'desktop', clientId: 'a' } as never)
  expect(c.worn).toEqual(['timak-tree-data'])
  c.state.own = 'timak-sakura'
  await $.session.attach({ surface: 'desktop', clientId: 'b' } as never)
  expect(c.worn).toEqual(['timak-tree-data', 'timak-sakura-sky'])
})

test('at your next message an open chat takes the new default', async ($, on) => {
  const c = chat(on as never, 'timak-volt')
  c.state.look = 'timak-tree'
  on('turn.start', (_, e) => ({ turnId: (e as { turnId?: string }).turnId }) as never)
  await $.turn.start({ turnId: 't1' } as never)
  expect(c.worn).toEqual(['timak-volt-blobs'])
})

test('a chat just opened shows the limits another chat last heard of', async ($, on) => {
  const c = chat(on as never, 'timak-tree')
  let limits: unknown[] = [{ kind: 'five_hour', percentUsed: 11, resetsAt: '2999-01-01T00:00:00.000Z' }, { kind: 'seven_day', percentUsed: 20, resetsAt: '2999-01-01T00:00:00.000Z' }]
  on('session.measure', (_, e) => e as never)
  const measure = () => $.session.measure({ context: { window: 100, percent: 27 }, rateLimits: limits, changed: ['context'] } as never)
  await measure()
  expect((c.store.limits as { five: number; week: number }).five).toBe(11)
  // A restart: the chat forgets, and the app has nothing to tell it yet.
  delete c.state.usage
  limits = []
  await measure()
  expect(c.state.usage).toEqual({ context: 27, five: 11, fiveResetsAt: '2999-01-01T00:00:00.000Z', week: 20, weekResetsAt: '2999-01-01T00:00:00.000Z' })
  // A window that has reset since is not shown.
  c.store.limits = { five: 90, fiveResetsAt: '1960-01-01T00:00:00.000Z', week: 20, weekResetsAt: '2999-01-01T00:00:00.000Z' }
  delete c.state.usage
  await measure()
  expect(c.state.usage).toEqual({ context: 27, week: 20, weekResetsAt: '2999-01-01T00:00:00.000Z' })
})

test('Sakura takes shorter bars, so its sky label and the cost share one line', async ($, on) => {
  let lookId = 'timak-sakura'
  on('state.get', (_, e) => ({ value: { value: e.key === 'look' ? lookId : e.key === 'usage' ? { context: 42, five: 18, week: 9, usd: 20.44 } : undefined, version: 1 } }))
  on('clock.now', () => ({ value: 0 }))
  for (const [id, cells] of [['timak-sakura', 4], ['timak-tree', 6]] as const) {
    lookId = id
    const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
    const tracks = (await ui.findAll({ type: 'Box' })).filter(b => typeof b.props.width === 'number')
    expect(tracks.map(b => b.props.width)).toEqual([cells, cells, cells])
    await ui.unmount()
  }
})
