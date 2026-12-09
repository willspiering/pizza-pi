import { render } from "@solidjs/web"
import { registerSW } from "virtual:pwa-register"
import { App } from "./App"
import "./styles.css"

render(() => <App />, document.getElementById("app")!)
registerSW({ immediate: true })
