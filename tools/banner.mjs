// Draws the README banner from the library's own pieces, once for pale pages and once for dark ones.
import { writeFileSync } from 'node:fs';
import { trimSVG, TRIM_CSS } from '../src/trims.js';
import { ornament } from '../src/ornaments.js';

for (const tone of ['light', 'dark']) {
  const W = 1200, H = 360, ink = tone === 'dark' ? '#f4f1ea' : '#1b1a17', soft = tone === 'dark' ? '#a8a49a' : '#6b675e', bg = tone === 'dark' ? '#131210' : '#fbfaf6';
  const garland = trimSVG('toran', { width: W, tone }).svg.replace('<svg ', '<svg x="0" y="0" ');
  const row = trimSVG('diya-row', { width: W, tone });
  const lamps = row.svg.replace('<svg ', `<svg x="0" y="${H - row.height}" `);
  const inner = (id, x, y, size) => ornament(id, { size }).replace('<svg ', `<svg x="${x}" y="${y}" `);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Toran. Decorations that know the calendar.">
<style>${TRIM_CSS}</style>
<rect width="${W}" height="${H}" rx="22" fill="${bg}"/>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><clipPath id="c"><rect width="${W}" height="${H}" rx="22"/></clipPath><g clip-path="url(#c)">${garland}${lamps}</g></svg>
<text x="600" y="212" text-anchor="middle" font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="92" font-weight="800" letter-spacing="-3" fill="${ink}">toran</text>
<text x="600" y="256" text-anchor="middle" font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="22" fill="${soft}">Decorations that know the calendar.</text>
${inner('marigold', 404, 150, 54)}${inner('diya', 744, 150, 54)}
</svg>`;
  writeFileSync(`assets/banner-${tone}.svg`, svg);
}
console.log('banners written');
