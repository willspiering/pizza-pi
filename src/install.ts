// The browser's own install prompt, behind our Install button. Browsers that never offer one
// (Safari, Firefox) don't get the button; Safari installs from the Share menu.
import { createSignal } from "solid-js"

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const [deferred, setDeferred] = createSignal<InstallEvent | null>(null)

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    setDeferred(e as InstallEvent)
  })
  window.addEventListener("appinstalled", () => setDeferred(null))
}

export const installable = () => deferred() !== null

export async function promptInstall() {
  const e = deferred()
  if (!e) return
  await e.prompt()
  await e.userChoice
  setDeferred(null)
}
