import { expect, mock, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'pluie',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'pluie', plugin: 'pluie', glass: { blur: 24, opacity: 0.9 } },
} as const

test('la pluie se dessine sur desktop et mobile', async ($, on) => {
  mock.clock(on, { now: 0 })
  mock.store(on)
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    expect(await ui.find({ type: 'Shader' })).toBeDefined()
    await ui.unmount()
  }
})

test('/pluie raconte ce qui se passe', async ($, on) => {
  mock.store(on)
  const said = await $.command.run({ command: 'pluie', args: '' } as Parameters<typeof $.command.run>[0])
  expect(String((said as { text?: string }).text)).toMatch(/0 outil et 0 réponse/)
})

test('/pluie off range la pluie', async ($, on) => {
  mock.store(on)
  const said = await $.command.run({ command: 'pluie', args: 'off' } as Parameters<typeof $.command.run>[0])
  expect(String((said as { text?: string }).text)).toMatch(/pluie on/)
})
