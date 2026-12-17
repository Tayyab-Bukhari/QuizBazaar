/**
 * Firebase Analytics + Crashlytics (React Native Firebase). Both need native code, so they only work in
 * development / EAS builds. In Expo Go the native modules are missing: every function here quietly does nothing,
 * so telemetry can never break the app. No personal data is sent: users are identified only by their Firebase uid.
 */
type Params = Record<string, string | number | boolean>;

function analytics() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy so a missing native module (Expo Go) is catchable
    const m = require('@react-native-firebase/analytics');
    return { m, a: m.getAnalytics() };
  } catch {
    return null;
  }
}

function crashlytics() {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy so a missing native module (Expo Go) is catchable
    const m = require('@react-native-firebase/crashlytics');
    return { m, c: m.getCrashlytics() };
  } catch {
    return null;
  }
}

/**
 * Call once at start. The app is for children, so Analytics must not be used for advertising:
 * all ad-related consent signals are denied (no ad personalisation, no ad user data).
 */
export function initTelemetry(): void {
  try {
    const x = analytics();
    if (x) {
      void Promise.resolve(
        x.m.setConsent(x.a, { ad_storage: false, ad_user_data: false, ad_personalization: false, analytics_storage: true }),
      ).catch(() => undefined);
    }
  } catch {
    // ignore
  }
}

export function track(event: string, params?: Params): void {
  try {
    const x = analytics();
    if (x) void Promise.resolve(x.m.logEvent(x.a, event, params)).catch(() => undefined);
  } catch {
    // never let telemetry crash the app
  }
}

export function trackScreen(name: string): void {
  try {
    const x = analytics();
    if (x) void Promise.resolve(x.m.logScreenView(x.a, { screen_name: name, screen_class: name })).catch(() => undefined);
  } catch {
    // ignore
  }
}

/** Ties analytics events and crash reports to the signed-in user (uid only) or clears it on sign-out. */
export function setTelemetryUser(uid: string | null): void {
  try {
    const x = analytics();
    if (x) void Promise.resolve(x.m.setUserId(x.a, uid)).catch(() => undefined);
    const c = crashlytics();
    if (c) void Promise.resolve(c.m.setUserId(c.c, uid ?? '')).catch(() => undefined);
  } catch {
    // ignore
  }
}

/** Records a handled (non-fatal) error in Crashlytics with a short context note. */
export function logError(error: unknown, context?: string): void {
  try {
    const c = crashlytics();
    if (!c) return;
    if (context) c.m.log(c.c, context);
    c.m.recordError(c.c, error instanceof Error ? error : new Error(String(error)));
  } catch {
    // ignore
  }
}
