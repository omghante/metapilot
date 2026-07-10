"""
MetaPilot Test Suite

Organized by domain:
    tests/
    ├── __init__.py
    ├── conftest.py              ← Shared fixtures (Redis mock, Django setup)
    ├── algorithms/              ← Phase 0: Shared primitives
    │   ├── test_sliding_window.py    (6 tests)
    │   └── test_circuit_breaker.py   (8 tests)
    ├── engines/                 ← Phase 1-5: Algorithm engines
    │   ├── test_cortex_retry.py      (10 tests) — CORTEX
    │   ├── test_cascade_engine.py    (8 tests)  — CASCADE
    │   ├── test_reflux_recovery.py   (5 tests)  — REFLUX
    │   └── test_allocation_engine.py (5 tests)  — RAPID
    └── health/                  ← Phase 4: ROLLBACKX
        └── test_service_monitor.py   (5 tests)

Total: 47 tests across 7 files
"""
