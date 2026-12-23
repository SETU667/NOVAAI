import { spawn, spawnSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
const model = "qwen2.5:1.5b",
  origin = "http://127.0.0.1:3411";
async function get(url) {
  try {
    const r = await fetch(url, {
      signal: AbortSignal.timeout(1500),
      redirect: "error",
    });
    if (r.ok) return await r.json();
  } catch {}
}
async function tags() {
  return (await get("http://127.0.0.1:11434/api/tags"))?.models;
}
let models = await tags();
if (!models) {
  console.log("Starting Ollama...");
  const server = spawn("ollama", ["serve"], {
    stdio: "ignore",
    detached: true,
    windowsHide: true,
  });
  server.on("error", () => console.error("Install Ollama first."));
  server.unref();
  for (let i = 0; i < 30 && !models; i++) {
    await delay(500);
    models = await tags();
  }
}
if (!models) throw Error("Open Ollama manually, then retry.");
if (!models.some((m) => m.name === model)) {
  if (process.argv[2] !== "setup")
    throw Error("Run Setup.cmd online to download " + model);
  if (spawnSync("ollama", ["pull", model], { stdio: "inherit" }).status !== 0)
    throw Error("Model download failed.");
}
if (process.argv[2] !== "setup") {
  const ready = async () =>
    (await get(origin + "/api/chat"))?.provider === "Local AI";
  if (!(await ready())) {
    const app = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        "3411",
      ],
      { stdio: "inherit" },
    );
    app.on("exit", (code) => process.exit(code ?? 1));
    let ok = false;
    for (let i = 0; i < 60 && !ok; i++) {
      await delay(500);
      ok = await ready();
    }
    if (!ok) {
      app.kill();
      throw Error("Check Ollama and port 3411.");
    }
  }
  console.log("NOVA is ready at " + origin);
  if (process.platform === "win32")
    spawnSync("cmd.exe", ["/c", "start", "", origin]);
}
