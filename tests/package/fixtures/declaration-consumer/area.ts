// Uses the modules of the consumer through their emitted declarations; each checked call stays on one line, where every version of TypeScript reports its error.

import { getViewport, renderArea } from "../declarations/area.js"

declare const area: Parameters<typeof getViewport>[0]

const viewport: HTMLElement | null = getViewport(area)
void viewport

// @ts-expect-error The component exposes only its viewport.
void area.axis

renderArea("both")

// @ts-expect-error The axis is x, y, or both.
renderArea("z")
