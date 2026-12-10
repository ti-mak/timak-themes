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
