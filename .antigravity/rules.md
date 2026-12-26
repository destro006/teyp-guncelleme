# Antigravity Workspace Rules — Tape Autonomous Self-Healing & Multi-Device OS

1. **Mandatory Pre-Flight Telemetry & Issue Triage:**
   - At the start of every task, query open `[user-report]`, `[eq-diagnostic]`, and `[auto-telemetry]` issues from `destro006/teyp-guncelleme` via the `tape-telemetry` MCP server (`tools/mcp-tape-telemetry/server.py`: `fetch_all_open_reports` -> `get_device_resolution_and_eq_diagnostics`).
   - Diagnose and fix open field issues (layout scaling at the reported resolution/DPI, `EQ_ERR_*` audio effect fallbacks, root vs non-root capability guards, crash stack traces) before or together with the requested task, then close resolved issues via `mark_reports_resolved` once the signed OTA is pushed.
2. **Communication & Code Language:**
   - All explanations, architectural reports, root-cause summaries, and user guides MUST be written in **Turkish**.
   - All in-app end-user UI strings MUST be in **Turkish**; code identifiers, technical comments, scripts, and configs stay in **English**.
3. **Multi-Form-Factor & Theme Cohesion:**
   - Every new or modified screen must consume `TapeThemeEngine` / `SayfaActivity.renk()` tokens (100% reactive across all 22 themes) and support `FormFactorProfileManager` (`TV_BOX` D-Pad focus rings & overscan, `TABLET` freeform layout, `CAR_HEAD_UNIT_4_3` 1024x768 safe zones, `CAR_HEAD_UNIT_ULTRAWIDE` 24:9) and `PrivilegeCapabilityManager` (graceful non-root fallbacks, hardware-safe root actions preserving `KtePlatformService` and Reverse Camera).
4. **Verification & Signed OTA Release:**
   - Never leave stubs or partial code. Always pass JUnit tests + `eski-webview.py` + `ciftdurak.py` + `android-regex.py` + `gradlew.bat`, bump `versionCode`/`versionName`, sign with `teyp-tus.jks` & `guncelleme-anahtar.pem` (pure LF), and push to `destro006/teyp` and `destro006/teyp-guncelleme`.
