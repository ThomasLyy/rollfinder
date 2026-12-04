import React from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ModalHeader } from '../../../components/ModalHeader';
import { Card } from '../../../components/ui/card';
import { Chip } from '../../../components/ui/chip';
import { Segmented } from '../../../components/ui/segmented';
import { Text } from '../../../components/ui/text';
import { useCharacters } from '../../../hooks/useCharacters';
import { useOrigins } from '../../../hooks/useSheet';
import { StatKey, statList } from '../../../types/character';
import { abilityMods, boostSlots, chosenBoosts } from '../../../utils/build';
import { formatMod } from '../../../utils/rules';

const titles: Record<string, string> = {
  ancestry: "Primes d'ascendance", background: "Primes d'historique", class: 'Prime de classe', 1: '4 primes libres',
};

export default function BoostsScreen() {
  const insets = useSafeAreaInsets();
  const { source } = useLocalSearchParams<{ source: string }>();
  const { active: char, update } = useCharacters();
  const o = useOrigins();
  const slots = boostSlots(source, o, char.build);
  const chosen = chosenBoosts(char.build, source, o);
  const level = Number(source) || 1;
  const levelUp = level > 1;
  // Modifiers before this source's boosts, to flag partial boosts.
  const before = abilityMods({ ...char.build, boosts: { ...char.build.boosts, [source]: [] } }, o, level).mods;
  const after = abilityMods(char.build, o, level).mods;

  const pick = (slot: number, k: StatKey) =>
    update(c => {
      const picks = [...chosenBoosts(c.build, source, o)];
      picks[slot] = picks[slot] === k ? null : k;
      return { ...c, build: { ...c.build, boosts: { ...c.build.boosts, [source]: picks } } };
    });

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10">
        <ModalHeader kicker={levelUp ? `Niveau ${level}` : 'Niveau 1'} title={titles[source] ?? 'Primes de caractéristique'}>
          <Text className="mt-2 text-sm text-muted-foreground">
            {char.build.variants?.gradualBoosts && levelUp
              ? 'Primes graduelles : une caractéristique par niveau, jamais deux fois la même dans un groupe de quatre niveaux.'
              : 'Chaque prime ajoute +1 à une caractéristique, jamais deux fois la même ici.'}
            {levelUp ? ' À +4 ou plus, une prime est partielle : il en faut deux pour gagner +1.' : ''}
          </Text>
        </ModalHeader>

        {source === 'ancestry' && (
          <Card>
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="font-semibold">Primes alternatives</Text>
                <Text className="text-xs text-muted-foreground">Deux primes libres à la place de celles de l'ascendance, sans défaut.</Text>
              </View>
              <Segmented className="w-36" label="Primes alternatives" value={char.build.altAncestry ? 1 : 0}
                options={[{ value: 0, label: 'Non' }, { value: 1, label: 'Oui' }]}
                onChange={v => update(c => ({ ...c, build: { ...c.build, altAncestry: v === 1, boosts: { ...c.build.boosts, ancestry: [] } } }))} />
            </View>
            {!char.build.altAncestry && !!o.ancestry?.flaws.length && (
              <Text className="mt-3 text-sm">Défaut : {o.ancestry.flaws.join(', ')} −1</Text>
            )}
          </Card>
        )}

        {slots.map((options, i) => (
          <Card key={i}>
            <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
              {options.length === 1 ? 'Prime fixe' : options.length === 6 ? `Prime libre ${slots.length > 1 ? i + 1 : ''}` : 'Prime au choix'}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {statList.map(({ key, label }) => {
                const allowed = options.includes(key);
                const usedElsewhere = chosen.some((k, j) => j !== i && k === key);
                const partial = levelUp && before[key] >= 4;
                return (
                  <Chip key={key} label={partial ? `${key} ½` : key} selected={chosen[i] === key}
                    disabled={!allowed || usedElsewhere || options.length === 1}
                    accessibilityLabel={`${label}${partial ? ', prime partielle' : ''}`}
                    onPress={() => pick(i, key)} />
                );
              })}
            </View>
          </Card>
        ))}

        <Card>
          <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Résultat au niveau {level}
          </Text>
          <View className="flex-row flex-wrap">
            {statList.map(({ key }) => (
              <View key={key} className="w-1/3 items-center py-1.5">
                <Text className="font-serif-bold">{key}</Text>
                <Text className="font-serif-bold text-xl tabular-nums">{formatMod(after[key])}</Text>
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
