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

/** La même horloge que la grille, en secondes d'animation : rouvrir une conversation reprend la route où elle en est. */
const LOOP = 100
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
  // Un compteur par famille : chaque changement lance une traînée.
  const flip: Record<Family, number> = { lire: 0, ecrire: 0, agents: 0, outils: 0 }
  const turns = new Set<string>()
  const helpers = new Set<string>()
  let trails = 0
  let answers = 0
  let isOff = false
  let clock = 0
  let seed = 0
  let seen = 0

  const isWorking = (): boolean => turns.size > 0 || helpers.size > 0
  const advance = (now: number): void => {
    clock = seen === 0 ? (now / 1000) % LOOP : (clock + (Math.max(now - seen, 0) / 1000) * (isWorking() ? 1.2 : 0.35)) % LOOP
    if (seen === 0) {
      seed = clock
    }
    seen = now
  }

  const score = (): string => `${plural(trails, 'traînée')} de néon, ${plural(answers, 'coucher')} de soleil`
  const line = (): string | undefined => (isOff || trails === 0 ? undefined : score())

  on('session.start', async ($, e, next) => {
    // Si un autre plugin a déjà pris ce nom, le thème s'applique quand même.
    try {
      await $.command.register({ name: 'neon', description: 'Ta route de nuit. « /neon off » ou « /neon on » pour le thème.' })
    } catch (error) {
      $.ui.log(String(error))
    }
    const unpainted = problems.find(text => text.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    isOff = (await $.store.get(OFF)) === true
    if (!isOff) {
      await dress($)
    }
    return next(e)
  })

  on('command.run', { command: 'neon' }, async ($, e) => {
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
      return { text: 'Néon éteint, la route est rangée. « /neon on » pour la rallumer.' }
    }
    if (word === 'on') {
      isOff = false
      await $.store.set(OFF, false)
      await dress($)
      $.ui.status(line())
      return { text: `Néon rallumé. ${score()} dans cette session.` }
    }
    return {
      text: `${score()} dans cette session. Chaque outil lance une traînée sur la grille (cyan pour lire, rose pour écrire, lilas pour les agents, ambre pour le reste), chaque réponse finie fait pulser le soleil. « /neon off » pour couper.`,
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
      answers += 1
      $.ui.status(line())
    }
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('tool.call', ($, e, next) => {
    const family = familyOf(String(e.tool))
    flip[family] = (flip[family] + 1) % 8
    trails += 1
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
      lire: flip.lire,
      ecrire: flip.ecrire,
      agents: flip.agents,
      outils: flip.outils,
      done: answers % 8,
      seed,
    }
    return (
      <Shader module="./neon.ts" values={values}>
        <Svg source={e.surface === 'mobile' ? BACKDROP.replace('class="late"', '') : BACKDROP} alt="Une route de nuit synthwave : grille néon, crêtes et soleil rayé sur l'horizon" isInteractive />
      </Shader>
    )
  })
}
