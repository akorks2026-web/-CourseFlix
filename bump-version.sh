#!/bin/bash
# Version Bump Script for Cache Busting
# Run this script whenever you make changes to increment version numbers

# Get current version from package.json or default to 1.1.0
CURRENT_VERSION="1.1.0"

# Increment patch version (1.1.0 -> 1.1.1)
IFS='.' read -ra VERSION_PARTS <<< "$CURRENT_VERSION"
MAJOR=${VERSION_PARTS[0]}
MINOR=${VERSION_PARTS[1]}
PATCH=${VERSION_PARTS[2]}
NEW_PATCH=$((PATCH + 1))
NEW_VERSION="$MAJOR.$MINOR.$NEW_PATCH"

echo "Updating version from $CURRENT_VERSION to $NEW_VERSION"

# Update service worker
sed -i "s/courseflix-ai-v$CURRENT_VERSION/courseflix-ai-v$NEW_VERSION/g" public/sw.js

# Update HTML files
sed -i "s/\?v=$CURRENT_VERSION/\?v=$NEW_VERSION/g" public/index.html
sed -i "s/\?v=$CURRENT_VERSION/\?v=$NEW_VERSION/g" public/courses.html

# Update service worker cache URLs
sed -i "s/\?v=$CURRENT_VERSION/\?v=$NEW_VERSION/g" public/sw.js

echo "Version updated to $NEW_VERSION"
echo "Don't forget to deploy: firebase deploy --only hosting"