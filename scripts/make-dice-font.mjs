// Turns the digits of Spectral ExtraBold into three.js's typeface format, for the numbers on the 3D dice.
// Run once from the repo root: node scripts/make-dice-font.mjs  →  assets/fonts/spectral-digits.json
import fs from 'node:fs';
import opentype from 'opentype.js';

const src = 'node_modules/@expo-google-fonts/spectral/800ExtraBold/Spectral_800ExtraBold.ttf';
const font = opentype.parse(fs.readFileSync(src).buffer);
const r = v => Math.round(v);

const glyphs = {};
for (const ch of '0123456789') {
    const g = font.charToGlyph(ch);
    // typeface.js puts the end point before the control points.
    const o = g.path.commands.map(c =>
        c.type === 'M' ? `m ${r(c.x)} ${r(c.y)}`
        : c.type === 'L' ? `l ${r(c.x)} ${r(c.y)}`
        : c.type === 'Q' ? `q ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)}`
        : c.type === 'C' ? `b ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)}`
        : '').filter(Boolean).join(' ');
    const bb = g.getBoundingBox();
    glyphs[ch] = { ha: r(g.advanceWidth), x_min: r(bb.x1), x_max: r(bb.x2), o };
}

fs.mkdirSync('assets/fonts', { recursive: true });
fs.writeFileSync('assets/fonts/spectral-digits.json', JSON.stringify({
    glyphs, familyName: 'Spectral', ascender: font.ascender, descender: font.descender,
    underlinePosition: 0, underlineThickness: 0, resolution: font.unitsPerEm,
    boundingBox: { xMin: 0, yMin: font.descender, xMax: font.unitsPerEm, yMax: font.ascender },
    original_font_information: { format: 0, fontFamily: 'Spectral' },
}));
console.log('wrote assets/fonts/spectral-digits.json');
