import { createSSRApp } from "vue"
import { renderToString } from "vue/server-renderer"

import { renderArea } from "./area.ts"

const html = await renderToString(createSSRApp({ render: () => renderArea("x") }))
console.log(JSON.stringify({ html }))
