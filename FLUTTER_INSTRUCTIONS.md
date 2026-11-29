# Flutter Application & Automated APK Build Guide

This workspace includes the **complete, production-ready Flutter codebase** for the Dr. Mustafa Al-Rifaie Dental Clinic application, powered 100% by **Firebase Firestore** (zero local cache) and pre-configured for automated **GitHub Actions APK builds** using `src/assets/images/doctor_mustafa_uploaded.png` as both the Home Screen portrait and the Android/iOS App Launcher Icon.

---

## Files Included

1. **`flutter_main.dart`**: Complete single-file Flutter app with Firebase Cloud Firestore integration (`firebase_core` + `cloud_firestore` with local persistence disabled), Home HUD with clickable service nodes & Quick Call, Service Details, Gallery, About Doctor, Contact Us (with direct inquiry submission to `contact_messages`), and Appointments Booking (with live slot availability, phone lookup, reschedule, and cancel).
2. **`pubspec.yaml`**: Configured with `firebase_core`, `cloud_firestore`, `url_launcher`, `flutter_launcher_icons` (pointing to `src/assets/images/doctor_mustafa_uploaded.png`), and bundled `src/assets/images/` assets.
3. **`.github/workflows/build-apk.yml`**: GitHub Actions pipeline using Flutter `3.24.x` that generates launcher icons, injects Android Internet + `tel`/`https`/`mailto` manifest queries, configures `minSdk 21` / `targetSdk 34` / `compileSdk 34` for Play Store & Firebase compatibility, runs `flutter analyze`, and builds release APKs.

---

## Step 1: Build APK Automatically via GitHub

1. Create a repository on GitHub and push this entire workspace to `main` (or `master`):
   ```bash
   git init
   git add .
   git commit -m "Firebase Dental Clinic app ready for APK build"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   git push -u origin main
   ```
2. Open the **Actions** tab in your GitHub repository.
3. Wait for **"Build & Release Android APK"** to complete.
4. Download the **`mustafa-alrifaie-release-apks`** artifact containing:
   - `app-release.apk` (universal APK)
   - `app-arm64-v8a-release.apk` (modern 64-bit Android devices)
   - `app-armeabi-v7a-release.apk` (32-bit Android devices)

---

## Step 2: Run Locally (Optional)

```bash
flutter create --org com.mustafaalrifaie.dentalclinic --project-name dr_mudtafa_alrifaie flutter_project
cp pubspec.yaml flutter_project/pubspec.yaml
cp flutter_main.dart flutter_project/lib/main.dart
mkdir -p flutter_project/src/assets/images
cp -r src/assets/images/* flutter_project/src/assets/images/
cd flutter_project
flutter pub get
dart run flutter_launcher_icons
flutter analyze --no-fatal-infos
flutter run
```
