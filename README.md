# FolioShell

Local-first universal document reader and editor. Runs entirely in the browser with IndexedDB persistence — no backend, no API keys.

## Features

- Open text, code, Markdown, HTML, JSON/YAML/XML, Word, RTF, ODT, PDF, EPUB, FB2, spreadsheets, and slides
- Read, edit, and split views with auto-save
- Six structural themes: Minimalist Dark, Maximalist Studio, Monochrome E-Ink, Kindle Paper, Glassmorphic, Retro Terminal
- Command palette (`Ctrl/Cmd+K`), file library, find/replace, export/convert
- Android APK build via Capacitor

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Android APK

Requires JDK 21 and an Android SDK with platform 36.

```bash
npm install
npm run android:sync
cd android
./gradlew assembleRelease
```

The unsigned release APK is written to `android/app/build/outputs/apk/release/`. Sign it before distributing. GitHub Releases attach a signed sideload APK.
