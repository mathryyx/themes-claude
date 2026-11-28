import { SHAPES } from './tiling'

// Le repli, seul visible sur mobile ou sans GPU : les piles finies, qui se remontent lentement.
const U = 24
const INSET = 1.4
const CYCLE = 96

const shape = (cells: readonly (readonly [number, number])[]): string => {
  const has = (x: number, y: number) => cells.some(c => c[0] === x && c[1] === y)
  return cells
    .map(([x, y]) => {
      const left = x * U + (has(x - 1, y) ? 0 : INSET)
      const right = (x + 1) * U - (has(x + 1, y) ? 0 : INSET)
      const top = -(y + 1) * U + (has(x, y + 1) ? 0 : INSET)
      const foot = -y * U - (has(x, y - 1) ? 0 : INSET)
      return `M${left} ${top}H${right}V${foot}H${left}Z`
    })
    .join('')
}

const last = SHAPES.length - 1
const frames = SHAPES.map((_, k) => {
  const from = ((k * 3.4) / CYCLE) * 100
  const to = from + (9 / CYCLE) * 100
  return `@keyframes k${k}{0%,${from.toFixed(1)}%{transform:translateY(-1100px);opacity:1}${to.toFixed(1)}%,88%{transform:translateY(0);opacity:1}97%{transform:translateY(0);opacity:0}100%{transform:translateY(-1100px);opacity:0}}`
}).join('')

const pile = SHAPES.map(
  (s, k) => `<path class="b f${s.family}" style="animation-name:k${k}" d="${shape(s.cells)}"/>`,
).join('')

const shelf = `<path class="shelf" d="M-6 3H${8 * U + 6}"/>`

export const BACKDROP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<style>
.sky{fill:#07100d}.shelf{stroke:#ece6d6;stroke-opacity:.5;stroke-width:2}
.b{opacity:1;animation-duration:${CYCLE}s;animation-timing-function:linear;animation-iteration-count:infinite;animation-delay:-${(last * 3.4).toFixed(0)}s}
.f0{fill:#34406b}.f1{fill:#7a3f30}.f2{fill:#7a6234}.f3{fill:#3f6143}.f4{fill:#79766b}
/* Le temps que le GPU prenne la main, seul le fond se voit */.late{animation:late 1.2s ease-out 4s backwards}@keyframes late{from{opacity:0}to{opacity:1}}
.phone{display:none}.phone .b{animation-delay:-30s}
@media (prefers-color-scheme: light){.sky{fill:#f6f1e3}.shelf{stroke:#183e32}.f0{fill:#7f92bd}.f1{fill:#d08d7a}.f2{fill:#e2c386}.f3{fill:#9aa982}.f4{fill:#6f8b80}}
@media (max-aspect-ratio: 3/2){.wide{display:none}.phone{display:inline;opacity:.4}}
${frames}
</style>
<rect class="sky" x="-800" y="-800" width="3200" height="2500"/>
<g class="late"><g class="wide"><g transform="translate(130 830)">${shelf}${pile}</g><g transform="translate(1470 830) scale(-1 1)">${shelf}${pile}</g></g>
<g class="phone" transform="translate(704 800)">${shelf}${pile}</g></g>
</svg>`
