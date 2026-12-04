// Pure transforms from Foundry pf2e JSON + Pathfinder-fr .htm files to the app's game data.
// Kept free of node: imports so Jest can test it.
import type { StatKey } from '../types/character';

export const statKey: Record<string, StatKey> = { str: 'FOR', dex: 'DEX', con: 'CON', int: 'INT', wis: 'SAG', cha: 'CHA' };

// Foundry skill slugs -> app skill keys (types/character.ts skillList).
export const skillKey: Record<string, string> = {
    acrobatics: 'acrobaties', arcana: 'arcanes', athletics: 'athletisme', crafting: 'artisanat',
    deception: 'duperie', diplomacy: 'diplomatie', intimidation: 'intimidation', medicine: 'medecine',
    nature: 'nature', occultism: 'occultisme', performance: 'representation', religion: 'religion',
    society: 'societe', stealth: 'discretion', survival: 'survie', thievery: 'vol',
};

export type Fr = { name: string; description: string };

// Pathfinder-fr entry: "Nom: …" header, French HTML between "-- Desc (fr) --" and "-- End desc ---".
export function parseFr(htm: string): Fr {
    const text = htm.replace(/\r\n/g, '\n');
    const name = /^Nom: (.*)$/m.exec(text)?.[1].trim() ?? '';
    const desc = /^-- Desc \(fr\) --\n([\s\S]*?)^-- End desc ---/m.exec(text)?.[1] ?? '';
    return { name, description: desc.trim() };
}

const entities: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', ndash: '–', mdash: '—', hellip: '…' };

// Foundry HTML with enrichers -> readable plain text with paragraph breaks.
// shortcut: enrichers without a {label} keep only their first argument; render them properly if text quality matters.
export function htmlToText(html: string): string {
    return html
        .replace(/<p>\s*(<em>)?\s*@UUID\[Compendium\.pf2e\.journals[^\]]*\](\{[^}]*\})?\s*(<\/em>)?\s*<\/p>/g, '') // lone link to a Foundry journal page
        .replace(/\[\[\/\w+ ([^\]]*)\]\](?:\{([^}]*)\})?/g, (_, roll, label) => label ?? roll.split(/\s#/)[0])
        .replace(/@\w+\[([^\]]*)\](?:\{([^}]*)\})?/g, (_, arg: string, label) =>
            label ?? (arg.includes('Compendium.') ? arg.split('.').pop()! : arg.split('|')[0].replace(/^\w+:/, '')))
        .replace(/<li[^>]*>/gi, '• ')
        .replace(/<\/(p|li|h\d|div|ul|ol|tr)>|<br\s*\/?>|<hr\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&(#\d+|\w+);/g, (m, e: string) => e[0] === '#' ? String.fromCharCode(Number(e.slice(1))) : entities[e] ?? m)
        .replace(/[ \t]+/g, ' ')
        .replace(/ *\n */g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

const boostList = (boosts: Record<string, { value: string[] }> | undefined): StatKey[][] =>
    Object.values(boosts ?? {}).map(b => b.value.map(v => statKey[v])).filter(b => b.length > 0);

const common = (doc: any, fr: Fr | undefined) => ({
    id: doc._id as string,
    name: fr?.name || doc.name,
    nameEn: doc.name as string,
    rarity: doc.system.traits?.rarity ?? 'common',
    source: doc.system.publication?.title ?? '',
    description: htmlToText(fr?.description || doc.system.description?.value || ''),
});

export const isRemaster = (doc: any) => doc.system?.publication?.remaster === true;

export function toAncestry(doc: any, slug: string, fr?: Fr) {
    const s = doc.system;
    return {
        ...common(doc, fr), slug,
        hp: s.hp as number, size: s.size as string, speed: s.speed as number,
        boosts: boostList(s.boosts), // a slot with all 6 abilities is a free boost
        flaws: boostList(s.flaws).flat(),
        traits: (s.traits?.value ?? []) as string[],
        vision: s.vision as string,
    };
}

export function toHeritage(doc: any, fr?: Fr) {
    return { ...common(doc, fr), ancestry: (doc.system.ancestry?.slug ?? null) as string | null }; // null = versatile heritage
}

export function toBackground(doc: any, fr?: Fr) {
    const s = doc.system;
    return {
        ...common(doc, fr),
        boosts: boostList(s.boosts),
        skills: (s.trainedSkills?.value ?? []).map((k: string) => skillKey[k] ?? k) as string[],
        lores: (s.trainedSkills?.lore ?? []) as string[],
        feats: Object.values(s.items ?? {}).map((i: any) => i.name as string),
    };
}

export function toClass(doc: any, fr?: Fr) {
    const s = doc.system;
    return {
        ...common(doc, fr),
        hp: s.hp as number,
        keyAbility: (s.keyAbility?.value ?? []).map((k: string) => statKey[k]) as StatKey[],
        perception: s.perception as number, // rank: 0 untrained … 4 legendary
        saves: s.savingThrows as { fortitude: number; reflex: number; will: number },
        skills: (s.trainedSkills?.value ?? []).map((k: string) => skillKey[k] ?? k) as string[],
        additionalSkills: (s.trainedSkills?.additional ?? 0) as number,
        attacks: s.attacks as Record<string, unknown>,
        defenses: s.defenses as Record<string, number>,
        spellcasting: s.spellcasting as number,
        featLevels: {
            ancestry: s.ancestryFeatLevels?.value ?? [], class: s.classFeatLevels?.value ?? [],
            general: s.generalFeatLevels?.value ?? [], skill: s.skillFeatLevels?.value ?? [],
        } as Record<'ancestry' | 'class' | 'general' | 'skill', number[]>,
        skillIncreaseLevels: (s.skillIncreaseLevels?.value ?? []) as number[],
    };
}

export type Ancestry = ReturnType<typeof toAncestry>;
export type Heritage = ReturnType<typeof toHeritage>;
export type Background = ReturnType<typeof toBackground>;
export type PfClass = ReturnType<typeof toClass>;
