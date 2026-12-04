// Builds data/generated/*.json from the Foundry pf2e system (English, mechanics) and Pathfinder-fr (French text).
// Run: npm run import-data   (needs git and Node 23.6+; downloads into .cache/)
// The output is gitignored: the French translations may not be redistributed without permission.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { isRemaster, parseFr, toAncestry, toBackground, toClass, toHeritage, type Fr } from './pf2-transform.ts';

const SOURCES = {
    en: { url: 'https://github.com/foundryvtt/pf2e', ref: 'pf2e-8.7.2', dir: '.cache/pf2e', packs: 'packs/pf2e' },
    fr: { url: 'https://gitlab.com/pathfinder-fr/foundryvtt-pathfinder2-fr.git', ref: 'a4154da3e35f3fc6727c4eb1b91fb62f4710c9e5', dir: '.cache/pf2-fr', packs: 'data' },
};
const PACKS = ['ancestries', 'heritages', 'backgrounds', 'classes'];
const OUT = 'data/generated';

const git = (...args: string[]) => execFileSync('git', args, { stdio: 'inherit' });

function fetchSource({ url, ref, dir, packs }: (typeof SOURCES)['en']) {
    if (!existsSync(dir)) git('clone', '--quiet', '--filter=blob:none', '--sparse', '--no-checkout', url, dir);
    git('-C', dir, 'sparse-checkout', 'set', ...PACKS.map(p => `${packs}/${p}`));
    git('-C', dir, 'fetch', '--quiet', '--depth', '1', 'origin', ref);
    git('-C', dir, '-c', 'advice.detachedHead=false', 'checkout', '--quiet', 'FETCH_HEAD');
}

const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap(f => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

function readPack(pack: string) {
    const enDir = join(SOURCES.en.dir, SOURCES.en.packs, pack);
    const frDir = join(SOURCES.fr.dir, SOURCES.fr.packs, pack);
    const docs = walk(enDir)
        .filter(f => f.endsWith('.json') && !basename(f).startsWith('_'))
        .map(f => ({ slug: basename(f, '.json'), doc: JSON.parse(readFileSync(f, 'utf8')) }))
        .filter(({ doc }) => isRemaster(doc));
    const fr = (id: string): Fr | undefined => {
        const f = join(frDir, `${id}.htm`);
        return existsSync(f) ? parseFr(readFileSync(f, 'utf8')) : undefined;
    };
    return docs.map(d => ({ ...d, fr: fr(d.doc._id) }));
}

const byName = <T extends { name: string }>(list: T[]) => list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));

fetchSource(SOURCES.en);
fetchSource(SOURCES.fr);

const out = {
    ancestries: byName(readPack('ancestries').map(d => toAncestry(d.doc, d.slug, d.fr))),
    heritages: byName(readPack('heritages').map(d => toHeritage(d.doc, d.fr))),
    backgrounds: byName(readPack('backgrounds').map(d => toBackground(d.doc, d.fr))),
    classes: byName(readPack('classes').map(d => toClass(d.doc, d.fr))),
};

mkdirSync(OUT, { recursive: true });
for (const [name, list] of Object.entries(out)) {
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify(list));
    console.log(`${name}: ${list.length} entries`);
}
writeFileSync(join(OUT, 'meta.json'), JSON.stringify({ en: SOURCES.en.ref, fr: SOURCES.fr.ref, generated: new Date().toISOString() }));
