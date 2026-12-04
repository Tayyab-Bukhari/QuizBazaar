import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAdUnitId } from './adUnits';
import { useAds } from './AdsProvider';

/** Tallest the banner may be (dp). Anchored adaptive banners can reach ~90dp on tall phones; this keeps it slim. */
export const BANNER_MAX_HEIGHT = 60;

/**
 * Full-width adaptive banner capped at BANNER_MAX_HEIGHT. Collapses completely when ads aren't ready or the load fails.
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
        size={BannerAdSize.INLINE_ADAPTIVE_BANNER}
        maxHeight={BANNER_MAX_HEIGHT}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { alignItems: 'center', width: '100%' } });
