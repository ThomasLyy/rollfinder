import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Plus, X } from 'lucide-react-native';
import { ModalHeader } from '../components/ModalHeader';
import { Button } from '../components/ui/button';
import { Card, CardHeader } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Stepper } from '../components/ui/stepper';
import { Text } from '../components/ui/text';
import { useCharacters } from '../hooks/useCharacters';
import { useSheet } from '../hooks/useSheet';
import { newId } from '../types/character';
import { bulkLimits, bulkText, totalBulk } from '../utils/inventory';
import { cn } from '../lib/utils';
import { useColors } from '../constants/theme';
import { nameOf, useT } from '../lib/i18n';

export default function InventoryScreen() {
  const insets = useSafeAreaInsets();
  const { update } = useCharacters();
  const sheet = useSheet();
  const colors = useColors();
  const t = useT();
  const [custom, setCustom] = useState('');
  const items = sheet.inventory;
  const total = totalBulk(items);
  const limits = bulkLimits(sheet.stats.FOR);

  const addCustom = () => {
    const name = custom.trim();
    if (!name) return;
    update(c => ({ ...c, inventory: [...c.inventory, { id: newId(), name, qty: 1, bulk: 0 }] }));
    setCustom('');
  };
  const setQty = (id: string, qty: number) => update(c => ({ ...c, inventory: c.inventory.map(i => (i.id === id ? { ...i, qty } : i)) }));
  const remove = (id: string) => update(c => ({ ...c, inventory: c.inventory.filter(i => i.id !== id) }));

  // Worn and wielded gear lives on its own screens, where it sets AC and attacks.
  const worn = [
    { label: t('Armure'), value: sheet.armor.name ?? t('Aucune'), go: () => router.push('/armor') },
    { label: t('Bouclier'), value: sheet.shield?.name ?? t(sheet.shield ? 'Bouclier' : 'Aucun'), go: () => router.push({ pathname: '/equipment', params: { kind: 'shield' } }) },
    { label: t('Armes'), value: sheet.weapons.map(w => w.name).filter(Boolean).join(', ') || t('Aucune'), go: () => router.navigate('/combat') },
  ];

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10" keyboardShouldPersistTaps="handled">
        <ModalHeader kicker={sheet.name.trim() || t('Sans nom')} title={t('Inventaire')} />

        <Card>
          <CardHeader title={t('Équipement porté')} />
          {worn.map((w, i) => (
            <Pressable key={w.label} onPress={w.go} accessibilityRole="button" accessibilityLabel={`${w.label} : ${w.value}`}
              className={cn('flex-row items-center py-2.5 active:bg-secondary', i > 0 && 'border-t border-border')}>
              <Text className="w-24 text-xs font-bold uppercase tracking-widest text-muted-foreground">{w.label}</Text>
              <Text className="flex-1 font-semibold" numberOfLines={1}>{w.value}</Text>
              <ChevronRight size={18} color={colors.faint} />
            </Pressable>
          ))}
          <Text className="mt-1 text-xs text-muted-foreground">{t('Ils comptent dans la CA et les attaques (onglet Combat).')}</Text>
        </Card>

        <Card>
          <CardHeader title={t('Sac')} right={
            <Text className={cn('font-semibold tabular-nums', total > limits.encumbered ? 'text-destructive' : 'text-muted-foreground')}>
              {t('Encombrement {n} / {max}', { n: bulkText(total), max: limits.encumbered })}
            </Text>
          } />
          {total > limits.encumbered && (
            <Text className="mb-2 text-xs text-destructive">
              {t(total > limits.max ? 'Trop lourd : au-delà de {max}, impossible de tout porter.' : 'Surchargé : maladroit 1 et −3 m de vitesse.', { max: limits.max })}
            </Text>
          )}
          {items.length === 0 && <Text className="py-2 text-sm text-muted-foreground">{t('Rien pour le moment.')}</Text>}
          {items.map((it, i) => (
            <View key={it.id} className={cn('flex-row items-center gap-2 py-2', i > 0 && 'border-t border-border')}>
              <View className="flex-1">
                <Text className="font-semibold" numberOfLines={2}>{nameOf(it)}</Text>
                <Text className="text-xs text-muted-foreground">{t('Encombrement {n}', { n: bulkText(it.bulk) })}</Text>
              </View>
              <Stepper size="sm" value={it.qty} min={1} max={999} label={t('Quantité de {name}', { name: nameOf(it) })} onChange={v => setQty(it.id, v)} />
              <Pressable onPress={() => remove(it.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('Retirer {name}', { name: nameOf(it) })}>
                <X size={16} color={colors.faint} />
              </Pressable>
            </View>
          ))}
          <Button variant="outline" className="mt-3" onPress={() => router.push('/item-pick')}>
            <Plus size={18} color={colors.ink} />
            <Text>{t('Ajouter un objet du jeu')}</Text>
          </Button>
          <View className="mt-2 flex-row items-center gap-2">
            <Input className="flex-1" value={custom} onChangeText={setCustom} placeholder={t('Autre objet (nom libre)')} maxLength={60}
              returnKeyType="done" onSubmitEditing={addCustom} accessibilityLabel={t('Nom d\'un objet libre')} />
            <Button size="icon" disabled={!custom.trim()} onPress={addCustom} accessibilityLabel={t('Ajouter cet objet')}>
              <Plus size={18} color={colors.onAccent} />
            </Button>
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}
