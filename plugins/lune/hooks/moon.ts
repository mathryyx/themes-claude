// La lune du soir : nuit (clair de lune, cratères) ou jour (graphite sur papier), choisie d'après le Svg posé dessous.
import {
  abs, atan, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, frame, length, max, min, mix,
  normalize, picture, pointers, pow, px, range, scene, shader, sin, size, smoothstep, sqrt, still, table, time,
  values, vec2, vec3, vec4, PI,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const v = values({ phase: [0, 1], work: [0, 1], veille: [0, 1], plume: [0, 1], coach: [0, 1], garde: [0, 1], stars: [0, 7] })

const TAU = 6.2831853

// ---- Bruit et relief ----
function h13(a: vec3): number {
  let p = vec3(fract(vec3(a * 0.1031)))
  p = vec3(p + dot(p, vec3(p.z, p.y, p.x) + 31.32))
  return fract((p.x + p.y) * p.z)
}
function h33(a: vec3): vec3 {
  let p = vec3(fract(vec3(a * vec3(0.1031, 0.103, 0.0973))))
  p = vec3(p + dot(p, vec3(p.y, p.x, p.z) + 33.33))
  return vec3(fract(vec3((vec3(p.x, p.x, p.y) + vec3(p.y, p.x, p.x)) * vec3(p.z, p.y, p.x))))
}
function h21(a: vec2): number {
  let p = vec3(fract(vec3(vec3(a.x, a.y, a.x) * 0.1031)))
  p = vec3(p + dot(p, vec3(p.y, p.z, p.x) + 33.33))
  return fract((p.x + p.y) * p.z)
}
function vn(p: vec3): number {
  const i = vec3(floor(p))
  let f = vec3(fract(p))
  f = vec3(f * f * (3 - 2 * f))
  const a = mix(mix(h13(i), h13(vec3(i + vec3(1, 0, 0))), f.x), mix(h13(vec3(i + vec3(0, 1, 0))), h13(vec3(i + vec3(1, 1, 0))), f.x), f.y)
  const b = mix(mix(h13(vec3(i + vec3(0, 0, 1))), h13(vec3(i + vec3(1, 0, 1))), f.x), mix(h13(vec3(i + vec3(0, 1, 1))), h13(vec3(i + vec3(1, 1, 1))), f.x), f.y)
  return mix(a, b, f.z)
}
function fbm(q: vec3): number {
  let p = vec3(q)
  let a = 0.5
  let s = 0
  for (const _ of range(4)) {
    s += a * vn(p)
    p = vec3(p * 2.03 + 17.1)
    a *= 0.5
  }
  return s
}
function craters(p: vec3, sc: number, dens: number, seed: number, young: number): vec2 {
  const q = vec3(p * sc)
  const i = vec3(floor(q))
  let h = 0
  let b = 0
  for (const x of range(3)) {
    for (const y of range(3)) {
      for (const z of range(3)) {
        const c = vec3(i + vec3(x - 1, y - 1, z - 1))
        const r = h33(vec3(c + seed))
        if (r.x <= dens) {
          const fp = vec3(c + 0.2 + 0.6 * h33(vec3(c + seed + 11)))
          const rad = 0.1 + 0.4 * r.y * r.y
          const d = length(vec3(q - fp)) / rad
          if (d < 2.4) {
            const bowl = d < 1 ? (d * d - 1) * (0.7 + 0.3 * smoothstep(0, 0.35, d)) : 0
            const e = (d - 1) * 4
            const rim = 0.34 * exp(-e * e)
            const ej = d > 1 ? 0.05 * exp(-(d - 1) * 2.2) : 0
            h += (bowl * 0.42 + rim + ej) * rad * (0.45 + 0.8 * r.z)
            if (r.z < young) {
              b += exp(-max(d - 0.9, 0) * 1.6) * (d < 1 ? 0.6 : 1)
            }
          }
        }
      }
    }
  }
  return vec2(h / sc, b)
}

// Sculptée une fois : r = relief, g = albédo, a = 1 quand la texture est prête.
const relief = buffer({ size: [1024, 512], float: 16, wrap: 'repeat', once: true }, p => {
  const lon = (p.uv.x - 0.5) * TAU
  const lat = (p.uv.y - 0.5) * PI
  const s = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon))
  const w = vec3(s + 0.35 * vec3(fbm(vec3(s * 2 + 1)), fbm(vec3(s * 2 + 5)), fbm(vec3(s * 2 + 9))))
  const m = smoothstep(0.43, 0.56, fbm(vec3(w * 1.05 + vec3(3, 1, 7))))
  const c1 = craters(s, 2.1, 0.16, 0, 0.35)
  const c2 = craters(s, 4.6, 0.22, 3.1, 0.12)
  const c3 = craters(s, 10, 0.28, 7.7, 0)
  const c = c1.x + c2.x * 0.85 + c3.x * 0.7
  const h = 0.008 * fbm(vec3(s * 5)) + c * (1 - 0.85 * m) - 0.01 * m
  const hi = 0.66 + 0.2 * (fbm(vec3(s * 7)) - 0.5)
  const lo = 0.34 + 0.1 * (fbm(vec3(s * 4 + 4)) - 0.5)
  const al = mix(hi, lo, m) + 0.16 * min(c1.y + c2.y * 0.6, 1)
  return vec4(h * 10, clamp(al, 0, 1), m, 1)
})

// Pentes précalculées : une seule lecture par pixel ensuite.
const slopes = buffer({ size: [1024, 512], float: 16, wrap: 'repeat', once: true }, p => {
  const lat = (p.uv.y - 0.5) * PI
  const e = vec2(1 / 1024, 1 / 512)
  const mid = relief.sample(p.uv)
  const sE = (relief.sample(vec2(p.uv.x + e.x, p.uv.y)).x - relief.sample(vec2(p.uv.x - e.x, p.uv.y)).x) / (0.1228 * max(cos(lat), 0.15))
  const sN = (relief.sample(vec2(p.uv.x, p.uv.y + e.y)).x - relief.sample(vec2(p.uv.x, p.uv.y - e.y)).x) / 0.1228
  return vec4(clamp(sE, -2, 2), clamp(sN, -2, 2), mid.y, 1)
})

// Centre (x, y) et rayon, en points : dans la marge à droite du message quand il y en a une.
// Lissé dans la case 2 de l'état, pour glisser au lieu de sauter quand un panneau s'ouvre.
function place(): vec3 {
  const c = state.at(vec2(2, 0))
  return vec3(c.x, c.y, max(c.z, 1))
}
function aim(): vec3 {
  const known = composer.z > 0.05
  const right = known ? composer.z * size.x : size.x * 0.5 + 390
  const gutter = size.x - right
  const wide = smoothstep(90, 240, gutter)
  const r = mix(min(size.x, size.y) * 0.14, clamp(gutter * 0.36, 84, min(size.y * 0.26, 230)), wide)
  const rise = still > 0.5 ? 0 : pow(2, -10 * min(time / 2.4, 1))
  return vec3(mix(size.x * 0.9, right + gutter * 0.52, wide), size.y * 0.69 - rise * size.y * 0.5, r)
}

// Case 0 : lacet, vitesse, âge de l'étoile filante, dernier compte. Case 1 : horloge des orbites, lueur lissée.
// La case 1 garde w = 1 : si l'app vide l'état, tout repart proprement, sans étoile filante.
const state: Buffer = buffer({ size: [3, 1], float: 32, filter: 'nearest' }, p => {
  const s = state.at(vec2(0, 0))
  const o = state.at(vec2(1, 0))
  const isBlank = first || o.w < 0.5
  if (p.cell.x > 1.5) {
    const want = aim()
    const c = state.at(vec2(2, 0))
    return isBlank || c.z < 1 ? vec4(want, 1) : vec4(mix(c, vec4(want, 1), 1 - exp(-dt * 4)))
  }
  if (p.cell.x > 0.5) {
    const calm = isBlank ? v.work : mix(o.y, v.work, 1 - exp(-dt * 1.6))
    const step = still > 0.5 ? 0 : dt * (0.5 + 1.9 * calm)
    return vec4(isBlank ? 0 : o.x + step, calm, 0, 1)
  }
  const c = place()
  let yaw = s.x
  let vel = s.y
  let isHeld = false
  for (const q of pointers) {
    if (q.down > 0.5 && q.gone <= 0 && length(vec2(q.at - vec2(c.x, c.y))) < c.z) {
      isHeld = true
      vel = clamp((q.at.x - q.was.x) / c.z / max(dt, 0.004), -4, 4)
    }
  }
  if (!isHeld) {
    vel *= exp(-dt * 2)
  }
  yaw += vel * dt + (still > 0.5 ? 0 : 0.012 * dt)
  const isNew = abs(v.stars - s.w) > 0.02 && !isBlank && frame > 60
  return vec4(isBlank ? 0 : yaw, isBlank ? 0 : vel, isBlank ? 99 : isNew ? 0 : min(s.z + dt, 99), v.stars)
})

// Rayon de l'orbite, inclinaison, roulis, vitesse : les quatre agents du site.
const ORBITS = table([
  [1.3, 0.42, -0.3, 0.16],
  [1.48, -0.26, 0.34, 0.11],
  [1.67, 0.6, 0.1, 0.08],
  [1.88, -0.48, -0.42, 0.06],
])
const START = table([0.4, 2.2, 3.9, 5.3])
const DAY = table([
  [0.094, 0.243, 0.196],
  [0.251, 0.357, 0.596],
  [0.725, 0.278, 0.157],
  [0.322, 0.416, 0.208],
])

function lit(i: number): number {
  return i < 0.5 ? v.coach : i < 1.5 ? v.veille : i < 2.5 ? v.plume : v.garde
}

const sky = picture(p => {
  const ground = scene.sample(vec2(0.012, 0.5))
  const day = smoothstep(0.3, 0.6, dot(vec3(ground.x, ground.y, ground.z), vec3(0.333)))
  const c = place()
  const R = c.z
  const uv = vec2((p.point - vec2(c.x, c.y)) / R)
  const r = length(uv)
  const s = state.at(vec2(0, 0))
  const o = state.at(vec2(1, 0))
  const yaw = s.x
  const work = o.y

  const night0 = vec3(mix(vec3(0.016, 0.019, 0.036), vec3(0.03, 0.034, 0.062), p.uv.y))
  const grain = h21(vec2(floor(vec2(p.point * 0.9)))) - 0.5
  const paper0 = vec3(vec3(0.965, 0.945, 0.89) + grain * 0.014)
  let night = vec3(night0)
  let paper = vec3(paper0)

  // Étoiles, lentes et rares
  const sp = vec2(p.point / 4)
  const id = vec2(floor(sp))
  const rn = h21(id)
  if (rn > 0.9955) {
    const off = vec2(0.2 + 0.6 * vec2(h21(vec2(id + 3.1)), h21(vec2(id + 7.7))))
    const d = length(vec2(fract(sp) - off))
    const tw = 0.72 + 0.28 * sin(time * (0.5 + rn * 1.2) * (1 - still) + rn * 900)
    night = vec3(night + vec3(0.82, 0.86, 1) * smoothstep(0.32, 0, d) * tw * min((rn - 0.9955) * 260, 1) * smoothstep(1.02, 1.5, r))
  }

  // Lumière à la phase réelle
  const ph = v.phase * TAU
  const illum = (1 - cos(ph)) * 0.5
  const L = normalize(vec3(sin(ph), 0.06, -cos(ph)))
  if (r > 1) {
    const side = max(dot(vec2(uv / r), normalize(vec2(L.x + 0.0001, L.y))), 0)
    const halo = exp(-(r - 1) * 3.2) * (0.35 + 0.65 * illum) * (0.6 + 0.4 * max(side, smoothstep(0.8, 1, illum)))
    night = vec3(night + vec3(1, 0.95, 0.86) * halo * (0.1 + 0.05 * work) + vec3(0.68, 0.75, 1) * halo * 0.06 * work)
  }

  if (r < 1 + 1.5 / R) {
    const rr = min(r, 1)
    const k = r > 1 ? 1 / r : 1
    const n = vec3(uv.x * k, uv.y * k, sqrt(max(1 - rr * rr, 0)))
    // Inclinaison puis lacet
    const ct = cos(0.16)
    const st = sin(0.16)
    const cy = cos(yaw)
    const sy = sin(yaw)
    const t = vec3(n.x, ct * n.y - st * n.z, st * n.y + ct * n.z)
    const q = vec3(cy * t.x + sy * t.z, t.y, cy * t.z - sy * t.x)
    const lt = vec3(L.x, ct * L.y - st * L.z, st * L.y + ct * L.z)
    const Lq = vec3(cy * lt.x + sy * lt.z, lt.y, cy * lt.z - sy * lt.x)
    const lon = atan(q.z, q.x)
    const lat = atan(q.y, sqrt(max(1 - q.y * q.y, 0.00001)))
    const at = vec2(lon / TAU + 0.5, lat / PI + 0.5)
    const mid = slopes.sample(at)
    const E = vec3(-sin(lon), 0, cos(lon))
    const N = vec3(-sin(lat) * cos(lon), cos(lat), -sin(lat) * sin(lon))
    const nb = normalize(vec3(q - (mid.x * E + mid.y * N) * 0.34 * smoothstep(0.05, 0.5, n.z)))
    const albedo = mid.w > 0.5 ? mid.z : 0.58
    const mu0 = max(dot(nb, Lq), 0)
    const mu = n.z
    const ls = mu0 / (mu0 + mu + 0.04) * 1.85
    const term = smoothstep(-0.035, 0.09, dot(q, Lq))
    const sh = mix(mu0, ls, 0.72) * term
    const aa = clamp((1 - r) * R / px, 0, 1)
    const face = vec3(vec3(1, 0.962, 0.905) * albedo * sh * 1.18 + vec3(0.5, 0.6, 0.86) * albedo * 0.13 * (1 - term) * mu)
    night = vec3(mix(night, face, aa))

    // Graphite : hachures selon l'ombre, croisées dans les mers et la nuit
    const tone = clamp(1.02 - albedo * 1.15 * sh - 0.12 * mu, 0, 1)
    const g1 = abs(fract((p.point.x * 0.8 + p.point.y * 0.6) / 4.6) - 0.5) * 2
    const g2 = abs(fract((p.point.x * 0.85 - p.point.y * 0.52) / 5.2) - 0.5) * 2
    const w1 = smoothstep(1.06 - tone * 0.8, 1.26 - tone * 0.8, g1 + grain * 0.35)
    const w2 = smoothstep(1.5 - tone * 0.85, 1.7 - tone * 0.85, g2 + grain * 0.35)
    const ink = clamp(w1 * 0.42 + w2 * 0.34 + tone * 0.1, 0, 0.8)
    paper = vec3(mix(paper, mix(vec3(0.99, 0.976, 0.935), vec3(0.094, 0.243, 0.196), ink), aa))
  }
  // Contour au crayon, un peu hésitant
  const wob = 0.006 * sin(atan(uv.y, uv.x) * 3 + 1) + 0.003 * sin(atan(uv.y, uv.x) * 7)
  paper = vec3(mix(paper, vec3(0.094, 0.243, 0.196), smoothstep(1.3, 0.2, abs(r - 1 - wob) * R) * (0.55 + 0.4 * grain)))

  // Orbites et satellites
  for (const i of range(4)) {
    const b = ORBITS.at(i)
    const ro = b.x
    const on = lit(i)
    const ci = cos(b.y)
    const si = sin(b.y)
    const cr = cos(b.z)
    const sr = sin(b.z)
    const ux = uv.x * cr + uv.y * sr
    const uy = uv.y * cr - uv.x * sr
    const bb = ro * abs(si)
    const kk = max(length(vec2(ux / ro, uy / bb)), 0.0001)
    const grad = max(length(vec2(ux / (ro * ro), uy / (bb * bb))) / kk, 0.0001)
    const dist = abs(kk - 1) / grad * R
    const zz = -uy / si * ci
    const front = zz >= 0 ? 1 : 0
    const seen = front > 0.5 || r > 1 ? 1 : 0
    const line = smoothstep(1.15, 0.25, dist) * seen * (0.45 + 0.55 * front)
    const line0 = 0.07 + 0.12 * work + 0.36 * on
    night = vec3(mix(night, mix(vec3(0.925, 0.902, 0.839), vec3(0.682, 0.749, 1), on), line * line0))
    paper = vec3(mix(paper, mix(vec3(0.647, 0.694, 0.631), DAY.at(i), on), line * (0.3 + 0.25 * work + 0.3 * on)))

    const a = START.at(i) + o.x * b.w
    const x = cos(a) * ro
    const z = sin(a) * ro
    const y1 = -z * si
    const sx = x * cr - y1 * sr
    const sy2 = x * sr + y1 * cr
    const z1 = z * ci
    const isBehind = z1 < 0 && sx * sx + sy2 * sy2 < 1
    if (!isBehind) {
      const depth = z1 >= 0 ? 1 : 0.5
      const dd = length(vec2(uv.x - sx, uv.y - sy2)) * R
      const body = smoothstep(0.7, -0.7, dd - (2.3 + 1.5 * on))
      const glow = exp(-dd / (4 + 7 * on))
      const tint = vec3(mix(vec3(0.925, 0.902, 0.839), vec3(0.682, 0.749, 1), on))
      const al = depth * (0.55 + 0.25 * work + 0.2 * on)
      night = vec3(mix(night, tint, clamp(body + glow * (0.2 + 0.45 * on), 0, 1) * al))
      const ring = smoothstep(1.2, 0.3, abs(dd - 8)) * on
      paper = vec3(mix(paper, DAY.at(i), clamp(body + ring * 0.6, 0, 1) * depth))
    }
  }

  // Les mots d'abord : tout s'efface sous la colonne de lecture.
  const known = composer.z > 0.05
  const left = known ? composer.x * size.x : size.x * 0.5 - 390
  const right = known ? composer.z * size.x : size.x * 0.5 + 390
  const column = smoothstep(left - 150, left + 60, p.point.x) * smoothstep(right + 60, right - 60, p.point.x)
  const keep = 1 - 0.78 * column
  night = vec3(mix(night0, night, keep))
  paper = vec3(mix(paper0, paper, keep))
  // L'étoile filante de fin de travail
  if (s.z < 1.5 && still < 0.5) {
    const f = s.z / 1.5
    const from = vec2(size.x * 0.2, size.y * 0.93)
    const dir = normalize(vec2(1, -0.24))
    const head = vec2(from + dir * (1 - pow(1 - f, 3)) * size.x * 0.46)
    const rel = vec2(p.point - head)
    const along = -dot(rel, dir)
    const off = abs(rel.x * dir.y - rel.y * dir.x)
    const tail = along > 0 ? exp(-along / 85) : exp(along / 2)
    const st2 = tail * smoothstep(1.7, 0.2, off) * (1 - f) * smoothstep(0, 0.12, f)
    night = vec3(mix(night, vec3(0.9, 0.92, 1), clamp(st2, 0, 1) * 0.8))
    paper = vec3(mix(paper, vec3(0.094, 0.243, 0.196), clamp(st2 * 0.7, 0, 1)))
  }

  // Entrée en douceur, par-dessus le fond uni.
  const enter = smoothstep(0.1, 0.8, time)
  return vec4(vec3(vec3(mix(night, paper, day)) * enter), enter)
})

export default shader({ fps: 30, passes: [relief, slopes, state, sky] })
