// Builds every rAiads app icon from rAiads/assets/rAIads/rAIads_icon.svg (the "Ai" mark + megaphone on black).
// usage (needs @resvg/resvg-js, kept OUT of the app's dependencies: install it in a temp folder and run from there):
//   node make-icons.js C:\Users\DELL.CC\Desktop\rAiad\rAiads\assets\rAIads\rAIads_icon.svg C:\Users\DELL.CC\Desktop\rAiad_Mobile
// then `npx expo prebuild --platform android` copies them into android/.
const fs = require('fs');
const path = require('path');
const { Resvg } = require('@resvg/resvg-js');

const [src, mobile] = process.argv.slice(2);
const svg = fs.readFileSync(src, 'utf8');
const defs = svg.match(/<defs>[\s\S]*?<\/defs>/)[0];
const art = svg.match(/<g transform="translate\(-104,34\) scale\(0\.48\)">[\s\S]*<\/g>/)[0];

// The mark's box in the 512 space of the source: x 40..477, y 111..404
const CX = 258.5, CY = 257.5;

const white = (s) => s.replace(/(fill|stroke)="(url\(#\w+\)|#[0-9A-Fa-f]{3,6})"/g, '$1="#FFFFFF"');

function render(size, { scale, bg = null, mono = false }) {
  const f = (size / 512) * scale;
  const tx = size / 2 - CX * f, ty = size / 2 - CY * f;
  const body = `<g transform="translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${f.toFixed(5)})">${mono ? white(art) : art}</g>`;
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${defs}${bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : ''}${body}</svg>`;
  return new Resvg(doc, { fitTo: { mode: 'width', value: size } }).render().asPng();
}

const out = (rel, png) => {
  const file = path.join(mobile, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, png);
  console.log(rel, png.length, 'bytes');
};

// Full square icon (iOS, legacy Android, Play Store): a little margin for rounded masks
out('assets/images/icon.png', render(1024, { scale: 0.86, bg: '#000000' }));
out('assets/store/play-store-icon-512.png', render(512, { scale: 0.86, bg: '#000000' }));
// Adaptive icon: the whole mark inside the 66/108 safe circle (launchers crop the rest)
out('assets/images/android-icon-foreground.png', render(1024, { scale: 0.6 }));
out('assets/images/android-icon-background.png', render(1024, { scale: 0, bg: '#000000' }));
out('assets/images/android-icon-monochrome.png', render(1024, { scale: 0.6, mono: true }));
// Splash (on black) and notification icon (white only, Android tints it)
out('assets/images/splash-icon.png', render(1024, { scale: 1.1 }));
out('assets/images/notification-icon.png', render(96, { scale: 1.1, mono: true }));
out('assets/images/favicon.png', render(48, { scale: 0.95, bg: '#000000' }));
