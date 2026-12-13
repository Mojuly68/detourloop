// Tab bar: white bar, five tabs. The `center` tab (Replay, the star of the app) is a raised hot-coral button.
// Active tabs get a filled ink icon and a short coral bar above.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, shadow } from '@/theme/tokens';
import { Icon, Press, T } from './primitives';

export type TabDef = { name: string; title: string; icon: string; active: string; center?: boolean };

export function TabBar({ state, emitter, navigateToTab, tabs }: { state: any; emitter: any; navigateToTab: (routeKey: string) => void; tabs: TabDef[] }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: color.bar, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(20,18,31,0.14)', paddingBottom: Math.max(insets.bottom - 6, 6), flexDirection: 'row' }}>
      {state.routes.map((route: any, i: number) => {
        const t = tabs.find((x) => x.name === route.name);
        if (!t) return null;
        const focused = state.index === i;
        const go = () => {
          const e = emitter?.emit?.({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !e?.defaultPrevented) navigateToTab(route.key);
        };
        if (t.center) {
          return (
            <Press key={route.key} onPress={go} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={t.title} scaleTo={0.92}
              style={{ flex: 1, height: 54, alignItems: 'center', justifyContent: 'flex-end', gap: 3 }}>
              <View style={[{ position: 'absolute', top: -22, width: 60, height: 60, borderRadius: 30, backgroundColor: color.sand, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: color.bar }, shadow.float]}>
                <Icon name="film" size={26} color={color.ocean} />
              </View>
              <T v="micro" c={focused ? color.teal : color.ocean} maxFontSizeMultiplier={1} style={{ fontSize: 10, lineHeight: 12, fontFamily: 'Roboto_800ExtraBold' }}>{t.title}</T>
            </Press>
          );
        }
        const tint = focused ? color.ocean : '#8F8A99';
        return (
          <Press key={route.key} onPress={go} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={t.title} scaleTo={0.94}
            style={{ flex: 1, height: 54, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
            <View style={{ position: 'absolute', top: 0, width: 22, height: 3, borderRadius: 2, backgroundColor: focused ? color.sand : 'transparent' }} />
            <Icon name={focused ? t.active : t.icon} size={21} color={tint} />
            <T v="micro" c={tint} maxFontSizeMultiplier={1} style={{ fontSize: 10, lineHeight: 12, fontFamily: focused ? 'Roboto_700Bold' : 'Roboto_500Medium' }}>{t.title}</T>
          </Press>
        );
      })}
    </View>
  );
}
