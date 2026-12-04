import { expect, test } from '@jest/globals';
import {
    abilityMods, builtCharacter, checkPrereqs, chosenBoosts, classRanks, featSlots, featsForSlot, GameData, Origins,
    skillRanks, splitPrereq,
} from './build';
import { Build, newCharacter } from '../types/character';
import type { Ancestry, Background, Feat, PfClass } from '../scripts/pf2-transform';

const ALL = ['FOR', 'DEX', 'CON', 'INT', 'SAG', 'CHA'] as const;
const base = { name: '', nameEn: '', rarity: 'common', source: '', description: '' };
const elf = { ...base, id: 'elf', slug: 'elf', hp: 6, size: 'med', speed: 30, boosts: [['DEX'], ['INT'], [...ALL]], flaws: ['CON'], traits: [], vision: '' } as Ancestry;
const acolyte = { ...base, id: 'aco', boosts: [['INT', 'SAG'], [...ALL]], skills: ['religion'], lores: ['Scribing Lore'], feats: [] } as Background;
const fighter = {
    ...base, id: 'fig', slug: 'fighter', hp: 10, keyAbility: ['FOR', 'DEX'], perception: 2, saves: { fortitude: 2, reflex: 2, will: 1 },
    skills: [], skillChoices: [['acrobaties', 'athletisme']], additionalSkills: 3, attacks: {}, defenses: {}, spellcasting: 0,
    featLevels: { ancestry: [1, 5], class: [1, 2], general: [3], skill: [2] }, skillIncreaseLevels: [3, 5, 7],
    features: [{ level: 3, name: 'Bravoure', ranks: { will: 2 } }, { level: 9, name: 'Endurci', ranks: { fortitude: 3 } }],
} as unknown as PfClass;
const o: Origins = { ancestry: elf, background: acolyte, cls: fighter };
const build = (b: Partial<Build>): Build => ({ boosts: {}, skills: {}, feats: {}, ...b });

test('boosts: fixed slots forced, repeats and illegal picks dropped', () => {
    expect(chosenBoosts(build({ boosts: { ancestry: [null, null, 'DEX'] } }), 'ancestry', o)).toEqual(['DEX', 'INT', null]);
    expect(chosenBoosts(build({ boosts: { background: ['FOR', 'CHA'] } }), 'background', o)).toEqual([null, 'CHA']);
});

test('ability modifiers: flaws, level-1 boosts, partial boosts above +4', () => {
    const b = build({ boosts: { ancestry: [null, null, 'FOR'], background: ['INT', 'FOR'], class: ['FOR'], 1: ['FOR', 'DEX', 'CON', 'SAG'], 5: ['FOR'], 10: ['FOR'] } });
    expect(abilityMods(b, o, 1).mods).toMatchObject({ FOR: 4, DEX: 2, INT: 2, CON: 0, SAG: 1 });
    expect(abilityMods(b, o, 5).mods.FOR).toBe(4); // partial
    expect(abilityMods(b, o, 5).partial.has('FOR')).toBe(true);
    expect(abilityMods(b, o, 10).mods.FOR).toBe(5); // two partials
});

test('class ranks follow class features by level', () => {
    expect(classRanks(fighter, 1)).toEqual({ perception: 2, fortitude: 2, reflex: 2, will: 1 });
    expect(classRanks(fighter, 9)).toEqual({ perception: 2, fortitude: 3, reflex: 2, will: 2 });
});

test('skills: background, class choice, free picks limited by INT, capped increases', () => {
    const b = build({ boosts: { background: ['INT'] }, skills: { choice: ['athletisme'], free: ['religion', 'vol', 'arcanes', 'nature', 'survie', 'societe', 'medecine'], 3: ['vol'], 5: ['vol'], 7: ['vol'] } });
    const r1 = skillRanks(b, o, 1);
    expect(r1).toMatchObject({ religion: 1, athletisme: 1, vol: 1 });
    expect(Object.keys(r1)).toHaveLength(2 + 3 + 2); // granted + 3 + INT (elf +1, background +1); religion repeat skipped
    expect(skillRanks(b, o, 5).vol).toBe(2); // expert at 3, master not before 7
    expect(skillRanks(b, o, 7).vol).toBe(3);
});

test('feat slots and options', () => {
    expect(featSlots(fighter, 3).map(s => s.key)).toEqual(['ancestry-1', 'class-1', 'class-2', 'skill-2', 'general-3']);
    const feats = [
        { ...base, id: 'a', category: 'ancestry', level: 1, traits: ['elf'], prerequisites: [] },
        { ...base, id: 'b', category: 'ancestry', level: 1, traits: ['dwarf'], prerequisites: [] },
        { ...base, id: 'c', category: 'class', level: 2, traits: ['archetype'], prerequisites: [] },
        { ...base, id: 'd', category: 'skill', level: 1, traits: ['general', 'skill'], prerequisites: [] },
    ] as Feat[];
    expect(featsForSlot({ key: 'ancestry-1', category: 'ancestry', level: 1 }, o, feats).map(f => f.id)).toEqual(['a']);
    expect(featsForSlot({ key: 'class-2', category: 'class', level: 2 }, o, feats).map(f => f.id)).toEqual(['c']);
    expect(featsForSlot({ key: 'general-3', category: 'general', level: 3 }, o, feats).map(f => f.id)).toEqual(['d']);
});

test('prerequisites: skill ranks, feats, abilities, unknown text', () => {
    expect(splitPrereq('master in Crafting, Quick Repair')).toEqual(['master in Crafting', 'Quick Repair']);
    expect(splitPrereq('expert in Acrobatics, Athletics, or Thievery')).toEqual(['expert in Acrobatics, Athletics, or Thievery']);
    const ctx = { mods: { FOR: 3, DEX: 0, CON: 0, INT: 0, SAG: 0, CHA: 0 }, skills: { artisanat: 3, athletisme: 2 }, featNames: new Set(['quick repair']) };
    const fr = (en: string) => (en === 'quick repair' ? 'Réparation rapide' : en === 'magical crafting' ? 'Artisanat magique' : undefined);
    const feat = (p: string[]) => ({ prerequisites: p }) as Feat;
    expect(checkPrereqs(feat(['master in Crafting, Quick Repair']), ctx, fr)).toEqual([
        { text: 'maître en Artisanat', status: 'met' }, { text: 'Réparation rapide', status: 'met' },
    ]);
    expect(checkPrereqs(feat(['expert in Acrobatics, Athletics, or Thievery']), ctx, fr)[0].status).toBe('met');
    expect(splitPrereq('Prepare Elemental Medicine; expert in Crafting, Herbalism Lore, or Medicine')).toEqual(['Prepare Elemental Medicine', 'expert in Crafting, Herbalism Lore, or Medicine']);
    expect(checkPrereqs(feat(['expert in Crafting, Herbalism Lore, or Medicine']), ctx, fr)[0]).toEqual({ text: 'expert en Artisanat ou Médecine ou Herbalism Lore', status: 'met' });
    expect(checkPrereqs(feat(['expert in Medicine or Herbalism Lore']), ctx, fr)[0].status).toBe('unknown');
    expect(checkPrereqs(feat(['Magical Crafting', 'Strength +4', 'low-light vision']), ctx, fr).map(c => c.status)).toEqual(['unmet', 'unmet', 'unknown']);
});

test('builtCharacter derives the sheet only once a class is chosen', () => {
    const data = { ancestries: [elf], heritages: [], backgrounds: [acolyte], classes: [fighter], feats: [] } as GameData;
    const c = newCharacter();
    expect(builtCharacter(c, data).built).toBe(false);
    const built = builtCharacter({ ...c, niveau: 3, origins: { ancestry: 'elf', background: 'aco', class: 'fig' }, saves: { volonte: { mastery: 'légendaire', bonusEquip: 1 } } }, data);
    expect(built.saves.volonte).toEqual({ mastery: 'expert', bonusEquip: 1 }); // rank from class, item bonus kept
    expect(built.lores[0]).toMatchObject({ name: 'Scribing Lore', mastery: 'qualifié' });
    expect(built.maxHp).toBe(6 + (10 - 1) * 3); // elf CON flaw
});
