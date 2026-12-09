# Supported versions

- State the minimum TypeScript version for consumers in the install section of the user documentation, and keep it in `devDependencies` as `typescript-5`, renamed after its major version: the package test type-checks its consumer with it and with the pinned `typescript`.
  When the minimum major version changes, update the `typescript-<major>` alias in both `package.json` and `tests/package/consumer.package-test.ts`.
- State the minimum versions of Vue and Reka UI in the install section of the user documentation and in `peerDependencies`.
  Before lowering the minimum Reka UI, or when the component starts to rely on another part of Reka UI, run the `test` script with that version installed: Reka UI 2.4 is the first that marks the scrollbars of the default visibility with `data-state`, which the fade animations need.
