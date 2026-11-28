#!/bin/bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${1:-8080}"
IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "localhost")

echo "=========================================="
echo "  FamilyApp PWA Server (iPhone & Web)"
echo "=========================================="
echo "  Open on your iPhone (same Wi-Fi):"
echo "    http://${IP}:${PORT}"
echo ""
echo "  On iPhone Safari:"
echo "    1. Open the link above"
echo "    2. Tap the Share button (⬆️)"
echo "    3. Tap 'Add to Home Screen'"
echo "=========================================="
echo "Press Ctrl+C to stop."
cd "$DIR"
python3 -m http.server "$PORT" --bind 0.0.0.0
