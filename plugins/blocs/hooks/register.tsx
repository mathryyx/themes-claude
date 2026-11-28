import type { EngineInterface, Register, ThemeResult } from 'claude-code'

import { BACKDROP } from './backdrop'
import { LOOKS, problems } from './look'

type Family = 'lire' | 'ecrire' | 'agents' | 'outils'

const LIRE = new Set(['Read', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'ToolSearch', 'LSP'])
const ECRIRE = new Set(['Edit', 'Write', 'NotebookEdit', 'Artifact'])
const AGENTS = new Set(['Agent', 'Skill', 'Workflow', 'SendMessage', 'AskUserQuestion'])

const familyOf = (tool: string): Family =>
  LIRE.has(tool) ? 'lire' : ECRIRE.has(tool) ? 'ecrire' : AGENTS.has(tool) ? 'agents' : 'outils'

const OFF = 'isOff'
/** Un outil dure parfois une fraction de seconde : sa couleur reste allumée assez longtemps pour se voir. */
const AFTERGLOW_MS = 1800

/** La même horloge que le décor, en secondes d'animation : rouvrir une conversation reprend la pile où elle en est. */
const LOOP = 84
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
  const busy: Record<Family, number> = { lire: 0, ecrire: 0, agents: 0, outils: 0 }
  const turns = new Set<string>()
  const helpers = new Set<string>()
  let laid = 0
  let done = 0
  let isOff = false
  let clock = 0
  let seed = 0
  let seen = 0

  const isWorking = (): boolean => turns.size > 0 || helpers.size > 0
  const advance = (now: number): void => {
    clock = seen === 0 ? (now / 1000) % LOOP : (clock + (Math.max(now - seen, 0) / 1000) * (isWorking() ? 1.6 : 0.6)) % LOOP
    if (seen === 0) {
      seed = clock
    }
    seen = now
  }

  const score = (): string => `${plural(laid, 'bloc')} posé${laid > 1 ? 's' : ''}, ${plural(done, 'étage')}`
  const line = (): string | undefined => (isOff || laid === 0 ? undefined : score())

  on('session.start', async ($, e, next) => {
    // Si un autre plugin a déjà pris ce nom, le thème s'applique quand même.
    try {
      await $.command.register({ name: 'blocs', description: 'Le score des blocs. « /blocs off » ou « /blocs on » pour le thème.' })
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

  on('command.run', { command: 'blocs' }, async ($, e) => {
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
      return { text: 'Les blocs sont rangés. « /blocs on » pour les ressortir.' }
    }
    if (word === 'on') {
      isOff = false
      await $.store.set(OFF, false)
      await dress($)
      $.ui.status(line())
    }
    return { text: `${score()} dans cette session. Un outil utilisé pose un bloc, une réponse finie un étage.` }
  })

  on('turn.start', ($, e, next) => {
    ;(e.agentId === undefined ? turns : helpers).add(e.turnId)
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    helpers.delete(e.turnId)
    if (turns.delete(e.turnId) && e.reason === 'answer') {
      done += 1
      $.ui.status(line())
    }
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const family = familyOf(String(e.tool))
    busy[family] += 1
    laid += 1
    $.ui.status(line())
    $.ui.invalidate('ui.render')
    try {
      return await next(e)
    } finally {
      $.clock.after(AFTERGLOW_MS, () => {
        busy[family] = Math.max(busy[family] - 1, 0)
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
      lire: busy.lire > 0 ? 1 : 0,
      ecrire: busy.ecrire > 0 ? 1 : 0,
      agents: busy.agents > 0 || helpers.size > 0 ? 1 : 0,
      outils: busy.outils > 0 ? 1 : 0,
      done: done % 8,
      seed,
    }
    return (
      <Shader module="./blocs.ts" values={values}>
        <Svg source={e.surface === 'mobile' ? BACKDROP.replace('class="late"', '') : BACKDROP} alt="Deux piles de blocs qui se construisent" isInteractive />
      </Shader>
    )
  })
}
