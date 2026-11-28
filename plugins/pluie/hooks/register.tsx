import type { EngineInterface, Register, ThemeResult } from 'claude-code'

import { BACKDROP } from './backdrop'
import { LOOKS, problems } from './look'

const OFF = 'isOff'
/** Un outil dure parfois une fraction de seconde : sa fenêtre reste allumée assez longtemps pour se voir. */
const AFTERGLOW_MS = 1400
/** Le temps de l'éclaircie après une réponse, côté ligne d'état. */
const CLEARING_MS = 7000

/** La même horloge que le décor, en secondes : rouvrir une conversation reprend la pluie où elle en est. */
const LOOP = 240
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
  let busy = 0
  let tools = 0
  let answers = 0
  let clearings = 0
  let isOff = false
  let clock = 0
  let seed = 0
  let seen = 0

  const isWorking = (): boolean => turns.size > 0 || helpers.size > 0
  const advance = (now: number): void => {
    clock = seen === 0 ? (now / 1000) % LOOP : (clock + Math.max(now - seen, 0) / 1000) % LOOP
    if (seen === 0) {
      seed = clock
    }
    seen = now
  }

  const line = (): string | undefined =>
    isOff ? undefined : isWorking() ? 'Averse sur la vitre' : clearings > 0 ? 'Éclaircie' : 'Pluie fine'

  const story = (): string =>
    `${plural(tools, 'outil')} et ${plural(answers, 'réponse')} dans cette session. ` +
    'Pendant que je bosse, l’averse redouble ; chaque outil allume une fenêtre en ville ; ' +
    'une réponse finie, et ça s’éclaircit quelques secondes. Passe le pointeur sur la vitre pour l’essuyer.'

  on('session.start', async ($, e, next) => {
    // Si un autre plugin a déjà pris ce nom, le thème s'applique quand même.
    try {
      await $.command.register({ name: 'pluie', description: 'La pluie sur la vitre. « /pluie off » ou « /pluie on » pour le thème.' })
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
    $.ui.status(line())
    return next(e)
  })

  on('command.run', { command: 'pluie' }, async ($, e) => {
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
      return { text: 'La pluie s’arrête, la vitre sèche. « /pluie on » pour la faire revenir.' }
    }
    if (word === 'on') {
      isOff = false
      await $.store.set(OFF, false)
      await dress($)
      $.ui.status(line())
      return { text: `La pluie revient sur la vitre. ${story()}` }
    }
    const now = isOff ? 'La pluie est rangée pour l’instant.' : 'Il pleut doucement sur la vitre.'
    return { text: `${now} ${story()} « /pluie off » pour la ranger, « /pluie on » pour la ressortir.` }
  })

  on('turn.start', ($, e, next) => {
    ;(e.agentId === undefined ? turns : helpers).add(e.turnId)
    $.ui.status(line())
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    helpers.delete(e.turnId)
    if (turns.delete(e.turnId) && e.reason === 'answer') {
      answers += 1
      clearings += 1
      $.clock.after(CLEARING_MS, () => {
        clearings = Math.max(clearings - 1, 0)
        $.ui.status(line())
      })
    }
    $.ui.status(line())
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    busy += 1
    tools += 1
    $.ui.invalidate('ui.render')
    try {
      return await next(e)
    } finally {
      $.clock.after(AFTERGLOW_MS, () => {
        busy = Math.max(busy - 1, 0)
        $.ui.invalidate('ui.render')
      })
    }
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
      lit: busy > 0 ? 1 : 0,
      tools: tools % 64,
      done: answers % 8,
      seed,
    }
    return (
      <Shader module="./rain.ts" values={values}>
        <Svg source={e.surface === 'mobile' ? BACKDROP.replace('class="late"', '') : BACKDROP} alt="Une vitre sous la pluie, la nuit, devant une ville floue" isInteractive />
      </Shader>
    )
  })
}
