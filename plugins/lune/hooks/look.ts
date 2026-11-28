import type { ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

const made = makeColors({
  label: 'La lune du soir',
  light: {
    gray: {
      anchors: {
        'surface-0': '#f6f1e3', 'surface-1': '#faf6eb', 'surface-2': '#fdfaf2',
        'text-primary': '#183e32', 'text-secondary': '#35564a', 'text-muted': '#4d5d50',
      },
    },
    roles: { accent: '#2b6b52', danger: '#b94728', success: '#5d7a1f', warning: '#9c6a1d', pro: '#405b98' },
    git: { added: '#526a35', removed: '#b94728', modified: '#9c6a1d', merged: '#405b98' },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#05060b', 'surface-1': '#0a0c14', 'surface-2': '#0f121c', 'surface-3': '#151926',
        'text-primary': '#ece6d6', 'text-secondary': '#c2bdb0', 'text-muted': '#9f9b91',
      },
    },
    roles: { accent: '#aebfff', danger: '#e8806e', success: '#a3c48a', warning: '#e0b765', pro: '#c9a9f5' },
  },
})

export const problems = made.problems

const colors = {
  ...made.theme,
  inputs: {
    light: { ...made.theme.inputs.light, 'bg-user-message': '#e6ead8', 'text-user-message': '#183e32' },
    dark: { ...made.theme.inputs.dark, 'bg-user-message': '#1d2236', 'text-user-message': '#ece6d6' },
  },
} as ThemeSetArgs['colors']

const style: ThemeStyle = {
  Heading: { fontFamily: ['serif'], fontWeight: 'regular', fontSize: 23, lineHeight: 30, letterSpacing: -0.4 },
  UserMessage: {
    color: 'text-user-message', backgroundColor: 'bg-user-message',
    radius: [16, 16, 4, 16], paddingX: 16, paddingY: 10,
  },
  ToolUse: { fontFamily: ['mono'] },
}

// Une nuit calme : un souffle, une cloche très rare.
const sound: ThemeSound = {
  ambience: {
    layers: [
      { wave: 'brown', drone: true, gain: 0.22, filter: { type: 'lowpass', hz: 320, to: 520 } },
      { wave: 'bell', notes: ['A4', 'C5', 'E5', 'G5'], scatter: 0.03, gain: 0.07, attack: 0.05, release: 3 },
    ],
    reverb: 0.7,
  },
  cues: {
    send: { layers: [{ wave: 'sine', notes: ['E5'], gain: 0.16, attack: 0.02, release: 0.35, glide: 3 }], reverb: 0.4 },
    tool: { layers: [{ wave: 'sine', notes: ['A5'], gain: 0.05, release: 0.08 }] },
    done: { layers: [{ wave: 'bell', notes: ['E5', 'A5', 'C6'], step: 0.11, gain: 0.16, release: 1.4 }], reverb: 0.6 },
    ask: { layers: [{ wave: 'bell', notes: ['A4', 'D5'], step: 0.16, gain: 0.16, release: 0.9 }], reverb: 0.4 },
    error: { layers: [{ wave: 'triangle', notes: ['C4', 'A3'], step: 0.16, gain: 0.16, release: 0.6 }], reverb: 0.3 },
  },
}

const base = { colors, backdrop: { scene: 'lune', glass: { blur: 24, opacity: 0.9 } } } satisfies ThemeSetArgs

// Du plus complet au plus simple : une version plus ancienne refuse un attribut inconnu.
export const LOOKS: readonly ThemeSetArgs[] = [{ ...base, style, sound }, { ...base, style }, base]
