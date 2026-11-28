import { litPath } from './phase'

// Le repli, seul visible sur mobile ou sans GPU : une scène finie, même immobile.
const STARS = [
  [140, 120], [310, 70], [470, 190], [620, 60], [760, 150], [905, 90], [1040, 210], [220, 300], [90, 480], [380, 520],
  [560, 400], [840, 480], [1180, 560], [1380, 640], [1320, 90], [1500, 330], [1120, 760], [700, 700], [260, 760], [1460, 820],
]

export const backdropSvg = (f: number): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
<style>
.sky{fill:#05060b}.star{fill:#d6dcff}.disc{fill:#151824}.lit{fill:#e4ddcb}.sea{fill:#8d887c;opacity:.34}.halo{stop-color:#ece6d6}.orbit{fill:none;stroke:#ece6d6;stroke-opacity:.16}.sat{fill:#aebfff}
@media (prefers-color-scheme: light){.sky{fill:#f6f1e3}.star{fill:none}.disc{fill:#c9cfbd}.lit{fill:#fcf9ef;stroke:#183e32;stroke-width:1.4}.sea{fill:#183e32;opacity:.12}.halo{stop-color:#f6f1e3}.orbit{stroke:#a5b1a1;stroke-opacity:.7}.sat{fill:#b94728}}
.a{animation:tw 7s ease-in-out infinite}.b{animation:tw 11s ease-in-out infinite}
.o1{animation:turn 90s linear infinite}.o2{animation:turn 140s linear infinite reverse}
@keyframes tw{0%,100%{opacity:.9}50%{opacity:.45}}
@keyframes turn{to{transform:rotate(360deg)}}
/* Le temps que le GPU prenne la main, seul le ciel se voit */.late{animation:late 1.2s ease-out 4s backwards}@keyframes late{from{opacity:0}to{opacity:1}}
</style>
<defs><radialGradient id="h"><stop class="halo" offset=".5" stop-opacity=".12"/><stop class="halo" offset="1" stop-opacity="0"/></radialGradient><clipPath id="c"><path d="${litPath(f, 120)}"/></clipPath></defs>
<rect class="sky" x="-800" y="-800" width="3200" height="2500"/>
<g class="late">
${STARS.map(([x, y], i) => `<circle class="star ${i % 2 ? 'a' : 'b'}" cx="${x}" cy="${y}" r="${i % 3 ? 1 : 1.5}" opacity=".7"/>`).join('')}
<svg width="1600" height="900" viewBox="0 0 400 400" preserveAspectRatio="xMaxYMin meet"><g transform="translate(290 130) scale(.62)">
<circle r="230" fill="url(#h)"/><circle class="disc" r="120"/><path class="lit" d="${litPath(f, 120)}"/>
<g class="sea" clip-path="url(#c)"><ellipse cx="-34" cy="-38" rx="38" ry="30"/><ellipse cx="30" cy="-26" rx="26" ry="22"/><ellipse cx="46" cy="14" rx="20" ry="26"/><ellipse cx="-56" cy="26" rx="22" ry="34"/><circle cx="8" cy="78" r="9"/><circle cx="-12" cy="52" r="6"/></g>
<g transform="rotate(-17) scale(1 .41)"><g class="o1"><circle class="orbit" r="156"/><circle class="sat" cx="156" r="5"/></g></g>
<g transform="rotate(20) scale(1 .3)"><g class="o2"><circle class="orbit" r="196"/><circle class="sat" cx="-196" r="5"/></g></g>
</g></svg></g></svg>`
