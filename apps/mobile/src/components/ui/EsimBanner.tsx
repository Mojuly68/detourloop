// One tap opens the Simbye eSIM page. Same banner on the home screen and on every trip, so it never sits behind another button.
import React from 'react';
import { Image, Linking, View, type StyleProp, type ViewStyle } from 'react-native';
import { esimLink, trackAffiliateClick } from '@/services/affiliates';
import { color, radius, space } from '@/theme/tokens';
import { Icon, Press, T } from '@/components/ui/primitives';

const LOGO = require('../../../assets/partners/simbye.png');

export function EsimBanner({ surface, style }: { surface?: 'trip'; style?: StyleProp<ViewStyle> }) {
  const link = esimLink();
  if (!link) return null;
  return (
    <View style={style}>
      <Press onPress={() => { if (surface) trackAffiliateClick(link, surface); Linking.openURL(link.url); }}
        accessibilityRole="link" accessibilityLabel={`${link.label} on ${link.partner}, affiliate link. Code STUDIOVEKTOR15 for 15% off eSIMs`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingHorizontal: space.md, borderRadius: radius.lg, backgroundColor: color.ocean }}>
        <Image source={LOGO} accessibilityIgnoresInvertColors style={{ width: 36, height: 36, borderRadius: 8 }} />
        <View style={{ flex: 1 }}>
          <T v="label" c={color.white}>{link.label}</T>
          <T v="micro" c={color.sand}>Simbye · code STUDIOVEKTOR15</T>
        </View>
        <Icon name="open-outline" size={18} color={color.white} />
      </Press>
      <T v="micro" c={color.gray} style={{ marginTop: 4, marginLeft: 4 }}>Affiliate link. 15% off eSIMs with the code. We may earn a commission.</T>
    </View>
  );
}
