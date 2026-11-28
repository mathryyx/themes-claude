import type { ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

// Le jour : sable pâle et écume. La nuit : bleu-vert des fonds. Turquoise et corail pour les accents.
const made = makeColors({
  label: 'Lagon',
  light: {
    gray: {
      anchors: {
        'surface-0': '#eef1e8', 'surface-1': '#f3f5ee', 'surface-2': '#f8f9f4',
        'text-primary': '#0b363c', 'text-secondary': '#28525a', 'text-muted': '#456569',
      },
    },
    roles: { accent: '#0e8a86', danger: '#b3322c', success: '#3c7a37', warning: '#9c6812', pro: '#c04c63' },
    git: { added: '#3c7a37', removed: '#b3322c', modified: '#9c6812', merged: '#2f6fa0' },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#06191d', 'surface-1': '#092126', 'surface-2': '#0d282e', 'surface-3': '#112f35',
        'text-primary': '#e4f3f0', 'text-secondary': '#b6d3cf', 'text-muted': '#8eb1ad',
      },
    },
    roles: { accent: '#4fd8c9', danger: '#f0705f', success: '#7fd391', warning: '#e8b25c', pro: '#f593a6' },
  },
})

export const problems = made.problems

const colors = {
  ...made.theme,
  inputs: {
    light: { ...made.theme.inputs.light, 'bg-user-message': '#d5ece7', 'text-user-message': '#0b363c' },
    dark: { ...made.theme.inputs.dark, 'bg-user-message': '#0f363b', 'text-user-message': '#e4f3f0' },
  },
} as ThemeSetArgs['colors']

// Des galets polis par l'eau : des coins bien ronds, une ombre douce.
const style: ThemeStyle = {
  UserMessage: {
    color: 'text-user-message', backgroundColor: 'bg-user-message',
    radius: 18, paddingX: 16, paddingY: 10, shadow: { x: 0, y: 2, blur: 10, color: '#00000022' },
  },
  ToolUse: { backgroundColor: 'surface-1', radius: 10, paddingX: 8 },
}

// Le ressac au loin, très bas, et de temps en temps une bulle.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'brown', drone: true, gain: 0.14, filter: { type: 'lowpass', hz: 280, to: 620 }, tremolo: { hz: 0.08, depth: 0.45 } },
      { wave: 'pink', drone: true, gain: 0.05, filter: { type: 'bandpass', hz: 900, to: 1400 }, tremolo: { hz: 0.11, depth: 0.6 } },
      { wave: 'sine', notes: ['E5', 'G5', 'B5', 'D6'], scatter: 0.06, gain: 0.04, attack: 0.004, release: 0.09, glide: 7 },
    ],
    reverb: 0.35,
  },
  cues: {
    send: { layers: [{ wave: 'sine', notes: ['A4'], gain: 0.16, attack: 0.004, release: 0.14, glide: 7 }], reverb: 0.3 },
    tool: { layers: [{ wave: 'sine', notes: ['E5'], gain: 0.07, attack: 0.003, release: 0.06, glide: 5 }] },
    done: { layers: [{ wave: 'bell', notes: ['D5', 'F#5', 'A5', 'E5'], step: 0.16, gain: 0.11, attack: 0.005, release: 0.6 }], reverb: 0.5 },
    ask: { layers: [{ wave: 'sine', notes: ['A4', 'E5'], step: 0.16, gain: 0.13, attack: 0.005, release: 0.3, glide: 3 }], reverb: 0.3 },
    error: { layers: [{ wave: 'triangle', notes: ['E4', 'B3'], step: 0.18, gain: 0.13, attack: 0.005, release: 0.4 }], reverb: 0.2 },
    click: { layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'B5'], gain: 0.08, attack: 0.003, release: 0.12, glide: 6 }], reverb: 0.3 },
  },
}

const base = { colors, backdrop: { scene: 'lagon', glass: { blur: 24, opacity: 0.9 } } } satisfies ThemeSetArgs

// Du plus complet au plus simple : une version plus ancienne refuse un attribut inconnu.
export const LOOKS: readonly ThemeSetArgs[] = [{ ...base, style, sound }, { ...base, style }, base]
