import http from "node:http";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
const url = "http://127.0.0.1:3411/api/chat";
let missing = false;
const mock = http.createServer(async (req, res) => {
  if (req.url === "/api/tags")
    return res.end(
      JSON.stringify({ models: missing ? [] : [{ name: "qwen2.5:1.5b" }] }),
    );
  assert.equal(req.url, "/api/chat");
  let raw = "";
  for await (const part of req) raw += part;
  const data = JSON.parse(raw);
  assert.equal(data.messages[0].role, "system");
  assert.equal(data.messages.at(-1).content, "Hello");
  if (missing) {
    res.writeHead(404);
    return res.end();
  }
  res.write('{"message":{"content":"Hi"},"done":false}\n{"mess');
  await wait(100);
  res.end('age":{"content":" there"},"done":true}');
});
mock.listen(11434, "127.0.0.1");
await new Promise((resolve) => mock.once("listening", resolve));
const child = spawn(process.execPath, ["local.mjs"], {
  stdio: "inherit",
  detached: true,
});
try {
  let r;
  for (let i = 0; i < 60 && !r; i++) {
    await wait(500);
    r = await fetch(url).catch(() => null);
  }
  assert.equal((await r.json()).provider, "Local AI");
  const post = (messages) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "General AI", messages }),
    });
  const input = [{ role: "user", content: "Hello" }];
  assert.equal((await post([])).status, 400);
  assert.equal(await (await post(input)).text(), "Hi there");
  missing = true;
  assert.equal((await post(input)).status, 503);
  mock.close();
  mock.closeAllConnections();
  assert.equal((await post(input)).status, 503);
  console.log(
    "Local streaming, validation, missing model and unavailable server passed.",
  );
} finally {
  mock.close();
  process.kill(-child.pid);
}
