#!/usr/bin/env node
// Minimal Chrome DevTools Protocol bridge for environments without Playwright (e.g. Android ARM64).
import { spawn } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";

const args = process.argv.slice(2);
const getArg = (flag, def = "") => {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : def;
};

const url = getArg("--url");
const chromeBin = getArg("--chrome", process.env.CHROME_PATH || "chromium");
const width = parseInt(getArg("--width", "1080"), 10);
const height = parseInt(getArg("--height", "1920"), 10);
const framesJson = getArg("--frames-json");
const outDir = getArg("--out-dir");
const pipeAll = parseInt(getArg("--pipe-frames", "0"), 10);
const startFrame = parseInt(getArg("--start-frame", "0"), 10);
const endFrame = parseInt(getArg("--end-frame", String(Math.max(0, pipeAll - 1))), 10);
const debugPort = parseInt(getArg("--debug-port", String(9300 + Math.floor(Math.random() * 500))), 10);

if (!url) {
  console.error("Missing --url");
  process.exit(1);
}

const userDataDir = path.join(os.tmpdir(), `cdp-anim-${process.pid}`);
fs.mkdirSync(userDataDir, { recursive: true });

const chrome = spawn(
  chromeBin,
  [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--hide-scrollbars",
    `--window-size=${width},${height}`,
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] }
);

async function waitForWsUrl(port, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const page = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for Chrome DevTools on port ${port}`);
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
}

async function run() {
  const wsUrl = await waitForWsUrl(debugPort);
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });

  const cdp = new CDP(ws);
  const runtimeErrors = [];
  ws.addEventListener("message", (ev) => {
    try {
      const msg = JSON.parse(String(ev.data));
      if (msg.method === "Runtime.exceptionThrown") {
        const desc =
          msg.params?.exceptionDetails?.exception?.description ||
          msg.params?.exceptionDetails?.text ||
          "Unknown runtime exception";
        runtimeErrors.push(desc);
      }
    } catch {}
  });
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.send("Page.navigate", { url });

  // Wait for window.__STUDIO_READY === true (fail-fast on JS errors or timeout)
  const readyStart = Date.now();
  let ready = false;
  while (Date.now() - readyStart < 25000) {
    if (runtimeErrors.length > 0) {
      throw new Error(`Studio JS exception during boot: ${runtimeErrors[0]}`);
    }
    const res = await cdp.send("Runtime.evaluate", {
      expression: "Boolean(window.__STUDIO_READY)",
      returnByValue: true,
    });
    if (res?.result?.value === true) {
      ready = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  if (!ready) {
    const detail = runtimeErrors.length ? ` | last error: ${runtimeErrors[0]}` : "";
    throw new Error(`Timed out waiting for window.__STUDIO_READY after 25s${detail}`);
  }

  if (framesJson && outDir) {
    fs.mkdirSync(outDir, { recursive: true });
    const resolvedOut = path.resolve(outDir);
    const items = JSON.parse(fs.readFileSync(framesJson, "utf8"));
    for (const item of items) {
      if (!Number.isInteger(item.frame) || item.frame < 0) {
        throw new Error(`Invalid frame index: ${String(item.frame)}`);
      }
      const safeName = path.basename(String(item.filename || ""));
      if (!safeName || safeName === "." || safeName === "..") {
        throw new Error(`Invalid frame filename: ${String(item.filename)}`);
      }
      const destPath = path.resolve(resolvedOut, safeName);
      if (!destPath.startsWith(resolvedOut + path.sep)) {
        throw new Error(`Blocked frame output traversal: ${safeName}`);
      }
      const res = await cdp.send("Runtime.evaluate", {
        expression: `window.__CAPTURE_FRAME(${item.frame})`,
        returnByValue: true,
      });
      if (res?.exceptionDetails) {
        throw new Error(`Frame ${item.frame} JS error: ${res.exceptionDetails.text}`);
      }
      const dataUrl = res?.result?.value || "";
      const b64 = dataUrl.split(",")[1] || "";
      if (!b64) throw new Error(`Empty frame data for frame ${item.frame}`);
      fs.writeFileSync(destPath, Buffer.from(b64, "base64"));
    }
  } else if (pipeAll > 0) {
    const lastF = Math.min(pipeAll - 1, endFrame);
    for (let f = startFrame; f <= lastF; f++) {
      const res = await cdp.send("Runtime.evaluate", {
        expression: `window.__CAPTURE_FRAME(${f}, 'image/png')`,
        returnByValue: true,
      });
      if (res?.exceptionDetails) {
        throw new Error(`Frame ${f} JS error: ${res.exceptionDetails.text}`);
      }
      const dataUrl = res?.result?.value || "";
      const b64 = dataUrl.split(",")[1] || "";
      if (!b64) throw new Error(`Empty PNG frame data for frame ${f}`);
      const buf = Buffer.from(b64, "base64");
      if (!process.stdout.write(buf)) {
        await new Promise((r) => process.stdout.once("drain", r));
      }
      if ((f - startFrame) % 100 === 0 || f === lastF) {
        process.stderr.write(`[cdp_bridge] Rendered frame ${f}/${lastF}\n`);
      }
    }
  }

  ws.close();
}

run()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => {
    try {
      chrome.kill("SIGKILL");
    } catch {}
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  });
