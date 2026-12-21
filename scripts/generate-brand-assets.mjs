/**
 * Regenerates the Percoso brand assets (app icon, Android adaptive layers,
 * monochrome themed icon, favicon, splash icon, logo) from one SVG mark.
 *
 * Usage (Playwright is not a project dependency):
 *   npm i --no-save playwright && npx playwright install chromium
 *   node scripts/generate-brand-assets.mjs assets
 */
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const out = process.argv[2] ?? 'assets';
const BG = '#151618', INK = '#E8E6E1', SIG = '#FF6A2B';
// The mark: one continuous road that winds into a "p". The faint dots at the
// foot are the road already travelled; the signal-orange LED is you, arriving.
const mark = ({ ink = INK, sig = SIG, road = 0.3, halo = true }) => `
<g transform="translate(-2 -7)">
  ${halo ? `<circle cx="52" cy="70" r="12" fill="${sig}" opacity=".2"/>` : ''}
  <path d="M44 84 V52 Q44 34 62 34 Q80 34 80 52 Q80 70 62 70 H56" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M44 93.5 V93.5" stroke="${ink}" stroke-opacity="${road}" stroke-width="6" stroke-linecap="round"/>
  <path d="M44 103 V103" stroke="${ink}" stroke-opacity="${road * 0.55}" stroke-width="6" stroke-linecap="round"/>
  <circle cx="52" cy="70" r="7" fill="${sig}"/>
</g>`;
const svg = ({ size, bg = null, scale = 1, radius = 0, ...m }) => {
  const s = scale, off = 60 - 60 * s;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 120 120">
${bg ? `<rect width="120" height="120" rx="${radius}" fill="${bg}"/>` : ''}
<g transform="translate(${off} ${off}) scale(${s})">${mark(m)}</g></svg>`;
};
const files = {
  'icon.png': svg({ size: 1024, bg: BG, scale: 0.92 }),
  'favicon.png': svg({ size: 48, bg: BG, radius: 22, scale: 1.05 }),
  'android-icon-foreground.png': svg({ size: 1024, scale: 0.85 }),
  'android-icon-background.png': svg({ size: 1024, bg: BG, scale: 0, halo: false, road: 0, ink: BG, sig: BG }),
  'android-icon-monochrome.png': svg({ size: 1024, scale: 0.85, ink: '#FFFFFF', sig: '#FFFFFF', road: 0.45, halo: false }),
  'splash-icon.png': svg({ size: 1024 }),
  'logo.png': svg({ size: 1024, bg: BG, radius: 27, scale: 0.92 }),
};
writeFileSync(`${out}/logo.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<!-- Percoso mark: one continuous road that winds into a p (percorso = path). Faint dots: the road travelled. Orange LED: you, arriving. -->
${mark({})}
</svg>
`);
const b = await chromium.launch();
for (const [name, content] of Object.entries(files)) {
  const size = Number(content.match(/width="(\d+)"/)[1]);
  const p = await b.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<html><body style="margin:0;background:transparent">${content}</body></html>`);
  await p.locator('svg').screenshot({ path: `${out}/${name}`, omitBackground: !content.includes('<rect width="120" height="120" rx="0"') });
  await p.close();
}
await b.close();
console.log('done');
