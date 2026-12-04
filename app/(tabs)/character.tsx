import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Plus, Users, X } from 'lucide-react-native';
import { ancestries, backgrounds, classes, findOrigin, maxHp, OriginKind, originTitles } from '../../data';
import { cn } from '../../lib/utils';
import { StatsSection } from '../../components/StatsSection';
import { CheckHeader, CheckRow } from '../../components/CheckRow';
import { RollHistorySection } from '../../components/RollHistorySection';
import { RollToast } from '../../components/RollToast';
import { Screen } from '../../components/Screen';
import { Card, CardHeader } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Text } from '../../components/ui/text';
import { useCharacters } from '../../hooks/useCharacters';
import { Lore, newId, Proficiency, savesList, skillList, untrained } from '../../types/character';
import { checkModifier, formatMod, rollDie } from '../../utils/rules';
import { colors } from '../../constants/theme';

export default function CharacterScreen() {
  const { active: char, update, roll, lastRoll } = useCharacters();
  const [loreName, setLoreName] = useState('');
  const { niveau, stats } = char;

  const mod = (stat: number, p: Proficiency) => checkModifier(stat, p.mastery, niveau, p.bonusEquip);
  const check = (label: string, modifier: number) => roll(label, [{ sides: 20, value: rollDie(20) }], modifier);
  const patchIn = (field: 'saves' | 'skills', key: string, change: Partial<Proficiency>) =>
    update(c => ({ ...c, [field]: { ...c[field], [key]: { ...untrained, ...c[field][key], ...change } } }));
  const patchLore = (id: string, change: Partial<Lore>) =>
    update(c => ({ ...c, lores: c.lores.map(l => (l.id === id ? { ...l, ...change } : l)) }));

  const addLore = () => {
    const name = loreName.trim();
    if (!name) return;
    update(c => ({ ...c, lores: [...c.lores, { ...untrained, id: newId(), name }] }));
    setLoreName('');
  };

  return (
    <Screen
      kicker={`Niveau ${niveau}`}
      title={char.name.trim() || 'Sans nom'}
      right={
        <Button variant="outline" size="sm" onPress={() => router.push('/characters')} accessibilityLabel="Changer de personnage">
          <Users size={16} color={colors.ink} />
          <Text>Changer</Text>
        </Button>
      }
      overlay={<RollToast entry={lastRoll} />}
    >
      <OriginsCard />

      <Card>
        <CardHeader title="Caractéristiques" />
        <StatsSection
          niveau={niveau}
          onNiveauChange={n => update(c => ({ ...c, niveau: n }))}
          stats={stats}
          onStatChange={(k, v) => update(c => ({ ...c, stats: { ...c.stats, [k]: v } }))}
        />
      </Card>

      <Card>
        <CardHeader title="Défenses & sens" />
        <CheckHeader />
        <CheckRow
          first
          title="Perception"
          subtitle={`SAG ${formatMod(stats.SAG)}`}
          value={char.perception}
          modifier={mod(stats.SAG, char.perception)}
          onChange={ch => update(c => ({ ...c, perception: { ...c.perception, ...ch } }))}
          onRoll={() => check("Perception", mod(stats.SAG, char.perception))}
          rollLabel="Perception"
        />
        {savesList.map(({ key, label, carac }) => {
          const p = char.saves[key] ?? untrained;
          const m = mod(stats[carac], p);
          return (
            <CheckRow key={key} title={label} subtitle={`${carac} ${formatMod(stats[carac])}`} value={p} modifier={m}
              onChange={c => patchIn('saves', key, c)} onRoll={() => check(label, m)} rollLabel={label} />
          );
        })}
      </Card>

      <Card>
        <CardHeader title="Compétences" />
        <CheckHeader />
        {skillList.map(({ key, label, carac }, i) => {
          const p = char.skills[key] ?? untrained;
          const m = mod(stats[carac], p);
          return (
            <CheckRow key={key} first={i === 0} title={label} subtitle={`${carac} ${formatMod(stats[carac])}`} value={p}
              modifier={m} onChange={c => patchIn('skills', key, c)} onRoll={() => check(label, m)} rollLabel={label} />
          );
        })}
        {char.lores.map(lore => {
          const m = mod(stats.INT, lore);
          const label = `Connaissance (${lore.name})`;
          return (
            <CheckRow
              key={lore.id}
              title={
                <View className="flex-row items-center gap-1">
                  <Text className="flex-shrink font-semibold" numberOfLines={2}>{lore.name}</Text>
                  <Pressable
                    onPress={() => update(c => ({ ...c, lores: c.lores.filter(l => l.id !== lore.id) }))}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={`Supprimer ${label}`}
                  >
                    <X size={14} color={colors.faint} />
                  </Pressable>
                </View>
              }
              subtitle={`Connaissance · INT ${formatMod(stats.INT)}`}
              value={lore}
              modifier={m}
              onChange={c => patchLore(lore.id, c)}
              onRoll={() => check(label, m)}
              rollLabel={label}
            />
          );
        })}
        <View className="mt-2 flex-row items-center gap-2 border-t border-border pt-3">
          <Input
            className="flex-1"
            value={loreName}
            onChangeText={setLoreName}
            placeholder="Connaissance (ex. Démons)"
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={addLore}
            accessibilityLabel="Nom de la nouvelle connaissance"
          />
          <Button variant="outline" size="icon" onPress={addLore} disabled={!loreName.trim()} accessibilityLabel="Ajouter la connaissance">
            <Plus size={18} color={colors.ink} />
          </Button>
        </View>
      </Card>

      <RollHistorySection history={char.history} onClear={() => update(c => ({ ...c, history: [] }))} />
    </Screen>
  );
}

const skillLabel = (key: string) => skillList.find(s => s.key === key)?.label ?? key;

function OriginsCard() {
  const { active: char } = useCharacters();
  const { origins, stats, niveau } = char;
  const ancestry = ancestries.find(a => a.id === origins.ancestry);
  const cls = classes.find(c => c.id === origins.class);
  const background = backgrounds.find(b => b.id === origins.background);
  const heritage = findOrigin('heritage', origins.heritage);

  const rows: { kind: OriginKind; name?: string; detail?: string; disabled?: boolean }[] = [
    { kind: 'ancestry', name: ancestry?.name, detail: ancestry && `PV ${ancestry.hp} · vitesse ${ancestry.speed} pieds` },
    { kind: 'heritage', name: heritage?.name, disabled: !ancestry },
    { kind: 'background', name: background?.name,
      detail: background && [...background.skills.map(skillLabel), ...background.lores].join(', ') },
    { kind: 'class', name: cls?.name, detail: cls && `PV ${cls.hp} + CON par niveau · carac. clé ${cls.keyAbility.join(' ou ')}` },
  ];

  return (
    <Card>
      <CardHeader
        title="Origines"
        right={ancestry && cls ? (
          <Text className="font-serif-bold text-lg text-primary" accessibilityLabel={`Points de vie maximum ${maxHp(ancestry.hp, cls.hp, stats.CON, niveau)}`}>
            PV {maxHp(ancestry.hp, cls.hp, stats.CON, niveau)}
          </Text>
        ) : undefined}
      />
      {rows.map((r, i) => (
        <Pressable
          key={r.kind}
          disabled={r.disabled}
          onPress={() => router.push({ pathname: '/origin/[kind]', params: { kind: r.kind } })}
          accessibilityRole="button"
          accessibilityLabel={`${originTitles[r.kind]} : ${r.name ?? 'à choisir'}`}
          className={cn('flex-row items-center py-2.5 active:bg-secondary', i > 0 && 'border-t border-border', r.disabled && 'opacity-50')}
        >
          <Text className="w-28 text-xs font-bold uppercase tracking-widest text-muted-foreground">{originTitles[r.kind]}</Text>
          <View className="flex-1">
            <Text className={cn('font-semibold', !r.name && 'text-muted-foreground')} numberOfLines={1}>
              {r.name ?? (r.disabled ? "Choisis d'abord l'ascendance" : 'Choisir…')}
            </Text>
            {r.detail && <Text className="text-xs text-muted-foreground" numberOfLines={2}>{r.detail}</Text>}
          </View>
          <ChevronRight size={18} color={colors.faint} />
        </Pressable>
      ))}
    </Card>
  );
}
