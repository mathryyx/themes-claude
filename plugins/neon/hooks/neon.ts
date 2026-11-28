// Néon : une route de nuit. Grille en perspective qui file vers l'horizon, soleil rayé posé derrière des crêtes.
// Le jour, la même route en pastel. Tout s'efface sous la colonne de lecture.
import {
  abs, buffer, clamp, composer, dot, dt, exp, first, floor, fract, frame, fwidth, length, max, min, mix, mod,
  picture, pointers, px, scene, shader, sin, size, smoothstep, sqrt, still, table, time, values, vec2, vec3, vec4, range,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// Une bascule 0/1 par famille d'outil : chaque appel la retourne et lance une traînée.
const v = values({ work: [0, 1], lire: [0, 1], ecrire: [0, 1], agents: [0, 1], outils: [0, 1], done: [0, 1], seed: [0, 100] })

const LOOP = 100
// L'horizon, en part de la hauteur depuis le bas.
const HORIZON = 0.36
// Durée d'une traînée, en secondes.
const LIFE = 1.8

// Lire, écrire, agents, le reste : cyan, rose, lilas, ambre.
const NIGHT = table([[0.25, 0.88, 1], [1, 0.33, 0.68], [0.72, 0.56, 1], [1, 0.72, 0.3]])
const DAY = table([[0.04, 0.5, 0.66], [0.8, 0.14, 0.47], [0.45, 0.28, 0.82], [0.78, 0.45, 0.08]])
// Des crêtes inventées, de 0 à 1.
const RIDGE = table([0.2, 0.55, 0.3, 0.8, 0.45, 0.25, 0.65, 1, 0.5, 0.35, 0.6, 0.15, 0.4, 0.75, 0.3, 0.55, 0.9, 0.45, 0.2, 0.5, 0.7, 0.35, 0.6, 0.1])

function h21(a: vec2): number {
  let p = vec3(fract(vec3(vec3(a.x, a.y, a.x) * 0.1031)))
  p = vec3(p + dot(p, vec3(p.y, p.z, p.x) + 33.33))
  return fract((p.x + p.y) * p.z)
}
// Hauteur (0 à 1) et pente d'une crête, en sommets.
function ridge(x: number, w: number, shift: number): vec2 {
  const u = x / w + shift
  const i = floor(u)
  const a = RIDGE.at(mod(i, 24))
  const b = RIDGE.at(mod(i + 1, 24))
  return vec2(mix(a, b, u - i), b - a)
}
// Le soleil (centre x, rayon) dans la marge de droite ; la grille fuit vers lui.
function sun(right: number): vec2 {
  const g = size.x - right
  const r = clamp(g * 0.36, 64, min(size.y * 0.2, 190))
  return vec2(right + max(g * 0.5, r + 24), r)
}
function flag(f: number): number {
  return f < 0.5 ? v.lire : f < 1.5 ? v.ecrire : f < 2.5 ? v.agents : v.outils
}

// Case 0 : horloge + 1 (zéro veut dire « à remettre »), travail lissé, âge du pouls du soleil, bascule vue.
// Case 1 : bords gauche et droit de la colonne de lecture (lissés, en points), présence de la colonne, marque.
// Cases 2 à 5 : une traînée par famille : âge, couloir, bascule vue, marque.
const state: Buffer = buffer({ size: [6, 1], float: 32, filter: 'nearest' }, p => {
  const s = state.at(vec2(0, 0))
  const o = state.at(vec2(1, 0))
  const isBlank = first || s.x < 0.5
  const cell = p.cell.x
  if (cell > 1.5) {
    const k = cell - 2
    const t = state.at(vec2(cell, 0))
    const side = flag(k) > 0.5 ? 1 : 0
    const isFresh = isBlank || t.w < 0.5
    const isNew = !isFresh && frame > 30 && abs(side - t.z) > 0.5
    // Le couloir part de la marge de droite et file droit vers le soleil.
    const yh = size.y * HORIZON
    const vx = sun(o.y).x
    const h = h21(vec2(time * 61.7 + k * 13.1, k * 7.3 + mod(frame, 997) * 0.37))
    const xb = o.y + 60 + max(size.x - o.y - 100, 0) * h
    const lane = floor((3 * (xb - vx)) / max(yh, 1) + 0.5)
    const age = isFresh ? 99 : isNew ? 0 : min(t.x + dt, 99)
    return vec4(age, isNew ? lane : t.y, isFresh || isNew ? side : t.z, 1)
  }
  if (cell > 0.5) {
    const isKnown = composer.z > composer.x + 0.05
    const left = composer.x * size.x
    const right = composer.z * size.x
    const ease = 1 - exp(-dt * 5)
    const isFresh = isBlank || o.w < 0.5
    // Sans zone de message connue, on ne devine pas : on garde la dernière, ou rien.
    const isSnap = isFresh || o.z < 0.02
    const l = isKnown ? (isSnap ? left : mix(o.x, left, ease)) : isFresh ? size.x * 0.5 : o.x
    const r = isKnown ? (isSnap ? right : mix(o.y, right, ease)) : isFresh ? size.x * 0.5 : o.y
    const seen = isFresh ? 0 : isKnown ? mix(o.z, 1, 1 - exp(-dt * 3)) : o.z
    return vec4(l, r, seen, 1)
  }
  const calm = isBlank ? v.work : mix(s.y, v.work, 1 - exp(-dt * 1.2))
  // Une ligne passe sous un point 0,35 fois par seconde au repos, 1,2 fois en plein travail : jamais un clignotement.
  const speed = 0.35 + 0.85 * calm
  const clock = isBlank ? v.seed : mod(s.x - 1 + dt * speed * (1 - still), LOOP)
  const side = v.done > 0.5 ? 1 : 0
  const isNew = !isBlank && frame > 30 && abs(side - s.w) > 0.5
  return vec4(clock + 1, calm, isBlank ? 99 : isNew ? 0 : min(s.z + dt, 99), side)
})

const road = picture(p => {
  const ground = scene.sample(vec2(0.012, 0.5))
  const day = smoothstep(0.3, 0.6, dot(vec3(ground.x, ground.y, ground.z), vec3(0.333)))
  const s = state.at(vec2(0, 0))
  const o = state.at(vec2(1, 0))
  const clock = max(s.x - 1, 0)
  const work = s.y
  const seen = o.z
  const x = p.point.x
  const y = p.point.y
  const yh = size.y * HORIZON
  const up = clamp((y - yh) / max(size.y - yh, 1), 0, 1)
  const night0 = vec3(0.055, 0.043, 0.118)
  const paper0 = vec3(0.937, 0.906, 0.973)

  // Ciel : violet en haut, magenta, puis orange au ras de l'horizon. Le travail le réchauffe.
  let night = vec3(mix(vec3(0.3, 0.06, 0.32), vec3(0.11, 0.04, 0.24), smoothstep(0, 0.42, up)))
  night = vec3(mix(night, vec3(0.03, 0.022, 0.085), smoothstep(0.38, 1, up)))
  const band = exp(-up * 10)
  night = vec3(night + vec3(mix(vec3(0.75, 0.2, 0.4), vec3(1, 0.46, 0.22), 0.3 + 0.45 * work)) * band * (0.5 + 0.22 * work))
  let paper = vec3(mix(vec3(1, 0.86, 0.8), vec3(0.93, 0.85, 0.96), smoothstep(0, 0.5, up)))
  paper = vec3(mix(paper, vec3(0.88, 0.84, 0.97), smoothstep(0.5, 1, up)))
  paper = vec3(paper + vec3(0.06, 0.02, -0.04) * band * (0.6 + 0.4 * work))

  // Étoiles, rares et lentes
  const sp = vec2(p.point / 3.5)
  const id = vec2(floor(sp))
  const rn = h21(id)
  if (rn > 0.9945) {
    const off = vec2(0.25 + 0.5 * vec2(h21(vec2(id + 3.1)), h21(vec2(id + 7.7))))
    const d0 = length(vec2(fract(sp) - off))
    const tw = 0.72 + 0.28 * sin(time * (0.35 + rn * 0.4) + rn * 900)
    night = vec3(night + vec3(0.92, 0.86, 1) * smoothstep(0.3, 0, d0) * tw * smoothstep(0.18, 0.55, up) * min((rn - 0.9945) * 250, 1))
  }

  // Le soleil, dans la marge de droite, bas sur l'horizon.
  const sn = sun(o.y)
  const cx = sn.x
  const r = sn.y
  const vx = cx
  const cy = yh + r * 0.3
  const ds = length(vec2(x - cx, y - cy))
  const pa = (s.z - 0.75) / 0.5
  const pulse = exp(-pa * pa)
  const sy = (y - cy) / r
  const gapw = clamp((0.55 - sy) * 0.3, 0, 0.36)
  const bandc = fract((sy + clock * 0.02) * 7)
  const aa = (7 * px) / r
  const gap = smoothstep(gapw + aa, gapw - aa, abs(bandc - 0.5)) * smoothstep(0, 0.02, gapw)
  const disc = smoothstep(r + px, r - px, ds) * (1 - gap)
  const halo = exp(-max(ds - r, 0) / (r * 0.6)) * (0.32 + 0.1 * work + 0.4 * pulse)
  night = vec3(night + vec3(1, 0.3, 0.5) * halo * 0.5)
  paper = vec3(mix(paper, vec3(1, 0.97, 0.93), halo * 0.55))
  const sunN = vec3(mix(vec3(1, 0.24, 0.55), vec3(1, 0.86, 0.42), smoothstep(-0.85, 0.85, sy)))
  const sunP = vec3(mix(vec3(1, 0.62, 0.75), vec3(1, 0.95, 0.7), smoothstep(-0.85, 0.85, sy)))
  night = vec3(mix(night, vec3(sunN * (1 + 0.2 * pulse)), disc))
  paper = vec3(mix(paper, vec3(min(vec3(sunP * (1 + 0.05 * pulse)), vec3(1))), disc))

  // Crêtes lointaines : silhouettes au bord lumineux, quelques courbes de niveau.
  const wf = size.y * 0.05
  const hfH = size.y * 0.075
  const rf = ridge(x, wf, 3.7)
  const hf = yh + (0.2 + 0.8 * rf.x) * hfH
  const kf = (rf.y * 0.8 * hfH) / wf
  const df = (y - hf) / sqrt(1 + kf * kf)
  const isAbove = y > yh - 1
  const inF = smoothstep(px, -px, df) * (isAbove ? 1 : 0)
  const rimF = (smoothstep(1.6, 0.2, abs(df)) + exp(-abs(df) / 5) * 0.35) * (isAbove ? 1 : 0)
  const lines = smoothstep(0.9, 0.2, abs(fract((hf - y) / 11) - 0.5) * 11) * smoothstep(yh, hf, y) * 0.5
  night = vec3(mix(night, vec3(mix(vec3(0.07, 0.03, 0.15), vec3(0.17, 0.06, 0.27), smoothstep(yh, hf, y)) + vec3(0.5, 0.12, 0.45) * lines * 0.3), inF))
  night = vec3(night + vec3(1, 0.37, 0.75) * rimF * 0.8)
  paper = vec3(mix(paper, vec3(mix(vec3(0.76, 0.69, 0.92), vec3(0.83, 0.76, 0.95), smoothstep(yh, hf, y)) + vec3(0.06) * lines), inF))
  paper = vec3(mix(paper, vec3(1, 1, 1), rimF * 0.7))

  // Crêtes proches, plus sombres, au bord cyan.
  const wn = size.y * 0.085
  const hnH = size.y * 0.04
  const rq = ridge(x + 300, wn, 1.3)
  const hn = yh + rq.x * hnH
  const kn = (rq.y * hnH) / wn
  const dn = (y - hn) / sqrt(1 + kn * kn)
  const inN = smoothstep(px, -px, dn) * (isAbove ? 1 : 0)
  const rimN = (smoothstep(1.4, 0.2, abs(dn)) + exp(-abs(dn) / 4) * 0.3) * (isAbove ? 1 : 0) * smoothstep(0, 3, hn - yh)
  night = vec3(mix(night, vec3(0.045, 0.028, 0.11), inN))
  night = vec3(night + vec3(0.3, 0.85, 1) * rimN * 0.3)
  paper = vec3(mix(paper, vec3(0.71, 0.63, 0.89), inN))
  paper = vec3(mix(paper, vec3(0.95, 0.55, 0.76), rimN * 0.6))

  // Le pointeur courbe et allume la grille ; un clic sur le fond lance un anneau.
  let bx = x
  let by = y
  let lamp = 0
  let ring = 0
  for (const q of pointers) {
    const live = 1 - min(q.gone, 1)
    const rx = x - q.at.x
    const ry = y - q.at.y
    const dd = length(vec2(rx, ry))
    const pull = exp((-dd * dd) / 9000) * live * 0.12
    bx -= rx * pull
    by -= ry * pull
    lamp = max(lamp, exp(-dd / 120) * live)
    if (q.down > 0.5 && q.over < 0.5 && q.age < 0.9) {
      const a = q.age / 0.9
      const rad = 20 + 620 * (1 - (1 - a) * (1 - a))
      const de = abs(length(vec2(rx, ry * 2.6)) - rad)
      ring = max(ring, smoothstep(2.4, 0.4, de) * (1 - a) * (1 - a))
    }
  }

  // Le sol : X = 3 (x - fuite) / profondeur, Z = 6 hauteur / profondeur. Les lignes en Z défilent vers toi.
  const depth = max(yh - min(by, yh - 0.5), 0.5)
  const gx = (3 * (bx - vx)) / depth
  const gz = (6 * yh) / depth
  const fx = fwidth(gx)
  const fz = fwidth(gz)
  const lx = abs(fract(gx + 0.5) - 0.5)
  const lz = abs(fract(gz + clock + 0.5) - 0.5)
  const wx = 0.016
  const wz = 0.03
  const cX = clamp((wx + fx * 0.5 - lx) / max(fx, 0.0001), 0, 1) * (1 - smoothstep(0.06, 0.3, fx))
  const cZ = clamp((wz + fz * 0.5 - lz) / max(fz, 0.0001), 0, 1) * (1 - smoothstep(0.08, 0.4, fz))
  const glowX = exp(-lx / (wx * 6 + fx)) * (1 - smoothstep(0.05, 0.25, fx))
  const glowZ = exp(-lz / (wz * 4 + fz)) * (1 - smoothstep(0.06, 0.3, fz))
  const near = yh - y
  const fog = smoothstep(0, yh * 0.6, near)
  const heat = exp(-near / (yh * 0.1))
  const grid = (max(cX, cZ) * 0.8 + (glowX + glowZ) * 0.18) * (0.3 + 0.7 * fog) * (0.75 + 0.15 * work + 0.9 * lamp)
  const refl = exp(-abs(x - cx) / (r * 0.7)) * exp(-near / (yh * 0.22))
  let floorN = vec3(mix(vec3(0.025, 0.018, 0.075), vec3(0.15, 0.04, 0.24), exp(-near / (yh * 0.35))))
  floorN = vec3(floorN + vec3(mix(vec3(0.75, 0.2, 0.45), vec3(1, 0.45, 0.22), 0.3 + 0.45 * work)) * heat * (0.35 + 0.2 * work))
  floorN = vec3(floorN + vec3(1, 0.35, 0.45) * refl * (0.14 + 0.1 * pulse))
  floorN = vec3(floorN + vec3(1, 0.3, 0.72) * grid)
  let floorP = vec3(mix(vec3(0.95, 0.92, 0.98), vec3(0.99, 0.88, 0.92), exp(-near / (yh * 0.3))))
  floorP = vec3(mix(floorP, vec3(1, 0.96, 0.92), refl * 0.35))
  floorP = vec3(mix(floorP, vec3(0.78, 0.5, 0.82), clamp(grid * 0.75, 0, 1)))

  // Une traînée par appel d'outil, couleur de sa famille, qui file vers l'horizon.
  for (const i of range(4)) {
    const t = state.at(vec2(2 + i, 0))
    if (t.x < LIFE) {
      const head = 5 * exp(t.x * 1.9)
      const lat = (abs(gx - t.y) * depth) / 3
      // La queue se mesure en profondeur d'écran : longue près de toi, courte vers l'horizon.
      const dh = (6 * yh) / head
      const u = clamp(1 - (depth - dh) / (0.22 * yh + 0.7 * dh), 0, 1)
      const body = u * u * smoothstep(dh * 0.97, dh, depth)
      const fade = smoothstep(LIFE, LIFE * 0.55, t.x)
      const amount = body * fade * (0.45 + 0.55 * fog)
      const core = smoothstep(2.4, 0.6, lat) * amount
      const aura = exp(-lat / 7) * amount
      const tint = vec3(NIGHT.at(i))
      floorN = vec3(mix(floorN, vec3(mix(tint, vec3(1), u * u * u * 0.35)), clamp(core, 0, 1)) + tint * aura * 0.55)
      floorP = vec3(mix(floorP, vec3(DAY.at(i)), clamp(core * 0.9 + aura * 0.25, 0, 1)))
    }
  }

  const onFloor = smoothstep(yh + px, yh - px, y)
  night = vec3(mix(night, floorN, onFloor))
  paper = vec3(mix(paper, floorP, onFloor))
  // Le trait d'horizon
  const hline = exp(-abs(y - yh) / 1.3) * 0.5 + exp(-abs(y - yh) / 8) * 0.18
  night = vec3(night + vec3(mix(vec3(1, 0.4, 0.6), vec3(1, 0.6, 0.35), work)) * hline)
  paper = vec3(mix(paper, vec3(1, 0.78, 0.72), hline * 0.8))
  // L'anneau du clic
  night = vec3(night + vec3(0.45, 0.9, 1) * ring * 0.65)
  paper = vec3(mix(paper, vec3(0.45, 0.3, 0.78), ring * 0.55))
  // Trames très légères, immobiles
  const scan = 1 - 0.035 * (0.5 + 0.5 * sin(y * 2.0944))
  night = vec3(night * scan)

  // Les mots d'abord : tout s'efface sous la colonne de lecture.
  const column = smoothstep(o.x - 40, o.x + 170, x) * smoothstep(o.y + 40, o.y - 170, x) * seen
  const keep = 1 - 0.88 * column
  // Entrée en douceur, par-dessus le fond uni.
  const enter = smoothstep(0.1, 0.8, time)
  return vec4(vec3(vec3(mix(mix(night0, night, keep), mix(paper0, paper, keep), day)) * enter), enter)
})

export default shader({ fps: 30, passes: [state, road] })
