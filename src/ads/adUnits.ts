import { Platform } from 'react-native';
import { TestIds } from 'react-native-google-mobile-ads';

export type AdUnitKey =
  | 'banner'
  | 'interstitial'
  | 'rewarded'
  | 'rewardedInterstitial'
  | 'native';

type PerPlatform = { android: string; ios: string };

const PUB = 'ca-app-pub-7517973463724195';

/**
 * Real AdMob ad units (AdMob console -> Apps -> your app -> Ad units). Only used in release builds
 * (`__DEV__` is false); development always uses Google's test ads, so you never click your own live ads.
 * These units were created for the Android app. iOS has no units yet, so it keeps showing test ads
 * (no revenue, no policy risk) until you create iOS units and paste their IDs below.
 */
const PRODUCTION: Record<AdUnitKey, PerPlatform> = {
  banner: { android: `${PUB}/9631996631`, ios: TestIds.ADAPTIVE_BANNER },
  interstitial: { android: `${PUB}/1775356218`, ios: TestIds.INTERSTITIAL },
  rewarded: { android: `${PUB}/4157831186`, ios: TestIds.REWARDED },
  rewardedInterstitial: { android: `${PUB}/6707972904`, ios: TestIds.REWARDED_INTERSTITIAL },
  native: { android: `${PUB}/7957621187`, ios: TestIds.NATIVE },
};

const TEST: Record<AdUnitKey, string> = {
  banner: TestIds.ADAPTIVE_BANNER,
  interstitial: TestIds.INTERSTITIAL,
  rewarded: TestIds.REWARDED,
  rewardedInterstitial: TestIds.REWARDED_INTERSTITIAL,
  native: TestIds.NATIVE,
};

export function getAdUnitId(key: AdUnitKey): string {
  if (__DEV__) return TEST[key];
  return Platform.OS === 'ios' ? PRODUCTION[key].ios : PRODUCTION[key].android;
}
