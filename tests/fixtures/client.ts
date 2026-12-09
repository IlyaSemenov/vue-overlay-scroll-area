// Browser entry of the tests: mounts or hydrates a scenario on `#app`.

import { createApp, createSSRApp } from "vue"

import * as scenarios from "./scenarios"

/** Name of a scenario that the browser tests mount or hydrate. */
export type ScenarioName = "Board" | "List"

Object.assign(window, {
  mountScenario(name: ScenarioName, props?: Record<string, unknown>) {
    createApp(scenarios[name], props).mount("#app")
  },
  hydrateScenario(name: ScenarioName, props?: Record<string, unknown>) {
    createSSRApp(scenarios[name], props).mount("#app")
  },
})
