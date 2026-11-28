// Le repli, seul visible sur mobile, sans GPU ou en mouvement réduit : la même route, immobile et finie.
// Repère : 1600 sur 900, horizon à 576, point de fuite au milieu.
const W = 1600
const H = 900
const HZ = 576
const VX = 800
const DEPTH = H - HZ

const f = (n: number): string => n.toFixed(1)

// Les lignes de la grille, comme dans le shader : X = 3 (x - fuite) / profondeur, Z = 6 hauteur / profondeur.
// La grille fuit vers le soleil, comme dans le shader.
const along = (vx: number): string =>
  Array.from({ length: 41 }, (_, i) => i - 28)
    .map(k => `M${vx} ${HZ}L${f(vx + (k * DEPTH) / 3)} ${H}`)
    .join('')
const across = [6, 7, 8, 9, 10, 11.5, 13, 15, 17.5, 20.5, 24, 28, 33]
  .map(z => {
    const y = HZ + (6 * DEPTH) / z
    return `M-200 ${f(y)}H${W + 200}`
  })
  .join('')

// Des crêtes géométriques inventées, deux plans.
const ridge = (step: number, base: number, peaks: readonly number[], shift: number): string => {
  const pts: string[] = []
  for (let x = -step * 2, i = 0; x <= W + step * 2; x += step, i++) {
    const h = peaks[(i + shift) % peaks.length] ?? 0
    pts.push(`${f(x)} ${f(base - h)}`)
  }
  return `M${-step * 2} ${HZ + 2}L${pts.join('L')}L${W + step * 2} ${HZ + 2}Z`
}
const FAR = [18, 44, 26, 62, 35, 20, 50, 72, 40, 28, 47, 14, 32, 58, 24, 43, 66, 36, 17, 40, 54, 28, 46, 10]
const NEAR = [8, 22, 12, 30, 16, 6, 26, 14, 34, 18, 10, 24]
const far = ridge(46, HZ, FAR, 3)
const near = ridge(78, HZ, NEAR, 5)

// Étoiles, loin des bords et du soleil.
const STARS: readonly (readonly [number, number])[] = [
  [170, 90], [260, 210], [340, 60], [430, 160], [520, 280], [600, 110], [690, 230], [770, 50], [860, 180], [940, 300],
  [1010, 80], [1090, 220], [1170, 120], [1250, 40], [1320, 250], [1420, 140], [1500, 70], [220, 330], [480, 370],
  [1060, 360], [1460, 320], [380, 250], [820, 330], [1210, 330], [150, 260], [720, 400], [990, 180], [560, 30],
]
const stars = STARS.map(
  ([x, y], i) => `<circle class="star ${i % 3 === 0 ? 'ta' : i % 3 === 1 ? 'tb' : ''}" cx="${x}" cy="${y}" r="${i % 4 === 0 ? 1.6 : 1.1}"/>`,
).join('')

// Le soleil rayé : les bandes s'élargissent vers le bas.
const sun = (cx: number, cy: number, r: number, id: string): string => {
  const gaps = [-0.5, -0.33, -0.17, -0.02, 0.12, 0.25]
    .map((t, i) => {
      const h = r * (0.03 + i * 0.022)
      return `<rect x="${f(cx - r)}" y="${f(cy + r * t - h / 2)}" width="${f(2 * r)}" height="${f(h)}" fill="#000"/>`
    })
    .join('')
  return `<mask id="m${id}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/>${gaps}</mask>
<circle class="halo" cx="${cx}" cy="${cy}" r="${f(r * 2.6)}" fill="url(#halo)"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#sun)" mask="url(#m${id})"/>`
}

export const BACKDROP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<style>
.ground{fill:#0e0b1e}
.s0{stop-color:#080519}.s1{stop-color:#1a0936}.s2{stop-color:#4a1150}.s3{stop-color:#b0336a}.s4{stop-color:#ff8550}
.f0{stop-color:#1c0834}.f1{stop-color:#07051a}
.u0{stop-color:#ffd96e}.u1{stop-color:#ff7a7a}.u2{stop-color:#ff3f8e}
.h0{stop-color:#ff5f9a;stop-opacity:.34}.h1{stop-color:#ff5f9a;stop-opacity:0}
.v0{stop-color:#0e0b1e;stop-opacity:0}.v1{stop-color:#0e0b1e;stop-opacity:.9}
.g0{stop-color:#ff4fb8;stop-opacity:.05}.g1{stop-color:#ff4fb8;stop-opacity:.75}
.star{fill:#efe6ff;opacity:.75}
.far{fill:#1f0b3a}.farrim{fill:none;stroke:#ff5fbf;stroke-width:1.6;stroke-opacity:.8}
.near{fill:#0d0822}.nearrim{fill:none;stroke:#4fd8ff;stroke-width:1.3;stroke-opacity:.6}
.grid{fill:none;stroke:url(#gl);stroke-width:1.4}
.glow{fill:none;stroke:#ff8a6a;stroke-width:3;stroke-opacity:.8}
.ta{animation:tw 9s ease-in-out infinite}.tb{animation:tw 13s ease-in-out infinite}
.halo{animation:breathe 10s ease-in-out infinite}
@keyframes tw{0%,100%{opacity:.75}50%{opacity:.35}}
@keyframes breathe{0%,100%{opacity:1}50%{opacity:.75}}
@media (prefers-color-scheme: light){
.ground{fill:#efe7f8}
.s0{stop-color:#e0d4f6}.s1{stop-color:#e8d8f5}.s2{stop-color:#f3d5ea}.s3{stop-color:#ffd2cf}.s4{stop-color:#ffe2c9}
.f0{stop-color:#f8e3ef}.f1{stop-color:#efe6f8}
.u0{stop-color:#fff1b0}.u1{stop-color:#ffc2b4}.u2{stop-color:#ff9ec0}
.h0{stop-color:#fff4ea;stop-opacity:.7}.h1{stop-color:#fff4ea;stop-opacity:0}
.v0{stop-color:#efe7f8;stop-opacity:0}.v1{stop-color:#efe7f8;stop-opacity:.9}
.g0{stop-color:#c77fd0;stop-opacity:.05}.g1{stop-color:#c77fd0;stop-opacity:.6}
.star{fill:none}
.far{fill:#cdbbee}.farrim{stroke:#ffffff;stroke-opacity:.9}
.near{fill:#b9a5e4}.nearrim{stroke:#f08cc0;stroke-opacity:.8}
.glow{stroke:#ffb8a0}
}
/* Le temps que le GPU prenne la main, seul le fond se voit */.late{animation:late 1.2s ease-out 4s backwards}@keyframes late{from{opacity:0}to{opacity:1}}
.phone{display:none}
@media (max-aspect-ratio: 3/2){.wide{display:none}.phone{display:inline}}
</style>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="${HZ}" gradientUnits="userSpaceOnUse"><stop class="s0" offset="0"/><stop class="s1" offset=".5"/><stop class="s2" offset=".8"/><stop class="s3" offset=".94"/><stop class="s4" offset="1"/></linearGradient>
<linearGradient id="floor" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop class="f0" offset="0"/><stop class="f1" offset="1"/></linearGradient>
<linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop class="u0" offset=".1"/><stop class="u1" offset=".55"/><stop class="u2" offset=".9"/></linearGradient>
<radialGradient id="halo"><stop class="h0" offset=".3"/><stop class="h1" offset="1"/></radialGradient>
<linearGradient id="gl" x1="0" y1="${HZ}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop class="g0" offset="0"/><stop class="g1" offset=".6"/></linearGradient>
<linearGradient id="calm" x1="300" y1="0" x2="1290" y2="0" gradientUnits="userSpaceOnUse"><stop class="v0" offset="0"/><stop class="v1" offset=".14"/><stop class="v1" offset=".86"/><stop class="v0" offset="1"/></linearGradient>
</defs>
<rect class="ground" x="-800" y="-800" width="3200" height="2500"/>
<g class="late">
<rect x="-800" y="-800" width="3200" height="${HZ + 800}" fill="url(#sky)"/>
${stars}
<g class="wide">${sun(1380, 540, 112, 'w')}</g>
<g class="phone">${sun(VX, 548, 72, 'p')}</g>
<path class="far" d="${far}"/><path class="farrim" d="${far.replace(/Z$/, '')}"/>
<path class="near" d="${near}"/><path class="nearrim" d="${near.replace(/Z$/, '')}"/>
<rect x="-800" y="${HZ}" width="3200" height="${H - HZ + 800}" fill="url(#floor)"/>
<path class="grid wide" d="${along(1380)}${across}"/>
<path class="grid phone" d="${along(VX)}${across}"/>
<path class="glow" d="M-200 ${HZ}H${W + 200}"/>
<rect class="wide" x="-800" y="-800" width="3200" height="2500" fill="url(#calm)"/>
<rect class="phone ground" x="-800" y="-800" width="3200" height="2500" opacity=".55"/>
</g>
</svg>`
