// Le lagon vu d'en haut : sable clair, patates de corail, la lumière qui danse au fond,
// et un petit banc de poissons dans chaque marge. La nuit, clair de lune et plancton.
import {
  abs, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, frame, length, max, min, mix, mod,
  normalize, picture, pointers, px, range, scene, shader, sin, size, smoothstep, sqrt, still, time, values,
  vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const v = values({ work: [0, 1], tools: [0, 7], done: [0, 7], seed: [0, 120] })

const TAU = 6.2831853
// Tout ce qui bouge revient au même point en LOOP secondes : l'horloge peut boucler sans saut.
const LOOP = 120
const WAVE = 3.6

// ---- Bruit ----
function h21(a: vec2): number {
  let p = vec3(fract(vec3(vec3(a.x, a.y, a.x) * 0.1031)))
  p = vec3(p + dot(p, vec3(p.y, p.z, p.x) + 33.33))
  return fract((p.x + p.y) * p.z)
}
function h22(a: vec2): vec2 {
  let p = vec3(fract(vec3(vec3(a.x, a.y, a.x) * vec3(0.1031, 0.103, 0.0973))))
  p = vec3(p + dot(p, vec3(p.y, p.z, p.x) + 33.33))
  return vec2(fract(vec2((vec2(p.x, p.x) + vec2(p.y, p.z)) * vec2(p.z, p.y))))
}
function vn(q: vec2): number {
  const i = vec2(floor(q))
  let f = vec2(fract(q))
  f = vec2(f * f * (3 - 2 * f))
  const a = mix(h21(i), h21(vec2(i + vec2(1, 0))), f.x)
  const b = mix(h21(vec2(i + vec2(0, 1))), h21(vec2(i + vec2(1, 1))), f.x)
  return mix(a, b, f.y)
}
function fbm(q: vec2): number {
  let p = vec2(q)
  let a = 0.5
  let s = 0
  for (const _ of range(4)) {
    s += a * vn(p)
    p = vec2(vec2(p.x * 1.6 - p.y * 1.2, p.x * 1.2 + p.y * 1.6) + 7.3)
    a *= 0.5
  }
  return s / 0.9375
}
// Distance entre les deux points les plus proches d'un pavage qui ondule : petite sur les lignes de lumière.
function net(q: vec2, T: number): number {
  const i = vec2(floor(q))
  const f = vec2(fract(q))
  let f1 = 9
  let f2 = 9
  for (const x of range(3)) {
    for (const y of range(3)) {
      const g = vec2(x - 1, y - 1)
      const h = h22(vec2(i + g))
      // Des tours entiers par boucle : le motif revient sur lui-même.
      const k = vec2(floor(h * 5) + 13)
      const o = vec2(0.5 + 0.36 * sin(vec2(k * T + h * TAU)))
      const d = length(vec2(g + o - f))
      f2 = min(f2, max(f1, d))
      f1 = min(f1, d)
    }
  }
  return f2 - f1
}

// ---- La colonne de lecture ----
// La marge la plus étroite est la vraie : l'autre peut cacher la barre latérale ou un panneau.
function gutter(left: number, right: number): number {
  return max(min(left, size.x - right), 0)
}
function fishLen(g: number, j: number): number {
  return clamp(g * 0.13, 22, 40) * (0.84 + 0.07 * j)
}
// Le centre du banc d'une marge (xy) et sa direction (zw).
function school(side: number, left: number, right: number, T: number): vec4 {
  const g = gutter(left, right)
  const pad = clamp(g * 0.16, 26, 60)
  const inner = side < 0.5 ? left - pad : right + pad
  const outer = side < 0.5 ? left - g + pad : right + g - pad
  const cx = (inner + outer) * 0.5
  const hw = abs(inner - outer) * 0.5
  const ph = side * 2.3
  const c = vec2(cx + hw * 0.55 * sin(T * 3 + ph), size.y * (0.52 + 0.26 * sin(T * 2 + ph * 1.7)))
  const d = vec2(hw * 0.55 * 3 * cos(T * 3 + ph), size.y * 0.26 * 2 * cos(T * 2 + ph * 1.7))
  return vec4(c, normalize(vec2(d + vec2(0.001, 0))))
}
// Place de chaque poisson dans le banc, en longueurs de poisson : devant, derrière, sur les côtés.
function slot(j: number): vec2 {
  return j < 0.5 ? vec2(0, 0) : j < 1.5 ? vec2(-1.1, 0.75) : j < 2.5 ? vec2(-1.2, -0.8) : j < 3.5 ? vec2(-2.3, 0.2) : vec2(-2.1, -1.55)
}

// Case 0 : horloge + 1 (zéro veut dire « à remettre »), travail lissé, âge de la vague, dernier compte.
// Case 1 : bords de la colonne (lissés, en points), marges visibles.
// Case 2 : deux colonnes de bulles (âge, graine). Case 3 : dernier compte d'outils, dernière colonne.
// Cases 4 à 13 : les poissons, position et vitesse en points.
const state: Buffer = buffer({ size: [14, 1], float: 32, filter: 'nearest' }, p => {
  const s = state.at(vec2(0, 0))
  const o = state.at(vec2(1, 0))
  const isBlank = first || s.x < 0.5
  const h = min(dt, 0.05)
  if (p.cell.x > 3.5) {
    const i = p.cell.x - 4
    const side = i > 4.5 ? 1 : 0
    const j = i - side * 5
    const f = state.at(vec2(p.cell.x, 0))
    const T = (max(s.x - 1, 0) * TAU) / LOOP
    const c = school(side, o.x, o.y, T)
    const fwd = vec2(c.z, c.w)
    const lat = vec2(-c.w, c.z)
    const L = fishLen(gutter(o.x, o.y), j)
    const sl = slot(j)
    const wob = vec2(vec2(sin(T * 7 + j * 2.1), cos(T * 6 + j * 2.9)) * 0.28)
    const target = vec2(vec2(c.x, c.y) + (fwd * (sl.x + wob.x) + lat * (sl.y + wob.y)) * L * 1.15)
    let pos = vec2(f.x, f.y)
    let vel = vec2(f.z, f.w)
    // Pas encore vus, ou rien de connu : ils attendent à leur place.
    if (isBlank || o.z < 0.02) {
      return vec4(target, fwd * 14)
    }
    let acc = vec2(vec2(target - pos) * 2.2 - vel * 2.3)
    for (const q of pointers) {
      if (q.gone <= 0) {
        const d = vec2(pos - q.at)
        const r = length(d)
        const push = 1 - r / (160 + 60 * q.down)
        if (push > 0) {
          acc = vec2(acc + (d / max(r, 1)) * push * push * (2400 + 1600 * q.down))
        }
      }
    }
    for (const k of range(5)) {
      if (abs(k - j) > 0.5) {
        const n = state.at(vec2(4 + side * 5 + k, 0))
        const d = vec2(pos - vec2(n.x, n.y))
        const r = length(d)
        if (r < L * 1.1) {
          acc = vec2(acc + (d / max(r, 0.5)) * (L * 1.1 - r) * 9)
        }
      }
    }
    vel = vec2(vel + acc * h)
    const sp = length(vel)
    vel = vec2(sp > 300 ? (vel * 300) / sp : vel)
    pos = vec2(pos + vel * h * (1 - still))
    pos = vec2(clamp(pos, vec2(-40, -40), vec2(size + 40)))
    return vec4(pos, vel)
  }
  if (p.cell.x > 1.5) {
    const b = state.at(vec2(2, 0))
    const c = state.at(vec2(3, 0))
    const latest = c.y > 0.5 ? b.z : b.x
    const isNew = abs(v.tools - c.x) > 0.02 && !isBlank && frame > 30 && latest > 0.4
    const pick = isNew ? 1 - c.y : c.y
    if (p.cell.x > 2.5) {
      return vec4(v.tools, isBlank ? 0 : pick, 0, 0)
    }
    const seed = v.tools * 13 + mod(frame, 97)
    const a0 = isBlank ? 99 : isNew && pick < 0.5 ? 0 : min(b.x + dt, 99)
    const a1 = isBlank ? 99 : isNew && pick > 0.5 ? 0 : min(b.z + dt, 99)
    return vec4(a0, isNew && pick < 0.5 ? seed : b.y, a1, isNew && pick > 0.5 ? seed : b.w)
  }
  if (p.cell.x > 0.5) {
    const isKnown = composer.z > composer.x + 0.05
    const left = composer.x * size.x
    const right = composer.z * size.x
    const ease = 1 - exp(-dt * 5)
    // Sans zone de message connue, on ne devine pas : les poissons attendent.
    const isFresh = isBlank || o.z < 0.02
    // Sans zone de message connue : une colonne au centre, pour que le texte reste lisible.
    const l = isKnown ? (isFresh ? left : mix(o.x, left, ease)) : isFresh ? size.x * 0.5 - 390 : o.x
    const r = isKnown ? (isFresh ? right : mix(o.y, right, ease)) : isFresh ? size.x * 0.5 + 390 : o.y
    const room = isKnown ? smoothstep(110, 150, gutter(left, right)) : 0
    const seen = isBlank ? 0 : mix(o.z, room, 1 - exp(-dt * 3))
    return vec4(l, r, seen, 0)
  }
  const calm = isBlank ? v.work : mix(s.y, v.work, 1 - exp(-dt * 1.2))
  const speed = 1 + 0.6 * calm
  const clock = isBlank ? v.seed : mod(s.x - 1 + dt * speed * (1 - still), LOOP)
  const isNew = abs(v.done - s.w) > 0.02 && !isBlank && frame > 60
  return vec4(clock + 1, calm, isBlank ? 99 : isNew ? 0 : min(s.z + dt, 99), v.done)
})

// Le fond, tiré une fois : profondeur + 1 (zéro : pas encore prêt), corail, grain du corail, ondulation du sable.
const ground = buffer({ scale: 0.5, float: 16, once: true }, p => {
  const q = vec2(p.uv * size)
  const deep = smoothstep(0.4, 0.8, fbm(vec2(q / 560 + vec2(3.7, 1.9))))
  const reef = smoothstep(0.64, 0.71, fbm(vec2(q / 170 + vec2(11.2, 4.1)))) * (1 - 0.7 * deep)
  return vec4(1 + deep, reef, fbm(vec2(q / 6 + 2.4)), fbm(vec2(q / 240 + 5.1)))
})

// Les lignes de lumière, à demi-résolution : deux réseaux qui se croisent.
const light = buffer({ scale: 0.4, float: 16, filter: 'linear' }, p => {
  const s = state.at(vec2(0, 0))
  const T = ((s.x > 0.5 ? s.x - 1 : v.seed) * TAU) / LOOP
  const q = vec2((p.uv * size) / 92)
  const wob = 0.3 + 0.1 * s.y
  const w = vec2(vec2(sin(q.y * 1.3 + T * 9) + 0.5 * sin(q.y * 2.9 - q.x * 0.7 + T * 11), sin(q.x * 1.2 - T * 7) + 0.5 * sin(q.x * 2.6 + q.y * 0.8 - T * 10)) * wob)
  const drift = vec2(vec2(cos(T), sin(T)) * 1.6)
  const a = net(vec2(q + w + drift), T)
  const b = net(vec2(vec2(q.y, -q.x) * 1.37 + vec2(w.y, w.x) * 1.3 - drift * 0.7 + 4.2), T)
  const la = exp(-a * 10)
  const lb = exp(-b * 12)
  // Par endroits la lumière se concentre, ailleurs elle s'éteint presque.
  const focus = 0.4 + 0.8 * vn(vec2(q * 0.42 + vec2(cos(T * 2), sin(T * 2)) * 1.4))
  return vec4((la * 0.55 + lb * 0.4 + la * lb * 0.9) * focus, la, lb, 1)
})

// Le pied d'une colonne de bulles, en points.
function bubbleAt(side: number, left: number, right: number, sd: number): vec2 {
  const g = gutter(left, right)
  const hx = h21(vec2(sd, 3.1))
  return vec2(side < 0.5 ? left - g * (0.3 + 0.4 * hx) : right + g * (0.3 + 0.4 * hx), size.y * (0.16 + 0.42 * h21(vec2(sd, 8.7))))
}

// Les deux colonnes de bulles, dessinées dans une petite fenêtre de 48 sur 240 points chacune.
const bubbles = buffer({ size: [192, 480], filter: 'linear' }, p => {
  const bb = state.at(vec2(2, 0))
  const k = p.cell.x > 95.5 ? 1 : 0
  const age = k < 0.5 ? bb.x : bb.z
  const sd = k < 0.5 ? bb.y : bb.w
  const at = vec2((p.cell.x - k * 96 + 0.5) * 0.5 - 24, (p.cell.y + 0.5) * 0.5 - 20)
  let b = 0
  if (age < 3.2) {
    for (const n of range(6)) {
      const t = age - n * 0.2
      const hn = h21(vec2(sd + n, 5.3))
      const r = (2 + 3.2 * hn) * (0.7 + 0.25 * t)
      const rel = vec2(at - vec2(sin(t * 2.4 + n * 1.7) * 5 + (hn - 0.5) * 14, t * (52 + 18 * hn) + n * 3))
      if (t > 0 && t < 2.6 && dot(rel, rel) < (r + 2) * (r + 2)) {
        const d = length(rel)
        const fade = smoothstep(0, 0.3, t) * smoothstep(2.6, 1.7, t)
        // Un liseré clair, un voile, et un point de lumière en haut à gauche.
        const lit = smoothstep(1.1, 0.25, abs(d - r)) * 0.55 + smoothstep(r, r - 1, d) * (0.12 + 0.5 * smoothstep(0.3, -0.6, (rel.x - rel.y) / r))
        b = max(b, lit * fade)
      }
    }
  }
  return vec4(clamp(b, 0, 1), 0, 0, 1)
})

// Un poisson vu de dessus, en longueurs de poisson : u vers le museau, w sur le côté.
// Rend la distance au bord (négative dedans) et le dos (1 sur l'arête, 0 au bord).
function fish(u: number, w: number, ph: number, amp: number): vec2 {
  const bend = amp * sin(ph - u * 4.2) * (0.62 - u) * (0.62 - u)
  const ww = abs(w - bend)
  const bu = (u - 0.1) / 0.44
  const prof = 0.17 * sqrt(max(1 - bu * bu, 0)) * (1 + 0.18 * bu)
  const body = abs(bu) < 1 ? ww - prof : 1
  const t = (-0.28 - u) / 0.25
  const half = 0.04 + 0.15 * t
  const notch = (0.12 * max(t - 0.5, 0)) / 0.5
  const tail = max(max(ww - half, notch - ww), max(t - 1, -t) * 0.3)
  const fu = (u - 0.14) / 0.1
  const fin = (length(vec2(fu, (ww - 0.14 + fu * 0.05) / 0.03)) - 1) * 0.03
  return vec2(min(min(body, tail), fin), clamp(1 - ww / max(prof, 0.001), 0, 1))
}

const lagoon = picture(p => {
  const sky = scene.sample(vec2(0.012, 0.5))
  const day = smoothstep(0.3, 0.6, dot(vec3(sky.x, sky.y, sky.z), vec3(0.333)))
  const s = state.at(vec2(0, 0))
  const o = state.at(vec2(1, 0))
  const bb = state.at(vec2(2, 0))
  const work = s.y
  const T = (max(s.x - 1, 0) * TAU) / LOOP
  const at = vec2(p.point)

  const g0 = ground.sample(p.uv)
  const isReady = g0.x > 0.5
  const deep = isReady ? g0.x - 1 : 0.35
  const reef = isReady ? g0.y : 0
  const knobs = isReady ? g0.z : 0.5
  const warp = isReady ? g0.w : 0.5
  const L0 = light.sample(p.uv)

  // La vague de lumière d'une réponse finie, qui traverse une fois.
  const e = (at.x - (-280 + ((size.x + 560) * s.z) / WAVE)) / 210
  const wave = s.z < WAVE ? exp(-e * e) * smoothstep(0, 0.5, s.z) * smoothstep(WAVE, WAVE - 0.6, s.z) : 0
  const glow = L0.x * (0.9 + 0.2 * work + 1.1 * wave)

  const rip = 0.5 + 0.5 * sin(dot(at, vec2(0.28, 0.96)) / 4.3 + warp * 22)
  const g = gutter(o.x, o.y)
  const side = at.x < (o.x + o.y) * 0.5 ? 0 : 1

  // Les ombres des poissons, sur le sable.
  let shade = 0
  let cover = 0
  let back = 0
  const seen = o.z
  if (seen > 0.01) {
    for (const j of range(5)) {
      const f = state.at(vec2(4 + side * 5 + j, 0))
      const L = fishLen(g, j)
      const rel = vec2(at - vec2(f.x, f.y))
      if (dot(rel, rel) < L * L * 1.7) {
        const vel = vec2(f.z, f.w)
        const dir = normalize(vec2(vel + vec2(0.0001, 0)))
        const sp = length(vel)
        const ph = T * 180 + j * 1.9 + side * 0.7
        const amp = 0.05 + min(sp / 500, 0.12)
        const r2 = vec2(rel - vec2(9, -12))
        const su = dot(r2, dir) / L
        const sw = (dir.x * r2.y - dir.y * r2.x) / L
        shade = max(shade, exp(-(su * su * 5 + sw * sw * 60)))
        const u = dot(rel, dir) / L
        const w = (dir.x * rel.y - dir.y * rel.x) / L
        const k = fish(u, w, ph, amp)
        const c = clamp(0.5 - (k.x * L) / max(px, 0.35), 0, 1)
        if (c > cover) {
          cover = c
          back = k.y
        }
      }
    }
    shade *= seen
    cover *= seen
  }

  // Jour : sable, corail, lumière, puis l'eau par-dessus.
  const sand = vec3(mix(vec3(0.89, 0.82, 0.67), vec3(0.97, 0.92, 0.8), 0.45 + 0.3 * rip + 0.15 * (knobs - 0.5)))
  const coral = vec3(mix(vec3(0.21, 0.27, 0.27), vec3(0.37, 0.27, 0.28), knobs) * (0.7 + 0.6 * knobs))
  let floorD = vec3(mix(sand, coral, reef))
  floorD = vec3(floorD + vec3(1, 0.97, 0.86) * glow * 0.4 * (1 - 0.55 * reef) * (1 - 0.45 * deep))
  floorD = vec3(floorD * (1 - 0.32 * shade))
  let dayC = vec3(mix(floorD * vec3(0.6, 0.94, 0.92), vec3(0.08, 0.5, 0.62), deep * 0.72))
  // Nuit : clair de lune sur le sable, eau profonde.
  const sandN = vec3(vec3(0.05, 0.165, 0.185) * (0.9 + 0.2 * rip))
  let floorN = vec3(mix(sandN, vec3(0.012, 0.045, 0.055) * (0.7 + 0.6 * knobs), reef))
  floorN = vec3(floorN + vec3(0.55, 0.8, 0.88) * glow * 0.24 * (1 - 0.6 * reef) * (1 - 0.5 * deep))
  floorN = vec3(floorN * (1 - 0.4 * shade))
  let nightC = vec3(mix(floorN, vec3(0.01, 0.055, 0.07), deep * 0.7))
  // La lune est haute, quelque part en haut à droite.
  nightC = vec3(nightC * (0.8 + 0.4 * smoothstep(size.y * 1.6, 0, length(vec2(at - vec2(size.x * 0.8, size.y * 1.05))))))

  // Le reflet lent de la surface.
  const sheen = vn(vec2(at / 340 + vec2(cos(T * 2), sin(T * 3)) * 2.2)) - 0.5
  dayC = vec3(dayC * (1 + 0.07 * sheen))
  nightC = vec3(nightC * (1 + 0.12 * sheen))

  // Les poissons, entre deux eaux.
  dayC = vec3(mix(dayC, mix(vec3(0.24, 0.46, 0.5), vec3(0.08, 0.24, 0.29), back), cover * 0.82))
  nightC = vec3(mix(nightC, mix(vec3(0.1, 0.27, 0.29), vec3(0.004, 0.025, 0.032), back), cover * 0.9))

  // Les bulles d'un outil : une petite colonne qui monte et s'efface, à gauche puis à droite.
  const bo = bubbleAt(side, o.x, o.y, side < 0.5 ? bb.y : bb.w)
  const lp = vec2(at - vec2(bo.x - 24, bo.y - 20))
  if ((side < 0.5 ? bb.x : bb.z) < 3.2 && lp.x > 0 && lp.x < 48 && lp.y > 0 && lp.y < 240) {
    const bub = bubbles.sample(vec2((lp.x * 2 + side * 96) / 192, (lp.y * 2) / 480)).x * seen
    dayC = vec3(mix(dayC, vec3(0.97, 1, 1), bub * 0.75))
    nightC = vec3(mix(nightC, vec3(0.62, 0.86, 0.9), bub * 0.55))
  }

  // Le plancton de nuit : de rares points qui brillent lentement, et plus fort près du pointeur.
  let stir = 0
  let ring = 0
  for (const q of pointers) {
    stir = max(stir, exp(-length(vec2(q.at - at)) / 90) * (1 - min(q.gone, 1)))
    // Un clic sur le fond : un seul anneau, fin, parti en moins d'une seconde.
    if (q.down > 0.5 && q.over < 0.5 && q.age < 1) {
      const a = q.age
      const rr = 8 + 150 * (1 - (1 - a) * (1 - a))
      const dd = abs(length(vec2(at - q.at)) - rr)
      ring = max(ring, smoothstep(2.4, 0.3, dd) * (1 - a) * (1 - a))
    }
  }
  if (day < 0.99) {
    const drift = vec2(vec2(cos(T), sin(T * 2)) * 14)
    const sp = vec2(vec2(at + drift) / 9)
    const id = vec2(floor(sp))
    const rn = h21(id)
    if (rn > 0.99) {
      const off = vec2(0.2 + 0.6 * h22(vec2(id + 3.1)))
      const d = length(vec2(fract(sp) - off)) * 9
      const tw = 0.55 + 0.45 * sin(time * (0.3 + 0.5 * fract(rn * 97)) * (1 - still) + rn * 400)
      const pl = exp(-d * d * 0.45) * (tw * 0.55 + stir * 0.6)
      nightC = vec3(nightC + vec3(0.36, 0.9, 0.78) * pl * 0.9)
    }
  }
  dayC = vec3(dayC + vec3(0.95, 1, 1) * ring * 0.3)
  nightC = vec3(nightC + vec3(0.5, 0.8, 0.85) * ring * 0.2)

  // Les mots d'abord : le lagon s'apaise sous la colonne de lecture.
  const day0 = vec3(0.933, 0.945, 0.91)
  const night0 = vec3(0.024, 0.098, 0.114)
  const column = smoothstep(o.x - 90, o.x + 110, at.x) * smoothstep(o.y + 90, o.y - 110, at.x)
  const keep = 1 - column
  // Sous le texte, il ne reste qu'un souffle de lumière.
  const calmD = vec3(day0 + vec3(1, 1, 0.94) * glow * 0.035)
  const calmN = vec3(night0 + vec3(0.5, 0.75, 0.8) * glow * 0.025)
  const col = vec3(mix(mix(calmN, nightC, keep), mix(calmD, dayC, keep), day))
  // Entrée en douceur, par-dessus le fond uni.
  const enter = smoothstep(0.1, 0.8, time)
  return vec4(col * enter, enter)
})

export default shader({ fps: 30, passes: [state, ground, light, bubbles, lagoon] })
