import type { EngineInterface, Register, ThemeResult } from 'claude-code'

import { backdropSvg } from './backdrop'
import { LOOKS, problems } from './look'
import { daysToFull, litPercent, phaseAt, phaseName } from './phase'

type Agent = 'veille' | 'plume' | 'coach' | 'garde'

const VEILLE = new Set(['Read', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'ToolSearch', 'LSP'])
const PLUME = new Set(['Edit', 'Write', 'NotebookEdit', 'Artifact'])
const COACH = new Set(['Agent', 'Skill', 'Workflow', 'SendMessage', 'AskUserQuestion'])

const agentFor = (tool: string): Agent =>
  VEILLE.has(tool) ? 'veille' : PLUME.has(tool) ? 'plume' : COACH.has(tool) ? 'coach' : 'garde'

const OFF = 'isOff'
/** Un outil dure parfois une fraction de seconde : son satellite reste allumé assez longtemps pour se voir. */
const AFTERGLOW_MS = 1800

const tonight = (f: number): string => `Lune de ce soir : ${phaseName(f)}, éclairée à ${litPercent(f)} %`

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
  const busy: Record<Agent, number> = { veille: 0, plume: 0, coach: 0, garde: 0 }
  const turns = new Set<string>()
  const helpers = new Set<string>()
  let stars = 0
  // Le dessin de secours est fait une fois par session : le changer relancerait la scène.
  let picture: string | undefined

  on('session.start', async ($, e, next) => {
    // Si un autre plugin a déjà pris ce nom, le thème s'applique quand même.
    try {
      await $.command.register({ name: 'lune', description: 'La lune de ce soir. « /lune off » ou « /lune on » pour le thème.' })
    } catch (error) {
      $.ui.log(String(error))
    }
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    if ((await $.store.get(OFF)) !== true) {
      await dress($)
      $.ui.status(tonight(phaseAt(await $.clock.now())))
    }
    return next(e)
  })

  on('command.run', { command: 'lune' }, async ($, e) => {
    const word = e.args.trim().toLowerCase()
    if (word === 'off') {
      await $.store.set(OFF, true)
      try {
        if (owner === undefined || owner === $.plugin.name) {
          await $.theme.clear()
        }
      } catch (error) {
        // Une version qui ne connaît pas encore les thèmes.
        $.ui.log(String(error))
      }
      $.ui.status(undefined)
      return { text: 'La lune se couche. « /lune on » pour la rappeler.' }
    }
    if (word === 'on') {
      await $.store.set(OFF, false)
      await dress($)
      $.ui.status(tonight(phaseAt(await $.clock.now())))
    }
    const f = phaseAt(await $.clock.now())
    const days = daysToFull(f)
    const full = phaseName(f) === 'pleine lune' ? 'C’est ce soir.' : `Prochaine pleine lune dans ${days} jour${days > 1 ? 's' : ''}.`
    return { text: `${tonight(f)}. ${full}` }
  })

  on('turn.start', ($, e, next) => {
    ;(e.agentId === undefined ? turns : helpers).add(e.turnId)
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    helpers.delete(e.turnId)
    if (turns.delete(e.turnId) && e.reason === 'answer') {
      stars = (stars + 1) % 8
    }
    $.ui.invalidate('ui.render')
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const agent = agentFor(String(e.tool))
    busy[agent] += 1
    $.ui.invalidate('ui.render')
    try {
      return await next(e)
    } finally {
      $.clock.after(AFTERGLOW_MS, () => {
        busy[agent] = Math.max(busy[agent] - 1, 0)
        $.ui.invalidate('ui.render')
      })
    }
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    owner = e.props.plugin
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.plugin !== $.plugin.name) {
      return next(e)
    }
    const f = phaseAt(await $.clock.now())
    const scene = picture ?? backdropSvg(Math.round(f * 100) / 100)
    picture = scene
    const { Shader, Svg } = $.ui.resolve(e)
    const values = {
      phase: f,
      work: turns.size > 0 || helpers.size > 0 ? 1 : 0,
      veille: busy.veille > 0 ? 1 : 0,
      plume: busy.plume > 0 ? 1 : 0,
      coach: busy.coach > 0 || helpers.size > 0 ? 1 : 0,
      garde: busy.garde > 0 ? 1 : 0,
      stars,
    }
    return (
      <Shader module="./moon.ts" values={values}>
        <Svg source={e.surface === 'mobile' ? scene.replace('class="late"', '') : scene} alt="La lune de ce soir et quatre agents en orbite" isInteractive />
      </Shader>
    )
  })
}
