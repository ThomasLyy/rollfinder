import { expect, test } from '@jest/globals';
import { htmlToText, parseFr, toAncestry, toBackground } from './pf2-transform';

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

test('background skills map to app skill keys, French text wins', () => {
    const b = toBackground(doc({ trainedSkills: { value: ['religion', 'thievery'], lore: ['Scribing Lore'] } }), { name: 'Acolyte FR', description: '<p>Texte</p>' });
    expect(b).toMatchObject({ name: 'Acolyte FR', nameEn: 'Human', skills: ['religion', 'vol'], lores: ['Scribing Lore'], description: 'Texte' });
});
