# AGENTS.md

Pizza Pi: Solid 2 + ui-sdk, built with Vite, managed with Bun.

- Before using ui-sdk, follow the ui-sdk skill if it's installed, and read `node_modules/@ui-sdk/solid/docs/llms.txt`. To build a new component, also search `node_modules/@ui-sdk/solid/docs/core.md` by heading, and read `rendering.md` next to it.
- Solid 2 is not Solid 1: read `node_modules/solid-js/CHEATSHEET.md` before writing components.
- The math is `src/math.ts`; change it only with its tests.
- E2E tests use role, label and text queries only.
- Install with `bun install --ignore-scripts`.
