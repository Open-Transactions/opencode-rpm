import { workspace } from "./checks/workspace.mjs"
import assert from "node:assert/strict"
import { spawn, spawnSync } from "node:child_process"
import { randomUUID } from "node:crypto"
import { once } from "node:events"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createInterface } from "node:readline"
import { web } from "./checks/web.mjs"

const dir = await mkdtemp(join(tmpdir(), "oc-"))
const config = join(dir, "etc")
const file = join(config, "opencode.jsonc")
const password = randomUUID()
const title = randomUUID()
const headers = {
  Authorization: "Basic " + Buffer.from("opencode:" + password).toString("base64"),
  "Content-Type": "application/json",
}

async function boot(test, host) {
  const child = spawn("/usr/bin/opencode-server", [], {
    cwd: dir,
    timeout: 45000,
    stdio: ["ignore", "pipe", "inherit"],
    env: {
      HOME: dir,
      PATH: process.env.PATH,
      OPENCODE_HOST: host,
      OPENCODE_PORT: "0",
      OPENCODE_SERVER_PASSWORD: password,
      OPENCODE_CONFIG: file,
      XDG_CONFIG_HOME: config,
    },
  })
  const exit = once(child, "exit")
  const lines = createInterface({ input: child.stdout })
  try {
    for await (const line of lines) {
      if (!line.startsWith("http://")) continue
      assert.equal(new URL(line).hostname, host ?? "127.0.0.1")
      return await test(line, child.pid)
    }
    throw new Error("Server exited before readiness")
  } finally {
    child.kill()
    await exit
  }
}
async function check(url, path, options) {
  const response = await fetch(url + path, { headers, ...options })
  assert.equal(response.status, 200, path + " " + response.status + (response.ok ? "" : await response.text()))
  return response.json()
}
try {
  await mkdir(join(config, "opencode"), { recursive: true })
  await writeFile(join(config, "opencode", "opencode.jsonc"), JSON.stringify({ model: "probe/default" }))
  await writeFile(file, JSON.stringify({ model: "probe/instance" }))
  const id = await boot(async (url, pid) => {
    assert.equal((await fetch(url + "/api/info")).status, 401)
    const info = await check(url, "/api/info")
    assert.equal(info.pid, pid)
    console.log("authenticated", info.version, process.version, process.arch)
    const entries = await check(url, "/api/config")
    const models = entries.filter((entry) => entry.type === "document").map((entry) => entry.info.model?.model)
    assert.deepEqual(models, ["default", "instance"], "OPENCODE_CONFIG should override XDG defaults")
    await web(url, process.argv.includes("--web"), headers)
    await workspace((path, options) => check(url, path, options))
    const created = await check(url, "/api/session", { method: "POST", body: JSON.stringify({ title }) })
    assert.equal(created.data.title, title)
    assert.ok(created.data.id)
    return created.data.id
  })
  await boot(async (url, pid) => {
    assert.equal((await check(url, "/api/info")).pid, pid)
    const loaded = await check(url, "/api/session/" + id)
    assert.equal(loaded.data.title, title)
    assert.equal((await fetch(url + "/api/info")).status, 401)
    await assert.rejects(fetch(url.replace("127.0.0.2", "127.0.0.1") + "/api/info"), (error) => error.cause?.code === "ECONNREFUSED")
    console.log("session persisted across process restart on alternate address")
  }, "127.0.0.2")
  for (const host of ["", "0.0.0.0", "invalid"]) {
    const result = spawnSync("/usr/bin/opencode-server", [], {
      cwd: dir,
      timeout: 10000,
      encoding: "utf8",
      env: { HOME: dir, PATH: process.env.PATH, OPENCODE_HOST: host, OPENCODE_SERVER_PASSWORD: password },
    })
    assert.equal(result.status, 1)
    assert.match(result.stderr, /OPENCODE_HOST/)
  }
} finally {
  await rm(dir, { recursive: true, force: true })
}
