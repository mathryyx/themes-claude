import { expect, mock, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'lagon',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'lagon', plugin: 'lagon', glass: { blur: 24, opacity: 0.9 } },
} as const

test('le lagon se dessine sur desktop et mobile', async ($, on) => {
  mock.clock(on, { now: 0 })
  mock.store(on)
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    expect(await ui.find({ type: 'Shader' })).toBeDefined()
    await ui.unmount()
  }
})

test('/lagon répond en français', async ($, on) => {
  mock.store(on)
  const said = await $.command.run({ command: 'lagon', args: '' } as Parameters<typeof $.command.run>[0])
  expect(String((said as { text?: string }).text)).toMatch(/0 bulle, 0 vague/)
  const off = await $.command.run({ command: 'lagon', args: 'off' } as Parameters<typeof $.command.run>[0])
  expect(String((off as { text?: string }).text)).toMatch(/se retire/)
  const on2 = await $.command.run({ command: 'lagon', args: 'on' } as Parameters<typeof $.command.run>[0])
  expect(String((on2 as { text?: string }).text)).toMatch(/lagon/)
})
