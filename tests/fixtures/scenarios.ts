// Components that the browser tests mount and the server renders, shared by both.

import type { PropType } from "vue"
import { defineComponent, h, onMounted, useTemplateRef } from "vue"
import type { OverlayScrollAreaVisibility } from "vue-overlay-scroll-area"
import { OverlayScrollArea } from "vue-overlay-scroll-area"

/** Renders `count` cards with text that wraps. */
function renderCards(count: number) {
  return Array.from({ length: count }, (_, index) =>
    h("div", { class: "card" }, `Card ${index} with a title long enough to wrap`),
  )
}

/**
 * A horizontal board of columns that scroll vertically, as in a task tracker.
 *
 * The board puts its padding inside the scrolling content and ends with a button whose label truncates.
 * Its viewport is not a stop of the Tab order, since the button is.
 * It stores its exposed viewport in `window.boardViewport` once mounted.
 */
export const Board = defineComponent({
  setup() {
    const board = useTemplateRef<InstanceType<typeof OverlayScrollArea>>("board")
    onMounted(() => {
      window.boardViewport = board.value?.viewport
    })
    return () =>
      h(
        OverlayScrollArea,
        {
          ref: "board",
          axis: "x",
          hideDelay: 50,
          class: "board",
          viewportAttrs: {
            role: "group",
            "aria-label": "Board",
            class: "board-viewport",
            tabindex: undefined,
          },
        },
        () =>
          h("div", { class: "board-row" }, [
            h(
              "div",
              { class: "board-columns" },
              [3, 20, 30, 1].map(count =>
                h("section", { class: "column" }, [
                  h("h2", "Column"),
                  h(OverlayScrollArea, { hideDelay: 50 }, () =>
                    h("div", { class: "column-cards" }, renderCards(count)),
                  ),
                ]),
              ),
            ),
            h("button", { class: "add" }, [h("span", { class: "label" }, "Add a column")]),
          ]),
      )
  },
})

/** A vertical list of cards, which overflows its height with the default `count`. */
export const List = defineComponent({
  props: {
    visibility: String as PropType<OverlayScrollAreaVisibility>,
    count: { type: Number, default: 20 },
  },
  setup(props) {
    return () =>
      h(OverlayScrollArea, { visibility: props.visibility, class: "list" }, () =>
        renderCards(props.count),
      )
  },
})

/** Styles of the scenarios, which a consumer app would write. */
export const scenarioStyle = `
  * { box-sizing: border-box; margin: 0; }
  .list { width: 300px; max-height: 200px; }
`

/** Styles of `Board`, which a consumer app would write. */
export const boardStyle = `
  .board { width: 600px; height: 300px; }
  .board-row { display: flex; align-items: flex-start; gap: 12px; height: 100%; padding: 0 12px 12px; }
  .board-columns { display: grid; flex-grow: 1; grid-auto-flow: column; grid-auto-columns: minmax(200px, 1fr); grid-template-rows: minmax(0, 1fr); align-items: start; gap: 12px; align-self: stretch; }
  .column { display: flex; flex-direction: column; max-height: 100%; background: #eee; }
  .column-cards { display: flex; flex-direction: column; gap: 8px; padding: 8px; }
  .card { padding: 8px; background: white; }
  .add { display: inline-flex; align-items: center; padding: 6px 10px; }
  .label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`
