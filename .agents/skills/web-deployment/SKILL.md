---
name: web-deployment
description: Build and deploy browser-only game. Use when working on this aspect of the browser 3D runner.
---
# Build and deploy browser-only game

Use existing build command. For static builds verify base paths, MIME types, caching and asset URLs. For Unity WebGL verify compression headers and hosting requirements; enable cross-origin isolation only if required. Test production build via HTTP server. Never expose secrets in client bundle. No native app builds.

## Completion
Report changed files, tests actually run, measured results and remaining risks. Do not claim untested behavior.
