// A consumer module of the package, whose exported values have inferred types that come from the package.

import { h } from "vue"
import type { OverlayScrollAreaAxis } from "vue-overlay-scroll-area"
import { OverlayScrollArea } from "vue-overlay-scroll-area"

/** Renders an area along `axis`; its inferred return type names the component of the package. */
export function renderArea(axis: OverlayScrollAreaAxis) {
  return h(OverlayScrollArea, { axis, visibility: "hover", hideDelay: 300 }, () => "content")
}

/** Returns the viewport of `area`; its declaration names the instance type of the component. */
export function getViewport(area: InstanceType<typeof OverlayScrollArea>) {
  return area.viewport
}
