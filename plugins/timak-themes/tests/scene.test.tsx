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
