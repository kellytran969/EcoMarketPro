// Generates one placeholder SVG per product into client/public/images/.
// Run: node scripts/gen-images.js   (run from the client/ directory)
const fs = require('fs');
const path = require('path');
const { products } = require('../../server/src/data/products');

const PALETTES = {
  grocery: ['#e8f5e9', '#a5d6a7', '#2f7d4f'],
  reusable: ['#e0f2f1', '#80cbc4', '#00695c'],
  home: ['#fff8e1', '#ffe082', '#8d6e00'],
  'personal-care': ['#fce4ec', '#f48fb1', '#880e4f'],
};

const LEAF =
  '<path d="M200 300c-70-35-105-90-105-155 0-75 50-105 105-105 55 0 105 30 105 105 0 65-35 120-105 155z" fill="__ACCENT__" opacity="0.35"/>' +
  '<path d="M200 70v210M200 150l-45-32M200 200l45-32" stroke="__ACCENT__" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.9"/>';

function initials(name) {
  return name
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function svgFor(product) {
  const [bg, mid, accent] = PALETTES[product.category] || PALETTES.grocery;
  const leaf = LEAF.replaceAll('__ACCENT__', accent);
  const words = product.name.split(/[\s,]+/).filter(Boolean);
  const line1 = words.slice(0, 3).join(' ');
  const line2 = words.slice(3, 6).join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="${product.name}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${bg}"/>
      <stop offset="1" stop-color="${mid}"/>
    </linearGradient>
  </defs>
  <rect width="400" height="400" fill="url(#g)"/>
  ${leaf}
  <text x="200" y="180" text-anchor="middle" font-family="Georgia, serif" font-size="72" font-weight="bold" fill="${accent}">${initials(product.name)}</text>
  <rect x="40" y="300" width="320" height="72" rx="12" fill="#ffffff" opacity="0.85"/>
  <text x="200" y="328" text-anchor="middle" font-family="Verdana, sans-serif" font-size="20" font-weight="bold" fill="#22301f">${line1}</text>
  <text x="200" y="354" text-anchor="middle" font-family="Verdana, sans-serif" font-size="18" fill="#5b6a57">${line2}</text>
</svg>`;
}

const outDir = path.join(__dirname, '..', 'public', 'images', 'products');
fs.mkdirSync(outDir, { recursive: true });
for (const p of products) {
  fs.writeFileSync(path.join(outDir, `${p.slug}.svg`), svgFor(p));
}
// eslint-disable-next-line no-console
console.log(`Generated ${products.length} product images in ${outDir}`);
