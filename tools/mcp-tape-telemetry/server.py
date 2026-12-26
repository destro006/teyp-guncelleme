#!/usr/bin/env python3
"""
Antigravity MCP Server for Tape Autonomous Telemetry & Self-Healing Loop (`tools/mcp-tape-telemetry/server.py`).

Implements standard JSON-RPC 2.0 over stdio for Model Context Protocol (MCP) with zero external pip dependencies:
  1. `fetch_all_open_reports`: Fetches open `[user-report]`, `[eq-diagnostic]`, and `[auto-telemetry]`
     GitHub Issues from `destro006/teyp-guncelleme` (plus any local offline `telemetry_queue.json` dump).
  2. `get_device_resolution_and_eq_diagnostics`: Extracts structured form-factor, resolution/DPI,
     privilege tier, `EQ_ERR_*` code, `AudioEffect.queryEffects()` list, and stack/fault traces for an issue.
  3. `mark_reports_resolved`: Posts the fix summary & OTA release version comment and closes resolved GitHub Issues.

Environment Variables:
  - `GITHUB_PAT` or `GITHUB_TOKEN`: Optional for reading public repo issues; required for closing issues via `mark_reports_resolved`.
  - `TAPE_GITHUB_REPO`: Defaults to `destro006/teyp-guncelleme`.
  - `TAPE_LOCAL_QUEUE_PATH`: Optional local path to pulled `telemetry_queue.json`.
"""

import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional

SERVER_NAME = "mcp-tape-telemetry"
SERVER_VERSION = "1.0.0"
DEFAULT_REPO = os.environ.get("TAPE_GITHUB_REPO", "destro006/teyp-guncelleme")


def _github_token() -> str:
    return (os.environ.get("GITHUB_PAT") or os.environ.get("GITHUB_TOKEN") or "").strip()


def _github_request(method: str, path: str, payload: Optional[Dict[str, Any]] = None) -> Any:
    url = f"https://api.github.com{path}"
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "Antigravity-MCP-Tape-Telemetry/1.0",
    }
    tok = _github_token()
    if tok:
        headers["Authorization"] = f"Bearer {tok}"
    data = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json; charset=utf-8"

    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=15) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
        return json.loads(raw) if raw else {}


def _extract_embedded_json(markdown_body: str) -> Dict[str, Any]:
    if not markdown_body:
        return {}
    match = re.search(r"```json\s*(\{.*?\})\s*```", markdown_body, flags=re.DOTALL)
    if not match:
        return {}
    try:
        return json.loads(match.group(1))
    except Exception:
        return {}


def _parse_title_tags(title: str) -> Dict[str, str]:
    tags = re.findall(r"\[([^\]]+)\]", title or "")
    return {
        "kind": tags[0] if len(tags) > 0 else "unknown",
        "formFactor": tags[1] if len(tags) > 1 else "UNKNOWN",
        "eqErrorCode": tags[2] if len(tags) > 2 else "EQ_OK",
    }


def tool_fetch_all_open_reports(args: Dict[str, Any]) -> Dict[str, Any]:
    repo = args.get("repo") or DEFAULT_REPO
    kind_filter = (args.get("kind") or "").strip()
    limit = max(1, min(50, int(args.get("limit") or 25)))

    reports: List[Dict[str, Any]] = []
    errors: List[str] = []

    try:
        issues = _github_request(
            "GET",
            f"/repos/{repo}/issues?state=open&per_page={limit}&sort=created&direction=desc",
        )
        if isinstance(issues, list):
            for iss in issues:
                if "pull_request" in iss:
                    continue
                title = iss.get("title") or ""
                parsed = _parse_title_tags(title)
                labels = [lb.get("name", "") for lb in iss.get("labels", []) if isinstance(lb, dict)]
                if kind_filter and parsed["kind"] != kind_filter and kind_filter not in labels:
                    continue
                reports.append(
                    {
                        "source": "github_issue",
                        "issueNumber": iss.get("number"),
                        "title": title,
                        "kind": parsed["kind"],
                        "formFactor": parsed["formFactor"],
                        "eqErrorCode": parsed["eqErrorCode"],
                        "labels": labels,
                        "createdAt": iss.get("created_at"),
                        "url": iss.get("html_url"),
                    }
                )
    except urllib.error.HTTPError as exc:
        errors.append(f"GitHub HTTP {exc.code}: {exc.reason}")
    except Exception as exc:
        errors.append(str(exc))

    local_queue = os.environ.get("TAPE_LOCAL_QUEUE_PATH", "").strip()
    if local_queue and os.path.isfile(local_queue):
        try:
            with open(local_queue, "r", encoding="utf-8") as fh:
                items = json.load(fh)
            if isinstance(items, list):
                for it in items:
                    if it.get("delivered"):
                        continue
                    if kind_filter and it.get("kind") != kind_filter:
                        continue
                    reports.append(
                        {
                            "source": "local_offline_queue",
                            "id": it.get("id"),
                            "title": it.get("issueTitle") or it.get("summary"),
                            "kind": it.get("kind"),
                            "formFactor": it.get("formFactor"),
                            "resolutionDpi": it.get("resolutionDpi"),
                            "eqErrorCode": it.get("eqErrorCode"),
                        }
                    )
        except Exception as exc:
            errors.append(f"Local queue read error: {exc}")

    return {
        "repo": repo,
        "openReportCount": len(reports),
        "reports": reports,
        "warnings": errors,
    }


def tool_get_device_resolution_and_eq_diagnostics(args: Dict[str, Any]) -> Dict[str, Any]:
    repo = args.get("repo") or DEFAULT_REPO
    issue_number = int(args["issueNumber"])
    iss = _github_request("GET", f"/repos/{repo}/issues/{issue_number}")
    body = iss.get("body") or ""
    diag = _extract_embedded_json(body)
    parsed = _parse_title_tags(iss.get("title") or "")

    return {
        "issueNumber": issue_number,
        "title": iss.get("title"),
        "state": iss.get("state"),
        "kind": parsed["kind"],
        "formFactorProfile": diag.get("formFactorProfile", {}),
        "privilegeCapabilities": diag.get("privilegeCapabilities", {}),
        "device": diag.get("device", {}),
        "activeTheme": diag.get("activeTheme"),
        "eqDiagnostics": diag.get("eqDiagnostics", {}),
        "ttsDiagnostics": diag.get("ttsDiagnostics", {}),
        "whatsAppDiagnostics": diag.get("whatsAppDiagnostics", {}),
        "geminiLiveDiagnostics": diag.get("geminiLiveDiagnostics", {}),
        "frameMetrics": diag.get("frameMetrics", {}),
        "systemUiShadeSuppression": diag.get("systemUiShadeSuppression", {}),
        "libsuShellMetrics": diag.get("libsuShellMetrics", {}),
        "subsystemHealth": diag.get("subsystemHealth", {}),
        "classifiedFaults": diag.get("classifiedFaults", {}),
        "rawBody": body[:6000],
    }


def tool_mark_reports_resolved(args: Dict[str, Any]) -> Dict[str, Any]:
    repo = args.get("repo") or DEFAULT_REPO
    issue_numbers = [int(n) for n in (args.get("issueNumbers") or [])]
    release_version = (args.get("releaseVersion") or "10.6").strip()
    resolution_summary = (args.get("resolutionSummary") or "Fixed and verified in automated OTA build.").strip()

    if not _github_token():
        return {
            "ok": False,
            "error": "GITHUB_PAT / GITHUB_TOKEN is required to comment and close issues.",
        }

    closed: List[int] = []
    failures: List[Dict[str, Any]] = []
    comment_body = (
        f"Resolved in **Teyp Tuş {release_version}** OTA release.\n\n"
        f"**Root-Cause & Fix Summary:**\n{resolution_summary}"
    )

    for num in issue_numbers:
        try:
            _github_request("POST", f"/repos/{repo}/issues/{num}/comments", {"body": comment_body})
            _github_request("PATCH", f"/repos/{repo}/issues/{num}", {"state": "closed"})
            closed.append(num)
        except Exception as exc:
            failures.append({"issueNumber": num, "error": str(exc)})

    return {
        "ok": len(failures) == 0,
        "closedIssues": closed,
        "failures": failures,
    }


TOOLS_SCHEMA = [
    {
        "name": "fetch_all_open_reports",
        "description": "Fetch all open [user-report], [eq-diagnostic], and [auto-telemetry] issues from destro006/teyp-guncelleme before executing feature work.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "repo": {"type": "string", "description": "GitHub owner/repo (default: destro006/teyp-guncelleme)"},
                "kind": {"type": "string", "description": "Optional filter: user-report, eq-diagnostic, or auto-telemetry"},
                "limit": {"type": "integer", "description": "Maximum open reports to inspect (1..50)"},
            },
        },
    },
    {
        "name": "get_device_resolution_and_eq_diagnostics",
        "description": "Extract structured device resolution, DPI, form-factor profile, privilege tier, EQ_ERR_* codes, TTS/WhatsApp/Gemini Live status, AudioEffect.queryEffects() descriptors, and fault logs from a report issue.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "repo": {"type": "string"},
                "issueNumber": {"type": "integer", "description": "GitHub Issue number to inspect"},
            },
            "required": ["issueNumber"],
        },
    },
    {
        "name": "inspect_device_and_eq_diagnostics",
        "description": "Alias of get_device_resolution_and_eq_diagnostics: inspect structured device resolution, DPI, form-factor, privilege tier, EQ_ERR_*, TTS, WhatsApp, and Gemini Live diagnostics for an issue.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "repo": {"type": "string"},
                "issueNumber": {"type": "integer", "description": "GitHub Issue number to inspect"},
            },
            "required": ["issueNumber"],
        },
    },
    {
        "name": "mark_reports_resolved",
        "description": "Post root-cause fix summary + OTA release version and close resolved telemetry/bug report issues on GitHub.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "repo": {"type": "string"},
                "issueNumbers": {"type": "array", "items": {"type": "integer"}},
                "releaseVersion": {"type": "string", "description": "OTA version string, e.g. 10.6 (56) / Yayin 37"},
                "resolutionSummary": {"type": "string", "description": "Technical summary of how the defect was fixed"},
            },
            "required": ["issueNumbers", "releaseVersion", "resolutionSummary"],
        },
    },
]


def handle_rpc(msg: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    method = msg.get("method")
    req_id = msg.get("id")
    params = msg.get("params") or {}

    if method == "notifications/initialized":
        return None
    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": SERVER_NAME, "version": SERVER_VERSION},
            },
        }
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOLS_SCHEMA}}
    if method == "tools/call":
        name = params.get("name")
        args = params.get("arguments") or {}
        try:
            if name == "fetch_all_open_reports":
                out = tool_fetch_all_open_reports(args)
            elif name in ("get_device_resolution_and_eq_diagnostics", "inspect_device_and_eq_diagnostics"):
                out = tool_get_device_resolution_and_eq_diagnostics(args)
            elif name == "mark_reports_resolved":
                out = tool_mark_reports_resolved(args)
            else:
                raise ValueError(f"Unknown tool: {name}")
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False, indent=2)}],
                    "isError": False,
                },
            }
        except Exception as exc:
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": f"Tool execution error: {exc}"}],
                    "isError": True,
                },
            }
    if req_id is not None:
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "error": {"code": -32601, "message": f"Method not found: {method}"},
        }
    return None


def main() -> None:
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
            resp = handle_rpc(msg)
            if resp is not None:
                sys.stdout.write(json.dumps(resp, ensure_ascii=False) + "\n")
                sys.stdout.flush()
        except Exception as exc:
            err = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": str(exc)}}
            sys.stdout.write(json.dumps(err) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
