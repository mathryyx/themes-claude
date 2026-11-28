import type { ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

// La nuit : des gris teintés de bleu nuit, une lampe ambre. Le jour : un papier gris froid, temps de pluie.
const made = makeColors({
  label: 'Pluie',
  light: {
    gray: {
      anchors: {
        'surface-0': '#e3e7eb', 'surface-1': '#eceff2', 'surface-2': '#f4f6f8',
        'text-primary': '#1c232c', 'text-secondary': '#36404b', 'text-muted': '#4c5662',
      },
    },
    roles: { accent: '#a8601a', danger: '#b0322b', success: '#3d7a3e', warning: '#9a650f', pro: '#535aa6' },
    git: { added: '#3d7a3e', removed: '#b0322b', modified: '#9a650f', merged: '#535aa6' },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d1218', 'surface-1': '#121820', 'surface-2': '#171e27', 'surface-3': '#1b232d',
        'text-primary': '#ebe7e0', 'text-secondary': '#c4c6c9', 'text-muted': '#9ca3ab',
      },
    },
    roles: { accent: '#f2a65a', danger: '#ec6f66', success: '#7cc48a', warning: '#e6b550', pro: '#a3b4ff' },
  },
})

export const problems = made.problems

const colors = {
  ...made.theme,
  inputs: {
    light: { ...made.theme.inputs.light, 'bg-user-message': '#d6dde4', 'text-user-message': '#1c232c' },
    dark: { ...made.theme.inputs.dark, 'bg-user-message': '#212a35', 'text-user-message': '#ebe7e0' },
  },
} as ThemeSetArgs['colors']

// Des bulles douces, comme de la buée, et des titres légers.
const style: ThemeStyle = {
  Heading: { fontWeight: 'medium', letterSpacing: 0.2 },
  UserMessage: {
    color: 'text-user-message', backgroundColor: 'bg-user-message',
    radius: 16, paddingX: 16, paddingY: 10, shadow: { x: 0, y: 4, blur: 14, color: '#00000026' },
  },
  ToolUse: { fontFamily: ['mono'] },
}

// La pluie derrière la vitre, une goutte qui fait « ploc » à l'envoi, et presque rien d'autre.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'pink', drone: true, gain: 0.13, filter: { type: 'lowpass', hz: 900, to: 1300 } },
      { wave: 'brown', drone: true, gain: 0.07, filter: { type: 'lowpass', hz: 220 } },
      { wave: 'crackle', scatter: 2.5, gain: 0.035, attack: 0.002, release: 0.05, filter: { type: 'highpass', hz: 1800 } },
      { wave: 'sine', notes: ['F3', 'A3', 'C4', 'E4', 'G4'], scatter: 0.04, gain: 0.035, attack: 0.4, release: 2.6, filter: { type: 'lowpass', hz: 900 } },
    ],
    reverb: 0.45,
  },
  cues: {
    send: { layers: [{ wave: 'sine', notes: ['A4'], gain: 0.18, attack: 0.002, release: 0.09, glide: 12 }], reverb: 0.3 },
    tool: { layers: [{ wave: 'sine', notes: ['E5'], gain: 0.05, attack: 0.002, release: 0.05, glide: 7 }] },
    done: { layers: [{ wave: 'sine', notes: ['C5', 'G5'], step: 0.18, gain: 0.1, attack: 0.01, release: 0.8 }], reverb: 0.5 },
    ask: { layers: [{ wave: 'sine', notes: ['E5', 'A5'], step: 0.15, gain: 0.1, attack: 0.01, release: 0.5 }], reverb: 0.4 },
    error: { layers: [{ wave: 'triangle', notes: ['A4', 'E4'], step: 0.18, gain: 0.1, attack: 0.01, release: 0.5, filter: { type: 'lowpass', hz: 1400 } }], reverb: 0.3 },
    compact: { layers: [{ wave: 'pink', gain: 0.07, attack: 0.3, release: 0.6, filter: { type: 'bandpass', hz: 600, to: 1500 } }], reverb: 0.3 },
    click: { layers: [{ wave: 'sine', notes: ['C5', 'E5', 'G5', 'B5'], gain: 0.08, attack: 0.002, release: 0.08, glide: 10 }], reverb: 0.3 },
  },
}

const base = { colors, backdrop: { scene: 'pluie', glass: { blur: 24, opacity: 0.9 } } } satisfies ThemeSetArgs

// Du plus complet au plus simple : une version plus ancienne refuse un attribut inconnu.
export const LOOKS: readonly ThemeSetArgs[] = [{ ...base, style, sound }, { ...base, style }, base]
