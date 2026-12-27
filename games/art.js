// Small, self-contained illustrations for the game picker.
const grid = (n, size, fill) =>
  Array.from({ length: n * n }, (_, k) => {
    const x = k % n,
      y = Math.floor(k / n);
    return `<rect x="${x * size}" y="${y * size}" width="${size - 2}" height="${size - 2}" rx="${n === 4 ? 4 : 1}" fill="${fill(x, y, k)}"/>`;
  }).join("");
const token = (x, y, c) => `<g transform="translate(${x} ${y})">
<ellipse cy="4" rx="13" ry="6" fill="#0a0929" opacity=".6"/>
<path d="M-11 0Q-6-7-5-15H5Q6-7 11 0Q0 8-11 0" fill="${c}"/>
<circle cy="-18" r="9" fill="${c}"/><circle cx="-3" cy="-21" r="3" fill="white" opacity=".6"/>
<path d="M-10-2 Q0 4 10-2" stroke="#fff" stroke-opacity=".5" fill="none"/></g>`;
const symbols = ["+", "−", "×", "="];
const art = [
  `<g transform="translate(0 20)"><path d="M14 40L78 8 145 40V50L81 83 14 50Z" fill="#874631"/>
<g transform="matrix(.75 .36 -.72 .37 78 8)">${grid(9, 10, (x, y) => ((x >= 3 && x <= 5) || (y >= 3 && y <= 5) ? "#ffe7bf" : y < 3 ? (x < 3 ? "#ff8658" : "#a29cff") : x < 3 ? "#5ecbac" : "#ffd367"))}</g>
${token(48, 55, "#3bd1aa")}${token(87, 38, "#ff7747")}${token(102, 64, "#ffcd4f")}</g>`,
  `<g transform="matrix(.92 .42 -.92 .42 80 53)">${grid(6, 14, (x, y) => ((x + y) % 2 ? "#584282" : "#c5adfe"))}</g>
<path d="M51 91Q52 70 76 51L66 48 50 58 41 48 64 22 62 8 77 17Q111 18 111 71V91Z" fill="#ad89ea" stroke="#eadcff" stroke-width="3" stroke-linejoin="round"/>
<path d="M77 17Q100 29 94 56L84 89H52Q56 67 76 51L66 48 50 58 41 48 64 22 62 8Z" fill="#eee2ff"/>
<circle cx="65" cy="32" r="3" fill="#3d2461"/><rect x="45" y="89" width="72" height="11" rx="5" fill="#d4b7ff"/>`,
  `<g transform="rotate(-13 80 65) translate(34 19)"><rect width="100" height="100" x="-6" y="-3" rx="12" fill="#167870"/><rect width="100" height="100" x="-6" y="-7" rx="12" fill="#113938" stroke="#53e5ba"/>${grid(4, 22, (x, y, k) => ([0, 3, 6, 9, 10, 12].includes(k) ? "#72ffe0" : "#28605e"))}</g>`,
  `<g fill="none" stroke="#ffca42" transform="translate(80 66)"><circle r="43" opacity=".35" stroke-width="2"/><circle r="52" opacity=".55" stroke-width="3" stroke-dasharray="2 9"/><circle r="33" opacity=".6" stroke-width="5" stroke-dasharray="36 16"/></g><path d="M93 6L42 73H75L64 123 120 50H86Z" fill="#d58217"/><path d="M93 3L39 68H70L64 118 115 46H83Z" fill="#ffde70"/><path d="M93 3L39 68 78 54Z" fill="#fff8db"/>`,
  `<g transform="rotate(13 80 64)">${symbols.map((s, i) => `<g transform="translate(${34 + (i % 2) * 49} ${17 + Math.floor(i / 2) * 49})"><rect y="4" width="44" height="44" rx="10" fill="#3353a4"/><rect width="44" height="44" rx="10" fill="${i === 3 ? "#fff1bd" : "#96cdff"}"/><text x="22" y="33" font-family="Arial" font-size="34" font-weight="bold" fill="#192e63" text-anchor="middle">${s}</text></g>`).join("")}</g>`,
];
export const illustration = (i) =>
  `<svg class="art" viewBox="0 0 160 132" aria-hidden="true">${art[i]}</svg>`;
