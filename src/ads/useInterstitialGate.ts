import { useCallback, useEffect, useRef } from 'react';
import { useInterstitialAd } from 'react-native-google-mobile-ads';
import { canShowInterstitial, markInterstitialShown } from './adFrequency';
import { getAdUnitId } from './adUnits';
import { useAds } from './AdsProvider';

/**
 * Interstitial shown only when the frequency rules allow it.
 * `continueAfterAd(levelsCompleted, proceed)` runs `proceed` immediately when no ad is due/ready,
 * otherwise shows the ad and runs `proceed` once it closes (or fails). It never blocks the user.
 */
export function useInterstitialGate() {
  const { adsReady } = useAds();
  const { status, show, load } = useInterstitialAd({
    adUnitId: getAdUnitId('interstitial'),
    autoLoad: adsReady,
  });
  const proceedRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (status === 'showing') markInterstitialShown();
    if (status === 'closed' || status === 'error' || status === 'no-fill') {
      const proceed = proceedRef.current;
      proceedRef.current = null;
      proceed?.();
      if (status === 'closed') load(); // keep inventory warm
    }
  }, [status, load]);

  return useCallback(
    (levelsCompleted: number, proceed: () => void) => {
      if (status === 'loaded' && canShowInterstitial(levelsCompleted)) {
        proceedRef.current = proceed;
        show();
      } else {
        proceed();
      }
    },
    [status, show],
  );
}
