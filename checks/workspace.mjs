import { machine } from "node:os"
import assert from "node:assert/strict"
import { setTimeout } from "node:timers/promises"
import { randomUUID } from "node:crypto"

export async function workspace(check) {
  const name = "power-" + randomUUID() + ".txt"
  const shell = await check("/api/shell", {
    method: "POST",
    body: JSON.stringify({ command: "uname -m | tee " + name }),
  })
  const id = shell.data.id
  const path = "/api/shell/" + id
  const deadline = Date.now() + 10000
  while (true) {
    const { data } = await check(path)
    if (data.status !== "running") {
      assert.equal(data.exit, 0)
      break
    }
    assert.ok(Date.now() < deadline, "shell command timed out")
    await setTimeout(50)
  }
  const { data } = await check(path + "/output")
  assert.equal(data.output.trim(), machine())
  console.log("shell returned", machine())
  const found = await check("/api/fs/find?query=" + name)
  assert.ok(found.data.some((file) => file.path === name))
  console.log("file search matched exact random filename")
}
