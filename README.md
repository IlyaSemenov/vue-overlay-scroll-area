# vue-overlay-scroll-area

Vue 3 scroll area with native scrolling and thin scrollbars drawn over the content, which appear while the content scrolls and fade out after it stops.

The native scrollbar is hidden and takes no space on any OS.
Wheel and trackpad scrolling work natively when the pointer is over the content.
Keyboard scrolling, touch momentum, and `scrollIntoView` also work natively.
The component is built on the `ScrollArea` primitives of [Reka UI](https://reka-ui.com/docs/components/scroll-area) and styled by its own stylesheet, with no Tailwind or UI kit.

## Install

```sh
npm install vue-overlay-scroll-area reka-ui
```

The package needs Vue 3.5 or a later 3.x version and Reka UI 2.4 or a later 2.x version.
The type definitions require TypeScript 5.9 or newer.

Import the stylesheet once, such as in your application entry:

```ts
import "vue-overlay-scroll-area/style.css"
```

In a global stylesheet that your bundler processes, use `@import` instead:

```css
@import "vue-overlay-scroll-area/style.css";
```

## Usage

Wrap the content in `OverlayScrollArea` and give the area a size or a maximum size:

```vue
<script setup lang="ts">
import { OverlayScrollArea } from "vue-overlay-scroll-area"
</script>

<template>
  <OverlayScrollArea style="max-height: 20rem">
    <ul class="list">
      <li v-for="item in items" :key="item.id">{{ item.title }}</li>
    </ul>
  </OverlayScrollArea>
</template>
```

The area scrolls vertically by default.
To scroll horizontally, or along both axes, set `axis` to `"x"` or `"both"`; the content is clipped along an axis that does not scroll.

Put padding on your own element inside the area, as `.list` above, rather than on the area itself: the padding then scrolls with the content, stays at the end of the scroll, and leaves room for the shadows and outlines of the items, which the edges of the area would clip otherwise.

### Sizing the area

The area is a flex column that can shrink below its content, so it scrolls in these cases without extra styles:

- It has a height or a `max-height`.
- It is a flex item of a column whose height is limited, such as the list of a card under its header in a card with `max-height: 100%`.
- It is a flex or grid item that stretches to its container, such as a page section with `flex: 1`.

With `axis="x"`, the content takes the full height of the area, so a child with `height: 100%` fills it, such as the columns of a board.
When the area scrolls horizontally, the content is as wide as its children need but not narrower than the area.
Along this axis, a child whose text truncates, such as a button with a long label, shrinks to its minimum width and truncates the text even though the area could scroll to it; set `min-width: max-content` on such a child to show its full text.

### Nesting areas

Areas nest independently, each with its own scrollbars.
For example, a board scrolls its columns horizontally, and each column scrolls its cards vertically within the height of the board:

```vue
<template>
  <OverlayScrollArea axis="x" class="board">
    <div class="columns">
      <section v-for="column in columns" :key="column.id" class="column">
        <h2>{{ column.title }}</h2>
        <OverlayScrollArea>
          <div class="cards">…</div>
        </OverlayScrollArea>
      </section>
    </div>
  </OverlayScrollArea>
</template>

<style scoped>
.board {
  height: 100%;
}

/* Padding inside the scrolling content keeps the shadows of the columns. */
.columns {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 18rem;
  grid-template-rows: minmax(0, 1fr);
  align-items: start;
  gap: 0.75rem;
  box-sizing: border-box;
  height: 100%;
  padding: 1rem;
}

/* A column grows with its cards up to the height of the board. */
.column {
  display: flex;
  flex-direction: column;
  max-height: 100%;
}
</style>
```

### Showing the scrollbars

By default, the scrollbars appear while the content scrolls and fade out shortly after it stops.
To change when the scrollbars of an overflowing area appear, set `visibility`:

- `"scroll"`: while the content scrolls, the default.
- `"hover"`: while the pointer is over the area.
- `"auto"`: while the content overflows.

To change the delay before the scrollbars start to fade out once the scrolling stops or the pointer leaves the area, set `hideDelay` in milliseconds, 600 by default:

```vue
<OverlayScrollArea :hide-delay="1000">…</OverlayScrollArea>
```

## Styling

Set these custom properties on the area or on any of its ancestors, such as `:root`:

```css
:root {
  /* Thickness of the visible thumb. */
  --overlay-scroll-area-thickness: 4px;
  /* Thickness of the strip that responds to the pointer, which is wider than the thumb to make it easier to grab. */
  --overlay-scroll-area-hit-thickness: 12px;
  /* Distance from the thumb to the edges of the area. */
  --overlay-scroll-area-inset: 2px;
  --overlay-scroll-area-radius: 9999px;
  /* The defaults mix the text color of the area with transparency, so they suit light and dark themes. */
  --overlay-scroll-area-thumb-color: color-mix(in srgb, currentColor 35%, transparent);
  --overlay-scroll-area-thumb-hover-color: color-mix(in srgb, currentColor 55%, transparent);
  --overlay-scroll-area-fade-in-duration: 150ms;
  --overlay-scroll-area-fade-out-duration: 300ms;
}
```

For other changes, select the elements of the area by their classes and Reka UI attributes:

- `.overlay-scroll-area`: the area itself, which receives the classes and attributes that you pass to the component, with `data-axis`.
- `.overlay-scroll-area-viewport`: the element that scrolls.
- `.overlay-scroll-area-content`: the element around your content.
- `.overlay-scroll-area-scrollbar`: a scrollbar, with `data-orientation` of `vertical` or `horizontal` and `data-state` of `visible` or `hidden`.
- `.overlay-scroll-area-thumb`: the thumb of a scrollbar, which spans the hit area and draws the visible thumb with `::before`.

```css
/* A thicker thumb while the pointer is over it. */
.overlay-scroll-area-thumb:hover {
  --overlay-scroll-area-thickness: 8px;
}
```

## Using with Nuxt UI

Nuxt UI 4 depends on Reka UI, so install only the package:

```sh
npm install vue-overlay-scroll-area
```

Check with `npm ls reka-ui` that the app has one version of Reka UI, so that the areas follow the settings of `UApp`, such as the text direction.

Import the stylesheet into the `components` layer in the stylesheet that imports Nuxt UI:

```css
/* app/assets/css/main.css */
@import "tailwindcss";
@import "@nuxt/ui";
@import "vue-overlay-scroll-area/style.css" layer(components);
```

Tailwind CSS puts its utilities in a later layer, so the utilities on an area override its stylesheet, such as `min-h-40` over the `min-height: 0` of the area; styles outside layers would win over every utility.

Then use the area with utilities, and match the thumbs to the colors of Nuxt UI, which follow its dark mode:

```vue
<script setup lang="ts">
import { OverlayScrollArea } from "vue-overlay-scroll-area"
</script>

<template>
  <OverlayScrollArea class="max-h-80">
    <ul class="p-2">
      …
    </ul>
  </OverlayScrollArea>
</template>
```

```css
:root {
  --overlay-scroll-area-thumb-color: var(--ui-border-accented);
  --overlay-scroll-area-thumb-hover-color: var(--ui-text-dimmed);
}
```

The `UScrollArea` component of Nuxt UI keeps the native scrollbars and can virtualize a long list with its `virtualize` prop, while this package replaces the scrollbars with overlay ones.

## Accessing the scrolling element

To scroll the area from code or to attach behavior to it, take the `viewport` of the component's template ref, which is the element that scrolls natively.
For example, to scroll a board by dragging it with the mouse with [vue-grab-scroll](https://github.com/IlyaSemenov/vue-grab-scroll):

```vue
<script setup lang="ts">
import { computed, useTemplateRef } from "vue"
import { useGrabScroll } from "vue-grab-scroll"
import { OverlayScrollArea } from "vue-overlay-scroll-area"

const board = useTemplateRef("board")
useGrabScroll(
  computed(() => board.value?.viewport ?? null),
  { axis: "x" },
)
</script>

<template>
  <OverlayScrollArea ref="board" axis="x">…</OverlayScrollArea>
</template>
```

`viewport` is `null` until the area mounts.

The attributes that you pass to the component go to the area around the viewport.
To give the viewport, which takes the keyboard focus, an accessible name or other attributes, pass them in `viewportAttrs`:

```vue
<OverlayScrollArea :viewport-attrs="{ role: 'region', 'aria-label': 'Tasks' }">…</OverlayScrollArea>
```

## Behavior

The area renders the same markup on the server and in the browser, so it hydrates without mismatches, and its content scrolls and keeps its layout before hydration.
The server renders the viewport and its content without scrollbars.

Dragging a thumb scrolls the content, and pressing the strip of a scrollbar outside its thumb scrolls to that position.
While a scrollbar is shown, its hit area takes the presses over the edge of the content under it.
Over a scrollbar, Reka UI handles the wheel.

The viewport is focusable, so the keyboard scrolls it once it has focus.
When the content has focusable elements, such as the cards of a board, moving the focus to them scrolls the area, and the viewport only adds a stop to the Tab order.
To remove that stop, pass `tabindex: undefined` in `viewportAttrs`, which needs Reka UI 2.12 or newer; Chrome and Firefox then make the viewport focusable only while its content has nothing to focus.

## Comparison with overlayscrollbars-vue

[overlayscrollbars-vue](https://www.npmjs.com/package/overlayscrollbars-vue) wraps [OverlayScrollbars](https://kingsora.github.io/OverlayScrollbars/), a framework-agnostic library that also keeps native scrolling and draws its own scrollbars.
The two differ in scope:

- OverlayScrollbars is a standalone library of about 21 kB of JavaScript and 3 kB of CSS, minified and gzipped, with more features, such as scrollbars of the whole page, themes, other auto-hide modes, and an API of events and options.
  This package takes about 10 kB of JavaScript, including the code of Reka UI that it uses, and 1 kB of CSS; an app that already uses Reka UI, directly or through a UI kit such as Nuxt UI or shadcn-vue, shares part of that code.
- This package is a Vue component with a few props and CSS custom properties, which covers scroll areas inside the page, such as lists, panels, and boards.
