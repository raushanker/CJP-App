# Cockroach Janta Party (CJP) App

Official mobile application for the Cockroach Janta Party. Built for scale, security, and community engagement.

## 🚀 Tech Stack
- **Framework:** React Native & Expo (SDK 56 - New Architecture)
- **Language:** TypeScript
- **State Management:** Zustand
- **Backend & Database:** Firebase (Authentication, Firestore, Cloud Functions)
- **Monetization:** Google AdMob (Interstitial & Inline Banner Ads)
- **Media Storage:** Cloudinary (via secure Base64 direct upload)
- **Navigation:** React Navigation (Native Stack & Bottom Tabs)
- **Website/SEO:** HTML5, CSS3, JSON-LD Schema (Hosted on Firebase Hosting)

---

## 🏗️ Project Architecture
We follow a strict, scalable feature-based architecture pattern:

```text
src/
├── core/                # Core configurations (Firebase, Cloudinary, Moderation, Theme)
├── features/            # Feature modules (Domain-driven design)
│   ├── admin/           # Admin dashboard and moderation workflows
│   ├── auth/            # Login, Registration, Complete Profile
│   ├── campaigns/       # Political campaigns & events creation
│   ├── chat/            # Real-time community chatrooms
│   ├── events/          # Event scheduling and participation
│   ├── home/            # Feed, Notifications, Search
│   ├── petitions/       # Community petitions & signatures
│   ├── profile/         # Settings, Membership Card, Privacy Policy
│   └── volunteer/       # Volunteer tasks and assignments
├── navigation/          # React Navigation stacks & routers (Auth vs Main)
├── shared/              # Shared components (Buttons, Cards, Inputs, Layouts)
└── store/               # Zustand global state slices
```

---

## 🛠️ Image Upload Pipeline
The application utilizes a custom-built secure image upload service via Cloudinary (`src/core/cloudinary.ts`). 
- **Method:** Expo FileSystem Base64 encoding.
- **Why?** Bypasses native Android 13+ FormData bugs to ensure 100% upload reliability on production devices.
- **Limits:** 10MB hard limit per image, compressed via `expo-image-picker` (`quality: 0.6`).

---

## 💰 Monetization (AdMob)
Google AdMob is integrated for revenue generation without harming the user experience:
- **Interstitial Ads:** Triggered automatically after successful creation of Posts, Events, or Campaigns.
- **Inline Banner Ads:** Integrated smoothly into the Home Feed, appearing every 10 posts to avoid user irritation.

---

## 🌐 SEO & Website
The project includes a promotional landing page (`website/`) optimized for SEO to drive app downloads:
- **Design:** Modern UI with Glassmorphism, dark premium themes, and responsive design.
- **SEO Features:** JSON-LD `SoftwareApplication` Schema, Open Graph (OG) tags, and Twitter Cards for rich social sharing.
- **Hosting:** Deployed via Firebase Hosting at `cjpindia.web.app`.

---

## 🔐 Environment Variables
To run this project locally, you must create a `.env` file in the root directory. **Never commit this file.**

```env
# Cloudinary
EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET=your_preset

# Firebase
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

Additionally, `google-services.json` (Android) and `GoogleService-Info.plist` (iOS) must be present in the root directory for native Firebase integrations.

---

## 💻 Development Commands

### Start Metro Bundler
```bash
npx expo start --clear
```

### Build Android (Local APK)
```bash
npx expo run:android
# Or via gradle
cd android && ./gradlew assembleDebug
```

---

## 📦 Production Builds (Google Play)
The release build uses the secure `cjp-release.keystore`. **Keep the keystore safe.**

1. Update `versionCode` and `versionName` in `android/app/build.gradle` if publishing an update.
2. Generate the AAB (Android App Bundle):
```bash
cd android
./gradlew clean
./gradlew bundleRelease
```
3. The AAB file will be located at:
`android/app/build/outputs/bundle/release/app-release.aab`

Upload this `.aab` file directly to the Google Play Console.
