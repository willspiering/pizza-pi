// Loaded on the first save or remove, so the toast code stays off the first load.
import { Show } from "solid-js"
import { Toast, ToastAction, ToastRegion, ToastTitle, toast } from "@ui-sdk/solid/toast"

export { toast }

export function Toasts() {
  return (
    <ToastRegion class="toasts" side="bottom" align="center">
      {(item) => (
        <Toast class="toast">
          <ToastTitle />
          <Show when={item.action}>
            <ToastAction class="toast-action" />
          </Show>
        </Toast>
      )}
    </ToastRegion>
  )
}
