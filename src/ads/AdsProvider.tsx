import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import mobileAds, { AdsConsent, MaxAdContentRating } from 'react-native-google-mobile-ads';

/**
 * DECISION: QuizBazaar is made for children, so every ad request is child-directed (COPPA / Google Play Families Policy):
 *  - tagForChildDirectedTreatment + tagForUnderAgeOfConsent: no personalised ads, no interest-based targeting
 *  - maxAdContentRating G: only ads suitable for all ages
 *  - the AD_ID permission is blocked in app.json, so the advertising ID is never read
 *  - AdMob is the only ad network (no mediation), and it is on Google's Families self-certified list
 * Do NOT turn this off unless the audience is changed to 13+ in Play Console as well.
 */
const CHILD_DIRECTED = true;

interface AdsContextValue {
  /** Consent gathered, canRequestAds is true and the SDK is initialised. Gate all ad loading on it. */
  adsReady: boolean;
  /** Consent + init attempt has finished (successfully or not). Used by the splash screen. */
  adsSettled: boolean;
  /** Re-open the UMP privacy options form (Settings). */
  showPrivacyOptions: () => Promise<void>;
  privacyOptionsRequired: boolean;
}

const AdsContext = createContext<AdsContextValue | null>(null);

export function AdsProvider({ children }: { children: ReactNode }) {
  const [adsReady, setAdsReady] = useState(false);
  const [adsSettled, setAdsSettled] = useState(false);
  const [privacyOptionsRequired, setPrivacyOptionsRequired] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // UMP: request info update and show the consent form if required.
        await AdsConsent.gatherConsent({ tagForUnderAgeOfConsent: CHILD_DIRECTED });
      } catch {
        // A consent failure must never crash the app. We still honour canRequestAds below.
      }
      try {
        const info = await AdsConsent.getConsentInfo();
        if (cancelled) return;
        setPrivacyOptionsRequired(info.privacyOptionsRequirementStatus === 'REQUIRED');
        if (info.canRequestAds) {
          // Family-safe request settings must be applied BEFORE initialisation.
          await mobileAds().setRequestConfiguration({
            maxAdContentRating: MaxAdContentRating.G,
            tagForChildDirectedTreatment: CHILD_DIRECTED,
            tagForUnderAgeOfConsent: CHILD_DIRECTED,
          });
          await mobileAds().initialize(); // only AFTER consent
          if (!cancelled) setAdsReady(true);
        }
      } catch {
        // leave ads disabled
      } finally {
        if (!cancelled) setAdsSettled(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const showPrivacyOptions = useCallback(async () => {
    await AdsConsent.showPrivacyOptionsForm();
  }, []);

  const value = useMemo<AdsContextValue>(
    () => ({
      adsReady,
      adsSettled,
      showPrivacyOptions,
      privacyOptionsRequired,
    }),
    [adsReady, adsSettled, showPrivacyOptions, privacyOptionsRequired],
  );

  return <AdsContext.Provider value={value}>{children}</AdsContext.Provider>;
}

export function useAds(): AdsContextValue {
  const ctx = useContext(AdsContext);
  if (!ctx) throw new Error('useAds must be used inside <AdsProvider>');
  return ctx;
}
