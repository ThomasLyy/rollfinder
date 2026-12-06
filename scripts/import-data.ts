// Builds data/generated/*.json from the Foundry pf2e system (English, mechanics) and Pathfinder-fr (French text).
// Run: npm run import-data   (needs git and Node 24+; downloads into .cache/)
// The output is gitignored: the French translations may not be redistributed without permission.
/// <reference types="node" />
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
    FEAT_CATEGORIES, INVENTORY_TYPES, toItem, isMundane, isRemaster, parseFr, toAncestry, toArmor, toBackground, toClass, toClassFeature, toFeat, toHeritage, toShield, toSpell, toWeapon,
    traitKey, type ClassFeatureInfo, type Fr,
} from './pf2-transform.ts';

const SOURCES = {
    en: { url: 'https://github.com/foundryvtt/pf2e', ref: 'pf2e-8.7.2', dir: '.cache/pf2e', packs: 'packs/pf2e' },
    fr: { url: 'https://gitlab.com/pathfinder-fr/foundryvtt-pathfinder2-fr.git', ref: 'a4154da3e35f3fc6727c4eb1b91fb62f4710c9e5', dir: '.cache/pf2-fr', packs: 'data' },
};
const PACKS = ['ancestries', 'heritages', 'backgrounds', 'classes', 'class-features', 'feats', 'equipment', 'spells'];
const OUT = 'data/generated';

const git = (...args: string[]) => execFileSync('git', args, { stdio: 'inherit' });

function fetchSource({ url, ref, dir, packs }: (typeof SOURCES)['en'], extra: string[] = []) {
    if (!existsSync(dir)) git('clone', '--quiet', '--filter=blob:none', '--sparse', '--no-checkout', url, dir);
    git('-C', dir, 'sparse-checkout', 'set', '--no-cone', ...PACKS.map(p => `/${packs}/${p}/`), ...extra);
    git('-C', dir, 'fetch', '--quiet', '--depth', '1', 'origin', ref);
    git('-C', dir, '-c', 'advice.detachedHead=false', 'checkout', '--quiet', 'FETCH_HEAD');
}

const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap(f => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

function readPack(pack: string, remasterOnly = true) {
    const enDir = join(SOURCES.en.dir, SOURCES.en.packs, pack);
    const frDir = join(SOURCES.fr.dir, SOURCES.fr.packs, pack);
    const docs = walk(enDir)
        .filter(f => f.endsWith('.json') && !basename(f).startsWith('_'))
        .map(f => ({ slug: basename(f, '.json'), doc: JSON.parse(readFileSync(f, 'utf8')) }))
        .filter(({ doc }) => !remasterOnly || isRemaster(doc));
    // French files are "<id>.htm" or "<prefix>-<id>.htm" (class features); index them by the trailing id.
    const frFiles = new Map(existsSync(frDir)
        ? readdirSync(frDir).flatMap(f => { const m = /([A-Za-z0-9]{16})\.htm$/.exec(f); return m ? [[m[1], join(frDir, f)] as const] : []; })
        : []);
    const fr = (id: string): Fr | undefined => {
        const f = frFiles.get(id);
        return f ? parseFr(readFileSync(f, 'utf8')) : undefined;
    };
    return docs.map(d => ({ ...d, fr: fr(d.doc._id) }));
}

const byName = <T extends { name: string }>(list: T[]) => list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));

fetchSource(SOURCES.en);
fetchSource(SOURCES.fr, ['/lang/fr.json']);

// Class features are only looked up (by id or English name), never listed; remaster wins on a name clash.
const features = new Map<string, ClassFeatureInfo>();
const byTag = new Map<string, Map<string, ClassFeatureInfo>>(); // choice options by tag, then English name
for (const { doc, fr } of readPack('class-features', false).sort((a, b) => Number(isRemaster(a.doc)) - Number(isRemaster(b.doc)))) {
    const info = toClassFeature(doc, fr);
    features.set(doc._id, info);
    features.set(doc.name, info);
    for (const tag of info.tags) {
        if (!byTag.has(tag)) byTag.set(tag, new Map());
        byTag.get(tag)!.set(doc.name, info);
    }
}

const feats = byName(readPack('feats').filter(d => (FEAT_CATEGORIES as readonly string[]).includes(d.doc.system.category)).map(d => toFeat(d.doc, d.fr)));
const featIds = new Map(feats.flatMap(f => [[f.id, f.id], [f.nameEn, f.id]]));

const frUi = JSON.parse(readFileSync(join(SOURCES.fr.dir, 'lang/fr.json'), 'utf8')).PF2E ?? {};
const frLanguage = (slug: string) => frUi.Actor?.Creature?.Language?.[slug] ?? slug;

const out = {
    ancestries: byName(readPack('ancestries').map(d => toAncestry(d.doc, d.slug, d.fr, frLanguage))),
    heritages: byName(readPack('heritages').map(d => toHeritage(d.doc, d.slug, d.fr, ref => featIds.get(ref)))),
    backgrounds: byName(readPack('backgrounds').map(d => toBackground(d.doc, d.fr, ref => featIds.get(ref)))),
    classes: byName(readPack('classes').map(d => toClass(d.doc, d.slug, d.fr, ref => features.get(ref),
        tag => byName([...(byTag.get(tag)?.values() ?? [])])))),
    feats,
};

const equipmentPack = readPack('equipment');
const gear = equipmentPack.filter(d => isMundane(d.doc, d.slug));
const items = byName(equipmentPack.filter(d => INVENTORY_TYPES.includes(d.doc.type)).map(d => toItem(d.doc, d.fr)));
const equipment = {
    weapons: byName(gear.filter(d => d.doc.type === 'weapon' && ['simple', 'martial', 'advanced', 'unarmed'].includes(d.doc.system.category))
        .map(d => toWeapon(d.doc, d.fr)).filter(w => w.damageType)),
    armors: byName(gear.filter(d => d.doc.type === 'armor').map(d => toArmor(d.doc, d.fr))),
    shields: byName(gear.filter(d => d.doc.type === 'shield').map(d => toShield(d.doc, d.fr))),
};

const spells = byName(readPack('spells').filter(d => d.doc.type === 'spell' && !d.doc.system.traits?.value?.includes('ritual')).map(d => toSpell(d.doc, d.fr)));

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'spells.json'), JSON.stringify(spells));
console.log(`spells: ${spells.length} entries`);
writeFileSync(join(OUT, 'equipment.json'), JSON.stringify(equipment));
writeFileSync(join(OUT, 'items.json'), JSON.stringify(items));
console.log(`items: ${items.length} entries`);
console.log(`equipment: ${equipment.weapons.length} weapons, ${equipment.armors.length} armors, ${equipment.shields.length} shields`);
for (const [name, list] of Object.entries(out)) {
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify(list));
    console.log(`${name}: ${list.length} entries`);
}
// Small files the sheet needs at startup, so the full feat list can load lazily.
writeFileSync(join(OUT, 'feat-effects.json'), JSON.stringify(Object.fromEntries(out.feats.filter(f => f.effects.length).map(f => [f.id, f.effects]))));
const traitSlugs = new Set([
    ...[...out.feats, ...equipment.weapons, ...equipment.armors, ...equipment.shields, ...spells, ...items].flatMap(f => f.traits),
    ...spells.flatMap(s => [...s.traditions, ...s.damage.map(d => d.type)]),
]);
writeFileSync(join(OUT, 'traits.json'), JSON.stringify(Object.fromEntries([...traitSlugs].flatMap(t => frUi[traitKey(t)] ? [[t, frUi[traitKey(t)]]] : []))));
