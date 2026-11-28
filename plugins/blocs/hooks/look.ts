import type { ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

const made = makeColors({
  label: 'Blocs',
  light: {
    gray: {
      anchors: {
        'surface-0': '#f6f1e3', 'surface-1': '#faf6eb', 'surface-2': '#fdfaf2',
        'text-primary': '#183e32', 'text-secondary': '#35564a', 'text-muted': '#4d5d50',
      },
    },
    roles: { accent: '#b4552f', danger: '#a8322b', success: '#5d7a1f', warning: '#9c6a1d', pro: '#405b98' },
    git: { added: '#526a35', removed: '#a8322b', modified: '#9c6a1d', merged: '#405b98' },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#07100d', 'surface-1': '#0b1612', 'surface-2': '#101c17', 'surface-3': '#15231d',
        'text-primary': '#ece6d6', 'text-secondary': '#c3c2b2', 'text-muted': '#9ea294',
      },
    },
    roles: { accent: '#f0c26c', danger: '#ec7d66', success: '#93cc93', warning: '#e8a95c', pro: '#9ab5ff' },
  },
})

export const problems = made.problems

const colors = {
  ...made.theme,
  inputs: {
    light: { ...made.theme.inputs.light, 'bg-user-message': '#f1dfc4', 'text-user-message': '#183e32' },
    dark: { ...made.theme.inputs.dark, 'bg-user-message': '#1d3329', 'text-user-message': '#ece6d6' },
  },
} as ThemeSetArgs['colors']

// Des angles presque vifs et une ombre franche : chaque message est une pièce posée.
const style: ThemeStyle = {
  Heading: { fontFamily: ['mono'], fontWeight: 'semibold', fontSize: 18, lineHeight: 27, letterSpacing: -0.3 },
  UserMessage: {
    color: 'text-user-message', backgroundColor: 'bg-user-message',
    radius: 5, paddingX: 16, paddingY: 10, shadow: { x: 4, y: 4, blur: 0, color: '#00000033' },
  },
  ToolUse: { fontFamily: ['mono'] },
}

// Un atelier calme : du bois qu'on pose, très rarement.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'pink', drone: true, gain: 0.12, filter: { type: 'lowpass', hz: 260, to: 420 } },
      { wave: 'triangle', notes: ['D4', 'G4', 'A4', 'B4'], scatter: 0.05, gain: 0.06, attack: 0.005, release: 0.18 },
    ],
    reverb: 0.4,
  },
  cues: {
    send: { layers: [{ wave: 'triangle', notes: ['G3'], gain: 0.2, attack: 0.004, release: 0.12, glide: -5 }], reverb: 0.2 },
    tool: { layers: [{ wave: 'triangle', notes: ['D4'], gain: 0.08, attack: 0.004, release: 0.07, glide: -3 }] },
    done: { layers: [{ wave: 'triangle', notes: ['G4', 'B4', 'E5', 'D5'], step: 0.13, gain: 0.14, attack: 0.005, release: 0.4 }], reverb: 0.4 },
    ask: { layers: [{ wave: 'triangle', notes: ['D4', 'A4'], step: 0.15, gain: 0.15, attack: 0.005, release: 0.3 }], reverb: 0.3 },
    error: { layers: [{ wave: 'triangle', notes: ['E4', 'B3'], step: 0.17, gain: 0.16, attack: 0.005, release: 0.4 }], reverb: 0.2 },
  },
}

const base = { colors, backdrop: { scene: 'blocs', glass: { blur: 24, opacity: 0.9 } } } satisfies ThemeSetArgs

// Du plus complet au plus simple : une version plus ancienne refuse un attribut inconnu.
export const LOOKS: readonly ThemeSetArgs[] = [{ ...base, style, sound }, { ...base, style }, base]
