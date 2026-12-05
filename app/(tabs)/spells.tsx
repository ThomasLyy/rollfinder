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
import { actionText, castRank, CLASS_TRADITION, defenseText, formatDice, spellDamage, topRank, TRADITIONS } from '../../utils/spells';
import { cn } from '../../lib/utils';
import { useColors } from '../../constants/theme';

export default function SpellsScreen() {
  const { update, roll, lastRoll } = useCharacters();
  const colors = useColors();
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
    <Screen kicker={char.name} title="Sorts" overlay={<RollToast entry={lastRoll} />}>
      <Card>
        <CardHeader title="Incantation" right={
          <Text className="font-serif-bold text-lg text-primary">DD {dc}</Text>
        } />
        <Button onPress={() => roll("Attaque de sort", [{ sides: 20, value: rollDie(20) }], attack)}>
          <Text>Attaque de sort {formatMod(attack)}</Text>
        </Button>
        <Text className="mt-2 text-xs text-muted-foreground">
          {sc.stat} {formatMod(char.stats[sc.stat])} · {sc.mastery}{char.built ? ' · défini par la classe' : ''}
        </Text>
        {!char.built && (
          <>
            <Text className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">Caractéristique</Text>
            <Segmented options={statList.map(s => ({ value: s.key, label: s.key }))} value={sc.stat} label="Caractéristique d'incantation"
              onChange={v => set(s => ({ ...s, stat: v }))} />
            <Text className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">Maîtrise</Text>
            <Segmented options={masteryRanks.map(r => ({ value: r, label: r[0].toUpperCase() }))} value={sc.mastery} label="Maîtrise des sorts"
              onChange={v => set(s => ({ ...s, mastery: v }))} />
          </>
        )}
        <Text className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">Tradition</Text>
        {fixedTradition
          ? <Text className="text-sm">{TRADITIONS.find(t => t.value === sc.tradition)?.label}</Text>
          : <Segmented options={[...TRADITIONS]} value={sc.tradition as any} label="Tradition" onChange={v => set(s => ({ ...s, tradition: v }))} />}
      </Card>

      <Card>
        <CardHeader title="Emplacements" right={<Button size="sm" variant="outline" onPress={rest}><Text>Repos</Text></Button>} />
        {ranks.map((r, i) => {
          const total = sc.slots[r] ?? 0;
          const used = Math.min(sc.used[r] ?? 0, total);
          return (
            <View key={r} className={cn('flex-row items-center justify-between py-2', i > 0 && 'border-t border-border')}>
              <Text className="font-semibold">Rang {r}</Text>
              <Text className="tabular-nums text-muted-foreground">{total - used} / {total} restants</Text>
              <Stepper size="sm" value={total} min={0} max={9} label={`Emplacements de rang ${r}`}
                onChange={v => set(s => ({ ...s, slots: { ...s.slots, [r]: v } }))} />
            </View>
          );
        })}
        <View className="flex-row items-center justify-between border-t border-border py-2">
          <Text className="font-semibold">Points de focalisation</Text>
          <Text className="tabular-nums text-muted-foreground">{sc.focus.max - sc.focus.used} / {sc.focus.max}</Text>
          <Stepper size="sm" value={sc.focus.max} min={0} max={3} label="Points de focalisation maximum"
            onChange={v => set(s => ({ ...s, focus: { max: v, used: Math.min(s.focus.used, v) } }))} />
        </View>
      </Card>

      {!all && sc.spells.length > 0 && <Text className="text-center text-muted-foreground">Chargement des sorts…</Text>}
      {groups.map(g => (
        <Card key={g}>
          <CardHeader title={g === 'cantrip' ? 'Tours de magie' : g === 'focus' ? 'Sorts focalisés' : `Rang ${g}`} />
          {known.filter(k => group(k.spell, k.entry.rank) === g).map(({ entry, spell }, i) => (
            <SpellRow key={`${entry.id}-${entry.rank}`} first={i === 0} spell={spell} entryRank={entry.rank} level={level}
              statMod={char.stats[sc.stat]} attack={attack} roll={roll}
              noSlot={!spell.cantrip && (spell.focus ? sc.focus.used >= sc.focus.max : (sc.used[entry.rank] ?? 0) >= (sc.slots[entry.rank] ?? 0))}
              onCast={() => cast(spell, entry.rank)}
              onRemove={() => set(s => ({ ...s, spells: s.spells.filter(x => !(x.id === entry.id && x.rank === entry.rank)) }))} />
          ))}
        </Card>
      ))}

      <Button variant="outline" onPress={() => router.push('/spell-pick')}>
        <Plus size={18} color={colors.ink} />
        <Text>Ajouter un sort</Text>
      </Button>
    </Screen>
  );
}

type RollFn = ReturnType<typeof useCharacters>['roll'];

function SpellRow({ spell: s, entryRank, level, statMod, attack, roll, noSlot, onCast, onRemove, first }: {
  spell: Spell; entryRank: number; level: number; statMod: number; attack: number; roll: RollFn;
  noSlot: boolean; onCast: () => void; onRemove: () => void; first: boolean;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const rank = castRank(s, entryRank, level);
  const damage = spellDamage(s, rank);
  const dmgText = damage.map(d => `${formatDice({ dice: d.dice, mod: d.mod + (d.applyMod ? statMod : 0) })} ${traitLabel(d.type)}`).join(' + ');
  const rollDamage = () => {
    const rolls = damage.flatMap(d => d.dice.flatMap(x => rollDice(x.count, x.die)));
    const mod = damage.reduce((sum, d) => sum + d.mod + (d.applyMod ? statMod : 0), 0);
    roll(`${s.name} · dégâts`, rolls, mod, { kind: 'damage' });
  };
  return (
    <View className={cn('py-2', !first && 'border-t border-border')}>
      <View className="flex-row items-center">
        <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} className="flex-1">
          <Text className="font-serif-bold text-lg">{s.name}</Text>
          <Text className="text-xs text-muted-foreground" numberOfLines={1}>
            {actionText(s.actions)}{s.defense ? ` · ${defenseText(s.defense)}` : ''}{dmgText ? ` · ${dmgText}` : ''}
            {(s.cantrip || s.focus) ? ` · rang ${rank}` : ''}
          </Text>
        </Pressable>
        <Pressable onPress={onRemove} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Retirer ${s.name}`}>
          <X size={16} color={colors.faint} />
        </Pressable>
      </View>
      {open && (
        <View className="mt-2">
          <View className="mb-2 flex-row flex-wrap gap-1">{s.traits.map(t => <Trait key={t} label={traitLabel(t)} />)}</View>
          {[['Portée', s.range], ['Zone', s.area], ['Cibles', s.targets], ['Durée', s.duration]].filter(([, v]) => v).map(([k, v]) => (
            <Text key={k} className="text-sm"><Text className="font-semibold">{k} : </Text>{v}</Text>
          ))}
          <Text className="my-2 text-sm leading-5">{s.description}</Text>
          <View className="flex-row flex-wrap gap-2">
            {!s.cantrip && (
              <Button size="sm" variant={noSlot ? 'outline' : 'default'} disabled={noSlot} onPress={onCast}>
                <Text>{noSlot ? (s.focus ? 'Plus de focalisation' : 'Plus d\'emplacement') : 'Lancer'}</Text>
              </Button>
            )}
            {s.defense === 'attack' && (
              <Button size="sm" variant="outline" onPress={() => roll(`${s.name} · attaque`, [{ sides: 20, value: rollDie(20) }], attack)}>
                <Text>Attaque {formatMod(attack)}</Text>
              </Button>
            )}
            {damage.length > 0 && (
              <Button size="sm" variant="outline" onPress={rollDamage}><Text>Dégâts {dmgText}</Text></Button>
            )}
          </View>
        </View>
      )}
    </View>
  );
}
