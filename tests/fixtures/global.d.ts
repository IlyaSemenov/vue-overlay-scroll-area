// Functions and values that the browser entry of the tests and its scenarios put on `window`.

import type { ScenarioName } from "./client"

declare global {
  interface Window {
    mountScenario(name: ScenarioName, props?: Record<string, unknown>): void
    hydrateScenario(name: ScenarioName, props?: Record<string, unknown>): void
    /** The viewport that the board exposes. */
    boardViewport?: HTMLElement | null
  }
}
