import { useCallback, useEffect, useRef } from 'react';
import { useRewardedAd } from 'react-native-google-mobile-ads';
import { getAdUnitId } from './adUnits';
import { useAds } from './AdsProvider';

/**
 * Opt-in rewarded ad. `watch(onReward)` shows the ad; `onReward` runs ONLY if the user earned the reward.
 * `ready` is false until an ad is loaded -> disable the button and show "Ad not ready".
 */
export function useRewardedAction() {
  const { adsReady } = useAds();
  const { status, show, load, earnedReward } = useRewardedAd({
    adUnitId: getAdUnitId('rewarded'),
    autoLoad: adsReady,
  });
  const pending = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (earnedReward && pending.current) {
      const grant = pending.current;
      pending.current = null;
      grant();
    }
  }, [earnedReward]);

  // Fullscreen hooks do not reload on their own: warm the next ad once this one closes.
  useEffect(() => {
    if (status === 'closed') {
      pending.current = null;
      load();
    }
  }, [status, load]);

  const watch = useCallback(
    (onReward: () => void) => {
      if (status !== 'loaded') return;
      pending.current = onReward;
      show();
    },
    [status, show],
  );

  return { ready: status === 'loaded', showing: status === 'showing', watch };
}
