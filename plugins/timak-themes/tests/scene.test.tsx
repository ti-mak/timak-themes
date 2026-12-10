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

test('the usage band is quiet under another look', async ($, on) => {
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /Context/ })).toBe(undefined)
  await ui.unmount()
})

test('the usage band shows context, limits and cost while Timak Sakura is on', async ($, on) => {
  // Stands for what the engine holds: the look and the latest figures.
  on('state.get', (_, e) => {
    if (e.key === 'look') return { value: { value: 'timak-sakura', version: 1 } }
    if (e.key === 'usage') return { value: { value: { context: 42, five: 18, week: 9, usd: 1.24 }, version: 1 } }

    return { value: { value: undefined, version: 0 } }
  })
  on('clock.now', () => ({ value: 0 }))

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ type: 'Text', text: /42%/ })) !== undefined).toBe(true)
    expect((await ui.find({ type: 'Text', text: /18%/ })) !== undefined).toBe(true)
    expect((await ui.find({ type: 'Text', text: /\$1\.24/ })) !== undefined).toBe(true)
    await ui.unmount()
  }
})
