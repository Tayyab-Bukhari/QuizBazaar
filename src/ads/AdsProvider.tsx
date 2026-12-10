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
 * The app targets school children, so ads are requested as child-directed (COPPA / Google Play Families Policy):
 * no personalised ads, content rating capped at G. Set to false ONLY if your audience is 13+ and you've confirmed it.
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
