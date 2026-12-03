import { Platform } from 'react-native';
import { TestIds } from 'react-native-google-mobile-ads';

export type AdUnitKey =
  | 'appOpen'
  | 'banner'
  | 'interstitial'
  | 'rewarded'
  | 'rewardedInterstitial'
  | 'native';

type PerPlatform = { android: string; ios: string };

/**
 * REPLACE these placeholders with your real AdMob ad unit IDs before releasing.
 * (AdMob console -> Apps -> your app -> Ad units.) They are only used when __DEV__ is false.
 */
const PRODUCTION: Record<AdUnitKey, PerPlatform> = {
  appOpen: { android: 'ca-app-pub-XXXX/YYYY', ios: 'ca-app-pub-XXXX/YYYY' },
  banner: { android: 'ca-app-pub-XXXX/YYYY', ios: 'ca-app-pub-XXXX/YYYY' },
  interstitial: { android: 'ca-app-pub-XXXX/YYYY', ios: 'ca-app-pub-XXXX/YYYY' },
  rewarded: { android: 'ca-app-pub-XXXX/YYYY', ios: 'ca-app-pub-XXXX/YYYY' },
  rewardedInterstitial: { android: 'ca-app-pub-XXXX/YYYY', ios: 'ca-app-pub-XXXX/YYYY' },
  native: { android: 'ca-app-pub-XXXX/YYYY', ios: 'ca-app-pub-XXXX/YYYY' },
};

const TEST: Record<AdUnitKey, string> = {
  appOpen: TestIds.APP_OPEN,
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
