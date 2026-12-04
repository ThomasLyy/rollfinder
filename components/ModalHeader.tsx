import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button } from './ui/button';
import { Text } from './ui/text';

// Title block for modal screens, with an OK button that closes them.
export function ModalHeader({ kicker, title, children }: { kicker?: string; title: string; children?: React.ReactNode }) {
  return (
    <View className="mx-1 mb-3 mt-3">
      <View className="flex-row items-end justify-between">
        <View className="flex-1">
          {kicker && <Text className="text-xs font-bold uppercase tracking-widest text-primary">{kicker}</Text>}
          <Text accessibilityRole="header" className="font-serif-xbold text-3xl leading-9" numberOfLines={2}>{title}</Text>
        </View>
        <Button size="sm" onPress={() => router.back()}><Text>OK</Text></Button>
      </View>
      {children}
    </View>
  );
}
