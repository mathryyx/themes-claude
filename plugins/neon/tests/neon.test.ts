import { expect, mock, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'neon',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'neon', plugin: 'neon', glass: { blur: 24, opacity: 0.9 } },
} as const

test('la route se dessine sur desktop et mobile', async ($, on) => {
  mock.clock(on, { now: 0 })
  mock.store(on)
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    expect(await ui.find({ type: 'Shader' })).toBeDefined()
    await ui.unmount()
  }
})

test('/neon répond en français', async ($, on) => {
  mock.store(on)
  const said = await $.command.run({ command: 'neon', args: '' } as Parameters<typeof $.command.run>[0])
  expect(String((said as { text?: string }).text)).toMatch(/0 traînée de néon, 0 coucher de soleil/)
})

test('/neon off puis /neon on', async ($, on) => {
  mock.store(on)
  const off = await $.command.run({ command: 'neon', args: 'off' } as Parameters<typeof $.command.run>[0])
  expect(String((off as { text?: string }).text)).toMatch(/Néon éteint/)
  const back = await $.command.run({ command: 'neon', args: 'on' } as Parameters<typeof $.command.run>[0])
  expect(String((back as { text?: string }).text)).toMatch(/Néon rallumé/)
})
