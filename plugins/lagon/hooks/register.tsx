import type { EngineInterface, Register, ThemeResult } from 'claude-code'

import { BACKDROP } from './backdrop'
import { LOOKS, problems } from './look'

const OFF = 'isOff'

/** La même horloge que le décor, en secondes : rouvrir une conversation reprend le lagon où il en est. */
const LOOP = 120
const SEED_STEP = 4

const plural = (n: number, word: string): string => `${n} ${word}${n > 1 ? 's' : ''}`

const dress = async ($: EngineInterface): Promise<ThemeResult | undefined> => {
  for (const look of LOOKS) {
    try {
      return await $.theme.set(look)
    } catch (error) {
      $.ui.log(String(error))
    }
  }
  return undefined
}

export const register: Register = on => {
  // Le plugin dont le décor est affiché : « off » ne range que le sien.
  let owner: string | undefined
  const turns = new Set<string>()
  const helpers = new Set<string>()
  let tools = 0
  let waves = 0
  let isOff = false
  let clock = 0
  let seed = 0
  let seen = 0

  const isWorking = (): boolean => turns.size > 0 || helpers.size > 0
  const advance = (now: number): void => {
    clock = seen === 0 ? (now / 1000) % LOOP : (clock + (Math.max(now - seen, 0) / 1000) * (isWorking() ? 1.6 : 1)) % LOOP
    if (seen === 0) {
      seed = clock
    }
    seen = now
  }

  const score = (): string => `${plural(tools, 'bulle')}, ${plural(waves, 'vague')}`
  const line = (): string | undefined => (isOff || tools + waves === 0 ? undefined : `Lagon : ${score()}`)

  on('session.start', async ($, e, next) => {
    // Si un autre plugin a déjà pris ce nom, le thème s'applique quand même.
    try {
      await $.command.register({ name: 'lagon', description: 'Le lagon. « /lagon off » pour le cacher, « /lagon on » pour le retrouver.' })
    } catch (error) {
      $.ui.log(String(error))
    }
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    isOff = (await $.store.get(OFF)) === true
    if (!isOff) {
      await dress($)
    }
    return next(e)
  })

  on('command.run', { command: 'lagon' }, async ($, e) => {
    const word = e.args.trim().toLowerCase()
    if (word === 'off') {
      isOff = true
      await $.store.set(OFF, true)
      try {
        if (owner === undefined || owner === $.plugin.name) {
          await $.theme.clear()
        }
      } catch (error) {
        // Une version qui ne connaît pas encore les thèmes.
        $.ui.log(String(error))
      }
      $.ui.status(line())
      return { text: 'Le lagon se retire. « /lagon on » quand tu veux y replonger.' }
    }
    if (word === 'on') {
      isOff = false
      await $.store.set(OFF, false)
      await dress($)
      $.ui.status(line())
      return { text: 'Te revoilà au-dessus du lagon. Bonne baignade !' }
    }
    return {
      text:
        `Le lagon est ${isOff ? 'caché' : 'là'} : ${score()} dans cette session. ` +
        'Chaque outil lâche une colonne de bulles, chaque réponse finie fait passer une vague de lumière, ' +
        'et les poissons filent quand ta souris approche. « /lagon off » ou « /lagon on » pour le cacher ou le retrouver.',
    }
  })

  on('turn.start', ($, e, next) => {
    ;(e.agentId === undefined ? turns : helpers).add(e.turnId)
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    helpers.delete(e.turnId)
    if (turns.delete(e.turnId) && e.reason === 'answer') {
      waves += 1
      $.ui.status(line())
    }
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    tools += 1
    $.ui.status(line())
    $.ui.invalidate('ui.render')
    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    owner = e.props.plugin
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.plugin !== $.plugin.name) {
      return next(e)
    }
    advance(await $.clock.now())
    const { Shader, Svg } = $.ui.resolve(e)
    const values = {
      work: isWorking() ? 1 : 0,
      tools: tools % 8,
      done: waves % 8,
      seed,
    }
    return (
      <Shader module="./lagon.ts" values={values}>
        <Svg source={e.surface === 'mobile' ? BACKDROP.replace('class="late"', '') : BACKDROP} alt="Un lagon vu d'en haut : sable clair, coraux sombres, reflets de lumière et petits poissons" isInteractive />
      </Shader>
    )
  })
}
