#!/bin/bash
# Simple deployment script for the status page
# Usage: ./deploy.sh [destination]

DESTINATION="${1:-.}"

if [ ! -f "index.html" ]; then
    echo "Error: index.html not found"
    exit 1
fi

echo "Deploying status page to: $DESTINATION"
cp index.html "$DESTINATION/index.html"
echo "✓ Status page deployed successfully"
echo ""
echo "To serve the page:"
echo "  cd $DESTINATION && python3 -m http.server 8000"
echo ""
echo "Then visit: http://localhost:8000"
