import { useEffect, useRef, useState } from 'react';
import { useInterstitialAd } from 'react-native-google-mobile-ads';
import { isInterstitialGame, registerFinishedGame } from './adFrequency';
import { getAdUnitId } from './adUnits';
import { useAds } from './AdsProvider';

/** How long we wait for the ad to be ready before giving up, so the results screen is never blocked. */
const GIVE_UP_MS = 5000;

/**
 * Call once on the results screen. Counts the finished game and, on every 3rd one, shows the interstitial
 * automatically. Returns `adPending`: true while the decision/ad is still in progress (other pop-ups should wait).
 * `adDue` is true when this game is an ad game (so the rewarded offer can stay hidden and ads don't stack).
 */
export function useGameInterstitial() {
  const { adsReady } = useAds();
  const { status, show, load } = useInterstitialAd({ adUnitId: getAdUnitId('interstitial'), autoLoad: adsReady });
  const [due, setDue] = useState<boolean | null>(null); // null = still counting
  const [done, setDone] = useState(false);
  const counted = useRef(false);
  const shown = useRef(false);

  useEffect(() => {
    if (counted.current) return; // one count per results screen (also under StrictMode)
    counted.current = true;
    registerFinishedGame().then((n) => setDue(isInterstitialGame(n)));
  }, []);

  /* The ad status comes from a native listener, so reacting to it here needs setState in an effect. */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (due !== true || done) return;
    if (status === 'loaded' && !shown.current) {
      shown.current = true;
      show();
    } else if (status === 'closed') {
      setDone(true);
      load(); // keep inventory warm for next time
    } else if (status === 'error' || status === 'no-fill') {
      setDone(true);
    }
  }, [due, done, status, show, load]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (due !== true) return;
    const t = setTimeout(() => { if (!shown.current) setDone(true); }, GIVE_UP_MS);
    return () => clearTimeout(t);
  }, [due]);

  return { adPending: due === null || (due && !done), adDue: due === true };
}
