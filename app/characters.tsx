import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Plus } from 'lucide-react-native';
import { Card, CardHeader } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Text } from '../components/ui/text';
import { exportCharacter, importCharacter, useCharacters } from '../hooks/useCharacters';
import { cn } from '../lib/utils';
import { colors } from '../constants/theme';

export default function CharactersScreen() {
  const insets = useSafeAreaInsets();
  const { characters, active, select, create, add: addCharacter, remove, update } = useCharacters();
  const [newName, setNewName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const add = () => {
    create(newName);
    setNewName('');
    router.back();
  };

  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState(false);
  const [copied, setCopied] = useState(false);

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
      await navigator.clipboard?.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else await Share.share({ message: text, title: active.name });
  };

  const deleteActive = () => {
    clearTimeout(timer.current);
    if (!confirmDelete) {
      setConfirmDelete(true);
      timer.current = setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    setConfirmDelete(false);
    remove(active.id);
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView contentContainerClassName="w-full max-w-[520px] self-center p-3 pb-10" keyboardShouldPersistTaps="handled">
        <View className="mx-1 mb-3 mt-3 flex-row items-end justify-between">
          <Text accessibilityRole="header" className="font-serif-xbold text-3xl leading-9">Personnages</Text>
          <Button size="sm" onPress={() => router.back()}><Text>OK</Text></Button>
        </View>

        <Card>
          <CardHeader title="Choisir" />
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
                  <Text className={cn('font-serif-bold text-lg', on && 'text-primary')} numberOfLines={1}>{c.name.trim() || 'Sans nom'}</Text>
                  <Text className="text-xs text-muted-foreground">
                    Niveau {c.niveau} · {c.weapons.length} arme{c.weapons.length > 1 ? 's' : ''}
                  </Text>
                </View>
                {on && <Check size={20} color={colors.accent} />}
              </Pressable>
            );
          })}
        </Card>

        <Card>
          <CardHeader title="Nouveau personnage" />
          <View className="flex-row items-center gap-2">
            <Input className="flex-1" value={newName} onChangeText={setNewName} placeholder="Nom" maxLength={40}
              returnKeyType="done" onSubmitEditing={add} accessibilityLabel="Nom du nouveau personnage" />
            <Button size="icon" onPress={add} accessibilityLabel="Créer le personnage">
              <Plus size={18} color={colors.surface} />
            </Button>
          </View>
        </Card>

        <Card>
          <CardHeader title="Importer" />
          <Input value={importText} onChangeText={t => { setImportText(t); setImportError(false); }} multiline
            placeholder="Colle ici le texte d'un personnage exporté" className="h-24 py-2" accessibilityLabel="Texte du personnage à importer" />
          {importError && <Text className="mt-1 text-sm text-destructive">Ce texte n'est pas un personnage Rollfinder.</Text>}
          <Button className="mt-2" disabled={!importText.trim()} onPress={doImport}><Text>Importer</Text></Button>
        </Card>

        <Card>
          <CardHeader title="Personnage actuel" />
          <Text className="mb-1.5 text-xs font-bold uppercase tracking-widest text-muted-foreground">Nom</Text>
          <Input value={active.name} onChangeText={t => update(c => ({ ...c, name: t }))} maxLength={40}
            accessibilityLabel="Renommer le personnage" />
          <Button variant="outline" className="mt-4" onPress={share}>
            <Text>{copied ? 'Copié dans le presse-papiers' : 'Exporter (copier le texte)'}</Text>
          </Button>
          <Button variant="destructive" className="mt-4" onPress={deleteActive}
            accessibilityHint="Supprime le personnage, ses armes et son historique. Demande une confirmation.">
            <Text>{confirmDelete ? `Appuie encore pour supprimer ${active.name}` : 'Supprimer ce personnage'}</Text>
          </Button>
        </Card>
      </ScrollView>
    </View>
  );
}
