// Checks the packed package as a consumer project installs it; the `test:package` script builds it first.

import { afterAll, beforeAll, expect, test } from "bun:test"
import { join } from "node:path"

import { type Consumer, createConsumer } from "npm-consumer"

let consumer: Consumer

beforeAll(async () => {
  consumer = await createConsumer({
    fixtures: join(import.meta.dirname, "fixtures"),
  })
}, 60_000)

afterAll(() => consumer?.dispose())

// Check the pinned TypeScript version and the minimum version stated in the install section of the user documentation.
test.each(["typescript", "typescript-5"])(
  "emits declarations of the consumer and type-checks their use with %s",
  compiler =>
    consumer.checkDeclarations({
      compiler,
      // Checks that the import of the stylesheet resolves.
      compilerOptions: { noUncheckedSideEffectImports: true },
      // The server renderer of Vue, which this module imports, needs the types of Node.js, which the declarations of the package must not need.
      exclude: ["main.ts"],
    }),
  60_000,
)

test.each(["node", "bun"])(
  "runs the consumer on %s",
  async runtime => {
    const { stdout } = await consumer.run(runtime, ["main.ts"])
    const { html } = JSON.parse(stdout) as { html: string }
    expect(html).toContain('class="overlay-scroll-area-content">content</div>')
  },
  60_000,
)
