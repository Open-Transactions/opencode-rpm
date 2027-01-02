import { handler } from "./web-ui.mjs"
import { existsSync } from "node:fs"
import { isIPv4 } from "node:net"
import { start } from "@opencode/server/process"
import { NodeServices } from "@effect/platform-node"
import { Effect } from "effect"
import manifest from "./package.json" with { type: "json" }
import { join, resolve } from "node:path"

const password = process.env.OPENCODE_SERVER_PASSWORD
delete process.env.OPENCODE_SERVER_PASSWORD
if (!password) throw new Error("Set OPENCODE_SERVER_PASSWORD")
const hostname = process.env.OPENCODE_HOST ?? "127.0.0.1"
if (!isIPv4(hostname) || hostname === "0.0.0.0") throw new Error("Set OPENCODE_HOST to a specific IPv4 address")
const port = Number(process.env.OPENCODE_PORT ?? 0)
const program = Effect.gen(function* () {
  const web = "/usr/share/opencode-web"
  const enabled = existsSync(join(web, "index.html"))
  if (enabled) process.env.OPENCODE_WEB_DIR = web
  const transform = enabled ? yield* handler() : undefined
  const server = yield* start(
    {
      app: { name: "opencode", version: manifest.dependencies["@opencode/server"] },
      hostname,
      port,
      password,
      database: { path: resolve("opencode.db") },
      models: { fetch: false },
      config: { file: process.env.OPENCODE_CONFIG, project: false, claude: false },
      instructions: { claude: false },
      fs: { filewatcher: false, fff: false },
    },
    undefined,
    transform,
  )
  console.log(`http://${hostname}:${server.address.port}`)
  yield* server.shutdown
})
await Effect.runPromise(program.pipe(Effect.scoped, Effect.provide(NodeServices.layer)))
