# Rebuild the game

Use Bun 1.5.0 and Node 26.14.0. Bun owns the single text lock. The previous
release had already retired the binary lock. Node runs the Vite, Vitest,
Playwright and ESLint tools. From a fresh checkout run these commands.

```sh
bun install --frozen-lockfile
bun audit
bun run validate
bun run build:custom
```

Follow [the player replay](play.md) against preview and Pages. Pause the theme
halfway through, move Volume, then reload. Open Run info. Expect the same
position, paused. Repeat offline after the service worker has taken control.
The old service worker returned the full recording for a range request.
Registering the range plugin on the precache itself fixes seeking on reload.

## Compatibility decisions

- [Vite 8](https://vite.dev/guide/migration) and [Vitest 5](https://vitest.dev/guide/migration.html) use the new React plugin and client dependency configuration. The tests import the Vitest matchers directly.
- Keep ESLint 9 while the React and JSX accessibility plugins have a peer ceiling of 9. The old global minimatch override broke the accessibility check. Let each parent resolve its compatible major.
- TypeScript ESLint 8.77.0 requires TypeScript below 6.1. Use [TypeScript 6](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html) with project references. The old root no-emit command selected no files.
- Keep the current 3.4 patch until the [Tailwind 4 migration](https://tailwindcss.com/docs/upgrade-guide) replaces opacity utilities and verifies the new defaults at phone size. Revisit held majors when peer ranges or the style system change.
- Roll back by restoring the previous verified Pages output in a new Pages commit. Keep the hashed assets from both versions available while existing clients update. Check the custom domain, offline launch, controls and an existing save before calling recovery complete. Never rewrite branch history.

## Installed versions · 2026/12/24 Melbourne

Package | a2ac35b | Refresh
---|---|---
@eslint/js | 9.39.5 | 9.39.5
@fortawesome/fontawesome-svg-core | 6.7.2 | 7.3.1
@fortawesome/free-brands-svg-icons | 6.7.2 | 7.3.1
@fortawesome/free-solid-svg-icons | 6.7.2 | 7.3.1
@fortawesome/react-fontawesome | 0.2.6 | 3.5.0
@reduxjs/toolkit | 2.16.0 | 2.17.0
@tailwindcss/forms | 0.5.11 | 0.5.11
@testing-library/dom | — | 10.4.2
@testing-library/jest-dom | 6.10.0 | 8.0.0
@testing-library/react | 14.3.1 | 16.3.3
@testing-library/user-event | 14.6.15 | 14.6.15
@types/jsdom | 21.1.7 | 30.0.0
@types/react | 19.3.3 | 19.3.4
@types/react-dom | 19.3.0 | 19.3.0
@vitejs/plugin-react | 5.1.4 | 6.4.0
@vitest/coverage-v8 | 4.1.12 | 5.1.2
@vitest/ui | 4.1.12 | 5.1.2
autoprefixer | 10.4.17 | 10.7.1
eslint | 9.39.5 | 9.39.5
eslint-config-prettier | 10.2.0 | 10.2.0
eslint-plugin-jsx-a11y | 6.10.2 | 6.10.2
eslint-plugin-prettier | 5.5.7 | 5.5.7
eslint-plugin-react | 7.37.5 | 7.37.5
eslint-plugin-react-hooks | 5.2.0 | 7.1.1
eslint-plugin-react-refresh | 0.4.26 | 0.5.8
gh-pages | 6.3.0 | 6.3.0
globals | 15.15.0 | 17.15.1
jsdom | 24.1.3 | 31.3.0
postcss | 8.5.23 | 8.5.35
prettier | 3.10.2 | 3.10.3
react | 19.3.1 | 19.3.1
react-dom | 19.3.1 | 19.3.1
react-hot-toast | 2.6.1 | 2.6.1
react-redux | 9.3.1 | 9.3.2
react-toastify | 9.1.3 | 11.2.0
tailwindcss | 3.4.1 | 3.4.19
typescript | 5.9.3 | 6.0.3
typescript-eslint | 8.75.0 | 8.77.0
vite | 7.3.8 | 8.4.5
vite-plugin-pwa | 1.2.0 | 2.0.0
vitest | 4.1.12 | 5.1.2
workbox-core | — | 7.4.1
workbox-precaching | — | 7.4.1
workbox-range-requests | — | 7.4.1
workbox-routing | — | 7.4.1
