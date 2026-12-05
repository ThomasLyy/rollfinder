import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Plus } from 'lucide-react-native';
import { Card, CardHeader } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Text } from '../components/ui/text';
import { exportCharacter, importCharacter, useCharacters } from '../hooks/useCharacters';
import { useConfirm } from '../hooks/useConfirm';
import { cn } from '../lib/utils';
import { useColors } from '../constants/theme';
import { useT } from '../lib/i18n';

export default function CharactersScreen() {
  const insets = useSafeAreaInsets();
  const { characters, active, select, create, add: addCharacter, remove, update } = useCharacters();
  const colors = useColors();
  const t = useT();
  const [newName, setNewName] = useState('');
  const [confirmDelete, deleteActive] = useConfirm(() => remove(active.id));

  const add = () => {
    create(newName);
    setNewName('');
    router.back();
  };

  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const doImport = () => {
    const c = importCharacter(importText);
    if (!c) { setImportError(true); return; }
    addCharacter(c);
    setImportText('');
    router.back();
  };

  // Web: copy to the clipboard. Phones: the system share sheet.
  const share = async () => {
    const text = exportCharacter(active);
    if (Platform.OS === 'web') {
      // No clipboard on a plain http:// address, or the browser refused: say so instead of claiming it worked.
      try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopyFailed(true); }
      setTimeout(() => { setCopied(false); setCopyFailed(false); }, 2500);
    } else await Share.share({ message: text, title: active.name });
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10" keyboardShouldPersistTaps="handled">
        <View className="mx-1 mb-3 mt-3 flex-row items-end justify-between">
          <Text accessibilityRole="header" className="font-serif-xbold text-3xl leading-9">{t('Personnages')}</Text>
          <Button size="sm" onPress={() => router.back()}><Text>OK</Text></Button>
        </View>

        <Card>
          <CardHeader title={t('Choisir')} />
          {characters.map((c, i) => {
            const on = c.id === active.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => { select(c.id); router.back(); }}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                className={cn('flex-row items-center py-3 active:bg-secondary', i > 0 && 'border-t border-border')}
              >
                <View className="flex-1">
                  <Text className={cn('font-serif-bold text-lg', on && 'text-primary')} numberOfLines={1}>{c.name.trim() || t('Sans nom')}</Text>
                  <Text className="text-xs text-muted-foreground">
                    {t(c.weapons.length > 1 ? 'Niveau {n} · {w} armes' : 'Niveau {n} · {w} arme', { n: c.niveau, w: c.weapons.length })}
                  </Text>
                </View>
                {on && <Check size={20} color={colors.accent} />}
              </Pressable>
            );
          })}
        </Card>

        <Card>
          <CardHeader title={t('Nouveau personnage')} />
          <View className="flex-row items-center gap-2">
            <Input className="flex-1" value={newName} onChangeText={setNewName} placeholder={t('Nom')} maxLength={40}
              returnKeyType="done" onSubmitEditing={add} accessibilityLabel={t('Nom du nouveau personnage')} />
            <Button size="icon" onPress={add} accessibilityLabel={t('Créer le personnage')}>
              <Plus size={18} color={colors.onAccent} />
            </Button>
          </View>
        </Card>

        <Card>
          <CardHeader title={t('Importer')} />
          <Input value={importText} onChangeText={s => { setImportText(s); setImportError(false); }} multiline
            placeholder={t("Colle ici le texte d'un personnage exporté")} className="h-24 py-2" accessibilityLabel={t('Texte du personnage à importer')} />
          {importError && <Text className="mt-1 text-sm text-destructive">{t("Ce texte n'est pas un personnage Rollfinder.")}</Text>}
          <Button className="mt-2" disabled={!importText.trim()} onPress={doImport}><Text>{t('Importer')}</Text></Button>
        </Card>

        <Card>
          <CardHeader title={t('Personnage actuel')} />
          <Text className="mb-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">{t('Nom')}</Text>
          <Input value={active.name} onChangeText={s => update(c => ({ ...c, name: s }))} maxLength={40}
            accessibilityLabel={t('Renommer le personnage')} />
          <Button variant="outline" className="mt-4" onPress={share}>
            <Text>{t(copied ? 'Copié dans le presse-papiers' : copyFailed ? 'Copie impossible dans ce navigateur' : 'Exporter (copier le texte)')}</Text>
          </Button>
          <Button variant="destructive" className="mt-4" onPress={deleteActive}
            accessibilityHint={t('Supprime le personnage, ses armes et son historique. Demande une confirmation.')}>
            <Text>{confirmDelete ? t('Appuie encore pour supprimer {name}', { name: active.name }) : t('Supprimer ce personnage')}</Text>
          </Button>
        </Card>
      </ScrollView>
    </View>
  );
}
