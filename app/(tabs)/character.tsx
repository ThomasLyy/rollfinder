import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Backpack, ChevronRight, Plus, Users, X } from 'lucide-react-native';
import { bulkText, totalBulk } from '../../utils/inventory';
import { StatsSection } from '../../components/StatsSection';
import { CheckHeader, CheckRow } from '../../components/CheckRow';
import { RollHistorySection } from '../../components/RollHistorySection';
import { RollToast } from '../../components/RollToast';
import { Screen } from '../../components/Screen';
import { SettingsButton } from '../../components/SettingsButton';
import { Card, CardHeader } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Text } from '../../components/ui/text';
import { useCharacters } from '../../hooks/useCharacters';
import { useOrigins, useSheet } from '../../hooks/useSheet';
import { PlayCard } from '../../components/PlayCard';
import { Lore, newId, Proficiency, savesList, skillList, StatKey, untrained } from '../../types/character';
import { checkModifier, conditionPenalty, formatMod, rollDie } from '../../utils/rules';
import { armorClass } from '../../utils/build';
import { Chip } from '../../components/ui/chip';
import { useColors } from '../../constants/theme';
import { getLang, nameOf, useT } from '../../lib/i18n';

const sizeLabel: Record<string, string> = { tiny: 'très petite', sm: 'petite', med: 'moyenne', lg: 'grande' };
const visionLabel: Record<string, string> = { 'low-light-vision': 'Vision nocturne', darkvision: 'Vision dans le noir' };
const armorLabel ={ unarmored: 'Sans armure', light: 'Armure légère', medium: 'Armure intermédiaire', heavy: 'Armure lourde' };

export default function CharacterScreen() {
  const { update, roll, lastRoll } = useCharacters();
  const colors = useColors();
  const t = useT();
  const char = useSheet();
  const { ancestry, cls } = useOrigins();
  const [loreName, setLoreName] = useState('');
  const [shieldUp, setShieldUp] = useState(false); // Raise a Shield: not saved, it lasts a turn
  const { niveau, stats, built } = char;
  const cond = char.play.conditions;
  const ac = armorClass(stats.DEX, char.armor, niveau) + conditionPenalty(cond, 'DEX', 'ac');
  const shieldBonus = char.shield?.bonus ?? 2;

  // Checks include the penalties of the current conditions (frightened, clumsy…).
  const mod = (stat: StatKey, p: Proficiency) => checkModifier(stats[stat], p.mastery, niveau, p.bonusEquip) + conditionPenalty(cond, stat);
  const check = (label: string, modifier: number) => roll(label, [{ sides: 20, value: rollDie(20) }], modifier);
  // In builder mode only the item bonus is stored from here; the rank comes from the builder.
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

  const kicker = [t('Niveau {n}', { n: niveau }), ancestry && nameOf(ancestry), cls && nameOf(cls)].filter(Boolean).join(' · ');

  return (
    <Screen
      kicker={kicker}
      title={char.name.trim() || t('Sans nom')}
      right={
        <View className="flex-row gap-2">
          <Button variant="outline" size="sm" onPress={() => router.push('/characters')} accessibilityLabel={t('Changer de personnage')}>
            <Users size={16} color={colors.ink} />
            <Text>{t('Changer')}</Text>
          </Button>
          <SettingsButton />
        </View>
      }
      overlay={<RollToast entry={lastRoll} />}
    >
      {!built && (
        <Pressable onPress={() => router.push('/build')} accessibilityRole="button"
          className="mb-3 rounded-lg border border-dashed border-accent bg-card px-4 py-3 active:bg-secondary">
          <Text className="font-semibold">{t('Construire ce personnage')}</Text>
          <Text className="text-xs text-muted-foreground">
            {t("Choisis ascendance, historique et classe dans l'onglet Personnage : la feuille se remplira seule.")}
          </Text>
        </Pressable>
      )}

      <PlayCard />

      <Card>
        <CardHeader title={t('Caractéristiques')} />
        <StatsSection
          niveau={niveau}
          onNiveauChange={n => update(c => ({ ...c, niveau: n }))}
          stats={stats}
          locked={built}
          onStatChange={(k, v) => update(c => ({ ...c, stats: { ...c.stats, [k]: v } }))}
        />
      </Card>

      <Card>
        <CardHeader title={t('Défenses & sens')} />
        <View className="mb-2 flex-row items-center gap-2">
          <Pressable onPress={() => router.push('/armor')} accessibilityRole="button"
            accessibilityLabel={t("Classe d'armure {n}, configurer l'armure", { n: ac + (shieldUp ? shieldBonus : 0) })}
            className="flex-1 flex-row items-center justify-between rounded-md border border-border bg-secondary px-3 py-2 active:bg-card">
            <View>
              <Text className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t("Classe d'armure")}</Text>
              <Text className="text-xs text-muted-foreground">{t(armorLabel[char.armor.category])} · {t(char.armor.mastery)}</Text>
            </View>
            <Text className="font-serif-xbold text-3xl tabular-nums">{ac + (shieldUp ? shieldBonus : 0)}</Text>
          </Pressable>
          <Chip label={t('Bouclier +{n}', { n: shieldBonus })} selected={shieldUp} onPress={() => setShieldUp(v => !v)}
            accessibilityLabel={t('Bouclier levé, +{n} à la CA', { n: shieldBonus })} />
        </View>
        {ancestry && (
          <View className="mb-2 rounded-md border border-border px-3 py-2">
            <Text className="text-sm">
              {t('Vitesse {speed} · Taille {size}', {
                speed: getLang() === 'en' ? `${ancestry.speed} ft` : `${(ancestry.speed * 0.3).toLocaleString('fr-FR')} m`,
                size: t(sizeLabel[ancestry.size] ?? ancestry.size),
              })}
              {visionLabel[ancestry.vision] ? ` · ${t(visionLabel[ancestry.vision])}` : ''}
            </Text>
            <Text className="text-xs text-muted-foreground">
              {t('Langues : {list}', { list: ancestry.languages.join(', ') })}
              {ancestry.extraLanguages + Math.max(0, stats.INT) > 0 ? t(' (+{n} au choix)', { n: ancestry.extraLanguages + Math.max(0, stats.INT) }) : ''}
            </Text>
          </View>
        )}
        {char.classDc !== undefined && (
          <View className="mb-2 flex-row items-center justify-between rounded-md border border-border px-3 py-2">
            <Text className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('DD de classe')}</Text>
            <Text className="font-serif-bold text-lg tabular-nums">{char.classDc + conditionPenalty(cond, char.spellcasting.stat /* the key attribute when built */)}</Text>
          </View>
        )}
        <CheckHeader />
        <CheckRow
          first
          title={t('Perception')}
          subtitle={`${t('SAG')} ${formatMod(stats.SAG)}`}
          value={char.perception}
          locked={built}
          modifier={mod('SAG', char.perception)}
          onChange={ch => update(c => ({ ...c, perception: { ...c.perception, ...ch } }))}
          onRoll={() => check(t('Perception'), mod('SAG', char.perception))}
          rollLabel={t('Perception')}
        />
        {savesList.map(({ key, label: fr, carac }) => {
          const label = t(fr);
          const p = char.saves[key] ?? untrained;
          const m = mod(carac, p);
          return (
            <CheckRow key={key} title={label} subtitle={`${t(carac)} ${formatMod(stats[carac])}`} value={p} modifier={m} locked={built}
              onChange={c => patchIn('saves', key, c)} onRoll={() => check(label, m)} rollLabel={label} />
          );
        })}
      </Card>

      <Card>
        <CardHeader title={t('Compétences')} />
        <CheckHeader />
        {skillList.map(({ key, label: fr, carac }, i) => {
          const label = t(fr);
          const p = char.skills[key] ?? untrained;
          const m = mod(carac, p);
          return (
            <CheckRow key={key} first={i === 0} title={label} subtitle={`${t(carac)} ${formatMod(stats[carac])}`} value={p} locked={built}
              modifier={m} onChange={c => patchIn('skills', key, c)} onRoll={() => check(label, m)} rollLabel={label} />
          );
        })}
        {char.lores.map(lore => {
          const m = mod('INT', lore);
          const label = t('Connaissance ({name})', { name: lore.name });
          // Lores from the background or a feat: rank from the builder, item bonus stored under their id in skills.
          const fromBackground = lore.id.startsWith('bg:') || lore.id.startsWith('feat:');
          return (
            <CheckRow
              key={lore.id}
              title={
                <View className="flex-row items-center gap-1">
                  <Text className="flex-shrink font-semibold" numberOfLines={2}>{lore.name}</Text>
                  {!fromBackground && (
                    <Pressable
                      onPress={() => update(c => ({ ...c, lores: c.lores.filter(l => l.id !== lore.id) }))}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={t('Supprimer {name}', { name: label })}
                    >
                      <X size={14} color={colors.faint} />
                    </Pressable>
                  )}
                </View>
              }
              subtitle={`${t(lore.id.startsWith('bg:') ? 'Historique' : lore.id.startsWith('feat:') ? 'Don' : 'Connaissance')} · ${t('INT')} ${formatMod(stats.INT)}`}
              value={lore}
              locked={fromBackground}
              modifier={m}
              onChange={c => (fromBackground ? patchIn('skills', lore.id, { bonusEquip: c.bonusEquip }) : patchLore(lore.id, c))}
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
            placeholder={t('Connaissance (ex. Démons)')}
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={addLore}
            accessibilityLabel={t('Nom de la nouvelle connaissance')}
          />
          <Button variant="outline" size="icon" onPress={addLore} disabled={!loreName.trim()} accessibilityLabel={t('Ajouter la connaissance')}>
            <Plus size={18} color={colors.ink} />
          </Button>
        </View>
      </Card>

      <Pressable onPress={() => router.push('/inventory')} accessibilityRole="button"
        className="mb-3 flex-row items-center rounded-lg border border-border bg-card px-4 py-3 active:bg-secondary">
        <Backpack size={20} color={colors.accent} />
        <View className="ml-3 flex-1">
          <Text className="font-serif-bold text-lg">{t('Inventaire')}</Text>
          <Text className="text-xs text-muted-foreground">
            {t(char.inventory.length > 1 ? '{n} objets · encombrement {b}' : '{n} objet · encombrement {b}', { n: char.inventory.length, b: bulkText(totalBulk(char.inventory)) })}
          </Text>
        </View>
        <ChevronRight size={18} color={colors.faint} />
      </Pressable>

      <Card>
        <CardHeader title={t('Notes')} />
        <Input value={char.notes} onChangeText={s => update(c => ({ ...c, notes: s }))} multiline textAlignVertical="top"
          placeholder={t('PNJ, quêtes, butin, rappels…')} className="min-h-28 py-2" accessibilityLabel={t('Notes du personnage')} />
      </Card>

      <RollHistorySection history={char.history} onClear={() => update(c => ({ ...c, history: [] }))} />
    </Screen>
  );
}
