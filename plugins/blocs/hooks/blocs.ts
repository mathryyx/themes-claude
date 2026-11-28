// Deux piles de blocs, de chaque côté du texte : lanternes la nuit, papier découpé le jour.
import {
  abs, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, frame, length, max, min, mix, mod, picture,
  pointers, px, range, scene, shader, sin, size, smoothstep, still, table, time, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const v = values({ work: [0, 1], lire: [0, 1], ecrire: [0, 1], agents: [0, 1], outils: [0, 1], done: [0, 7], seed: [0, 84] })

const GAP = 3.4
const FALL = 9
const FULL = 74
const LOOP = 84

// Par case, du bas vers le haut : pièce * 16 + voisins de la même pièce (droite 1, gauche 2, haut 4, bas 8).
const CELLS = table([
  1, 7, 2, 36, 84, 17, 19, 22,
  68, 12, 37, 46, 92, 49, 54, 28,
  76, 8, 41, 42, 89, 86, 60, 24,
  77, 66, 101, 98, 116, 88, 60, 132,
  72, 101, 106, 113, 127, 114, 56, 140,
  148, 104, 148, 180, 120, 129, 131, 138,
  153, 147, 154, 188, 161, 166, 197, 198,
  244, 225, 230, 189, 178, 168, 201, 206,
  249, 246, 236, 184, 209, 215, 210, 200,
  260, 252, 236, 276, 308, 220, 293, 294,
  268, 248, 232, 284, 316, 216, 297, 302,
  264, 273, 275, 282, 313, 307, 306, 296,
])
// Par pièce : pivot x, pivot y, décalage de départ, famille * 4 + quarts de tour.
const PIECES = table([
  [1.5, 1.0, 3, 4],
  [7.0, 1.0, -2, 12],
  [3.0, 1.5, 2, 17],
  [6.5, 2.5, -2, 8],
  [0.5, 3.0, 2, 3],
  [5.0, 2.0, -2, 6],
  [2.5, 4.5, 3, 10],
  [4.5, 4.5, 1, 2],
  [7.0, 5.0, -1, 18],
  [1.5, 6.0, 1, 14],
  [5.0, 7.0, 0, 10],
  [3.5, 7.0, -2, 18],
  [7.0, 7.5, -2, 15],
  [5.5, 9.0, -2, 1],
  [2.5, 8.5, 1, 4],
  [1.0, 9.0, 1, 2],
  [0.5, 10.5, 3, 5],
  [3.0, 11.0, 0, 9],
  [7.0, 10.5, -1, 18],
  [5.0, 11.0, -1, 15],
])
const NIGHT = table([[0.6, 0.71, 1], [0.93, 0.5, 0.38], [0.94, 0.76, 0.42], [0.58, 0.8, 0.58], [0.93, 0.9, 0.83]])
const DAY = table([[0.251, 0.357, 0.596], [0.725, 0.278, 0.157], [0.82, 0.6, 0.2], [0.4, 0.51, 0.27], [0.094, 0.243, 0.196]])

function h21(a: vec2): number {
  let p = vec3(fract(vec3(vec3(a.x, a.y, a.x) * 0.1031)))
  p = vec3(p + dot(p, vec3(p.y, p.z, p.x) + 33.33))
  return fract((p.x + p.y) * p.z)
}
// Case 1 : bords gauche et droit de la colonne de lecture (lissés, en points), présence des piles.
// La marge la plus étroite est la vraie : l'autre peut cacher la barre latérale ou un panneau.
function gutter(left: number, right: number): number {
  return max(min(left, size.x - right), 0)
}
// Coin bas gauche de la pile, et côté d'une case, en points.
function well(side: number, left: number, right: number): vec3 {
  const g = gutter(left, right)
  const c = min(clamp(g * 0.1, 13, 28), size.y * 0.044)
  const gap = max((g - c * 8) * 0.5, 12)
  return vec3(side < 0.5 ? left - gap - c * 8 : right + gap, size.y * 0.075, c)
}
function cellAt(x: number, y: number): number {
  const isIn = x >= 0 && x < 8 && y >= 0 && y < 12
  return isIn ? CELLS.at(floor(y) * 8 + floor(x)) : -1
}
// Distance au bord de la pièce, en cases (négative dedans) ; les carrés voisins se soudent.
function edge(code: number, x: number, y: number): number {
  const m = mod(code, 16)
  const fx = fract(x) - 0.5
  const fy = fract(y) - 0.5
  const sx = fx > 0 ? mod(m, 2) : mod(floor(m / 2), 2)
  const sy = fy > 0 ? mod(floor(m / 4), 2) : mod(floor(m / 8), 2)
  const ax = sx > 0.5 ? -0.5 : abs(fx) - 0.455
  const ay = sy > 0.5 ? -0.5 : abs(fy) - 0.455
  const qx = max(ax + 0.17, 0)
  const qy = max(ay + 0.17, 0)
  return min(max(ax, ay) + 0.17, 0) + length(vec2(qx, qy)) - 0.17
}
function lit(f: number): number {
  return f < 0.5 ? v.lire : f < 1.5 ? v.ecrire : f < 2.5 ? v.agents : f < 3.5 ? v.outils : 0
}
// Un motif par famille, comme des encres de sérigraphie.
function motif(f: number, x: number, y: number): number {
  const a = fract(x) - 0.5
  const b = fract(y) - 0.5
  const hatch = smoothstep(0.3, 0.2, abs(fract((x + y) * 2) - 0.5))
  const dots = smoothstep(0.22, 0.16, length(vec2(fract(x * 2) - 0.5, fract(y * 2) - 0.5)))
  const lines = smoothstep(0.3, 0.22, abs(fract(y * 2.5) - 0.5))
  const eye = smoothstep(0.04, 0, abs(max(abs(a), abs(b)) - 0.2))
  return f < 0.5 ? hatch : f < 1.5 ? 0 : f < 2.5 ? dots : f < 3.5 ? lines : eye
}

// Case 0 : horloge + 1 (zéro veut dire « à remettre »), lueur du travail, âge de la vague, dernier compte.
const state: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, p => {
  const s = state.at(vec2(0, 0))
  const o = state.at(vec2(1, 0))
  const isBlank = first || s.x < 0.5
  if (p.cell.x > 0.5) {
    const isKnown = composer.z > composer.x + 0.05
    const left = composer.x * size.x
    const right = composer.z * size.x
    const ease = 1 - exp(-dt * 5)
    // Sans zone de message connue, on ne devine pas : les piles attendent.
    const isFresh = isBlank || o.z < 0.02
    const l = isKnown ? (isFresh ? left : mix(o.x, left, ease)) : o.x
    const r = isKnown ? (isFresh ? right : mix(o.y, right, ease)) : o.y
    const room = isKnown ? smoothstep(118, 150, gutter(left, right)) : 0
    const seen = isBlank ? 0 : mix(o.z, room, 1 - exp(-dt * 3))
    return vec4(l, r, seen, 0)
  }
  let rush = 0
  for (const q of pointers) {
    if (q.down > 0.5 && q.gone <= 0 && q.over < 0.5) {
      rush = 1
    }
  }
  const calm = isBlank ? v.work : mix(s.y, v.work, 1 - exp(-dt * 1.4))
  const speed = 0.6 + 1 * calm + 4 * rush
  const isNew = abs(v.done - s.w) > 0.02 && !isBlank && frame > 60
  const clock = isBlank ? v.seed : mod(s.x - 1 + dt * speed * (1 - still), LOOP)
  return vec4(clock + 1, calm, isBlank ? 99 : isNew ? 0 : min(s.z + dt, 99), v.done)
})

const wall = picture(p => {
  const ground = scene.sample(vec2(0.012, 0.5))
  const day = smoothstep(0.3, 0.6, dot(vec3(ground.x, ground.y, ground.z), vec3(0.333)))
  const s = state.at(vec2(0, 0))
  const work = s.y
  const side = p.point.x < size.x * 0.5 ? 0 : 1
  const o = state.at(vec2(1, 0))
  const seen = o.z
  const w = well(side, o.x, o.y)
  const c = w.z
  const t = mod(max(s.x - 1, 0) + side * 41, LOOP)
  // La pile de gauche est le miroir de celle de droite.
  const gx0 = (p.point.x - w.x) / c
  const gx = side < 0.5 ? 8 - gx0 : gx0
  const gy = (p.point.y - w.y) / c

  const grain = h21(vec2(floor(vec2(p.point * 0.9)))) - 0.5
  const night0 = vec3(mix(vec3(0.026, 0.06, 0.05), vec3(0.018, 0.036, 0.034), p.uv.y))
  const paper0 = vec3(vec3(0.965, 0.945, 0.89) + grain * 0.014)
  const halo = exp(-length(vec2((gx - 4) / 9, (gy - 3) / 11)) * 2) * seen
  let night = vec3(night0 + vec3(0.1, 0.13, 0.1) * halo * (0.35 + 0.35 * work))
  let paper = vec3(paper0)

  // Papier pointé, une étagère
  const inside = smoothstep(-1.4, 0, gx) * smoothstep(9.4, 8, gx) * smoothstep(-0.2, 0.2, gy) * smoothstep(20, 10, gy) * seen
  const dot0 = smoothstep(1.3, 0.5, length(vec2(fract(gx + 0.5) - 0.5, fract(gy + 0.5) - 0.5)) * c) * inside
  night = vec3(mix(night, vec3(0.6, 0.75, 0.66), dot0 * 0.2))
  paper = vec3(mix(paper, vec3(0.094, 0.243, 0.196), dot0 * 0.24))
  const shelf = smoothstep(1.4, 0.5, abs(gy + 0.1) * c) * smoothstep(5, 3.6, abs(gx - 4)) * seen
  night = vec3(mix(night, vec3(0.93, 0.9, 0.83), shelf * 0.5))
  paper = vec3(mix(paper, vec3(0.094, 0.243, 0.196), shelf * 0.75))

  let hit = -1
  let hx = 0
  let hy = 0
  let hd = 1
  let fresh = 0
  let alpha = 1
  let shade = 0

  // La pile posée. Finie, ses étages s'ouvrent comme des tiroirs.
  const c0 = t - FULL
  const isNear = gx > -4 && gx < 12 && seen > 0.01
  const row = floor(gy)
  const u = clamp((c0 - 3.4 - (11 - row) * 0.26) / 3, 0, 1)
  const away = (mod(row, 2) < 0.5 ? 1 : -1) * u * u * 2
  const code = isNear ? cellAt(gx - away, gy) : -1
  if (code >= 0) {
    const k = floor(code / 16)
    const age = t - k * GAP - FALL
    if (age >= 0) {
      hit = k
      hx = gx - away
      hy = gy
      hd = edge(code, hx, hy)
      fresh = exp(-age * 2.2)
      alpha = 1 - u
    }
  }
  // L'ombre portée du papier
  const flip = side < 0.5 ? -1 : 1
  const below = isNear ? cellAt(gx - away - 0.14 * flip, gy + 0.16) : -1
  if (below >= 0) {
    const kb = floor(below / 16)
    if (t - kb * GAP - FALL >= 0) {
      shade = smoothstep(0.04, -0.12, edge(below, gx - away - 0.14 * flip, gy + 0.16)) * (1 - u)
    }
  }
  // Les pièces en vol : elles glissent, pivotent, puis descendent cran par cran.
  const high = (size.y - w.y) / c + 3
  for (const i of range(3)) {
    const k = floor(t / GAP) - i
    const q = (t - k * GAP) / FALL
    if (isNear && k >= 0 && k < 20 && q < 1) {
      const b = PIECES.at(k)
      const raw = high * (1 - q)
      const off = floor(raw) + smoothstep(0, 0.75, fract(raw))
      const drift = b.z * (1 - smoothstep(0.16, 0.42, q))
      const turns = mod(b.w, 4)
      const turn0 = turns > 2.5 ? -1 : turns
      const a = turn0 * 1.5707963 * (1 - smoothstep(0.1, 0.4, q))
      const lx = gx - drift - b.x
      const ly = gy - off - b.y
      if (abs(lx) < 4 && abs(ly) < 4) {
        const x = cos(a) * lx + sin(a) * ly + b.x
        const y = cos(a) * ly - sin(a) * lx + b.y
        const cd = cellAt(x, y)
        if (cd >= 0 && floor(cd / 16) == k) {
          hit = k
          hx = x
          hy = y
          hd = edge(cd, x, y)
          fresh = 0.35
          alpha = 1
        }
      }
    }
  }

  // Le pointeur est une lampe
  let lamp = 0
  for (const q of pointers) {
    lamp = max(lamp, exp(-length(vec2(q.at - p.point)) / 70) * (1 - min(q.gone, 1)))
  }
  night = vec3(night + vec3(0.16, 0.14, 0.09) * lamp * 0.5)

  paper = vec3(mix(paper, vec3(0.094, 0.243, 0.196), shade * 0.2 * seen))
  if (hit >= 0) {
    const fam = floor(PIECES.at(hit).w / 4)
    const on = lit(fam)
    // Deux vagues de lumière : pile finie, réponse finie.
    const e1 = (gy - c0 * 5) / 2
    const e2 = (gy - s.z * 9) / 2
    const wave = min(exp(-e1 * e1) * (c0 > 0 ? 1 : 0) + exp(-e2 * e2) * (s.z < 2.5 ? 1 : 0), 1)
    const cover = smoothstep(0.5, -0.5, hd * c / max(px, 0.5)) * alpha * seen
    const rim = smoothstep(-0.14, -0.03, hd)
    const core = smoothstep(0, -0.42, hd)
    const m = motif(fam, hx, hy)
    const tone = vec3(NIGHT.at(fam))
    const breath = 0.04 * sin(time * 0.7 + hit * 1.9)
    const power = clamp(0.3 + breath + 0.1 * m + 0.22 * core * (0.3 + on) + 0.3 * fresh + 0.33 * on + 0.35 * wave + 0.3 * lamp + 0.06 * work, 0, 1.05)
    const glass = vec3(tone * (power + rim * (0.34 + 0.2 * on)) + vec3(0.5) * wave * 0.22)
    night = vec3(mix(night, glass, cover * 0.94))
    const ink = vec3(DAY.at(fam))
    const bright = clamp(0.16 * fresh + 0.2 * on + 0.35 * wave, 0, 0.5)
    const sheet = vec3(mix(mix(ink, vec3(0.99, 0.97, 0.92), 0.12 + 0.3 * m * (1 - 0.5 * on) + bright * 0.5), ink * 0.72, rim * 0.5) + grain * 0.03)
    paper = vec3(mix(paper, sheet, cover * (0.86 + 0.12 * on)))
  }

  // Les mots d'abord : tout s'efface sous la colonne de lecture.
  const column = smoothstep(o.x - 10, o.x + 110, p.point.x) * smoothstep(o.y + 10, o.y - 110, p.point.x)
  const keep = 1 - 0.92 * column
  // Entrée en douceur, par-dessus le fond uni.
  const enter = smoothstep(0.1, 0.8, time)
  return vec4(vec3(vec3(mix(mix(night0, night, keep), mix(paper0, paper, keep), day)) * enter), enter)
})

export default shader({ fps: 30, passes: [state, wall] })
