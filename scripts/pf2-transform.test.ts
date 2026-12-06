import { expect, test } from '@jest/globals';
import { featEffects, htmlToText, parseFr, parseRankValue, toAncestry, toBackground, toSpell, toWeapon } from './pf2-transform';

test('spell header fields come from the French file', () => {
    const fr = parseFr('Name: Heal\r\nNom: Guérison\r\n\r\n-- Desc (en) --\r\nx\r\n-- Desc (fr) --\r\n<p>Vous soignez.</p>\r\n-- End desc ---\r\n\r\n----- Fields -----\r\nRangeEN: varies\r\nRangeFR: variable\r\nTargetFR: 1 créature consentante\r\n');
    const s = toSpell({ _id: 'h', name: 'Heal', system: {
        level: { value: 1 }, traits: { value: [] }, range: { value: 'varies' }, target: { value: '1 willing creature' },
        duration: { value: '1 minute', sustained: true }, area: { type: 'burst', value: 30 },
    } }, fr);
    expect([s.range, s.targets, s.duration, s.area]).toEqual(['variable', '1 créature consentante', 'maintenu 1 minute', 'explosion 9 m']);
});

test('action glyphs become cost markers', () => {
    expect(htmlToText('<p><span class="action-glyph">2</span> (concentrate) Range 30 feet.</p><p><span class="action-glyph">R</span> <span class="action-glyph">1 – 3</span><span class="action-glyph"> </span></p>'))
        .toBe('⟨2⟩ (concentrate) Range 30 feet.\n⟨reaction⟩ ⟨1 to 3⟩');
});

test('spell heightening names damage parts by position, even when the data uses ids', () => {
    const s = toSpell({ _id: 'x', name: 'Disorienting Flash', system: {
        level: { value: 1 }, traits: { value: [] }, damage: { SOCu7FSBr6u7ONAC: { formula: '1d10', type: 'sonic' } },
        heightening: { type: 'interval', interval: 1, damage: { SOCu7FSBr6u7ONAC: '1d10' } },
    } });
    expect(s.heighten).toEqual({ interval: 1, damage: { 0: '1d10' } });
});

test('parseRankValue reads numbers and nested level ternaries', () => {
    expect(parseRankValue(2)).toEqual([[0, 2]]);
    expect(parseRankValue('ternary(gte(@actor.level,15),4,ternary(gte(@actor.level,7),3,2))')).toEqual([[15, 4], [7, 3], [0, 2]]);
    expect(parseRankValue('max(1,@actor.level)')).toBeNull();
});

const feat = (name: string, rules: object[]) => ({ name, system: { rules } });

test('featEffects: chosen save, HP per level, bonus feat, predicated rules skipped', () => {
    // Canny Acumen: the whole path is the choice.
    expect(featEffects(feat('Canny Acumen', [
        { key: 'ChoiceSet', flag: 'cannyAcumen', choices: [{ value: 'system.saves.fortitude.rank' }, { value: 'system.perception.rank' }] },
        { key: 'ActiveEffectLike', mode: 'upgrade', path: '{item|flags.system.rulesSelections.cannyAcumen}', value: 'ternary(gte(@actor.level,17),3,2)' },
    ]))).toEqual([{ type: 'rankChoice', options: ['fortitude', 'perception'], steps: [[17, 3], [0, 2]] }]);
    expect(featEffects(feat('Toughness', [{ key: 'FlatModifier', selector: 'hp', value: '@actor.level' }])))
        .toEqual([{ type: 'hp', perLevel: 1, flat: 0 }]);
    expect(featEffects(feat('General Training', [
        { key: 'ChoiceSet', flag: 'generalTraining', choices: { filter: ['item:trait:general', 'item:level:1'] } },
        { key: 'GrantItem', uuid: '{item|flags.system.rulesSelections.generalTraining}' },
    ]))).toEqual([{ type: 'grantFeat', category: 'general', level: 1 }]);
    expect(featEffects(feat('X', [
        { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.skills.athletics.rank', value: 2, predicate: ['armor:heavy'] },
        { key: 'ActiveEffectLike', mode: 'upgrade', path: 'system.proficiencies.defenses.heavy.rank', value: 1 },
    ]))).toEqual([{ type: 'rank', target: 'defense:heavy', steps: [[0, 1]] }]);
});

test('htmlToText keeps labels, strips tags and decodes entities', () => {
    const html = '<p>Gain @UUID[Compendium.pf2e.spells-srd.Item.abc]{Vol} and @UUID[Compendium.pf2e.feats-srd.Item.Toughness].</p>'
        + '<p><em>@UUID[Compendium.pf2e.journals.JournalEntry.x.JournalEntryPage.y]{Humain}</em></p>'
        + '<ul><li>Roll [[/r 1d6]] or [[/r 2d4 #fire]]{deux dés}</li><li>@Check[type:athletics|dc:20]</li></ul><p>A&nbsp;&amp;&#39;B</p>';
    expect(htmlToText(html)).toBe('Gain Vol and Toughness.\n• Roll 1d6 or deux dés\n• athletics\n\nA &\'B');
});

test('parseFr reads the French name and description', () => {
    const htm = 'Name: Fighter\r\nNom: Guerrier\r\nÉtat: officielle\r\n\r\n-- Desc (en) --\r\n<p>EN</p>\r\n-- Desc (fr) --\r\n<p>Texte</p>\r\n<p>Suite</p>\r\n-- End desc ---\r\n';
    expect(parseFr(htm)).toEqual({ name: 'Guerrier', description: '<p>Texte</p>\n<p>Suite</p>' });
});

const doc = (system: object) => ({ _id: 'x', name: 'Human', system: { publication: { title: 'Player Core', remaster: true }, ...system } });

test('ancestry boosts use app ability keys and fall back to English text', () => {
    const a = toAncestry(doc({ hp: 8, boosts: { 0: { value: ['str', 'cha'] }, 1: { value: [] } }, flaws: { 0: { value: ['int'] } }, description: { value: '<p>Hi</p>' } }), 'human');
    expect(a).toMatchObject({ name: 'Human', hp: 8, boosts: [['FOR', 'CHA']], flaws: ['INT'], description: 'Hi' });
});

test('weapons: dice traits, ranged and propulsive damage, French price', () => {
    const w = toWeapon(doc({ category: 'martial', range: 100, damage: { die: 'd8', damageType: 'piercing' }, price: { value: { gp: 6 } },
        traits: { value: ['deadly-d10', 'propulsive', 'two-hand-d12'] } }));
    expect(w).toMatchObject({ die: 8, damageType: 'perforant', stat: 'DEX', damageStat: 'demi', deadly: 10, twoHand: 12, fatal: 0, price: '6 po' });
    expect(toWeapon(doc({ damage: { die: 'd6', damageType: 'slashing' }, traits: { value: ['agile', 'finesse'] } }))).toMatchObject({ stat: 'DEX', damageStat: 'FOR', agile: true });
});

test('background skills map to app skill keys, French text wins', () => {
    const b = toBackground(doc({ trainedSkills: { value: ['religion', 'thievery'], lore: ['Scribing Lore'] } }), { name: 'Acolyte FR', description: '<p>Texte</p>' });
    expect(b).toMatchObject({ name: 'Acolyte FR', nameEn: 'Human', skills: ['religion', 'vol'], lores: ['Scribing Lore'], description: 'Texte' });
});
