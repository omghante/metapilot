"""
Generate structured test report for MetaPilot test suite.
"""
import sys
import subprocess
import os

API_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "services", "api"))

test_dirs = [
    ("Algorithms Suite", "tests/algorithms"),
    ("Engines Suite", "tests/engines"),
    ("Health Suite", "tests/health"),
    ("Unit - Messaging", "tests/unit/messaging"),
    ("Unit - Scheduler", "tests/unit/scheduler"),
    ("Unit - Security", "tests/unit/security"),
    ("Unit - Tenants", "tests/unit/tenants"),
    ("API Endpoints", "tests/api"),
    ("Integration Flows", "tests/integration"),
    ("Database Constraints", "tests/database"),
    ("Distributed & Concurrency", "tests/distributed"),
    ("WebSocket & Channels", "tests/websocket"),
    ("Performance & Bulk Ops", "tests/performance"),
]

title_suite = "Suite / Feature"
title_status = "Status"
title_details = "Summary Results"

print("==============================================================================")
print("                         STRUCTURED TEST SUMMARY                              ")
print("==============================================================================")
print(f"{title_suite:<30} | {title_status:<10} | {title_details:<32}")
print("-" * 78)

for name, path in test_dirs:
    cmd = [sys.executable, "-m", "pytest", path, "--disable-warnings"]
    res = subprocess.run(cmd, capture_output=True, text=True, cwd=API_DIR)
    output = res.stdout.strip()

    status = "PASSED ✅" if res.returncode == 0 else "FAILED ❌"

    summary = "PASSED"
    for line in reversed(output.splitlines()):
        if "passed" in line or "failed" in line or "skipped" in line:
            if line.startswith("=") or "passed in" in line or "skipped" in line:
                summary = line.strip("=").strip()
                break

    print(f"{name:<30} | {status:<10} | {summary:<32}")

print("-" * 78)
print("==============================================================================")
