// Renders the slice (public/favicon.svg) into the PNG icons. Run: bun scripts/icons.ts
import { chromium } from "@playwright/test"
import { readFileSync } from "node:fs"

const svg = readFileSync("public/favicon.svg", "utf8")
const CREAM = "#fff6e4"

// [file, size, background, how much of the square the slice fills]
const icons: [string, number, string | null, number][] = [
  ["public/icons/icon-192.png", 192, null, 0.9],
  ["public/icons/icon-512.png", 512, null, 0.9],
  // Maskable icons get cropped to a circle as small as 80% of the square.
  ["public/icons/maskable-512.png", 512, CREAM, 0.62],
  ["public/apple-touch-icon.png", 180, CREAM, 0.74],
  ["public/icons/favicon-32.png", 32, null, 1],
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [file, size, bg, fill] of icons) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(
    `<style>html,body{margin:0;width:${size}px;height:${size}px;background:${bg ?? "transparent"};display:grid;place-items:center}svg{width:${size * fill}px;height:${size * fill}px}</style>${svg}`,
  )
  await page.screenshot({ path: file, omitBackground: !bg })
  console.log(file)
}
await browser.close()
