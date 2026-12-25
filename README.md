<p align="center">
  <img src="assets/logo.png" alt="Percoso logo" width="200" />
</p>

<h1 align="center">Percoso (path)</h1>

<h3 align="center">Daily Italian exercises</h3>

Percoso helps you build your Italian through daily practice tailored to your level. With CEFR-aligned exercises, AI-generated questions and answer feedback, and progress tracking, the app helps you strengthen your skills and revisit areas that need more practice.

## Technology Stack

- **App:** Expo SDK 57, React Native 0.86, and React 19.2
- **Language:** TypeScript
- **Backend:** Firebase Cloud Functions with Node.js 24
- **Database:** Cloud Firestore
- **AI:** OpenAI for exercise generation and answer evaluation
- **Validation:** Zod schemas shared between the app and backend through `@percoso/shared`
- **UI:** Manrope fonts, React Native SVG, and safe area support
- **Instagram Studio:** React 18, Vite 6, TypeScript, and html-to-image for PNG exports

## Requirements

- Node.js 22.13 or newer
- Node.js 24 for the Firebase Functions backend
- npm
- Firebase CLI for running the Functions emulator or deploying the backend
- Expo SDK 57
- Android SDK 36 for Android development
- Xcode 26.4 or newer for iOS development

## Setup

Install and build the shared package, then install the app and backend dependencies:

```sh
npm install --prefix shared
npm run prepare:shared --prefix functions
npm install
npm install --prefix functions
```

Create a `.env` file in the project root. It is ignored by Git. Add the Firebase Web app configuration and the Google web client ID:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your_web_oauth_client_id.apps.googleusercontent.com
# Optional: crash/error reporting (Sentry). Leave unset to disable.
EXPO_PUBLIC_SENTRY_DSN=
```

The Firebase configuration is read by `src/config/firebase.ts`.

### Sign-in

Learners sign in with **Google** or an **email code** (6-digit OTP). On first sign-in, the app creates `learners/{uid}` at A1, taking the name from the Google account. Learners without a name are asked "Come ti chiami?" once. Everyone then sees the welcome card once (`welcomedAt` on the learner), and can reopen it from the menu.

One-time setup:

1. **Firebase console → Authentication → Sign-in method:** enable **Google**.
2. **Web client ID:** copy it from the Google provider's "Web SDK configuration" into `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, both in `.env` and as an EAS environment variable.
3. **Android app and SHA-1s:** in Firebase project settings, add an Android app with package `com.chrissysemens.learnitalian`. Then add the SHA-1 fingerprint of every signing key you use:
   - **Local debug:** after `npx expo run:android`, run `cd android && ./gradlew signingReport`.
   - **EAS builds:** run `eas credentials`.
   - **Play App Signing:** use the app signing key from the Play Console.

   Google sign-in fails with `DEVELOPER_ERROR` for any build whose SHA-1 isn't registered.
4. Native rebuild, because Google Sign-In is a native module.

Email codes (`functions/src/email-otp.ts`) are sent with [Resend](https://resend.com):

1. Create a Resend API key with **Sending access**, then run `firebase functions:secrets:set RESEND_API_KEY`.
2. **Sender:** `EMAIL_FROM` defaults to Resend's test sender, `Percoso <onboarding@resend.dev>`, which only delivers to the Resend account owner's address. For real users, verify a domain in Resend and set `EMAIL_FROM` (e.g. `Percoso <ciao@yourdomain>`) in `functions/.env`.
3. **Custom tokens:** the functions' runtime service account (`<project-number>-compute@developer.gserviceaccount.com`) needs the **Service Account Token Creator** role. The **IAM Service Account Credentials API** must also be enabled.
4. **Limits:** 5 codes per address per hour, 300 per day overall, 5 wrong tries per code, and codes expire after 10 minutes. Codes are stored hashed in the server-only `emailOtp` collection, keyed by the email's hash.

Access is enforced server-side:
- **Firestore rules:** each user reads and writes only `learners/{their uid}/**`. Everything else is server-only.
- **Functions:** every AI function requires a signed-in user, and each user is capped at `DAILY_AI_CALL_LIMIT` AI calls per day (`functions/src/usage/daily-limit.ts`). Set a monthly budget on the OpenAI project too.
- **Daily exercises:** `generateExercise` also counts exercises per user per UTC day. The limit is 50 while testing. To change it, set `FREE_DAILY_EXERCISES` in `functions/.env` and redeploy.

### Spending Dashboard

A private page with requests, tokens and estimated cost per day, plus the latest mistake reports. The page is in `dashboard/` (plain HTML and JavaScript, no build step). Its data comes from the `spendingDashboard` function, which only answers verified addresses listed in `DASHBOARD_EMAILS`. The page itself holds no data, so it doesn't matter who finds it.

1. Add the Google address you'll sign in with to `functions/.env` (ignored by Git). Separate several with commas:

   ```env
   DASHBOARD_EMAILS=you@example.com
   ```

2. Run `firebase deploy --only functions,hosting`.
3. Open `https://<project-id>.firebaseapp.com` and sign in with Google.

The project ID and region are written into the page's content security policy in `dashboard/index.html`. Change them there if you use another Firebase project.

### Local Backend

For local AI exercises, create `functions/.secret.local` with your OpenAI API key. Keep this file out of version control:

```env
OPENAI_API_KEY=your_openai_api_key
```

To use the emulator, set its host in `.env`. Use your development machine's LAN IP for a physical device, or any host your simulator or browser can reach:

```env
EXPO_PUBLIC_FUNCTIONS_EMULATOR_HOST=192.168.0.106
```

Leave it unset to call the deployed functions. Restart Metro with `npx expo start -c` after changing it. **Email sign-in only works against the deployed functions.** The emulator can't sign custom tokens without service account credentials.

Start the Functions emulator in a separate terminal:

```sh
npm run emulator
```

This runs the Functions emulator only; Firestore still connects to your configured Firebase project.

### Firebase Functions

The backend exports callable functions from `functions/src/index.ts`:

- `generateExercise`: generates an exercise of any registered type (`functions/src/exercises`).
- `evaluateExercise`: marks a submitted answer and returns structured feedback.
- `converseTurn`: writes the conversation partner's next line in Dialogo.
- `teachExercise`: writes a Teach Me lesson for the exercise on screen, without giving the answer.
- `requestEmailCode` / `verifyEmailCode`: email OTP sign-in. These are the only functions that don't require a signed-in user.

The four AI functions require a signed-in user and count towards the per-user daily limit.

Prompts live in `functions/src/prompts`; shared types and response schemas live in `shared`.

Build the backend from the repository root:

```sh
npm run build --prefix functions
```

The backend build copies the built shared package into `functions/shared` so Firebase includes it in the deployment. The Firebase predeploy hook runs the build automatically.

To deploy, select your Firebase project, configure the production secret, and deploy the Functions:

```sh
firebase use your-project-id
firebase functions:secrets:set OPENAI_API_KEY
npm run deploy --prefix functions
```

The local `.secret.local` file is ignored by Git and is only used by the emulator. To view deployed backend logs, run `npm run logs --prefix functions`.

### Instagram Studio

`instagram-studio` is a standalone local tool for turning reviewed exercise JSON into three 1080 × 1350 Instagram carousel slides: Challenge, Answers, and Grammar Tip. It also provides a caption to copy; uploads to Instagram are manual.

From the repository root:

```sh
npm install --prefix instagram-studio
npm run dev --prefix instagram-studio
```

Open the address printed by Vite, edit the exercise JSON, update the preview, and export the three PNGs. The studio uses its own content format rather than the app's exercise schema.

See the [Instagram Studio README](instagram-studio/README.md) for the content format, export workflow, and styling notes. To build it, run `npm run build --prefix instagram-studio`.

## Run

Start the Expo development server:

```sh
npm start
```

Run the Android target:

```sh
npm run android
```

Run the iOS target:

```sh
npm run ios
```

Run the web target:

```sh
npm run web
```

For a development-client build, use:

```sh
npx expo start --dev-client
```

### UI gallery

To browse every exercise component with sample content, without Firebase,
the emulator or an OpenAI key:

```sh
EXPO_PUBLIC_UI_GALLERY=true npm start
```

It opens on the word search. SKIP, ENTER and NEXT step through the pages, the meter icon opens the progress mixer, and the menu icon goes
back to the word search with a new grid. Sample content lives in `src/data/mock/ui-samples.ts`.

### Error reporting (Sentry)

Sentry is optional and stays off unless `EXPO_PUBLIC_SENTRY_DSN` is set. It sends no default PII and no session replay.

- **Local / dev builds:** put the DSN in `.env`. Source maps aren't uploaded in debug builds.
- **Release / EAS builds:** set `EXPO_PUBLIC_SENTRY_DSN` as an EAS environment variable. For readable stack traces, also set:
  - `SENTRY_AUTH_TOKEN` (sensitive);
  - `SENTRY_ORG`;
  - `SENTRY_PROJECT`;
  - `SENTRY_URL=https://de.sentry.io/` (the EU region).

  Until those are set, add `SENTRY_DISABLE_AUTO_UPLOAD=true`, so the build skips the source map upload instead of failing.

## Validation

Run the TypeScript check:

```sh
npx tsc --noEmit
```

Run Expo diagnostics:

```sh
npx expo-doctor
```

## Project Structure

- `App.tsx` - application entry point, font loading, and learner initialization
- `src/screens` - splash, home, and error screens
- `src/components` - reusable UI and exercise components
- `src/exercises` - one module per exercise type (content, answer, evaluation, views) and the registry
- `src/config` - Firebase and environment configuration
- `src/domain` - domain models and barrel exports
- `src/data` - repository interfaces and Firestore/mock implementations
- `src/services/exercise` - exercise generation and answer evaluation
- `src/services/learning` - learning rules and progress updates
- `src/curriculum` - CEFR curriculum data
- `functions/src` - AI exercise generation and evaluation Cloud Functions
- `functions/src/exercises` - one definition per exercise type (generation and evaluation schemas and prompts)
- `shared` - shared exercise types and Zod schemas
- `instagram-studio` - local Instagram carousel editor and PNG exporter
- `ladder` - learning progression notes by CEFR level
- `TODO.md` - deferred product and learning-model decisions

### Adding an exercise type

Each type is self-contained. To add one:

1. **Shared schemas** (`shared/schemas`): the generated content and the evaluation result. Export them from `shared/index.ts`.
2. **Functions** (`functions/src/exercises/<type>.ts`): generation prompts and schema, an optional text length limit, and the evaluation prompt and schema. Add it to `functions/src/exercises/registry.ts`.
3. **App** (`src/exercises/<type>.tsx`): a module with:
   - the content and result schemas;
   - the empty answer and when it's ready to submit;
   - the evaluation payload;
   - the mapping to the domain `Evaluation`;
   - the `View` and `Review` components.

   Add it to `src/exercises/registry.ts`.

Home picks among registered types automatically and stays type-agnostic.

### Adding a picture (Descrivi)

1. Draw it in `src/components/scenes/drawings.ts`, with the kit in `draw.ts`. One orange object per picture.
2. Add its facts to `src/curriculum/A1/scenes.json` under the same id: a short English description for the marker, and useful Italian words with their articles.
3. Release the app, then deploy the functions, which choose the pictures.

To see them all, run the UI gallery and press PICTURE on the Descrivi page.

## Firestore Collections

The current data model uses:

```text
learners/{uid}
learners/{uid}/competencyProgress/{competencyId}
learners/{uid}/errors/{competencyId}__{errorType}
learners/{uid}/lessons/{autoId}
learners/{uid}/counters/lessons
learners/{uid}/days/{yyyy-mm-dd}
learners/{uid}/scenes/{yyyy-mm-dd}
aiUsage/{autoId}
usageTotals/{yyyy-mm-dd}
usageDaily/{uid}_{yyyy-mm-dd}
emailOtp/{sha256(email)}
emailOtpDaily/{yyyy-mm-dd}
mistakeReports/{autoId}
```

`mistakeReports` holds "Something wrong?" reports, written only by the `reportMistake` function. Each has the reason, an optional note, and the exercise, answer and evaluation as JSON in `details`. They start with `status: 'new'`. The latest 20 are on the spending dashboard.

`aiUsage` is written only by the Cloud Functions, one document per OpenAI call. Each document holds `stage`, `model`, `exerciseType`, `learnerId`, token counts and `estimatedCostUsd`. Clients can't read it, because the rules only open `learners/`. Set model prices in `functions/src/usage/pricing.ts` to get cost estimates.

`usageTotals` holds one document per finished UTC day, added up from `aiUsage` the first time the dashboard shows that day. If you correct old `aiUsage` data, delete that day's document and it will be worked out again.

