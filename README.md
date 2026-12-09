# Pizza Pi

## Get the most dough for your dough (I'm so sorry)

Look, I know what you're thinking. "Did someone really build an entire app just to calculate pizza value?" Yes. Yes, I did. And honestly, it's been life-changing.

Pizza Pi is a web app that does the math you're definitely not doing in your head at 11 PM when you're arguing with your friends about which pizza deal is actually better. It calculates price per slice, price per square inch, and total cost so you can win those arguments with cold, hard pizza data.

## What It Actually Does

Enter your pizza's diameter, price, quantity, and how many slices it has. The app will tell you:

- Price per square inch (because geometry matters, apparently)
- Price per slice (the metric normal people care about)
- Total cost (for when you're ordering for the whole office)
- Total pizza area (for the truly obsessed)

You can save multiple pizza configurations and compare them side by side. Finally, you can prove to your roommate that the 18-inch pizza really IS a better deal than two 12-inchers.

## Features Worth Mentioning

- The pizza on screen is drawn to scale against a ruler, so a 10-inch looks small next to an 18-inch. Bigger pizzas get more toppings, and the slices you pick get cut into it.
- Saved pizzas are ranked by price per square inch, with the best deal marked and how much more the others cost. You can name them and edit them.
- It remembers your last inputs, and points you to the field that's missing when the numbers can't add up yet.
- It's a PWA with offline support, so you can calculate pizza value even when your WiFi is down. The fonts are bundled too.
- Everything stays in your browser's localStorage. Pizzas saved by the old version carry over.

## The Tech Stack (For the Nerds)

- Solid 2 with TypeScript
- [ui-sdk](https://ui-sdk.dev) (`@ui-sdk/solid`) for the number fields, slider, slice picker, buttons and toasts
- Vite and vite-plugin-pwa (Workbox) for the build and the offline service worker
- Vitest for the math, Playwright and axe for the app

The math lives in `src/math.ts` and is tested in `src/math.test.ts`. It's the same math as before, with `Math.PI` instead of 3.14.

## Getting Started

You'll need [Bun](https://bun.sh).

```bash
bun install
bun run dev        # http://127.0.0.1:5173
```

### Building for Production

```bash
bun run build      # type check, then build to dist/
bun run preview
```

## Available Scripts

- `bun run dev` - Development server
- `bun run build` - Type check and production build
- `bun run preview` - Serve the production build
- `bun run typecheck` - Type check only
- `bun run test` - Unit tests (Vitest)
- `bun run e2e` - End-to-end and accessibility tests (Playwright, against the build: run `bun run build` first; `bunx playwright install chromium` once)
- `bun run icons` - Redraw the PNG icons from `public/favicon.svg`

## Fonts

Lilita One and Nunito, both under the SIL Open Font License, self-hosted from Fontsource.

## Deployment

Currently living at [https://pizza-pi.netlify.app/](https://pizza-pi.netlify.app/) via Netlify. But honestly, it'll work on any static site host - Vercel, GitHub Pages, AWS S3, wherever.

## A Note

Built with Vite because it's 2026 and we deserve nice things like instant HMR and optimized builds.
