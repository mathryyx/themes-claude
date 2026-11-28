import { expect, mock, test } from 'claude-code/testing'

const BACKDROP = {
  plugin: 'lune',
  component: 'Backdrop',
  requestId: 'backdrop',
  props: { scene: 'lune', plugin: 'lune', glass: { blur: 24, opacity: 0.9 } },
} as const

test('la lune se dessine sur desktop et mobile, à la bonne phase', async ($, on) => {
  mock.clock(on, { now: Date.UTC(2026, 10, 24, 20) })
  mock.store(on)
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, surface })
    const svg = await ui.find({ type: 'Svg' })
    expect(svg).toBeDefined()
    const shader = await ui.find({ type: 'Shader' })
    const phase = (shader?.props as { values?: { phase?: number } } | undefined)?.values?.phase ?? 0
    expect(Math.abs(phase - 0.5) < 0.02).toBe(true)
    await ui.unmount()
  }
})

test('/lune donne la phase', async ($, on) => {
  mock.clock(on, { now: Date.UTC(2026, 10, 24, 20) })
  mock.store(on)
  const said = await $.command.run({ command: 'lune', args: '' } as Parameters<typeof $.command.run>[0])
  expect(String((said as { text?: string }).text)).toMatch(/pleine lune/)
})
