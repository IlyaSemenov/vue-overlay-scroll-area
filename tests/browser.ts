// Runs scenarios of `fixtures/scenarios.ts` in headless Chromium, which `bunx playwright-core install chromium` installs.

import { join } from "node:path"

import type { Browser, Page } from "playwright-core"
import { chromium } from "playwright-core"

import { boardStyle, scenarioStyle } from "./fixtures/scenarios"

/** Builds the browser entry of the tests into one script, with the development build of Vue, which reports hydration mismatches. */
async function buildClient() {
  const result = await Bun.build({
    entrypoints: [join(import.meta.dir, "fixtures/client.ts")],
    // Wrapped in a function, so that its declarations do not leak into the globals of the page.
    format: "iife",
    define: {
      "process.env.NODE_ENV": JSON.stringify("development"),
      // Without the Options API, as apps that disable it, so the component must not rely on it.
      __VUE_OPTIONS_API__: "false",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
    },
  })
  if (!result.success) {
    throw new AggregateError(result.logs, "Building the test client failed")
  }
  return result.outputs[0]!.text()
}

const packageStyle = await Bun.file(join(import.meta.dir, "../src/style.css")).text()

/** Browser with the built client, shared by the tests of a file. */
export async function launchBrowser() {
  const [browser, client] = await Promise.all([
    // Playwright hides native scrollbars in headless Chromium by default, which would hide whether the package hides them.
    chromium.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] }),
    buildClient(),
  ])
  return new TestBrowser(browser, client)
}

/** Opens pages with the client and the styles of the package and of the scenarios. */
export class TestBrowser {
  constructor(
    private readonly browser: Browser,
    private readonly client: string,
  ) {}

  /**
   * Opens a page with `html` in `#app` and the client loaded, and collects the errors and warnings that it reports.
   */
  async openPage(html = ""): Promise<{ page: Page; reports: string[] }> {
    const page = await this.browser.newPage({ viewport: { width: 800, height: 600 } })
    const reports: string[] = []
    page.on("pageerror", error => reports.push(error.message))
    page.on("console", message => {
      if (message.type() === "error" || message.type() === "warning") {
        reports.push(message.text())
      }
    })
    await page.setContent(
      `<!doctype html><style>${packageStyle}${scenarioStyle}${boardStyle}</style><div id="app">${html}</div>`,
    )
    await page.addScriptTag({ content: this.client })
    return { page, reports }
  }

  /** Closes the pages that `openPage` opened. */
  async closePages() {
    // Each page has a browser context of its own.
    await Promise.all(this.browser.contexts().map(context => context.close()))
  }

  close() {
    return this.browser.close()
  }
}
