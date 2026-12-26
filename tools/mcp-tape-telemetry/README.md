# Antigravity MCP Server — Tape Telemetry (`mcp-tape-telemetry`)

Zero-dependency Python 3 stdio MCP server bridging live field reports from **Car Head Units (`KC97`), Android TVs, Boxes, Tablets, and Phones** directly into Google Antigravity / Claude Code.

## Exposed Tools
1. `fetch_all_open_reports`: Lists all open `[user-report]`, `[eq-diagnostic]`, and `[auto-telemetry]` GitHub Issues on `destro006/teyp-guncelleme` (and optional pulled offline `telemetry_queue.json`).
2. `get_device_resolution_and_eq_diagnostics`: Parses the embedded diagnostics JSON of any report (`formFactorProfile`, `resolutionDpi`, `privilegeCapabilities`, `EQ_ERR_*`, `AudioEffect.queryEffects()`, and fault logs).
3. `mark_reports_resolved`: Posts the root-cause fix summary + OTA release version and closes resolved issues automatically after pushing the signed OTA update.
