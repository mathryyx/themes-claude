// Le repli, seul visible sur mobile, sans GPU ou en mouvement réduit : le lagon au repos,
// avec ses reflets qui respirent et deux petits bancs qui remontent lentement les marges.
const W = 1600
const H = 900

// Un hasard toujours le même, pour que le dessin ne change pas d'un chargement à l'autre.
const random = (() => {
  let a = 0x2f6b3c1d
  return (): number => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
})()

const n = (x: number): string => x.toFixed(0)

// Le filet de lumière : des points un peu au hasard, reliés à leurs voisins par des courbes molles.
const STEP = 78
const cols = Math.ceil(W / STEP) + 3
const rows = Math.ceil(H / STEP) + 3
const knots = Array.from({ length: rows }, (_, j) =>
  Array.from({ length: cols }, (_, i) => [(i - 1) * STEP + (random() - 0.5) * STEP * 0.85, (j - 1) * STEP + (random() - 0.5) * STEP * 0.85] as const),
)
const nets: [string, string] = ['', '']
const strand = (p: readonly [number, number], q: readonly [number, number]): string => {
  const bow = (random() - 0.5) * STEP * 0.6
  const dx = q[0] - p[0]
  const dy = q[1] - p[1]
  const len = Math.hypot(dx, dy) || 1
  const cx = (p[0] + q[0]) / 2 - (dy / len) * bow
  const cy = (p[1] + q[1]) / 2 + (dx / len) * bow
  return `M${n(p[0])} ${n(p[1])}Q${n(cx)} ${n(cy)} ${n(q[0])} ${n(q[1])}`
}
knots.forEach((row, j) =>
  row.forEach((p, i) => {
    const right = row[i + 1]
    const up = knots[j + 1]?.[i]
    if (right !== undefined) {
      nets[(i + j) & 1] += strand(p, right)
    }
    if (up !== undefined) {
      nets[(i + j + 1) & 1] += strand(p, up)
    }
    // Une diagonale de temps en temps, pour casser la grille.
    const across = knots[j + 1]?.[i + (random() < 0.5 ? 1 : -1)]
    if (across !== undefined && random() < 0.45) {
      nets[(i + j) & 1] += strand(p, across)
    }
  }),
)

// Quelques patates de corail, loin du milieu.
const blob = (cx: number, cy: number, r: number): string => {
  const pts = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2
    const rr = r * (0.7 + random() * 0.5)
    return [cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr] as const
  })
  let d = ''
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % 9]!
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    d += i === 0 ? `M${n(m[0]!)} ${n(m[1]!)}` : ''
    d += `Q${n(q[0])} ${n(q[1])} ${n((q[0] + pts[(i + 2) % 9]![0]) / 2)} ${n((q[1] + pts[(i + 2) % 9]![1]) / 2)}`
  })
  return `${d}Z`
}
const reefs = [blob(250, 140, 46), blob(360, 770, 38), blob(1390, 250, 42), blob(1250, 720, 50)].join('')

// Un poisson vu de dessus, museau vers le haut.
const FISH = 'M0 -20C6 -16 7 -4 4 6C2.5 10 1.5 12 1 13L6 21L0 18L-6 21L-1 13C-1.5 12 -2.5 10 -4 6C-7 -4 -6 -16 0 -20Z'
const school = (cls: string): string =>
  [
    [0, 0, 1],
    [-26, 30, 0.9],
    [24, 34, 0.92],
    [-6, 66, 0.86],
    [34, 76, 0.82],
  ]
    .map(([x, y, s], i) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="fish f${i}" d="${FISH}"/></g>`)
    .join('')
    .replace(/^/, `<g class="${cls}">`)
    .concat('</g>')

export const BACKDROP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="water" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset=".05" class="w2"/><stop offset=".22" class="w1"/><stop offset=".5" class="w0"/><stop offset=".78" class="w1"/><stop offset=".95" class="w2"/></linearGradient>
<linearGradient id="calm" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0"><stop offset=".2" class="k0"/><stop offset=".32" class="k1"/><stop offset=".68" class="k1"/><stop offset=".8" class="k0"/></linearGradient>
</defs>
<style>
.sky{fill:#06191d}.w0{stop-color:#071e23}.w1{stop-color:#0b2d34}.w2{stop-color:#0e3940}.reef{fill:#021013;opacity:.6}
.net{fill:none;stroke:#9fd6dd;stroke-linecap:round}.n0{stroke-width:2.4;opacity:.16}.n1{stroke-width:1.6;opacity:.11}
.k0{stop-color:#06191d;stop-opacity:0}.k1{stop-color:#06191d;stop-opacity:.94}
.fish{fill:#010a0c;opacity:.9}
.n0{animation:shim 11s ease-in-out infinite alternate}.n1{animation:shim 13s ease-in-out -6s infinite alternate}
@keyframes shim{from{opacity:.08}to{opacity:.18}}
.drift{animation:drift 46s ease-in-out infinite alternate}@keyframes drift{from{transform:translate(0,0)}to{transform:translate(22px,12px)}}
.up{animation:up 38s linear infinite}.up2{animation:up 44s linear -19s infinite}
@keyframes up{0%{transform:translate(0,260px);opacity:0}12%{opacity:1}88%{opacity:1}100%{transform:translate(0,-260px);opacity:0}}
.f1,.f3{animation:sway 3.4s ease-in-out infinite alternate}.f2,.f4{animation:sway 3.9s ease-in-out -1.5s infinite alternate}
@keyframes sway{from{transform:translate(-2px,0)}to{transform:translate(2px,0)}}
/* Le temps que le GPU prenne la main, seul le fond se voit */.late{animation:late 1.2s ease-out 4s backwards}@keyframes late{from{opacity:0}to{opacity:1}}
.phone{display:none}
@media (prefers-color-scheme: light){.sky{fill:#eef1e8}.w0{stop-color:#e6f0ea}.w1{stop-color:#9fdcd2}.w2{stop-color:#6ccac0}.reef{fill:#2c5552;opacity:.32}
.net{stroke:#ffffff}.k0{stop-color:#eef1e8}.k1{stop-color:#eef1e8}.fish{fill:#17414a;opacity:.72}
@keyframes shim{from{opacity:.3}to{opacity:.55}}}
@media (max-aspect-ratio: 5/4){.wide,.calm{display:none}.phone{display:inline;opacity:.55}.drift{opacity:.55}}
</style>
<rect class="sky" x="-800" y="-800" width="3200" height="2500"/>
<g class="late">
<rect x="-800" y="-800" width="3200" height="2500" fill="url(#water)"/>
<path class="reef" d="${reefs}"/>
<g class="drift"><path class="net n0" d="${nets[0]}"/><path class="net n1" d="${nets[1]}"/></g>
<rect class="calm" x="-800" y="-800" width="3200" height="2500" fill="url(#calm)"/>
<g class="wide"><g transform="translate(300 420) rotate(-8)">${school('up')}</g><g transform="translate(1290 470) rotate(6)">${school('up2')}</g></g>
<g class="phone"><g transform="translate(720 140) rotate(70) scale(.8)">${school('')}</g></g>
</g>
</svg>`
