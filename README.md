# QuietLamp (Placeholder Name)

Bedtime Bible stories and prayers audio app in **Tamil (`ta`)** and **Malayalam (`ml`)**, built with a native Kotlin / Jetpack Compose Android app and a free-tier Cloudflare Worker + R2 backend.

> **Placeholder Notice:** `QuietLamp` (`com.example.quietlamp`) and all episode metadata/audio files are sample placeholders. No generated Bible verses or hardcoded secrets are included.

---

## Repository Structure

```text
.
├── .gitignore
├── README.md
├── worker/                         # Step 2: Cloudflare Worker (TypeScript) + R2
│   ├── package.json
│   ├── tsconfig.json
│   ├── wrangler.jsonc              # (Step 2) Worker + R2 + SUPPORTED_LANGS config
│   ├── vitest.config.ts            # (Step 2) @cloudflare/vitest-plugin config
│   ├── src/                        # (Step 2) Worker fetch router & R2 streaming
│   ├── test/
│   │   └── tsconfig.json           # Workers Vitest TypeScript config
│   └── seed/                       # (Step 2) Sample JSON catalogs & placeholder audio
│       ├── episodes/
│       └── audio/
│           ├── ta/
│           └── ml/
└── android/                        # Step 3: Native Android (Kotlin, Compose, Media3)
    ├── build.gradle.kts
    ├── settings.gradle.kts
    ├── gradle.properties
    ├── local.properties.example
    ├── gradle/
    │   ├── libs.versions.toml
    │   └── wrapper/
    │       └── gradle-wrapper.properties
    └── app/
        ├── build.gradle.kts
        ├── proguard-rules.pro
        └── src/
            ├── main/
            │   ├── java/com/example/quietlamp/
            │   │   ├── data/
            │   │   │   ├── local/       # DataStore settings, episode cache, download files
            │   │   │   ├── model/       # Episode, Mood, LanguageOption
            │   │   │   ├── remote/      # HttpURLConnection API client
            │   │   │   └── repository/  # Offline-first EpisodeRepository & SettingsRepository
            │   │   ├── di/              # Lightweight manual AppContainer
            │   │   ├── notification/    # Reminder notification helper
            │   │   ├── player/          # Media3 ExoPlayer + MediaSessionService + sleep timer
            │   │   ├── ui/
            │   │   │   ├── navigation/  # Compose NavHost routes
            │   │   │   ├── screens/
            │   │   │   │   ├── language/ # Screen 1: First-launch language picker
            │   │   │   │   ├── home/     # Screen 2: Episodes grouped by mood
            │   │   │   │   ├── player/   # Screen 3: Audio player + sleep timer + download
            │   │   │   │   └── settings/ # Screen 4: Language + daily reminder time
            │   │   │   └── theme/       # Bedtime dark Material 3 theme & large typography
            │   │   └── worker/          # WorkManager audio downloader & daily reminder worker
            │   └── res/
            │       ├── drawable/        # Slim vector icons (no icon-pack bloat)
            │       ├── values/          # Base strings & supported language arrays
            │       ├── values-ta/       # Tamil strings.xml
            │       ├── values-ml/       # Malayalam strings.xml
            │       └── xml/             # locale_config, file_paths
            ├── debug/res/xml/           # Debug-only cleartext localhost allowance (10.0.2.2)
            ├── test/java/com/example/quietlamp/
            └── androidTest/java/com/example/quietlamp/
```

---

## Backend API Contract (Cloudflare Worker + R2)

- `GET /v1/episodes?lang=ta|ml`
  - Reads `episodes/{lang}.json` from R2.
  - Returns JSON array items with: `id`, `title`, `mood`, `durationSec`, `audioPath`, `version`.
- `GET /v1/audio/{lang}/{file}` (and `HEAD`)
  - Streams `audio/{lang}/{file}` from R2 with `Accept-Ranges: bytes` and HTTP `206 Partial Content` support.
- `lang` and `{file}` are strictly validated against `SUPPORTED_LANGS` and safe filename patterns.

---

## Adding Another Language Later (Zero Logic Changes)

1. **Worker:** Append the new BCP-47 tag (e.g. `te`) to `vars.SUPPORTED_LANGS` in `worker/wrangler.jsonc`, then upload `episodes/te.json` and `audio/te/*` to R2.
2. **Android:** Add the language code and native label to `res/values/arrays.xml`, add the locale to `res/xml/locale_config.xml`, and create `res/values-te/strings.xml`. No Kotlin or TypeScript logic changes are needed.

---

## Delivery Steps

1. **Project structure** (`worker/` + `android/` Gradle Kotlin DSL setup)
2. **Worker** (`wrangler.jsonc`, TypeScript Worker using zero-card Workers Static Assets + HTTP Range streaming, sample JSON & placeholder WAVs)
3. **App** (Android Compose UI, Media3 `ExoPlayer` + `MediaSessionService`, DataStore, WorkManager, Tamil & Malayalam `strings.xml`)
4. **Testing** (Worker Vitest tests + Android JVM unit tests + Compose/Storage instrumented tests)
5. **Release** (R8 shrinking, resource shrinking, per-ABI release APKs / AAB bundle, gitignored `keystore.properties` signing, Compose `@Preview`s)

## Build & Release Commands

### Expo App (`mobile/` — No Android Studio Required)
```powershell
Set-Location mobile
npm run typecheck
npm test
npm start                      # Scan QR code in Expo Go on your phone
npx expo export --platform android

# Cloud APK build via Expo EAS (no Android Studio / local SDK needed):
npx eas-cli login
npx eas-cli build -p android --profile preview
```

### Worker (`worker/`)
```powershell
Set-Location worker
npm run cf-typegen
npm run typecheck
npm test
npx wrangler versions upload   # Cloudflare preview URL
npx wrangler deploy            # Production deploy
```

### Android (`android/`)
```powershell
Set-Location android
# Debug APK (universal ABI)
.\gradlew.bat :app:assembleDebug
# Unit tests
.\gradlew.bat :app:testDebugUnitTest
# Release APKs (arm64-v8a / armeabi-v7a splits + R8 + shrinkResources)
.\gradlew.bat :app:assembleRelease
# Play Store App Bundle (.aab)
.\gradlew.bat :app:bundleRelease
```
