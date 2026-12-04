<div align="center">

<img src="docs/banner.png" alt="QuizBazaar - Answer fast. Earn coins. Climb up." width="100%" />

# QuizBazaar

**A fast, colourful trivia game for everyone - answer against the clock, earn coins, unlock levels.**

![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/Android%20%7C%20iOS-supported-2E9E5B)
![AdMob](https://img.shields.io/badge/Google%20AdMob-all%20formats-F2762E)
![License](https://img.shields.io/badge/License-MIT-yellow)

</div>

---

## ✨ Features

- 🧠 **8 categories** - General Knowledge, Islamic Studies, Pakistan, Science, Cricket & Sports, Geography, Movies & Entertainment and Math Puzzles, served from Firebase Firestore.
- ⏱️ **Beat the clock** - 10 questions per level, 15 seconds each, 3 lives, with a "Leave the quiz?" warning if you press back mid-game.
- 🪙 **Earn coins** - +10 per correct answer, with a streak bonus from 3 in a row.
- ⭐ **Climb up** - levels per category, 1-3 stars each, unlocked in sequence.
- 💡 **Lifelines** - spend coins on 50/50 or Skip, or watch an optional ad for a free hint.
- 🎁 **Daily reward** - free coins every 24 hours, with an animated celebration dialog.
- 🏆 **Leaderboard & badges** - your best runs and achievement badges.
- 🔐 **Accounts** - email + password sign-up with **email verification**, log in, **forgot password**, and **Continue with Google**.
- ☁️ **Progress sync** - coins, stars, levels and scores are saved per user in Firestore and restored on any device.
- 👤 **Profile** - change your display name and profile photo; Google users get their name and photo automatically.
- 🎨 **Three themes** - **Sunny**, **Night** and **Ocean**, switched from the Profile tab and remembered between launches.
- 🦉 **Kid-friendly UI** - 3D-style icons, animations, confetti and a mascot (Quizzy the owl) who reacts when you tap it.
- 🧭 **Animated bottom tab bar** - Home, Play, Coins, Ranks and Profile.
- 🔒 **Privacy first** - ads load only after consent (UMP + iOS ATT) and are requested as child-directed.

## 📱 Screenshots

<div align="center">

| Home | Categories | Levels | Quiz |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/01-home.png" width="200" /> | <img src="docs/screenshots/02-categories.png" width="200" /> | <img src="docs/screenshots/03-levels.png" width="200" /> | <img src="docs/screenshots/04-quiz.png" width="200" /> |

| Quit warning | Coins | Leaderboard | Theme picker |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/05-quit-dialog.png" width="200" /> | <img src="docs/screenshots/06-coins.png" width="200" /> | <img src="docs/screenshots/07-leaderboard.png" width="200" /> | <img src="docs/screenshots/08-theme-picker.png" width="200" /> |

### 🎨 Themes

| Sunny | Night | Ocean |
|:---:|:---:|:---:|
| <img src="docs/screenshots/theme-sunny.png" width="230" /> | <img src="docs/screenshots/theme-night.png" width="230" /> | <img src="docs/screenshots/theme-ocean.png" width="230" /> |

<sub>Captured on a physical Android device (shown in the Ocean theme unless noted) with Google's AdMob **test** ads. Sunny is the default theme.</sub>

</div>

## 🧰 Tech stack

| | |
|---|---|
| Framework | [Expo](https://expo.dev) + React Native |
| Language | TypeScript |
| Navigation | [Expo Router](https://docs.expo.dev/router/introduction/) (file-based) |
| Animation | React Native Reanimated (3D icons, confetti, tappable mascot, animated tab bar) |
| Backend | Firebase Auth (email/password + Google) and Cloud Firestore (questions, per-user progress, profiles) |
| Storage | AsyncStorage (offline cache, theme choice) |
| Monetisation | `react-native-google-mobile-ads` - App Open, Banner, Interstitial, Rewarded, Rewarded Interstitial, Native |
| Feedback | `expo-haptics` |

## 🚀 Quick start

```bash
git clone https://github.com/Tayyab-Bukhari/QuizBazaar.git
cd QuizBazaar
npm install --legacy-peer-deps
npx expo prebuild
npx expo run:android      # or: npx expo run:ios (macOS)
```

> AdMob is native code, so the app needs a **development build** - it will not run in Expo Go. Details below.

## 🤝 Contributing

Adding questions is the easiest way to help: questions live in `scripts/data/questions.json` (uploaded to Firestore, see *Firebase setup*). Run `npx tsc --noEmit` and `npx expo lint` before opening a PR.

## 📄 License

MIT - see [LICENSE](LICENSE).

---

# 🛠️ Developer guide

## Setup
```bash
npm install --legacy-peer-deps   # react-dom (optional web dep) wants React 19.3.1, Expo pins 19.3.0
```

> **AdMob does not work in Expo Go.** `react-native-google-mobile-ads` is native code, so run a **development build**.

### Development build
```bash
npx expo prebuild          # generates android/ and ios/ (git-ignored)
npx expo run:android       # local build + install on device/emulator
npx expo run:ios           # macOS only
# or in the cloud
npx eas-cli@latest build --profile development --platform android
npm start                  # then open the dev build
```
Run `npx tsc --noEmit` and `npx expo lint` before committing.

## Firebase setup

Quiz content is stored in Cloud Firestore (Firebase JS SDK) and cached offline in AsyncStorage.

1. **Create a project** at <https://console.firebase.google.com> (Analytics optional).
2. **Register a Web app**: Project settings -> General -> *Your apps* -> `</>`. Copy the `firebaseConfig` values.
3. **Fill in `.env`**: `cp .env.example .env` and set every `EXPO_PUBLIC_FIREBASE_*` value. Restart `npx expo start` after editing.
4. **Create Firestore**: Build -> Firestore Database -> *Create database*, location **asia-south1** (Mumbai), production mode.
5. **Publish the rules**: paste `firestore.rules` into Firestore -> Rules -> *Publish* (or `firebase deploy --only firestore:rules`).
6. **Generate a service account key**: Project settings -> Service accounts -> *Generate new private key*. Save it as
   `scripts/serviceAccountKey.json`. It is git-ignored - **never commit or share it**; it gives full database access.
7. **Upload the questions**: `npm run upload:questions`

Edit `scripts/data/*.json` and re-run the upload to change content: question ids are a hash of category + question text, so
re-runs update in place. Each upload bumps `meta/config.questionsVersion`, which makes installed apps refresh their cache.
Changing a question's *text* creates a new document (the old one stays; set `active: false` on it in the console).

Data model: `categories/{slug}` (name, icon, color, order, totalLevels, active), `questions/{id}` (categoryId, level, question,
options[4], correctIndex, explanation?, difficulty, active), `meta/config` (questionsVersion).

## Project layout
```
app.json             Expo config + AdMob config plugin (app IDs, iOS tracking text)
src/app/             Expo Router screens: (auth)/ login, signup, forgot-password, verify-email; (tabs)/ home, categories, coins, leaderboard, profile;
                     plus splash, levels/[category], quiz, results, settings
src/auth/            AuthContext, ProfileContext, validation, Google sign-in
src/ads/             adUnits, adFrequency, AdsProvider (UMP consent -> init), BannerSlot, NativeAdCard,
                     useRewardedAction, useInterstitialGate, RewardedInterstitialPrompt
src/game/            pure logic (logic.ts), constants, GameContext (AsyncStorage persisted), useQuizSession
src/firebase/        Firebase init (config.ts)
src/services/        questionService (Firestore fetch + AsyncStorage cache)
scripts/             uploadQuestions.js + data/ (categories.json, questions.json) - Admin SDK seeding
firestore.rules      public read, no client writes
src/components/      UI kit + Header
src/theme/           ThemeProvider + three palettes (Sunny, Night, Ocean)
```
Game rules: 10 questions/level, 15s each, 3 lives, +10 coins per correct (streak bonus from 3 in a row), levels per
category (`totalLevels` in Firestore) unlocked in sequence, 1-3 stars (>=6 correct and a life left to pass), daily reward every 24h.
Tunables are in `src/game/constants.ts`.

## Ad placements
| Format | Where |
|---|---|
| App Open | After splash on cold start; the manager also shows it on returning from background |
| Anchored adaptive banner | Bottom of Home, Categories, Levels, Results, Leaderboard (never Quiz) |
| Interstitial | Results -> "Next Level" after every 3rd completed level, min 2 min apart, not within 60s of an App Open |
| Rewarded | Opt-in only: free hint (Quiz), +1 life to continue (Quiz), double coins (Results). Disabled with "Ad not ready" until loaded |
| Rewarded interstitial | Results after a passed level: 5s "Bonus 50 coins" countdown dialog, skippable |
| Native advanced | One card in the Categories grid, one row in the Leaderboard, labelled "Ad" |

Consent flow (`AdsProvider`): Android/iOS -> (iOS ATT prompt) -> `AdsConsent.gatherConsent()` -> only if `canRequestAds`
-> `mobileAds().initialize()` -> `adsReady` gates every ad hook (`autoLoad: adsReady`). Settings has a **Privacy options** button
(`AdsConsent.showPrivacyOptionsForm()`).

## Replacing test ads with real AdMob IDs
1. **App IDs** - `app.json` -> plugin `react-native-google-mobile-ads` -> `androidAppId` / `iosAppId` (currently Google's sample IDs). Rebuild (`npx expo prebuild --clean`).
2. **Ad unit IDs** - `src/ads/adUnits.ts` -> `PRODUCTION` (`ca-app-pub-XXXX/YYYY` placeholders), one per format and platform.
   In `__DEV__` the library's `TestIds` are always used; production builds use the real IDs.
3. Also change the bundle IDs in `app.json` (`com.quizbazaar.app` is a placeholder).
4. In AdMob console create a UMP consent message (Privacy & messaging) - without it the consent form won't appear in the EEA/UK.
5. Add your app-ads.txt on your developer website and link the store listing.

## AdMob policy checklist
- [ ] Test IDs only while developing; never click your own live ads (use test devices).
- [ ] Real ad unit IDs and app IDs in place for release; app linked to the store listing in AdMob.
- [ ] UMP consent message published; ads load only after consent (`canRequestAds`); Privacy options button reachable.
- [ ] iOS: `NSUserTrackingUsageDescription` present (set via plugin) and ATT prompt shown before ads.
- [ ] Privacy policy URL on the store listing mentions AdMob / advertising ID; Play Data safety + App Privacy labels filled in.
- [ ] No ads during active gameplay (Quiz screen has none; only user-initiated rewarded ads).
- [ ] Interstitials only at natural breaks, frequency-capped (`src/ads/adFrequency.ts`), never right after App Open.
- [ ] Rewarded ads are opt-in, clearly labelled, reward granted only when `earnedReward` is true.
- [ ] Native ads clearly labelled "Ad", not mistaken for content; banners not placed over buttons / near accidental-tap zones.
- [ ] No incentivising clicks on ads; no ad-blocking UI or fake close buttons.
- [ ] If the app targets children, set `tagForChildDirectedTreatment` / `tagForUnderAgeOfConsent` and a suitable max ad content rating.


## Authentication & per-user progress
Email + password and Google accounts with Firebase Auth (`src/auth/`, screens in `src/app/(auth)/`): **Log in, Sign up, Forgot password, Verify email**.

- **Sign up** creates the account, stores the display name and sends Firebase's verification email. The app stays on the *Verify email* screen
  until the link is opened (it polls every 4 s and also has an "I've verified" button and a 60 s resend cooldown). Unverified users cannot reach the game or Firestore.
- **Log in** works only for verified emails; an unverified login is sent back to the verification screen.
- **Forgot password** sends Firebase's reset email (the reply is the same whether or not the account exists, to avoid leaking which emails are registered).
- Sessions persist across launches (AsyncStorage persistence). **Profile -> Log out** (or Settings) ends the session.
- **Progress** (coins, levels, stars, scores, daily reward, settings) is cached on-device per user and synced to Firestore `users/{uid}`
  (debounced, flushed when the app backgrounds, retried when offline). On login the newer of local/remote (`updatedAt`) wins.

One-time Firebase setup:
1. Console -> Authentication -> Sign-in method -> enable **Email/Password** and **Google**.
2. Console -> Authentication -> Templates: customise the verification and password-reset emails (sender name, language).
3. Deploy the rules: `firebase deploy --only firestore:rules` (file: `firestore.rules`; adds `users/{uid}` owner-only access that requires a verified email).

Note: Firebase's built-in verification is a **link**, not a typed code. A numeric code needs a backend (Cloud Functions + an email provider).

## Kids audience (school children)
- Ads are requested as **child-directed**: `tagForChildDirectedTreatment`, `tagForUnderAgeOfConsent` and a **G** content rating cap
  (`CHILD_DIRECTED` in `src/ads/AdsProvider.tsx`). Expect lower ad revenue than for a general audience; this is required for under-13 users (COPPA / Google Play Families Policy).
- If you publish to the Play Store's Teacher Approved / Families programme, review the Families ads and data policies (certified ad SDKs, no personal data collection beyond what is needed) and your privacy policy.
- 3D-style illustrations live in `assets/3d/` and are used through `<Icon3D name="..." />`; the owl mascot is "Quizzy".

## Google sign-in
Uses `@react-native-google-signin/google-signin` with Firebase `signInWithCredential`.
1. Enable the **Google** provider in Firebase Authentication.
2. Add your app's **SHA-1** (Project settings -> Your apps -> Android) and re-download `google-services.json` into the project root.
3. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (the Web client ID) in `.env`, then rebuild the dev build (`npx expo prebuild --clean && npx expo run:android`).

## Themes
`src/theme/index.tsx` defines three palettes - **Sunny** (default), **Night** and **Ocean** - behind a `ThemeProvider`. Screens read colours with `useTheme()`;
the picker lives in `src/components/ThemePicker.tsx` (Profile tab) and the choice is stored in AsyncStorage.
