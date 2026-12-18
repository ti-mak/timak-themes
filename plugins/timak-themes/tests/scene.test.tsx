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
  for (const name of ['Timak Blue', 'Timak Orange', 'Timak Volt', 'Timak Sakura']) {
    expect((await ui.find({ type: 'Text', text: new RegExp(name) })) !== undefined).toBe(true)
  }
  expect((await ui.find({ type: 'Svg' })) !== undefined).toBe(true)
  await ui.unmount()
})

test('the themes pane lays its cards out two to a row, on desktop and phone', async ($, on) => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    for (const key of ['row-0', 'row-1', 'cell-timak-blue', 'cell-timak-orange', 'cell-timak-volt', 'cell-timak-sakura']) {
      expect((await ui.find({ key })) !== undefined).toBe(true)
    }
    expect(await ui.find({ key: 'row-2' })).toBe(undefined)
    await ui.unmount()
  }
})

const BESIDE = {
  plugin: 'timak-themes',
  component: 'BesidePrompt',
  props: { maxColumns: 24, floatRows: 0, floatColumns: 0, isWorking: false, view: {} },
} as const

// Stands for what the engine holds: the look and the latest figures.
function figures(on: Parameters<Parameters<typeof test>[1]>[1], lookId: string) {
  on('state.get', (_, e) => {
    if (e.key === 'look') return { value: { value: lookId, version: 1 } }
    if (e.key === 'usage') return { value: { value: { context: 42, five: 18, week: 9, usd: 1.24 }, version: 1 } }

    return { value: { value: undefined, version: 0 } }
  })
  on('clock.now', () => ({ value: 0 }))
}

test('the usage band shows context, limits and cost in every look, off the desktop', async ($, on) => {
  figures(on, 'timak-blue')
  for (const surface of ['terminal', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /42%/ })) !== undefined).toBe(true)
    expect((await ui.find({ type: 'Text', text: /18%/ })) !== undefined).toBe(true)
    expect((await ui.find({ type: 'Text', text: /\$1\.24/ })) !== undefined).toBe(true)
    await ui.unmount()
  }
})

test('on the desktop the figures sit beside the message box, not in the sidebar band', async ($, on) => {
  figures(on, 'timak-volt')
  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await band.find({ type: 'Text', text: /42%/ })).toBe(undefined)
  await band.unmount()

  const beside = await $.ui.mount({ ...BESIDE, surface: 'desktop' })
  for (const text of [/42%/, /18%/, /9%/, /\$1\.24/]) {
    expect((await beside.find({ type: 'Text', text })) !== undefined).toBe(true)
  }
  await beside.unmount()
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

  await $.session.measure({ context: { tokens: 40000, window: 100000, percent: 40 }, rateLimits: [], cost: { usd: 2 } })
  expect(stored).toEqual({ context: 40, five: 11, fiveResetsAt: '2999-01-01T00:00:00.000Z', week: 85, weekResetsAt: '2999-01-01T00:00:00.000Z', usd: 2 })
})
