@echo off
REM Version Bump Script for Cache Busting (Windows)
REM Run this script whenever you make changes to increment version numbers

set CURRENT_VERSION=1.1.0
set NEW_VERSION=1.1.1

echo Updating version from %CURRENT_VERSION% to %NEW_VERSION%

REM Update service worker cache name
powershell -Command "(gc public\sw.js) -replace 'courseflix-ai-v%CURRENT_VERSION%', 'courseflix-ai-v%NEW_VERSION%' | sc public\sw.js"

REM Update HTML files
powershell -Command "(gc public\index.html) -replace '\?v=%CURRENT_VERSION%', '?v=%NEW_VERSION%' | sc public\index.html"
powershell -Command "(gc public\courses.html) -replace '\?v=%CURRENT_VERSION%', '?v=%NEW_VERSION%' | sc public\courses.html"

REM Update service worker cache URLs
powershell -Command "(gc public\sw.js) -replace '\?v=%CURRENT_VERSION%', '?v=%NEW_VERSION%' | sc public\sw.js"

echo Version updated to %NEW_VERSION%
echo Don't forget to deploy: firebase deploy --only hosting
pause