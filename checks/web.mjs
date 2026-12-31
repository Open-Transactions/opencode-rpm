import assert from "node:assert/strict"

export async function web(url, enabled, headers) {
  const root = await fetch(url)
  if (!enabled) {
    assert.equal(root.status, 401)
    assert.equal((await fetch(url, { headers })).status, 404)
    return
  }
  assert.equal(root.status, 200)
  assert.match(await root.text(), /manifest\.webmanifest/)
  const manifest = await (await fetch(url + "/manifest.webmanifest")).json()
  assert.equal(manifest.display, "standalone")
  for (const icon of manifest.icons) {
    const response = await fetch(new URL(icon.src, url), { method: "HEAD" })
    assert.equal(response.status, 200)
    assert.match(response.headers.get("content-type"), /^image\//)
  }
  for (const path of ["/sw.js", "/boot.js", "/app.js", "/app_bg.wasm"]) {
    const response = await fetch(url + path)
    assert.equal(response.status, 200)
    const wasm = path.endsWith(".wasm")
    assert.match(response.headers.get("content-type"), wasm ? /^application\/wasm/ : /javascript/)
    if (wasm) assert.equal(Buffer.from(await response.arrayBuffer()).readUInt32BE(), 0x0061736d)
    else assert.ok((await response.text()).length > 100)
  }
  assert.equal((await fetch(url + "/icons/missing.png")).status, 404)
  console.log("web shell, standalone manifest, icons, service worker, JS and WASM passed")
}
