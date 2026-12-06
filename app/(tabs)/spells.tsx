import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Plus, X } from 'lucide-react-native';
import { RollToast } from '../../components/RollToast';
import { Screen } from '../../components/Screen';
import { Card, CardHeader } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Segmented } from '../../components/ui/segmented';
import { Stepper } from '../../components/ui/stepper';
import { Trait } from '../../components/ui/badge';
import { Text } from '../../components/ui/text';
import { Spell, traitLabel, useSpells } from '../../data';
import { useCharacters } from '../../hooks/useCharacters';
import { useOrigins, useSheet } from '../../hooks/useSheet';
import { masteryRanks, Spellcasting, statList } from '../../types/character';
import { checkModifier, conditionPenalty, formatMod, rollDice, rollDie } from '../../utils/rules';
import { actionRange, castRank, CLASS_TRADITION, defenseText, formatDice, spellDamage, topRank, TRADITIONS } from '../../utils/spells';
import { ActionCost } from '../../components/ActionCost';
import { SpellIcon } from '../../components/SpellIcon';
import { Description } from '../../components/Description';
import { cn } from '../../lib/utils';
import { useColors } from '../../constants/theme';
import { nameOf, useT } from '../../lib/i18n';

export default function SpellsScreen() {
  const { update, roll, lastRoll } = useCharacters();
  const colors = useColors();
  const t = useT();
  const char = useSheet();
  const all = useSpells();
  const sc = char.spellcasting;
  const level = char.niveau;
  const top = topRank(level);
  const { cls } = useOrigins();
  const fixedTradition = !!cls && !!CLASS_TRADITION[cls.slug];
  const base = checkModifier(char.stats[sc.stat], sc.mastery, level, 0);
  const attack = base + conditionPenalty(char.play.conditions, sc.stat, 'attack'); // prone: −2 to attack rolls, not the DC
  const dc = 10 + base + conditionPenalty(char.play.conditions, sc.stat);

  const set = (fn: (s: Spellcasting) => Spellcasting) => update(c => ({ ...c, spellcasting: fn(c.spellcasting) }));
  const ranks = Array.from({ length: top }, (_, i) => i + 1);
  const known = sc.spells
    .map(e => ({ entry: e, spell: all?.find(s => s.id === e.id) }))
    .filter((x): x is { entry: { id: string; rank: number }; spell: Spell } => !!x.spell);
  const group = (s: Spell, rank: number) => (s.focus ? 'focus' : s.cantrip ? 'cantrip' : String(rank));
  const groups = ['cantrip', 'focus', ...ranks.map(String)].filter(g => known.some(k => group(k.spell, k.entry.rank) === g));

  const rest = () => set(s => ({ ...s, used: {}, focus: { ...s.focus, used: 0 } }));
  const cast = (spell: Spell, rank: number) => {
    if (spell.cantrip) return;
    if (spell.focus) set(s => ({ ...s, focus: { ...s.focus, used: Math.min(s.focus.max, s.focus.used + 1) } }));
    else set(s => ({ ...s, used: { ...s.used, [rank]: (s.used[rank] ?? 0) + 1 } }));
  };

  return (
    <Screen kicker={char.name} title={t('Sorts')} overlay={<RollToast entry={lastRoll} />}>
      <Card>
        <CardHeader title={t('Incantation')} right={
          <Text className="font-serif-bold text-lg text-primary">{t('DD {n}', { n: dc })}</Text>
        } />
        <Button onPress={() => roll(t('Attaque de sort'), [{ sides: 20, value: rollDie(20) }], attack)}>
          <Text>{t('Attaque de sort {mod}', { mod: formatMod(attack) })}</Text>
        </Button>
        <Text className="mt-2 text-xs text-muted-foreground">
          {t(sc.stat)} {formatMod(char.stats[sc.stat])} · {t(sc.mastery)}{char.built ? t(' · défini par la classe') : ''}
        </Text>
        {!char.built && (
          <>
            <Text className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Caractéristique')}</Text>
            <Segmented options={statList.map(s => ({ value: s.key, label: t(s.key) }))} value={sc.stat} label={t("Caractéristique d'incantation")}
              onChange={v => set(s => ({ ...s, stat: v }))} />
            <Text className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Maîtrise')}</Text>
            <Segmented options={masteryRanks.map(r => ({ value: r, label: t(r).charAt(0).toUpperCase() }))} value={sc.mastery} label={t('Maîtrise des sorts')}
              onChange={v => set(s => ({ ...s, mastery: v }))} />
          </>
        )}
        <Text className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Tradition')}</Text>
        {fixedTradition
          ? <Text className="text-sm">{t(TRADITIONS.find(x => x.value === sc.tradition)?.label ?? '')}</Text>
          : <Segmented options={TRADITIONS.map(x => ({ ...x, label: t(x.label) }))} value={sc.tradition as any} label={t('Tradition')} onChange={v => set(s => ({ ...s, tradition: v }))} />}
      </Card>

      <Card>
        <CardHeader title={t('Emplacements')} right={<Button size="sm" variant="outline" onPress={rest}><Text>{t('Repos')}</Text></Button>} />
        {ranks.map((r, i) => {
          const total = sc.slots[r] ?? 0;
          const used = Math.min(sc.used[r] ?? 0, total);
          return (
            <View key={r} className={cn('flex-row items-center justify-between py-2', i > 0 && 'border-t border-border')}>
              <Text className="font-semibold">{t('Rang {n}', { n: r })}</Text>
              <Text className="tabular-nums text-muted-foreground">{t('{left} / {total} restants', { left: total - used, total })}</Text>
              <Stepper size="sm" value={total} min={0} max={9} label={t('Emplacements de rang {n}', { n: r })}
                onChange={v => set(s => ({ ...s, slots: { ...s.slots, [r]: v } }))} />
            </View>
          );
        })}
        <View className="flex-row items-center justify-between border-t border-border py-2">
          <Text className="font-semibold">{t('Points de focalisation')}</Text>
          <Text className="tabular-nums text-muted-foreground">{sc.focus.max - sc.focus.used} / {sc.focus.max}</Text>
          <Stepper size="sm" value={sc.focus.max} min={0} max={3} label={t('Points de focalisation maximum')}
            onChange={v => set(s => ({ ...s, focus: { max: v, used: Math.min(s.focus.used, v) } }))} />
        </View>
      </Card>

      {!all && sc.spells.length > 0 && <Text className="text-center text-muted-foreground">{t('Chargement des sorts…')}</Text>}
      {groups.map(g => (
        <Card key={g}>
          <CardHeader title={g === 'cantrip' ? t('Tours de magie') : g === 'focus' ? t('Sorts focalisés') : t('Rang {n}', { n: g })} />
          {known.filter(k => group(k.spell, k.entry.rank) === g).map(({ entry, spell }, i) => (
            <SpellRow key={`${entry.id}-${entry.rank}`} first={i === 0} spell={spell} entryRank={entry.rank} level={level}
              statMod={char.stats[sc.stat]} attack={attack} roll={roll}
              left={spell.cantrip ? null : spell.focus ? sc.focus.max - sc.focus.used : (sc.slots[entry.rank] ?? 0) - (sc.used[entry.rank] ?? 0)}
              onCast={() => cast(spell, entry.rank)}
              onRemove={() => set(s => ({ ...s, spells: s.spells.filter(x => !(x.id === entry.id && x.rank === entry.rank)) }))} />
          ))}
        </Card>
      ))}

      <Button variant="outline" onPress={() => router.push('/spell-pick')}>
        <Plus size={18} color={colors.ink} />
        <Text>{t('Ajouter un sort')}</Text>
      </Button>
    </Screen>
  );
}

type RollFn = ReturnType<typeof useCharacters>['roll'];

// `left`: slots of the entry's rank (or focus points) still unspent; null for a cantrip, which costs nothing.
function SpellRow({ spell: s, entryRank, level, statMod, attack, roll, left, onCast, onRemove, first }: {
  spell: Spell; entryRank: number; level: number; statMod: number; attack: number; roll: RollFn;
  left: number | null; onCast: () => void; onRemove: () => void; first: boolean;
}) {
  const colors = useColors();
  const t = useT();
  const [open, setOpen] = useState(false);
  const range = actionRange(s.actions);
  const [actions, setActions] = useState(range?.[0]);
  const [notice, setNotice] = useState('');
  const rank = castRank(s, entryRank, level);
  const damage = spellDamage(s, rank, actions);
  const healing = s.traits.includes('healing');
  const noSlot = left !== null && left <= 0;
  const dmgText = damage.map(d => `${formatDice({ dice: d.dice, mod: d.mod + (d.applyMod ? statMod : 0) })} ${traitLabel(d.type)}`).join(' + ');
  const rollDamage = (label = `${nameOf(s)} · ${t(healing ? 'soins' : 'dégâts')}`) => {
    const rolls = damage.flatMap(d => d.dice.flatMap(x => rollDice(x.count, x.die)));
    const mod = damage.reduce((sum, d) => sum + d.mod + (d.applyMod ? statMod : 0), 0);
    roll(label, rolls, mod, { kind: 'damage' });
  };
  const rollAttack = (label = `${nameOf(s)} · ${t('attaque')}`) => roll(label, [{ sides: 20, value: rollDie(20) }], attack);
  // Cast: spend the slot or focus point, roll what the spell rolls first (attack, else damage or healing), say what was spent.
  const cast = () => {
    const spent = left === null ? '' : s.focus
      ? t(left - 1 <= 1 ? 'focalisation −1 ({n} restant)' : 'focalisation −1 ({n} restants)', { n: left - 1 })
      : t(left - 1 <= 1 ? 'emplacement de rang {r} −1 ({n} restant)' : 'emplacement de rang {r} −1 ({n} restants)', { r: entryRank, n: left - 1 });
    onCast();
    const label = [nameOf(s), range && actions ? t(actions > 1 ? '{n} actions' : '{n} action', { n: actions }) : '', spent].filter(Boolean).join(' · ');
    if (s.defense === 'attack') rollAttack(label);
    else if (damage.length) rollDamage(label);
    setNotice(spent ? t('Lancé : {spent}', { spent }) : t('Lancé'));
  };
  return (
    <View className={cn('py-2', !first && 'border-t border-border')}>
      <View className="flex-row items-center">
        <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} className="flex-1 flex-row items-center gap-3">
          <SpellIcon traits={s.traits} />
          <View className="flex-1">
            <Text className="font-serif-bold text-lg">{nameOf(s)}</Text>
            <View className="flex-row items-center gap-1.5">
              <ActionCost actions={s.actions} />
              <Text className="flex-1 text-xs text-muted-foreground" numberOfLines={1}>
                {[s.defense && defenseText(s.defense), dmgText, (s.cantrip || s.focus) && t('rang {n}', { n: rank })].filter(Boolean).join(' · ')}
              </Text>
            </View>
          </View>
        </Pressable>
        <Pressable onPress={onRemove} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Retirer {name}', { name: nameOf(s) })}>
          <X size={16} color={colors.faint} />
        </Pressable>
      </View>
      {open && (
        <View className="mt-2">
          <View className="mb-2 flex-row flex-wrap gap-1">{s.traits.map(x => <Trait key={x} label={traitLabel(x)} />)}</View>
          {[[t('Portée'), s.range], [t('Zone'), s.area], [t('Cibles'), s.targets], [t('Durée'), s.duration]].filter(([, v]) => v).map(([k, v]) => (
            <Text key={k} className="text-sm"><Text className="font-semibold">{k} : </Text>{v}</Text>
          ))}
          <Description item={s} className="my-2" />
          {range && (
            <View className="mb-2 flex-row items-center gap-2" accessibilityRole="radiogroup" accessibilityLabel={t("Nombre d'actions")}>
              {range.map(n => (
                <Pressable key={n} onPress={() => setActions(n)} accessibilityRole="radio" accessibilityState={{ selected: actions === n }}
                  accessibilityLabel={t(n > 1 ? '{n} actions' : '{n} action', { n })}
                  className={cn('h-9 min-w-[52px] items-center justify-center rounded-md border px-3', actions === n ? 'border-accent bg-card' : 'border-border bg-secondary')}>
                  <ActionCost actions={String(n)} size={14} color={actions === n ? colors.accent : colors.faint} />
                </Pressable>
              ))}
            </View>
          )}
          <View className="flex-row flex-wrap gap-2">
            <Button size="sm" variant={noSlot ? 'outline' : 'default'} disabled={noSlot} onPress={cast}>
              <Text>{t(noSlot ? (s.focus ? 'Plus de focalisation' : "Plus d'emplacement") : 'Lancer')}</Text>
            </Button>
            {s.defense === 'attack' && (
              <Button size="sm" variant="outline" onPress={() => rollAttack()}>
                <Text>{t('Attaque {mod}', { mod: formatMod(attack) })}</Text>
              </Button>
            )}
            {damage.length > 0 && (
              <Button size="sm" variant="outline" onPress={() => rollDamage()}><Text>{t(healing ? 'Soins {f}' : 'Dégâts {f}', { f: dmgText })}</Text></Button>
            )}
          </View>
          {!!notice && <Text className="mt-2 text-xs text-muted-foreground">{notice}</Text>}
        </View>
      )}
    </View>
  );
}
