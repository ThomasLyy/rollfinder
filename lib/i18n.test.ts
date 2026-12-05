import { expect, test } from '@jest/globals';
import fs from 'node:fs';
import path from 'node:path';
import { en } from '../constants/en';

// Every text literal given to t(…) (both sides of a ternary, not the values it compares).
function keysIn(code: string): string[] {
    const keys: string[] = [];
    for (const m of code.matchAll(/(?<![\w.])t\(/g)) {
        let i = m.index! + 2, depth = 1, brace = 0;
        while (i < code.length && depth > 0) {
            const ch = code[i];
            if (ch === '"' || ch === "'" || ch === '`') {
                let j = i + 1, s = '';
                while (j < code.length && code[j] !== ch) { if (code[j] === '\\') { s += code[j + 1]; j += 2; continue; } s += code[j++]; }
                const compared = /[!=]==\s*$/.test(code.slice(0, i)) || /^\s*[!=]==/.test(code.slice(j + 1));
                if (depth === 1 && brace === 0 && !compared && /[A-Za-zÀ-ÿ]/.test(s) && !s.includes('${')) keys.push(s);
                i = j + 1; continue;
            }
            if (ch === '(') depth++;
            else if (ch === ')') depth--;
            else if (ch === '{') brace++;
            else if (ch === '}') brace--;
            else if (ch === ',' && depth === 1 && brace === 0) break; // end of the first argument
            i++;
        }
    }
    return keys;
}

const sources = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? sources(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) && !e.name.includes('.test.') ? [path.join(dir, e.name)] : []);

test('every t() text has an English translation', () => {
    const root = path.join(__dirname, '..');
    const missing = ['app', 'components', 'hooks', 'utils', 'types', 'data', 'lib']
        .flatMap(d => sources(path.join(root, d)))
        .flatMap(f => keysIn(fs.readFileSync(f, 'utf8')).filter(k => !(k in en)).map(k => `${path.relative(root, f)}: ${k}`));
    expect(missing).toEqual([]);
});
