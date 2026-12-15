import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test"

import type { Page } from "playwright-core"
import { createSSRApp } from "vue"
import { renderToString } from "vue/server-renderer"

import type { TestBrowser } from "./browser"
import { launchBrowser } from "./browser"
import { Board, List } from "./fixtures/scenarios"

let browser: TestBrowser
let page: Page
let reports: string[]

beforeAll(async () => {
  browser = await launchBrowser()
})

afterAll(async () => {
  await browser.close()
})

afterEach(async () => {
  await browser.closePages()
})

/** Selector of the viewport of the board. */
const boardViewport = ".board > .overlay-scroll-area-viewport"

/** Selector of the viewport of the column `n`, counted from 1, of the board. */
function columnViewport(n: number) {
  return `.column:nth-child(${n}) .overlay-scroll-area-viewport`
}

function scrollBoardToEnd() {
  return page.$eval(boardViewport, viewport => {
    viewport.scrollLeft = viewport.scrollWidth
  })
}

/**
 * Returns the distance from the end of the button of the board to the end of its viewport, which is the trailing padding when the board is scrolled to its end.
 *
 * The distance is off by up to a pixel, because the scroll position at the end and the bounds of the button with its text round differently.
 */
function measureTrailingSpace() {
  return page.$eval(boardViewport, viewport => {
    const button = viewport.querySelector(".add")!
    return viewport.getBoundingClientRect().right - button.getBoundingClientRect().right
  })
}

describe("board", () => {
  beforeEach(async () => {
    ;({ page, reports } = await browser.openPage())
    await page.evaluate(() => window.mountScenario("Board"))
  })

  afterEach(() => {
    expect(reports).toEqual([])
  })

  it("hides the native scrollbars without taking space", async () => {
    // macOS draws overlay scrollbars that take no space anyway, so the style that hides them is checked as well.
    const viewports = await page.$$eval(".overlay-scroll-area-viewport", viewports =>
      (viewports as HTMLElement[]).map(viewport => ({
        scrollbarWidth: getComputedStyle(viewport).scrollbarWidth,
        space: [
          viewport.offsetWidth - viewport.clientWidth,
          viewport.offsetHeight - viewport.clientHeight,
        ],
      })),
    )
    expect(viewports).toEqual(
      Array.from({ length: 5 }, () => ({ scrollbarWidth: "none", space: [0, 0] })),
    )
  })

  it("keeps the padding of the content at the scroll end", async () => {
    await scrollBoardToEnd()
    expect(await measureTrailingSpace()).toBeWithin(11, 13)
  })

  it("exposes the viewport", async () => {
    expect(
      await page.evaluate(
        selector => window.boardViewport === document.querySelector(selector),
        boardViewport,
      ),
    ).toBe(true)
  })

  it("puts the viewport attributes on the viewport, with its own class", async () => {
    expect(
      await page.$eval(boardViewport, viewport => [
        viewport.getAttribute("role"),
        viewport.getAttribute("aria-label"),
        viewport.classList.contains("board-viewport"),
        viewport.getAttribute("tabindex"),
      ]),
    ).toEqual(["group", "Board", true, null])
  })

  it("limits a long column to the height of the board so that it scrolls", async () => {
    const measureColumn = (n: number) =>
      page.$eval(columnViewport(n), viewport => ({
        scrolls: viewport.scrollHeight > viewport.clientHeight,
        bottom: viewport.closest(".column")!.getBoundingClientRect().bottom,
      }))
    const long = await measureColumn(2)
    const short = await measureColumn(1)
    const boardBottom = await page.$eval(".board", board => board.getBoundingClientRect().bottom)
    expect(long).toEqual({ scrolls: true, bottom: boardBottom - 12 })
    expect(short.scrolls).toBe(false)
    expect(short.bottom).toBeLessThan(long.bottom)
  })

  it("shows the scrollbar of the scrolled area only and fades it out after scrolling", async () => {
    await page.$eval(columnViewport(2), viewport => viewport.scrollBy(0, 100))
    const scrollbar = page.locator(".column:nth-child(2) .overlay-scroll-area-scrollbar")
    await scrollbar.waitFor()
    expect(await page.locator(".overlay-scroll-area-scrollbar").count()).toBe(1)
    expect(await scrollbar.getAttribute("data-orientation")).toBe("vertical")
    // Fades out after the debounce of the scroll end and the delay, and unmounts after the fade-out.
    const hidden = page.locator(
      '.column:nth-child(2) .overlay-scroll-area-scrollbar[data-state="hidden"]',
    )
    await hidden.waitFor({ timeout: 2000 })
    expect(await hidden.evaluate(element => getComputedStyle(element).animationName)).toBe(
      "overlay-scroll-area-fade-out",
    )
    await scrollbar.waitFor({ state: "detached", timeout: 2000 })
  })

  it("draws a thin thumb over a wider hit area", async () => {
    await page.$eval(boardViewport, viewport => viewport.scrollBy(100, 0))
    const thumb = page.locator(".board > .overlay-scroll-area-scrollbar .overlay-scroll-area-thumb")
    await thumb.waitFor()
    expect(
      await thumb.evaluate(element => {
        const { left, width, top, height } = element.getBoundingClientRect()
        return {
          hit: height,
          bar: getComputedStyle(element, "::before").height,
          // The inner edge of the hit area, away from the visible bar at the outer edge.
          hitsThumb: document.elementFromPoint(left + width / 2, top + 1) === element,
        }
      }),
    ).toEqual({ hit: 12, bar: "4px", hitsThumb: true })
  })

  it("keeps the scrollbar while the pointer holds its thumb after the scrolling stops", async () => {
    await page.$eval(boardViewport, viewport => viewport.scrollBy(10, 0))
    const thumb = page.locator(".board > .overlay-scroll-area-scrollbar .overlay-scroll-area-thumb")
    const { x, y } = (await thumb.boundingBox())!
    await page.mouse.move(x + 10, y + 6)
    await page.mouse.down()
    // Longer than the delay and the fade-out after the scroll end.
    await page.waitForTimeout(600)
    expect(
      await page.$eval(
        ".board > .overlay-scroll-area-scrollbar",
        element => getComputedStyle(element).opacity,
      ),
    ).toBe("1")
    const before = await page.$eval(boardViewport, viewport => viewport.scrollLeft)
    await page.mouse.move(x + 60, y + 6)
    expect(await page.$eval(boardViewport, viewport => viewport.scrollLeft)).toBeGreaterThan(before)
    await page.mouse.up()
    await thumb.waitFor({ state: "detached", timeout: 2000 })
    // Reka UI disables text selection on the page during a press and restores it when the press ends on the scrollbar.
    expect(await page.evaluate(() => document.body.style.webkitUserSelect)).toBe("")
  })

  it("draws the thumb in the text color with forced colors, also on hover", async () => {
    await page.emulateMedia({ forcedColors: "active" })
    await page.$eval(boardViewport, viewport => viewport.scrollBy(10, 0))
    const thumb = page.locator(".board > .overlay-scroll-area-scrollbar .overlay-scroll-area-thumb")
    const measure = () =>
      thumb.evaluate(element => {
        const probe = document.body.appendChild(document.createElement("div"))
        probe.style.color = "CanvasText"
        const canvasText = getComputedStyle(probe).color
        probe.remove()
        return [getComputedStyle(element, "::before").backgroundColor, canvasText]
      })
    const [color, canvasText] = await measure()
    expect(color).toBe(canvasText!)
    await thumb.hover()
    expect(await measure()).toEqual([canvasText!, canvasText!])
  })
})

describe("visibility", () => {
  const scrollbar = ".list > .overlay-scroll-area-scrollbar"

  /** Mounts a list with `visibility` and `count` cards, which overflow the list by default. */
  async function mountList(visibility: string, count?: number) {
    ;({ page, reports } = await browser.openPage())
    await page.evaluate(props => window.mountScenario("List", props), { visibility, count })
  }

  /** Waits long enough for Reka UI to check whether the content overflows, which it does after the area mounts. */
  function allowTimeForOverflowCheck() {
    return page.evaluate(() => new Promise(resolve => setTimeout(resolve, 200)))
  }

  afterEach(() => {
    expect(reports).toEqual([])
  })

  it("shows the scrollbar while the content overflows with auto", async () => {
    await mountList("auto")
    await page.locator(scrollbar).waitFor()
  })

  it("shows no scrollbar while the content fits with auto", async () => {
    await mountList("auto", 3)
    await allowTimeForOverflowCheck()
    expect(await page.locator(scrollbar).count()).toBe(0)
  })

  it("keeps the scrollbar visible when a press on it ends with auto", async () => {
    await mountList("auto")
    const thumb = page.locator(`${scrollbar} .overlay-scroll-area-thumb`)
    await thumb.waitFor()
    // Lets the scrollbar fade in after it mounts.
    await page.$eval(scrollbar, element =>
      Promise.all(element.getAnimations().map(animation => animation.finished)),
    )
    await thumb.hover()
    await page.mouse.down()
    await page.mouse.up()
    expect(await page.$eval(scrollbar, element => getComputedStyle(element).opacity)).toBe("1")
  })

  it("shows the scrollbar on hover with hover", async () => {
    await mountList("hover")
    expect(await page.locator(scrollbar).count()).toBe(0)
    await page.hover(".list")
    await page.locator(scrollbar).waitFor()
  })
})

describe("server rendering", () => {
  let html: string

  beforeAll(async () => {
    html = await renderToString(createSSRApp(Board))
  })

  it("renders no scrollbars", () => {
    expect(html).toContain("overlay-scroll-area-viewport")
    expect(html).not.toContain("overlay-scroll-area-scrollbar")
  })

  it("scrolls before hydration and keeps the scroll position and the trailing padding of the board through it", async () => {
    ;({ page, reports } = await browser.openPage(html))
    // A user can scroll only a viewport that overflows with `scroll` or `auto`; a program can scroll the one with `hidden` as well.
    expect(await page.$eval(boardViewport, viewport => getComputedStyle(viewport).overflowX)).toBe(
      "scroll",
    )
    await scrollBoardToEnd()
    const measure = () =>
      Promise.all([
        page.$eval(boardViewport, viewport => viewport.scrollLeft),
        measureTrailingSpace(),
      ])
    const [scrollLeft, trailingSpace] = await measure()
    expect(scrollLeft).toBeGreaterThan(0)
    expect(trailingSpace).toBeWithin(11, 13)
    await page.evaluate(() => window.hydrateScenario("Board"))
    expect(await measure()).toEqual([scrollLeft, trailingSpace])
    expect(reports).toEqual([])
  })

  it.each(["scroll", "hover", "auto"])("hydrates with %s visibility", async visibility => {
    const listHtml = await renderToString(createSSRApp(List, { visibility }))
    expect(listHtml).not.toContain("overlay-scroll-area-scrollbar")
    ;({ page, reports } = await browser.openPage(listHtml))
    await page.evaluate(visibility => window.hydrateScenario("List", { visibility }), visibility)
    expect(reports).toEqual([])
  })
})
