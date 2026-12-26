# CLAUDE.md — Mandatory Tape Pre-Flight Telemetry, Multi-Form-Factor & Signed OTA Protocol

## 1. Mandatory Pre-Flight Telemetry & Open Bug Check (ALWAYS RUN FIRST)
Before executing **any** future user prompt, feature addition, or UI edit in this project (`destro006/teyp` & `destro006/teyp-guncelleme`):
1. Invoke the `tape-telemetry` MCP server tool `fetch_all_open_reports` (or run `python tools/mcp-tape-telemetry/server.py` / inspect open GitHub Issues on `destro006/teyp-guncelleme` labeled `user-report`, `eq-diagnostic`, or `auto-telemetry`).
2. For every open report found, call `get_device_resolution_and_eq_diagnostics` to inspect:
   - Exact device form factor (`TV_BOX`, `TABLET`, `PHONE`, `CAR_HEAD_UNIT_4_3`, `CAR_HEAD_UNIT_ULTRAWIDE`), resolution, and DPI;
   - Privilege tier (`STANDARD_SDK_MODE`, `ACCESSIBILITY_MODE`, `ROOT_SYSTEM_MODE`);
   - Equalizer error code (`EQ_ERR_*`) and `AudioEffect.queryEffects()` descriptor list;
   - Classified crash/ANR/MCU stack traces.
3. **Remediate all open user reports and telemetry error codes automatically** alongside the user's current request, bundle them into a verified signed OTA release, push to `origin main`, and call `mark_reports_resolved` with the new OTA version number.

## 2. Language & Zero-Stub Engineering Rules
- Communicate with the user strictly in **Turkish**; keep all source code, identifiers, scripts, schemas, and Git commit messages in clean **English** (while keeping end-user UI strings in Turkish).
- Zero placeholders (`TODO`, `// ...`, mock data). Run all JUnit tests, `tools/eski-webview.py`, `tools/ciftdurak.py`, `tools/android-regex.py`, and `gradlew.bat` before publishing.

## 3. Dual-Repo Cryptographic OTA Signing Rules
- Preserve 1024x768 (`1024x708` active car stage), all 22 themes, and all 20 EQ scenes while keeping layouts adaptive across 24:9 ultra-wide car units, tablets, foldables, phones, and 4K Android TVs (`FormFactorProfileManager` + `TapeThemeEngine`).
- Always bump `android:versionCode` (`+1`) and `android:versionName`, sign the APK with `keystore/teyp-tus.jks` (`SHA-256: b912a0793bb8b0b54a9fbb3255562ffb167143f1731a10daa2d1066011db4bb7`), sign `guncelleme.json` & `kc97/guncelleme.json` (pure LF, UTF-8 without BOM) via `tools/yayinla.py` using `keystore/guncelleme-anahtar.pem`, and push to `origin main`. Never expose or commit secrets/PATs/keystores.
