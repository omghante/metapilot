#!/usr/bin/env bash
# ==============================================================================
# MetaPilot Comprehensive Test Suite Runner & Structured Report Generator
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
API_DIR="$PROJECT_ROOT/services/api"

cd "$API_DIR"

echo "=============================================================================="
echo "                    METAPILOT COMPREHENSIVE TEST SUITE                        "
echo "=============================================================================="
echo "Running full test suite..."
echo ""

python3 -m pytest tests/ --disable-warnings -v

echo ""
python3 "$SCRIPT_DIR/generate_test_report.py"
