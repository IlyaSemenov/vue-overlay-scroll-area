import { ScrollAreaRoot, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport } from "reka-ui"
import type { HTMLAttributes, PropType, SlotsType, VNode } from "vue"
import { computed, defineComponent, h, ref, useTemplateRef } from "vue"

/** Direction in which a scroll area scrolls. */
export type OverlayScrollAreaAxis = "x" | "y" | "both"

/**
 * When a scroll area shows the scrollbars of the axes along which its content overflows.
 *
 * - `scroll`: while the content scrolls.
 * - `hover`: while the pointer is over the area.
 * - `auto`: while the content overflows.
 */
export type OverlayScrollAreaVisibility = "scroll" | "hover" | "auto"

/**
 * Attributes of the viewport of a scroll area.
 *
 * Its class is added to the class of the viewport.
 * Excluded are the style, which sets the overflow of the axes, the attributes that would replace the content, and `tabindex`, which Reka UI before 2.12 overrides.
 */
export type OverlayScrollAreaViewportAttrs = Omit<
  HTMLAttributes,
  "style" | "innerHTML" | "innerText" | "textContent" | "tabindex"
>

/** Orientation of a scrollbar. */
type Orientation = "vertical" | "horizontal"

/** Scroll area with native scrolling and thin scrollbars drawn over the content. */
export const OverlayScrollArea = defineComponent({
  name: "OverlayScrollArea",
  props: {
    /** Direction in which the area scrolls; the content is clipped in the other one. */
    axis: {
      type: String as PropType<OverlayScrollAreaAxis>,
      default: "y",
    },
    /** When the scrollbars are shown. */
    visibility: {
      type: String as PropType<OverlayScrollAreaVisibility>,
      default: "scroll",
    },
    /** Delay in milliseconds before the scrollbars start to fade out once the scrolling stops or the pointer leaves the area. */
    hideDelay: {
      type: Number,
      default: 600,
    },
    /** Attributes of the element that scrolls and takes the keyboard focus, such as `role` and `aria-label`. */
    viewportAttrs: Object as PropType<OverlayScrollAreaViewportAttrs>,
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  // Limits the type of template refs to `viewport`; the call in `setup` exposes it in apps that disable the Options API, which ignore this option.
  expose: ["viewport"],
  setup(_, { expose }) {
    const area = useTemplateRef<InstanceType<typeof ScrollAreaViewport>>("area")
    /** The element that scrolls natively, available after mount. */
    const viewport = computed(() => area.value?.viewportElement ?? null)
    /** The scrollbar that the pointer presses, which stays while the press lasts, even after the scrolling stops. */
    const pressedScrollbar = ref<Orientation>()
    expose({ viewport })
    // Returned for the render function and the type of template refs.
    return { viewport, pressedScrollbar }
  },
  // A render function rather than a template, so that the package builds without a Vue compiler.
  render() {
    const x = this.axis !== "y"
    const y = this.axis !== "x"
    return h(
      ScrollAreaRoot,
      {
        class: "overlay-scroll-area",
        "data-axis": this.axis,
        type: this.visibility,
        scrollHideDelay: this.hideDelay,
      },
      () => [
        h(
          ScrollAreaViewport,
          {
            ...this.viewportAttrs,
            ref: "area",
            class: ["overlay-scroll-area-viewport", this.viewportAttrs?.class],
            // Reka UI enables the overflow of an axis when its scrollbar sets up, which the server does after it renders the viewport, so the content would be clipped until hydration.
            style: { overflowX: x ? "scroll" : "hidden", overflowY: y ? "scroll" : "hidden" },
            asChild: true,
          },
          () => h("div", { class: "overlay-scroll-area-content" }, this.$slots.default?.()),
        ),
        y && renderScrollbar("vertical", this),
        x && renderScrollbar("horizontal", this),
      ],
    )
  },
})

/** State of an area that its scrollbars read and update. */
interface ScrollbarHost {
  pressedScrollbar: Orientation | undefined
}

/** Renders a scrollbar of `orientation` with its thumb. */
function renderScrollbar(orientation: Orientation, area: ScrollbarHost) {
  return h(
    ScrollAreaScrollbar,
    {
      class: "overlay-scroll-area-scrollbar",
      orientation,
      // Reka UI hides the scrollbar once the scrolling stops, even while the pointer holds its thumb, and the drag would stop with it: https://github.com/unovue/reka-ui/issues/3612
      forceMount: area.pressedScrollbar === orientation,
      onPointerdown: (event: PointerEvent) => {
        // Reka UI captures the pointer on a press of the main button and releases it when the press ends.
        if (event.button === 0) area.pressedScrollbar = orientation
      },
      onLostpointercapture: () => {
        area.pressedScrollbar = undefined
      },
    },
    () => h(ScrollAreaThumb, { class: "overlay-scroll-area-thumb" }),
  )
}
