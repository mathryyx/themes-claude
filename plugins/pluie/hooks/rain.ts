// La vitre sous la pluie : la ville floue derrière, des perles qui grossissent, des gouttes qui coulent.
import {
  abs, box, buffer, clamp, composer, dot, dt, exp, first, floor, fract, frame, length, max, min, mix, mod, picture,
  pointers, px, range, scene, shader, sin, size, smoothstep, sqrt, still, table, time, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Box, Buffer } from 'claude-code/shader'

const v = values({ work: [0, 1], lit: [0, 1], tools: [0, 63], done: [0, 7], seed: [0, 240] })

// Toutes les périodes divisent la boucle : l'horloge repart à zéro sans que rien ne saute.
const LOOP = 240
const TAU = 6.2831853
const SLOTS = 12
// Largeur et hauteur d'une colonne de coulures, en points.
const RW = 58
const RH = 420
const PERIODS = table([4, 5, 6, 8])

// Ambre, or, rose, sarcelle, ambre, blanc chaud : les lumières de la ville.
const TINTS = table([[1, 0.58, 0.22], [1, 0.78, 0.46], [0.95, 0.4, 0.48], [0.22, 0.72, 0.74], [1, 0.66, 0.3], [0.86, 0.82, 0.76]])
// Les fenêtres qu'un outil allume : côté (0 gauche, 1 droite), distance dans la marge, hauteur.
const SPOTS = table([
  [1, 0.35, 0.62], [0, 0.45, 0.4], [1, 0.7, 0.3], [0, 0.25, 0.72], [1, 0.5, 0.82], [0, 0.65, 0.24],
  [1, 0.22, 0.45], [0, 0.4, 0.58], [1, 0.62, 0.55], [0, 0.55, 0.84], [1, 0.42, 0.2], [0, 0.3, 0.32],
])

function h21(a: vec2): number {
  let p = vec3(fract(vec3(vec3(a.x, a.y, a.x) * 0.1031)))
  p = vec3(p + dot(p, vec3(p.y, p.z, p.x) + 33.33))
  return fract((p.x + p.y) * p.z)
}

// Un disque de bokeh : plat, le bord un peu plus clair, comme un objectif ouvert à fond.
function disc(d: number, r: number): number {
  const edge = smoothstep(r, r - max(r * 0.16, 3), d)
  return edge * (0.7 + 0.3 * smoothstep(r * 0.5, r * 0.95, d))
}

// Une couche de lumières floues dans une bande de hauteur (low..high, de 0 à 1).
function lights(q: vec2, cell: number, rLo: number, rHi: number, gain: number, salt: number, low: number, high: number): vec3 {
  const id = vec2(floor(vec2(q / cell)))
  let c = vec3(0)
  for (const i of range(3)) {
    for (const j of range(3)) {
      const k = vec2(id + vec2(i - 1, j - 1))
      const h = h21(vec2(k + salt))
      const jit = vec2(h21(vec2(k + salt + 5.1)), h21(vec2(k + salt + 9.7)))
      const ctr = vec2((k + 0.5 + (jit - 0.5) * 0.7) * cell)
      const y = ctr.y / size.y
      const band = smoothstep(low - 0.12, low, y) * smoothstep(high + 0.12, high, y)
      if (h < 0.6 * band) {
        const r = mix(rLo, rHi, h21(vec2(k + salt + 2.3)))
        const d = length(vec2(q - ctr))
        const tint = vec3(TINTS.at(floor(h21(vec2(k + salt + 7.7)) * 6)))
        const power = gain * (0.5 + 0.5 * h21(vec2(k + salt + 3.9)))
        c = vec3(c + tint * disc(d, r) * power)
      }
    }
  }
  return c
}

// Les immeubles, des blocs flous : 0 le ciel, 1 la façade.
function towers(q: vec2): number {
  const w = 96
  const id = floor(q.x / w)
  let s = 0
  for (const i of range(3)) {
    const k = id + i - 1
    const h = h21(vec2(k, 1.3))
    const h2 = h21(vec2(k, 8.1))
    const left = k * w + (h2 - 0.5) * 40
    const right = left + w * (0.75 + 0.6 * h)
    const top = size.y * (0.4 + 0.34 * h2 * h2)
    const m = smoothstep(left - 24, left + 24, q.x) * smoothstep(right + 24, right - 24, q.x) * smoothstep(top + 24, top - 24, q.y)
    s = max(s, m * (0.65 + 0.35 * h))
  }
  return s
}

// Des fenêtres allumées, au hasard, très floues.
function windows(q: vec2): vec3 {
  const cell = vec2(22, 30)
  const id = vec2(floor(vec2(q / cell)))
  const h = h21(vec2(id + 61.3))
  const ctr = vec2((id + 0.5) * cell)
  const d = length(vec2(vec2(q - ctr) / vec2(1, 1.3)))
  const isOn = h < 0.1 + 0.08 * smoothstep(0.7, 0.2, q.y / size.y) ? 1 : 0
  const warm = h21(vec2(id + 3.3)) < 0.8 ? vec3(1, 0.72, 0.4) : vec3(0.62, 0.78, 0.86)
  return vec3(warm * smoothstep(10, 2, d) * isOn * 0.32)
}

// La ville, peinte une fois : rgb = lumières, a = façades.
const city = buffer({ scale: 0.25, float: 16, once: true }, p => {
  const q = p.point
  const sil = towers(q)
  const near = lights(q, 190, 34, 78, 0.5, 0, 0, 0.5)
  const mid = lights(q, 92, 13, 30, 0.65, 21.7, 0.12, 0.72)
  const far = lights(q, 46, 6, 12, 0.8, 47.3, 0.3, 0.8)
  const glowRow = exp(-abs(q.y / size.y - 0.3) * 7)
  return vec4(near + mid * (1 - 0.3 * sil) + far * 0.8 + windows(q) * sil + vec3(0.06, 0.035, 0.02) * glowRow, sil)
})

// Case 0 : horloge + 1 (zéro veut dire « à remettre »), averse lissée, âge de l'éclaircie, dernier compte.
// Case 1 : bords de la colonne de lecture (lissés, en points) et confiance. Cases 2 à 13 : les fenêtres allumées.
const state: Buffer = buffer({ size: [14, 1], float: 32, filter: 'nearest' }, p => {
  const s = state.at(vec2(0, 0))
  const o = state.at(vec2(1, 0))
  const isBlank = first || s.x < 0.5
  if (p.cell.x > 1.5) {
    const k = p.cell.x - 2
    const g = state.at(p.cell).x
    const slot = mod(floor(v.tools + 0.5), SLOTS)
    const on = v.lit > 0.5 && abs(slot - k) < 0.5 ? 1 : 0
    const rate = on > 0.5 ? 2.6 : 1.1
    return vec4(isBlank ? 0 : mix(g, on, 1 - exp(-dt * rate)), 0, 0, 0)
  }
  if (p.cell.x > 0.5) {
    const isKnown = composer.z > composer.x + 0.05
    const left = composer.x * size.x
    const right = composer.z * size.x
    const ease = 1 - exp(-dt * 5)
    // Sans zone de message connue, on ne devine pas : la colonne garde sa dernière place.
    const isFresh = isBlank || o.z < 0.02
    // Sans zone de message connue : une colonne au centre, pour que le texte reste lisible.
    const l = isKnown ? (isFresh ? left : mix(o.x, left, ease)) : isFresh ? size.x * 0.5 - 390 : o.x
    const r = isKnown ? (isFresh ? right : mix(o.y, right, ease)) : isFresh ? size.x * 0.5 + 390 : o.y
    const seen = isBlank ? 0 : mix(o.z, 1, 1 - exp(-dt * 3))
    return vec4(l, r, seen, 0)
  }
  const calm = isBlank ? v.work : mix(s.y, v.work, 1 - exp(-dt * 0.8))
  const isNew = abs(v.done - s.w) > 0.02 && !isBlank && frame > 60
  const clock = isBlank ? v.seed : mod(s.x - 1 + dt * (1 - still), LOOP)
  return vec4(clock + 1, calm, isBlank ? 99 : isNew ? (s.z < 9 ? min(s.z, 1.5) : 0) : min(s.z + dt, 99), v.done)
})

// La buée essuyée par le pointeur, qui revient lentement.
const wipe: Buffer = buffer({ scale: 0.125, float: 16 }, p => {
  let w = first ? 0 : wipe.at(p.cell).x * exp(-dt / 5)
  for (const q of pointers) {
    if (q.gone <= 0) {
      const ab = vec2(q.at - q.was)
      const ap = vec2(p.point - q.was)
      const t = clamp(dot(ap, ab) / max(dot(ab, ab), 0.0001), 0, 1)
      const d = length(vec2(ap - ab * t))
      const moved = min(length(ab) / 12, 1)
      w = min(w + smoothstep(34, 10, d) * moved * 0.45, 1)
    }
  }
  return vec4(w, 0, 0, 1)
})

function clearing(age: number): number {
  return smoothstep(0, 1.5, age) * smoothstep(9, 4.5, age)
}
function modeOf(): number {
  const ground = scene.sample(vec2(0.5, 0.5))
  return smoothstep(0.3, 0.55, dot(vec3(ground.x, ground.y, ground.z), vec3(0.333)))
}
// Où brille la fenêtre k : dans la marge la plus étroite, de chaque côté de la colonne.
function spot(k: number, o: vec4): vec2 {
  const b = SPOTS.at(k)
  const isKnown = o.z > 0.5
  const g = isKnown ? max(min(o.x, size.x - o.y), 60) : size.x * 0.22
  const l = isKnown ? o.x : size.x * 0.25
  const r = isKnown ? o.y : size.x * 0.75
  return vec2(b.x < 0.5 ? l - g * b.y : r + g * b.y, size.y * b.z)
}

// Ce qu'on voit derrière la vitre, nuit ou jour de pluie, avec les fenêtres allumées.
const bg = buffer({ scale: 0.25, float: 16, filter: 'mipmap' }, p => {
  const day = modeOf()
  const c = city.sample(p.uv)
  const o = state.at(vec2(1, 0))
  const y = p.uv.y
  let glow = 0
  for (const k of range(SLOTS)) {
    const g = state.at(vec2(k + 2, 0)).x
    if (g > 0.002) {
      const d = length(vec2(p.point - spot(k, o)))
      glow += g * (disc(d, 18) * 0.7 + exp(-d / 48) * 0.4)
    }
  }
  const lamp = vec3(1, 0.66, 0.32)
  const sky = vec3(mix(vec3(0.055, 0.066, 0.092), vec3(0.02, 0.026, 0.042), smoothstep(0.25, 1, y)))
  let night = vec3(mix(sky, vec3(0.022, 0.027, 0.038), c.w * 0.6))
  night = vec3(night + vec3(c.x, c.y, c.z) + lamp * glow)
  const daySky = vec3(mix(vec3(0.66, 0.7, 0.745), vec3(0.6, 0.65, 0.71), smoothstep(0.2, 1, y)))
  let light = vec3(mix(daySky, vec3(0.43, 0.48, 0.545), c.w * 0.7))
  light = vec3(light + vec3(c.x, c.y, c.z) * 0.32 + lamp * glow * 0.3)
  return vec4(mix(night, light, day), 1)
})

// Une couche de perles posées : chacune grossit lentement, puis s'efface. Rend (normale, couverture, rayon).
function beads(q: vec2, cell: number, rMax: number, density: number, phase: number, salt: number): vec4 {
  const id = vec2(floor(vec2(q / cell)))
  const h = h21(vec2(id + salt))
  const h2 = h21(vec2(id + salt + 17.3))
  const h3 = h21(vec2(id + salt + 41.7))
  const h4 = h21(vec2(id + salt + 63.1))
  const c = vec2((id + 0.5 + (vec2(h2, h3) - 0.5) * 0.46) * cell)
  const ph = fract(phase + h * 7.31)
  const r = rMax * (0.45 + 0.55 * h3) * (0.4 + 0.6 * sqrt(smoothstep(0, 0.9, ph)))
  const alive = smoothstep(density, density - 0.12, h4) * smoothstep(1, 0.93, ph) * smoothstep(0, 0.04, ph)
  const d = vec2(q - c)
  const n = vec2(vec2(d.x, d.y * 1.08 + r * 0.05) / max(r, 0.01))
  const cover = smoothstep(1, 1 - 1.5 * px / max(r, 0.5) - 0.06, length(n)) * alive
  return vec4(n.x, n.y, cover, r)
}

function pathX(ly: number, h: number, h2: number): number {
  return RW * (0.5 + 0.12 * sin(ly * 0.019 + h * 40) + 0.04 * sin(ly * 0.077 + h2 * 30))
}

// Une colonne de coulures : une goutte lourde descend par à-coups et laisse un sillage clair et des gouttelettes.
function runner(q: vec2, t: number, density: number, trail: Box<number>): vec4 {
  const col = floor(q.x / RW)
  const y0 = q.y + h21(vec2(col, 3.7)) * RH
  const row = floor(y0 / RH)
  const id = vec2(col, row)
  const h = h21(vec2(id + 9.1))
  const h2 = h21(vec2(id + 27.4))
  const h3 = h21(vec2(id + 51.2))
  const lx = q.x - col * RW
  const ly = y0 - row * RH
  const alive = smoothstep(density, density - 0.1, h3)
  const f = fract(t / PERIODS.at(floor(h2 * 4)) + h)
  const g = f + 0.045 * sin(f * TAU * 3)
  const top = RH * 0.94
  const headY = mix(top, RH * 0.06, g)
  const life = smoothstep(0, 0.05, f) * smoothstep(1, 0.9, f)
  const r = (4 + 3 * h) * life
  const d = vec2(lx - pathX(headY, h, h2), ly - headY)
  const n0 = vec2(vec2(d.x, d.y > 0 ? d.y * 0.72 : d.y) / max(r, 0.01))
  const head = smoothstep(1, 1 - 1.5 * px / max(r, 0.5) - 0.05, length(n0)) * alive
  // Le sillage : plus clair juste derrière la goutte, il se referme en remontant.
  const above = ly - headY
  const len = 80 + 90 * h
  const wide = 2.4 + 1.4 * h
  const lane = abs(lx - pathX(ly, h, h2))
  const fade = smoothstep(1, 0.85, f) * alive
  trail.v = above > 0 && ly < top ? exp(-above / len) * smoothstep(wide + 2.5, wide * 0.4, lane) * fade : 0
  const S = 10
  const slot = floor(ly / S)
  const hk = h21(vec2(id.x * 1.7 + slot, id.y * 3.1 + h * 13))
  const cy = (slot + 0.5) * S
  const cx = pathX(cy, h, h2) + (hk - 0.5) * 5
  const rr = 0.9 + 1.5 * hk * hk
  const behind = cy - headY - r * 1.3
  const exists = hk > 0.42 && behind > 0 && cy < top ? 1 : 0
  const dn = vec2(vec2(lx - cx, ly - cy) / rr)
  const bead = smoothstep(1, 1 - 1.5 * px / rr - 0.05, length(dn)) * exists * exp(-max(behind, 0) / (len * 1.4)) * fade
  return head >= bead ? vec4(n0.x, n0.y, head, r) : vec4(dn.x, dn.y, bead, rr)
}

const glass = picture(p => {
  const day = modeOf()
  const s = state.at(vec2(0, 0))
  const o = state.at(vec2(1, 0))
  const t = max(s.x - 1, 0)
  const rain = s.y
  const clear = clearing(s.z)
  const q = p.point

  // Les mots d'abord : sous la colonne de lecture, la ville se fond et les gouttes s'effacent presque.
  const column = smoothstep(o.x - 40, o.x + 80, q.x) * smoothstep(o.y + 40, o.y - 80, q.x) * o.z
  const wiped = wipe.sample(p.uv).x
  const trail = box(0)
  const run = runner(q, t, mix(0.4, 0.75, rain) * (1 - 0.85 * clear), trail)
  const big = beads(q, 30, 10, (0.62 + 0.08 * rain) * (1 - 0.4 * clear), t / 40, 1.7)
  const fine = beads(q, 12, 3, 0.5 * (1 - 0.3 * clear), t / 30, 8.3)
  const bare = 1 - 0.9 * wiped
  const cb = big.z * bare
  const cf = fine.z * bare
  const useRun = run.z > 0.01
  const useBig = cb > 0.01
  const n = useRun ? vec2(run.x, run.y) : useBig ? vec2(big.x, big.y) : vec2(fine.x, fine.y)
  const r = useRun ? run.w : useBig ? big.w : fine.w
  const cover = clamp(max(max(run.z, cb), cf), 0, 1) * (1 - 0.82 * column)

  // La buée : la ville plus floue et voilée, sauf dans les sillages et là où le doigt est passé.
  const fog = (0.9 - 0.25 * clear) * (1 - 0.85 * trail.v) * (1 - 0.75 * wiped)
  const sharp = vec3(bg.sample(p.uv, 0.6).xyz)
  const soft = vec3(bg.sample(p.uv, 3).xyz)
  const haze = vec3(mix(vec3(0.085, 0.095, 0.118), vec3(0.83, 0.86, 0.89), day))
  let col = vec3(mix(sharp, mix(soft, haze, 0.42), fog))
  const plain = vec3(mix(vec3(0.052, 0.066, 0.088), vec3(0.885, 0.9, 0.915), day))
  const calm = vec3(mix(vec3(bg.sample(p.uv, 5).xyz), plain, 0.6))
  col = vec3(mix(col, calm, column * 0.86))

  // Chaque goutte est une petite lentille : la ville s'y retourne, le bord s'assombrit, un reflet en haut.
  const seen = vec3(bg.sample(vec2(p.uv + vec2(-n * r * 4) / size), 1.2).xyz)
  const k = length(n)
  const rim = smoothstep(0.7, 1, k)
  const spec = smoothstep(0.34, 0.06, length(vec2(n - vec2(-0.32, 0.4)))) * smoothstep(1.5, 6, r)
  const dark = vec3((seen * 1.7 + haze * 0.5) * (1 - 0.7 * rim) + vec3(0.8, 0.85, 0.95) * spec * 0.3)
  const pale = vec3(mix(seen * 1.04, vec3(0.32, 0.37, 0.44), rim * 0.45) + vec3(spec * 0.35))
  col = vec3(mix(col, mix(dark, pale, day), cover))

  // Entrée en douceur, par-dessus le fond uni.
  const enter = smoothstep(0.1, 0.8, time)
  return vec4(vec3(col * enter), enter)
})

export default shader({ fps: 30, passes: [city, state, wipe, bg, glass] })
