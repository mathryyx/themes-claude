import { expect, mock, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'blocs',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'blocs', plugin: 'blocs', glass: { blur: 24, opacity: 0.9 } },
} as const

test('les blocs se dessinent sur desktop et mobile', async ($, on) => {
  mock.clock(on, { now: 0 })
  mock.store(on)
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    expect(await ui.find({ type: 'Shader' })).toBeDefined()
    await ui.unmount()
  }
})

test('/blocs donne le score', async ($, on) => {
  mock.store(on)
  const said = await $.command.run({ command: 'blocs', args: '' } as Parameters<typeof $.command.run>[0])
  expect(String((said as { text?: string }).text)).toMatch(/0 bloc posé, 0 étage/)
})
