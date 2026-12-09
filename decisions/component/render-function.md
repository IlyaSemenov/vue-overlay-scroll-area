# Component as a render function

`OverlayScrollArea` is written in TypeScript with `defineComponent` and `h`, rather than as a single-file component:

```ts
export const OverlayScrollArea = defineComponent({
  props: { axis: { type: String as PropType<OverlayScrollAreaAxis>, default: "y" } },
  expose: ["viewport"],
  setup(_, { expose }) {
    const viewport = computed(() => …)
    expose({ viewport })
    return { viewport }
  },
  render() {
    return h(ScrollAreaRoot, …)
  },
})
```

So tsdown builds it and emits its declarations like any TypeScript module, and `bun check` type-checks it.
`setup` returns `viewport` so that the type of a template ref of the component includes it, and the `expose` option limits that type to it.
`setup` also calls `expose`, because apps that disable the Options API ignore the option.

The alternatives:

- A single-file component would read better as a template and declare its props and exposed values with `defineProps` and `defineExpose`, but `vue-tsc` does not run on TypeScript 7 that the project pins.
- A single-file component compiled with [Vize](https://github.com/ubugeeei-prod/vize), which type-checks on TypeScript 7, passes the browser tests, but needs the experimental `@vizejs/unplugin` in the build and as a preload of `bun test`, and a separate step that emits declarations.
  Its declarations are a Vize-specific component type of about 9 kB, whose instance type includes the props besides `viewport`, and its JavaScript is about a fifth larger.
