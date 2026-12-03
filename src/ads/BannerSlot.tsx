import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAdUnitId } from './adUnits';
import { useAds } from './AdsProvider';

/**
 * Anchored adaptive banner. Collapses completely when ads aren't ready or the load fails.
 * Never render this on the Quiz screen.
 */
export function BannerSlot({ inset = true }: { inset?: boolean } = {}) {
  const { adsReady } = useAds();
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);

  if (!adsReady || failed) return null;
  return (
    <View style={[styles.wrap, { paddingBottom: inset ? insets.bottom : 0 }]}>
      <BannerAd
        unitId={getAdUnitId('banner')}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { alignItems: 'center', width: '100%' } });
