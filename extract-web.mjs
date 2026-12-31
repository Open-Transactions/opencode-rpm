// packages/cli/src/app-archive.ts encodes a length-prefixed index followed by Brotli data.
// Read the pinned Linux release as bytes. No part of the x64 program runs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, resolve, sep } from "node:path"
import { brotliDecompressSync } from "node:zlib"
import assert from "node:assert/strict"

const binary = readFileSync(process.argv[2])
const root = resolve(process.argv[3])
const start = binary.indexOf('{"LICENSE":[0,')
assert.ok(start >= 4, "missing embedded web archive")
const body = start + binary.readUInt32LE(start - 4)
const entries = JSON.parse(binary.toString("utf8", start, body))
for (const name of ["index.html", "app_bg.wasm", "manifest.webmanifest", "sw.js", "THIRD_PARTY_NOTICES.md"]) {
  assert.ok(entries[name], name)
}
for (const [name, [offset, length]] of Object.entries(entries)) {
  const path = resolve(root, name)
  assert.ok(path.startsWith(root + sep))
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, brotliDecompressSync(binary.subarray(body + offset, body + offset + length)), { flag: "wx" })
}
