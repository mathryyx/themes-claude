// Le repli, seul visible sur mobile, sans GPU ou en mouvement réduit : une vitre mouillée devant la ville, finie même immobile.

// Un hasard qui donne toujours le même dessin.
const draw = (seed: number): (() => number) => {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const f1 = (n: number): string => n.toFixed(1)

// Les lumières floues : x, y, rayon, teinte (0 ambre, 1 or, 2 rose, 3 sarcelle), opacité.
const bokeh = (seed: number, count: number, inMiddle: boolean): string => {
  const rnd = draw(seed)
  const out: string[] = []
  while (out.length < count) {
    const x = rnd() * 1600
    const y = 300 + rnd() * 560
    const isMiddle = x > 430 && x < 1170
    if (isMiddle && !inMiddle) {
      continue
    }
    const r = 14 + rnd() * rnd() * 62
    const tint = Math.floor(rnd() * 4.6) % 4
    out.push(`<circle class="k" cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="url(#t${tint})" opacity="${(0.45 + rnd() * 0.5).toFixed(2)}"/>`)
  }
  return out.join('')
}

// Les perles posées sur la vitre, rares au milieu, là où on lit.
const beads = (seed: number, count: number, isSparseInMiddle = true): string => {
  const rnd = draw(seed)
  const out: string[] = []
  while (out.length < count) {
    const x = rnd() * 1600
    const y = rnd() * 900
    if (isSparseInMiddle && x > 470 && x < 1130 && rnd() > 0.12) {
      continue
    }
    const r = 1.2 + rnd() * rnd() * 6.5
    out.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}"/>`)
  }
  return out.join('')
}

const shine = (seed: number, count: number): string => {
  const rnd = draw(seed)
  const out: string[] = []
  while (out.length < count) {
    const x = rnd() * 1600
    const y = rnd() * 900
    if (x > 470 && x < 1130) {
      continue
    }
    const r = 3 + rnd() * 4
    out.push(`<circle class="s" cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.35)}" r="${f1(r * 0.28)}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}"/>`)
  }
  return out.join('')
}

// Les coulures : une goutte et son sillage, qui descendent très lentement.
const RUNS: readonly (readonly [x: number, y: number, seconds: number])[] = [
  [96, 180, 16], [262, 420, 23], [338, 120, 19], [1262, 260, 21], [1384, 520, 17], [1508, 160, 25],
]
const runs = RUNS.map(([x, y, s], i) => `<g class="run" style="animation-duration:${s}s;animation-delay:-${(i * 3.7).toFixed(1)}s"><path class="trail" d="M${x - 1.6} ${y - 150}h3.2v150h-3.2z"/><ellipse class="drop" cx="${x}" cy="${y}" rx="5.2" ry="6.6"/><circle class="s" cx="${x - 1.8}" cy="${y - 2.4}" r="1.4"/></g>`).join('')

const towers = (() => {
  const rnd = draw(7)
  const out: string[] = []
  let x = -40
  while (x < 1640) {
    const w = 70 + rnd() * 90
    const top = 230 + rnd() * rnd() * 330
    out.push(`<rect x="${f1(x)}" y="${f1(top)}" width="${f1(w - 8)}" height="${f1(900 - top)}"/>`)
    x += w
  }
  return out.join('')
})()

export const BACKDROP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<style>
.sky{fill:#0d1218}.top{stop-color:#070b11}.low{stop-color:#171d27}.city{fill:#06090e;opacity:.4}
.a0{stop-color:#ff9440}.a1{stop-color:#ffc470}.a2{stop-color:#f06a7c}.a3{stop-color:#3cbcc0}
.veil{stop-color:#0d1218}.drops{fill:url(#d);stroke:none}.dr{stop-color:#3a4658}.de{stop-color:#020408}.s{fill:#e8eef8;opacity:.5;stroke:none}
.trail{fill:#1a222c;opacity:.6}.drop{fill:#283241;stroke:#03060a;stroke-opacity:.55}
.run{animation-name:fall;animation-timing-function:linear;animation-iteration-count:infinite}
.k{animation:breathe 14s ease-in-out infinite}
@keyframes fall{from{transform:translateY(-220px);opacity:0}12%{opacity:1}85%{opacity:1}to{transform:translateY(700px);opacity:0}}
@keyframes breathe{0%,100%{opacity:.85}50%{opacity:.6}}
/* Le temps que le GPU prenne la main, seul le fond se voit */.late{animation:late 1.4s ease-out 4s backwards}@keyframes late{from{opacity:0}to{opacity:1}}
.phone{display:none}
@media (prefers-color-scheme: light){.sky{fill:#e3e7eb}.top{stop-color:#9aa6b2}.low{stop-color:#b7c0c9}.city{fill:#76828f;opacity:.3}
.a0{stop-color:#f3b27a}.a1{stop-color:#f6d39c}.a2{stop-color:#e7a0aa}.a3{stop-color:#8fc6c8}
.veil{stop-color:#e3e7eb}.dr{stop-color:#eef2f6}.de{stop-color:#4f5b68}.s{fill:#ffffff;opacity:.75}
.trail{fill:#c9d0d7;opacity:.7}.drop{fill:#bcc5ce;stroke:#55606d;stroke-opacity:.45}}
@media (max-aspect-ratio: 3/2){.wide{display:none}.phone{display:inline;opacity:.75}.veil-r{display:none}}
</style>
<defs>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop class="top" offset="0"/><stop class="low" offset=".7"/><stop class="top" offset="1"/></linearGradient>
<linearGradient id="v" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="0"><stop class="veil" offset=".24" stop-opacity="0"/><stop class="veil" offset=".37" stop-opacity=".94"/><stop class="veil" offset=".63" stop-opacity=".94"/><stop class="veil" offset=".76" stop-opacity="0"/></linearGradient>
${[0, 1, 2, 3].map(i => `<radialGradient id="t${i}"><stop class="a${i}" offset="0" stop-opacity=".3"/><stop class="a${i}" offset=".55" stop-opacity=".26"/><stop class="a${i}" offset=".8" stop-opacity=".14"/><stop class="a${i}" offset="1" stop-opacity="0"/></radialGradient>`).join('')}
<radialGradient id="d" cx=".45" cy=".4"><stop class="dr" offset="0" stop-opacity=".35"/><stop class="dr" offset=".6" stop-opacity=".2"/><stop class="de" offset=".9" stop-opacity=".55"/><stop class="de" offset="1" stop-opacity=".2"/></radialGradient>
</defs>
<rect class="sky" x="-800" y="-800" width="3200" height="2500"/>
<g class="late">
<rect x="-800" y="-10" width="3200" height="920" fill="url(#g)"/>
<g class="city">${towers}</g>
<g class="wide">${bokeh(11, 46, false)}</g>
<g class="phone">${bokeh(23, 26, true)}<g class="drops">${beads(13, 120, false)}</g></g>
<rect class="veil-r" x="-800" y="-800" width="3200" height="2500" fill="url(#v)"/>
<g class="drops">${beads(5, 320)}${shine(9, 60)}</g>
<g class="wide">${runs}</g>
</g>
</svg>`
