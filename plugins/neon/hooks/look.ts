import type { ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

// Nuit : indigo profond, rose néon et cyan. Jour : papier lilas, comme un vieux flyer pastel.
const made = makeColors({
  label: 'Néon',
  light: {
    gray: {
      anchors: {
        'surface-0': '#efe7f8', 'surface-1': '#f4eefb', 'surface-2': '#f9f6fd',
        'text-primary': '#251a3c', 'text-secondary': '#43375c', 'text-muted': '#5a4e72',
      },
    },
    roles: { accent: '#c8237a', danger: '#c0303c', success: '#2f8650', warning: '#a5640e', pro: '#0d86a8' },
    git: { added: '#2f8650', removed: '#c0303c', modified: '#a5640e', merged: '#6a45c8' },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e0b1e', 'surface-1': '#130f27', 'surface-2': '#18132f', 'surface-3': '#1d1736',
        'text-primary': '#f3ecff', 'text-secondary': '#cfc5ea', 'text-muted': '#a89dc9',
      },
    },
    roles: { accent: '#ff4fa8', danger: '#ff5a64', success: '#4fd68e', warning: '#ffb547', pro: '#3fe0ff' },
    git: { added: '#4fd68e', removed: '#ff5a64', modified: '#ffb547', merged: '#b48cff' },
  },
})

export const problems = made.problems

const colors = {
  ...made.theme,
  inputs: {
    light: { ...made.theme.inputs.light, 'bg-user-message': '#f6dcee', 'text-user-message': '#251a3c' },
    dark: { ...made.theme.inputs.dark, 'bg-user-message': '#2a1642', 'text-user-message': '#f3ecff' },
  },
} as ThemeSetArgs['colors']

// Titres en mono, comme un écran de bord ; ton message garde un léger halo rose.
const style: ThemeStyle = {
  Heading: { fontFamily: ['mono'], fontWeight: 'semibold', fontSize: 18, lineHeight: 27, letterSpacing: 0.4 },
  UserMessage: {
    color: 'text-user-message', backgroundColor: 'bg-user-message',
    radius: 10, paddingX: 16, paddingY: 10, shadow: { x: 0, y: 0, blur: 14, color: '#ff4fa833' },
  },
  ToolUse: { fontFamily: ['mono'] },
}

// Une nappe chaude et lente, des petits blips de synthé : rien qui ressemble à un morceau connu.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'saw', notes: ['A1', 'E2'], drone: true, gain: 0.07, filter: { type: 'lowpass', hz: 260, to: 520 } },
      { wave: 'triangle', notes: ['C#3', 'E3', 'B3'], drone: true, gain: 0.05, tremolo: { hz: 0.11, depth: 0.45 } },
      { wave: 'brown', drone: true, gain: 0.05, filter: { type: 'lowpass', hz: 220 } },
      { wave: 'sine', notes: ['E4', 'A4', 'B4', 'C#5'], scatter: 0.03, gain: 0.035, attack: 0.4, release: 2.2 },
    ],
    reverb: 0.55,
  },
  cues: {
    send: { layers: [{ wave: 'square', notes: ['A4'], gain: 0.07, attack: 0.004, release: 0.09, glide: 7, filter: { type: 'lowpass', hz: 1800 } }], reverb: 0.25 },
    tool: { layers: [{ wave: 'triangle', notes: ['E5'], gain: 0.045, attack: 0.003, release: 0.06 }] },
    done: { layers: [{ wave: 'saw', notes: ['A4', 'C#5', 'E5', 'A5'], step: 0.085, gain: 0.07, attack: 0.006, release: 0.3, filter: { type: 'lowpass', hz: 1500 } }], reverb: 0.45 },
    ask: { layers: [{ wave: 'square', notes: ['E5', 'B5'], step: 0.12, gain: 0.06, attack: 0.004, release: 0.16, filter: { type: 'lowpass', hz: 2200 } }], reverb: 0.3 },
    error: { layers: [{ wave: 'saw', notes: ['E4', 'C4'], step: 0.14, gain: 0.08, attack: 0.005, release: 0.3, glide: -2, filter: { type: 'lowpass', hz: 900 } }], reverb: 0.2 },
    compact: { layers: [{ wave: 'triangle', notes: ['A5', 'E5'], step: 0.1, gain: 0.05, release: 0.2 }], reverb: 0.3 },
    click: { layers: [{ wave: 'triangle', notes: ['A4', 'C#5', 'E5', 'A5', 'C#6'], gain: 0.05, attack: 0.003, release: 0.12 }] },
  },
}

const base = { colors, backdrop: { scene: 'neon', glass: { blur: 24, opacity: 0.9 } } } satisfies ThemeSetArgs

// Du plus complet au plus simple : une version plus ancienne refuse un attribut inconnu.
export const LOOKS: readonly ThemeSetArgs[] = [{ ...base, style, sound }, { ...base, style }, base]
