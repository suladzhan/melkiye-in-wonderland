---
name: engine-adapter
description: Apply engine-specific implementation conventions. Use when working on this aspect of the browser 3D runner.
---
# Apply engine-specific implementation conventions

For Three.js use renderer lifecycle, instancing and explicit disposal; for Babylon.js use engine lifecycle, asset containers and instances; for Unity WebGL use existing C# components, pooling and browser-compatible APIs. Do not mix engines. Check installed versions before using APIs. If no engine exists, propose Three.js or Babylon.js and document tradeoffs.

## Completion
Report changed files, tests actually run, measured results and remaining risks. Do not claim untested behavior.
