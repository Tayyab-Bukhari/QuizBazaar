import { Image, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import {
  NativeAdView,
  NativeAsset,
  NativeAssetType,
  NativeMediaView,
  useNativeAd,
} from 'react-native-google-mobile-ads';
import { radius, spacing, useTheme } from '@/theme';
import { getAdUnitId } from './adUnits';
import { useAds } from './AdsProvider';

interface Props {
  /** 'card' = large card with media (Categories grid); 'row' = compact row (Leaderboard). */
  variant: 'card' | 'row';
}

/** Native advanced ad styled like the app, always labelled "Ad". Renders nothing until loaded. */
export function NativeAdCard({ variant }: Props) {
  const theme = useTheme();
  const { adsReady } = useAds();
  // Tab screens stay mounted when you leave them; unmounting the native view on blur also removes
  // the AdMob validator popup (a native overlay shown for test ads) that would otherwise linger.
  const focused = useIsFocused();
  const result = useNativeAd({ adUnitId: getAdUnitId('native'), autoLoad: adsReady });

  if (!focused || result.status !== 'loaded') return null; // idle / loading / no-fill / error: hide, never block
  const ad = result.nativeAd;
  const isCard = variant === 'card';

  return (
    <NativeAdView
      nativeAd={ad}
      style={[styles.box, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: theme.gold }]}>
          <Text style={styles.badgeText}>Ad</Text>
        </View>
        {ad.icon ? (
          <NativeAsset assetType={NativeAssetType.ICON}>
            <Image source={{ uri: ad.icon.url }} style={styles.icon} />
          </NativeAsset>
        ) : null}
        <View style={styles.flex}>
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Text numberOfLines={1} style={[styles.headline, { color: theme.text }]}>{ad.headline}</Text>
          </NativeAsset>
          {ad.advertiser ? (
            <NativeAsset assetType={NativeAssetType.ADVERTISER}>
              <Text numberOfLines={1} style={{ color: theme.textMuted, fontSize: 12 }}>{ad.advertiser}</Text>
            </NativeAsset>
          ) : null}
        </View>
      </View>

      {isCard ? (
        <>
          <NativeMediaView style={styles.media} resizeMode="cover" />
          <NativeAsset assetType={NativeAssetType.BODY}>
            <Text numberOfLines={2} style={{ color: theme.textMuted, marginTop: spacing.sm }}>{ad.body}</Text>
          </NativeAsset>
        </>
      ) : null}

      <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
        <Text style={[styles.cta, { backgroundColor: theme.secondary }]}>{ad.callToAction}</Text>
      </NativeAsset>
    </NativeAdView>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md, width: '100%' },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontWeight: '800', fontSize: 11, color: '#2B1B0E' },
  icon: { width: 36, height: 36, borderRadius: 8 },
  headline: { fontWeight: '700', fontSize: 15 },
  media: { width: '100%', height: 150, marginTop: spacing.sm, borderRadius: radius.sm, overflow: 'hidden' },
  cta: {
    marginTop: spacing.sm,
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 10,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
